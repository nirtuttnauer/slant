import { forwardRef, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { a11yLabel, useMergedRefs, useMotionGate } from '../internal'
import type { Tone } from '../theme'

type Variant = 'capsules' | 'bars' | 'line' | 'dots' | 'spokes' | 'rings'
type WaveSize = 'sm' | 'md' | 'lg'

export type SoundwaveProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * How loud it is, from 0 (silence) to 1 (the loudest), oldest first: a short
   * history, or one value per frequency band. Values outside 0 to 1 are
   * clamped and anything that isn't a number reads as 0. You supply them;
   * Slant never opens the microphone.
   */
  levels: readonly number[]
  /**
   * The drawing. `capsules` are pills mirrored about the centre line, `bars`
   * rise from the baseline, `line` is a smooth trace, `dots` are slanted
   * pixels sized by the level, `spokes` radiate from a ring, and `rings` are
   * concentric slanted outlines, the newest sound innermost.
   * @default 'bars'
   */
  variant?: Variant
  /**
   * How many marks to draw (rings, for `rings`). The levels are resampled to
   * fit: averaged when there are more, interpolated when there are fewer.
   * @default 24, or 4 for rings
   */
  count?: number
  /**
   * The marks' colour.
   * @default 'accent'
   */
  tone?: Tone
  /**
   * The strip's height, 24, 40 or 64px, or for `spokes` and `rings` the side
   * of the square, 40, 64 or 96px. The width follows from `count`, and the
   * wave scales down to fit a narrower container.
   * @default 'md'
   */
  size?: WaveSize
  /**
   * Names the wave for screen readers (`role="img"`), e.g. "Ada is speaking".
   * Omitted, the wave is decorative and `aria-hidden`.
   */
  label?: string
  /**
   * False holds the last frame drawn and ignores new levels, as the wave
   * does by itself off screen and in a hidden tab.
   * @default true
   */
  running?: boolean
}

// The slant: 9° back, as tan(9°) for the drawing's own maths.
const lean = Math.tan((9 * Math.PI) / 180)
const round = (value: number) => Math.round(value * 100) / 100
// A level in 0–1; NaN, undefined and negatives read as silence.
const tidy = (value: number) => (value > 0 ? Math.min(value, 1) : 0)

// The strip variants: height, each mark's width, the gap between marks, and the line's stroke.
const strips = {
  sm: { height: 24, mark: 3, gap: 2, stroke: 1.5 },
  md: { height: 40, mark: 4, gap: 3, stroke: 2 },
  lg: { height: 64, mark: 6, gap: 4, stroke: 2.5 },
} as const
// Dots: the loudest pixel's side and the gap between pixels.
const dotSizes = { sm: { side: 6, gap: 2 }, md: { side: 9, gap: 3 }, lg: { side: 14, gap: 4 } } as const
// Spokes and rings: the square's side, and the spokes' (and the rings' widest) stroke.
const discs = { sm: { side: 40, stroke: 1.5 }, md: { side: 64, stroke: 2 }, lg: { side: 96, stroke: 3 } } as const

// `count` values from any number of levels: each mark averages its share of a
// longer array, and a shorter one is stretched by linear interpolation.
function resample(levels: readonly number[], count: number) {
  const length = levels.length
  if (length === count) return levels.slice()
  if (length === 0) return Array.from({ length: count }, () => 0)
  if (length === 1) return Array.from({ length: count }, () => levels[0])
  if (length < count) {
    return Array.from({ length: count }, (_, index) => {
      const position = (index * (length - 1)) / (count - 1)
      const low = Math.floor(position), high = Math.min(length - 1, low + 1)
      return levels[low] + (levels[high] - levels[low]) * (position - low)
    })
  }
  const span = length / count
  return Array.from({ length: count }, (_, index) => {
    const start = index * span, end = start + span
    let sum = 0
    for (let sample = Math.floor(start); sample < Math.min(length, Math.ceil(end)); sample++) {
      sum += levels[sample] * (Math.min(end, sample + 1) - Math.max(start, sample))
    }
    return sum / span
  })
}

// The resting frame under reduced motion: one still, symmetric shape, scaled
// by how loud it is overall, so the wave still shows that there is sound
// without following each sample. The mean is rounded to tenths so it settles
// instead of flickering, and any sound at all shows as at least a tenth.
// Strips take a hump, highest in the middle; spokes and rings stay even.
function resting(levels: readonly number[], count: number, radial: boolean) {
  const mean = levels.length ? levels.reduce((sum, level) => sum + level, 0) / levels.length : 0
  const loudness = mean > 0 ? Math.max(0.1, Math.round(mean * 10) / 10) : 0
  return Array.from({ length: count }, (_, index) => {
    if (radial) return loudness
    // Computed from the nearer end, so the two halves match exactly.
    const fromEnd = Math.min(index, count - 1 - index)
    return loudness * (0.2 + 0.8 * Math.sin((Math.PI * (fromEnd + 0.5)) / count) ** 2)
  })
}

// The line's path: a Catmull-Rom curve through the points as cubic Béziers,
// its handles kept between `top` and `low` so it never dips below the baseline.
function smooth(points: [number, number][], top: number, low: number) {
  const fit = (y: number) => round(Math.min(low, Math.max(top, y)))
  const [first] = points
  if (points.length === 1) return `M${round(first[0] - 3)} ${round(first[1])}L${round(first[0] + 3)} ${round(first[1])}`
  let path = `M${round(first[0])} ${round(first[1])}`
  for (let index = 0; index < points.length - 1; index++) {
    const before = points[index - 1] ?? points[index], from = points[index], to = points[index + 1], after = points[index + 2] ?? to
    path += `C${round(from[0] + (to[0] - before[0]) / 6)} ${fit(from[1] + (to[1] - before[1]) / 6)} `
      + `${round(to[0] - (after[0] - from[0]) / 6)} ${fit(to[1] - (after[1] - from[1]) / 6)} ${round(to[0])} ${round(to[1])}`
  }
  return path
}

type Drawing = { width: number; height: number; content: ReactNode }
const level = (value: number) => Math.round(value * 1000) / 1000

// capsules, bars, line and dots: marks along a strip, the whole strip leaning
// back 9° about its centre line, with room at both ends for the lean.
function strip(variant: Variant, size: WaveSize, values: number[]): Drawing {
  const { height, mark, gap, stroke } = strips[size]
  const middle = height / 2
  const pad = Math.ceil(lean * middle) + 1
  const slant = `translate(${round(-lean * middle)} 0) skewX(9)`
  if (variant === 'dots') {
    const { side, gap: space } = dotSizes[size]
    const pitch = side + space
    return {
      width: round(pad * 2 + (values.length - 1) * pitch + side), height,
      content: <g transform={slant}>{values.map((value, index) => {
        // Silence keeps a third of the size and most of the colour, so a quiet row still reads.
        const dot = side * (0.34 + 0.66 * value)
        const centre = pad + index * pitch + side / 2
        return <rect key={index} className="sl-soundwave-mark" data-level={level(value)} x={round(centre - dot / 2)} y={round(middle - dot / 2)}
          width={round(dot)} height={round(dot)} rx={round(dot * 0.26)} opacity={round(0.62 + 0.38 * value)} />
      })}</g>,
    }
  }
  const pitch = mark + gap
  const width = round(pad * 2 + (values.length - 1) * pitch + mark)
  if (variant === 'line') {
    const top = stroke, low = height - stroke
    const points = values.map((value, index): [number, number] => [pad + index * pitch + mark / 2, low - value * (low - top)])
    const path = smooth(points, top, low)
    const ends = points.length === 1 ? [points[0][0] - 3, points[0][0] + 3] : [points[0][0], points[points.length - 1][0]]
    return {
      width, height,
      content: <g transform={slant}>
        <path className="sl-soundwave-area" d={`${path}L${round(ends[1])} ${height}L${round(ends[0])} ${height}Z`} />
        <path className="sl-soundwave-line" d={path} strokeWidth={stroke} />
      </g>,
    }
  }
  return {
    width, height,
    content: <g transform={slant}>{values.map((value, index) => {
      // Silence is a single pixel: a dot for capsules, a slanted square for bars.
      const length = mark + value * (height - mark)
      const y = variant === 'capsules' ? middle - length / 2 : height - length
      return <rect key={index} className="sl-soundwave-mark" data-level={level(value)} x={pad + index * pitch} y={round(y)}
        width={mark} height={round(length)} rx={variant === 'capsules' ? mark / 2 : round(mark * 0.26)} />
    })}</g>,
  }
}

// spokes and rings: a square drawing about its centre.
function disc(variant: Variant, size: WaveSize, values: number[]): Drawing {
  const { side, stroke } = discs[size]
  const centre = side / 2
  if (variant === 'spokes') {
    const hub = side * 0.2, start = hub + side * 0.06
    const longest = centre - start - stroke / 2 - 1
    // Each spoke points up from the hub, leans back 9° from its foot, and is
    // turned into place, so the wheel reads like a turbine.
    const foot = centre - start
    return {
      width: side, height: side,
      content: <>
        <circle className="sl-soundwave-hub" cx={centre} cy={centre} r={round(hub)} strokeWidth={round(stroke * 0.75)} />
        {values.map((value, index) => {
          const length = stroke + value * (longest - stroke)
          return <rect key={index} className="sl-soundwave-mark" data-level={level(value)}
            transform={`rotate(${round((index * 360) / values.length)} ${centre} ${centre}) translate(${round(-lean * foot)} 0) skewX(9)`}
            x={round(centre - stroke / 2)} y={round(foot - length)} width={stroke} height={round(length)} rx={stroke / 2} />
        })}
      </>,
    }
  }
  // Rings: slanted rounded squares, one per band. The newest band drives the
  // innermost ring, so a loud moment ripples outward as the history moves on.
  // Each ring breathes inside its own band of sizes, so neighbours never touch.
  const outer = (centre - stroke) / (1 + lean), inner = side * 0.08
  const band = (outer - inner) / values.length
  const width = round(Math.min(stroke, Math.max(1, band * 0.3)))
  const core = inner * 0.8
  return {
    width: side, height: side,
    content: <g transform={`translate(${round(-lean * centre)} 0) skewX(9)`}>
      <rect className="sl-soundwave-core" x={round(centre - core)} y={round(centre - core)} width={round(core * 2)} height={round(core * 2)} rx={round(core * 0.52)} />
      {values.map((_, ring) => {
        const value = values[values.length - 1 - ring]
        const half = inner + (ring + 0.3 + 0.5 * value) * band
        const fade = 1 - (0.4 * ring) / Math.max(1, values.length - 1)
        return <rect key={ring} className="sl-soundwave-mark" data-level={level(value)} x={round(centre - half)} y={round(centre - half)}
          width={round(half * 2)} height={round(half * 2)} rx={round(half * 0.52)} strokeWidth={width} opacity={round((0.3 + 0.7 * value) * fade)} />
      })}
    </g>,
  }
}

// A voice-level visualisation in six drawings, fed the levels you measure.
// New levels ease in over a short transition while the wave runs; off screen,
// in a hidden tab or with running={false} it keeps its last frame and ignores
// new levels, and under reduced motion it draws a still, symmetric frame
// sized by the overall loudness.
//
// The drawing is physical, like BarChart's: SVG never mirrors, so under
// dir="rtl" the oldest level still sits on the left.
export const Soundwave = forwardRef<HTMLDivElement, SoundwaveProps>(function Soundwave(
  { levels, variant = 'bars', count, tone = 'accent', size = 'md', label, running = true, className, ...rest }, ref,
) {
  const root = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, root)
  const gate = useMotionGate(root, { paused: !running })
  // On screen, in a visible tab and not paused, each new array is drawn;
  // otherwise the last one drawn holds. (Reduced motion still follows the
  // levels, through the resting frame's loudness.)
  const live = gate.inView && gate.visible && running
  const [held, setHeld] = useState(levels)
  if (live && held !== levels) setHeld(levels)
  const source = (live ? levels : held).map(tidy)
  const radial = variant === 'spokes' || variant === 'rings'
  const fallback = variant === 'rings' ? 4 : 24
  const marks = count !== undefined && Number.isFinite(count) ? Math.max(1, Math.round(count)) : fallback
  const values = gate.reduced ? resting(source, marks, radial) : resample(source, marks)
  const drawing = radial ? disc(variant, size, values) : strip(variant, size, values)
  return <div ref={mergedRef} className={cx('sl-soundwave', className)} data-variant={variant} data-size={size} data-tone={tone}
    data-running={gate.running ? '' : undefined} {...a11yLabel(label)} {...rest}>
    <svg className="sl-soundwave-svg" viewBox={`0 0 ${drawing.width} ${drawing.height}`} width={drawing.width} height={drawing.height} aria-hidden="true">
      {drawing.content}
    </svg>
  </div>
})
