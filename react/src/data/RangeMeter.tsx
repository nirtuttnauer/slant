import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent } from '../internal'
import type { Tone } from '../theme'

export type RangeMeterProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * The reading. Outside `min` to `max` it is drawn, and reported as
   * `aria-valuenow`, at the nearest end; the readout and `aria-valuetext`
   * still say the value as given. A value that is not a number reads as `min`.
   */
  value: number
  /**
   * The start of the scale.
   * @default 0
   */
  min?: number
  /**
   * The end of the scale.
   * @default 100
   */
  max?: number
  /** The accessible name, e.g. "Average session". */
  label: string
  /**
   * How many ticks the ruler draws, at least 2. An odd count puts a tick on the middle of the scale.
   * @default 41
   */
  ticks?: number
  /**
   * Writes the value for the readout above the peak and for `aria-valuetext`, e.g. `value => \`${value} ms\``.
   * @default String
   */
  format?: (value: number) => string
  /**
   * The colour of the ticks up to the value and of the readout.
   * @default 'accent'
   */
  tone?: Tone
  /** Leaves out the readout above the peak, when the value is written elsewhere. The meter still reports it. */
  hideValue?: boolean
}

// The ruler's shape: every tick stands at least `rest` tall, and the ticks
// rise in a Gaussian hump of width `spread` (a fraction of the scale) centred
// on the value, so the tallest tick is the one nearest the reading.
const rest = 0.24, spread = 0.085

// A tick's height, 0–1, at `position` along the scale (0–1) for a value at `at`.
const tickHeight = (position: number, at: number) =>
  rest + (1 - rest) * Math.exp(-((position - at) ** 2) / (2 * spread ** 2))

// A read-only reading on a fixed scale: a ruler of thin ticks leaning 9° that
// rise in a hump around the value, lit up to it, with the value written above
// the peak. Ticks run along the inline axis, so under RTL the scale starts on
// the right. The ref goes to the root, which is the meter.
export const RangeMeter = forwardRef<HTMLDivElement, RangeMeterProps>(function RangeMeter(
  { value, min = 0, max = 100, label, ticks = 41, format = String, tone = 'accent', hideValue = false, className, style, ...rest }, ref,
) {
  const count = Number.isFinite(ticks) ? Math.max(2, Math.round(ticks)) : 41
  const now = Number.isFinite(value) && max > min ? clamp(value, min, max) : min
  // Where the reading sits along the scale, 0–1.
  const at = clampPercent(now, min, max) / 100
  const text = format(Number.isFinite(value) ? value : now)
  return <div ref={ref} className={cx('sl-range-meter', className)} data-tone={tone} role="meter" aria-label={label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={now} aria-valuetext={text}
    style={{ '--sl-range-meter-at': at, ...style } as CSSProperties} {...rest}>
    {!hideValue && <div className="sl-range-meter-head" aria-hidden="true">
      <span className="sl-range-meter-value">{text}</span>
    </div>}
    <div className="sl-range-meter-ruler" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const position = index / (count - 1)
        return <span key={index} className="sl-range-meter-tick" data-lit={position <= at + 1e-9 ? '' : undefined}
          style={{ height: `${(tickHeight(position, at) * 100).toFixed(1)}%` }} />
      })}
    </div>
  </div>
})
