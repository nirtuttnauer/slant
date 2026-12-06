import { forwardRef, useId, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { safeId, useSlant, type SlantMessages } from '../internal'
import { ChartPlot, ChartSummary, ChartSvg, ChartTable, sayValue, seriesColor, seriesSlots, useChartWalk, type Normalized, type ValueFormat } from './core'

export type PieChartDatum = {
  /** The slice's name, in the legend, the centre, the table and announcements. */
  label: string
  /** The slice's value; its share is the value over the total. Negative and non-finite values count as zero. */
  value: number
  /**
   * The categorical colour slot, 1–5 (`--sl-chart-1` … `--sl-chart-5`). By
   * default a slice takes the slot of its position, so keep the order stable:
   * colour follows the entry, not its rank.
   */
  color?: 1 | 2 | 3 | 4 | 5
}

export type PieChartProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The slices, clockwise from 12 o'clock. Past five entries, the first four keep their slices and the rest fold into one "Other". */
  data: PieChartDatum[]
  /** The chart's accessible name. */
  label: string
  /** Read after each value, e.g. "tokens", and shown under the total in the centre. */
  unit?: string
  /** Formats each value and the total, in the centre, the table and announcements. */
  format?: (value: number) => string
  /** The donut's diameter in pixels, including the 3px a shown slice lifts by. */
  size?: number
  /** The ring's width in pixels. It leaves a hole of at least 16px. */
  thickness?: number
  /** Shown in the hole while no slice is shown, in place of the total. Visual only: screen readers read the summary instead. */
  center?: ReactNode
  /** Shows the data table under the chart. It is always there for screen readers. */
  table?: boolean
  /** The slice the keyboard cursor sits on, for a controlled chart. With more than five entries, "Other" is index 4. */
  active?: number
  /** The slice the keyboard cursor starts on. */
  defaultActive?: number
  /** Called with the slice index when the keyboard moves the cursor. */
  onActiveChange?: (index: number) => void
}

// How far a shown slice lifts at its rim, the surface gap between slices,
// and how far a slice's hover target reaches into the hole past the ring.
const lift = 3, gap = 2, hitSlop = 4
const tau = Math.PI * 2

type Slice = { key: string; label: string; value: number; share: number; color: string; start: number; end: number }

const positive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)
const round = (value: number) => Math.round(value * 100) / 100

// The point `radius` from the centre at `angle`, in radians clockwise from 12 o'clock.
const point = (c: number, radius: number, angle: number) => `${round(c + radius * Math.sin(angle))},${round(c - radius * Math.cos(angle))}`

// A whole ring: out along the rim, then back the other way round the hole, so the hole stays empty.
function ringPath(c: number, outer: number, inner: number) {
  const circle = (radius: number, sweep: 0 | 1) =>
    `M${point(c, radius, 0)}A${radius},${radius} 0 1 ${sweep} ${point(c, radius, Math.PI)}A${radius},${radius} 0 1 ${sweep} ${point(c, radius, 0)}Z`
  return circle(outer, 1) + circle(inner, 0)
}

// One slice of the ring, from angle `a0` to `a1`. Each edge runs parallel to
// its boundary radius, `pad` pixels inside it, so the gap between two slices
// is the same width from the hole to the rim: the angular pad is worked out
// from each radius. A slice too thin to reach the hole comes to a point; one
// too thin to show past the gap draws nothing.
function slicePath(c: number, outer: number, inner: number, a0: number, a1: number, pad: number) {
  if (!(a1 > a0)) return ''
  if (a1 - a0 >= tau - 1e-9) return ringPath(c, outer, inner)
  const half = (a1 - a0) / 2
  // Where the two edges meet, on the slice's middle line.
  const apex = pad > 0 && half < Math.PI / 2 ? pad / Math.sin(half) : 0
  if (apex >= outer) return ''
  const po = Math.asin(pad / outer)
  const rim = `M${point(c, outer, a0 + po)}A${outer},${outer} 0 ${a1 - a0 - 2 * po > Math.PI ? 1 : 0} 1 ${point(c, outer, a1 - po)}`
  if (apex >= inner) return `${rim}L${point(c, apex, a0 + half)}Z`
  const pi = Math.asin(pad / inner)
  return `${rim}L${point(c, inner, a1 - pi)}A${inner},${inner} 0 ${a1 - a0 - 2 * pi > Math.PI ? 1 : 0} 0 ${point(c, inner, a0 + pi)}Z`
}

// The slices as drawn: up to five in data order, colour slots 1–5. Past five
// entries the first four keep their slots and the rest fold into one "Other"
// in the muted colour, so no slot ever repeats.
function sliceUp(data: readonly PieChartDatum[], other: string): Slice[] {
  const fold = data.length > seriesSlots
  const kept = fold ? data.slice(0, seriesSlots - 1) : data
  const entries = kept.map((entry, index) => ({
    key: String(index), label: entry.label, value: positive(entry.value),
    color: seriesColor({ id: String(index), label: entry.label, values: [], color: entry.color }, index),
  }))
  if (fold) entries.push({
    key: 'other', label: other, color: 'var(--sl-muted)',
    value: data.slice(seriesSlots - 1).reduce((sum, entry) => sum + positive(entry.value), 0),
  })
  const total = entries.reduce((sum, entry) => sum + entry.value, 0)
  let at = 0
  return entries.map(entry => {
    const start = at
    at += entry.value
    return { ...entry, share: total ? (entry.value / total) * 100 : 0, start: total ? (start / total) * tau : 0, end: total ? (at / total) * tau : 0 }
  })
}

// "Opus, 1,200 tokens, 60%": the walk's announcement and the summary's line.
const saySlice = (slice: Slice, format: ValueFormat, unit: string | undefined, messages: SlantMessages) =>
  `${slice.label}, ${sayValue(slice.value, format, unit, messages)}, ${messages.chartShare(Math.round(slice.share))}`

// A donut chart on the chart core. The plot is one tab stop: Left and Right
// walk the slices clockwise from 12 o'clock, Home and End jump to the first
// and the last, and each step is announced. The shown slice (hovered, or the
// cursor while the plot has focus) lifts and the others fade, and the centre
// reads its value, name and share in place of the total.
//
// The drawing is physical, not logical: SVG never mirrors, so under dir="rtl"
// the slices still run clockwise from the top and the arrow keys follow
// them. The legend beside it is HTML and follows the reading direction.
export const PieChart = forwardRef<HTMLDivElement, PieChartProps>(function PieChart({
  data, label, unit, format = value => String(value), size = 160, thickness = 24, center, table = false,
  active, defaultActive = 0, onActiveChange, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const slices = sliceUp(data, messages.other)
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const count = slices.length

  const diameter = Math.max(32, size)
  const c = diameter / 2
  const outer = c - lift
  const inner = outer - Math.min(Math.max(thickness, 2), outer - 8)
  // The gap only shows between two drawn slices; a lone one is a whole ring.
  const pad = slices.filter(slice => slice.value > 0).length > 1 ? gap / 2 : 0

  const walk = useChartWalk({ count, active, defaultActive, onActiveChange, describe: ({ index }) => saySlice(slices[index], format, unit, messages) })
  const shownAt = walk.shown?.index
  const shown = shownAt === undefined ? undefined : slices[shownAt]

  // Hovering a slice, or the wider target around it, shows it; the hole and the corners show nothing.
  const onHover = (event: PointerEvent<HTMLDivElement>) => {
    const at = (event.target as Element).closest('[data-slice]')?.getAttribute('data-slice')
    walk.hover(at ? { index: Number(at), series: 0 } : null)
  }

  // The table lists every entry, including those folded into "Other".
  const tableData: Normalized = { categories: data.map(entry => entry.label), series: [{ id: 'value', label: unit ?? label, values: data.map(entry => entry.value) }], single: true }
  const summary = count
    ? [messages.chartTotal(sayValue(total, format, unit, messages)), ...slices.map(slice => saySlice(slice, format, unit, messages))].map(part => `${part}.`).join(' ')
    : messages.chartEmpty
  const shareOf = (slice: Slice) => messages.chartShare(Math.round(slice.share))
  const showsCenter = inner * 2 >= 40

  return <div ref={ref} className={cx('sl-chart', 'sl-pie', className)} data-kind="pie" data-showing={shown ? '' : undefined} {...rest}>
    <div className="sl-pie-body">
      <div className="sl-chart-frame sl-pie-frame" style={{ inlineSize: diameter }}>
        <ChartPlot className="sl-pie-plot" label={label} summaryId={`${id}-summary`} {...walk.plotProps}
          onPointerMove={onHover} onPointerLeave={() => walk.hover(null)}>
          <ChartSvg width={diameter} height={diameter}>
            <defs>
              {/* The ring sweeps in clockwise from the top (sl-draw is Sparkline's keyframe, in data.css). Without motion the mask is whole. */}
              <mask id={`${id}-sweep`} maskUnits="userSpaceOnUse" x={0} y={0} width={diameter} height={diameter}>
                <path className="sl-pie-sweep" pathLength={1} fill="none" stroke="#fff" strokeWidth={c - inner + 2}
                  d={`M${point(c, (c + inner) / 2, 0)}A${(c + inner) / 2},${(c + inner) / 2} 0 1 1 ${point(c, (c + inner) / 2, Math.PI)}A${(c + inner) / 2},${(c + inner) / 2} 0 1 1 ${point(c, (c + inner) / 2, 0)}`} />
              </mask>
            </defs>
            {!total && <path className="sl-pie-track" d={ringPath(c, outer, inner)} />}
            <g className="sl-pie-slices" mask={`url(#${id}-sweep)`} style={{ '--sl-pie-lift': round((outer + lift) / outer) } as CSSProperties}>
              {slices.map((slice, index) => <path key={slice.key} className="sl-pie-slice" data-slice={index}
                data-shown={shownAt === index ? '' : undefined} d={slicePath(c, outer, inner, slice.start, slice.end, pad)}
                style={{ '--sl-chart-mark': slice.color } as CSSProperties} />)}
            </g>
            {slices.map((slice, index) => <path key={slice.key} className="sl-chart-hit sl-pie-hit" data-slice={index}
              d={slicePath(c, c, Math.max(0, inner - hitSlop), slice.start, slice.end, 0)} />)}
          </ChartSvg>
        </ChartPlot>
        {showsCenter && <div className="sl-pie-center" aria-hidden="true" data-shown={shown ? '' : undefined}
          style={{ '--sl-pie-hole': `${inner * 2}px` } as CSSProperties}>
          {shown
            ? <>
              <span className="sl-pie-center-value">{format(shown.value)}</span>
              <span className="sl-pie-center-label">{shown.label}</span>
              <span className="sl-pie-center-share">{shareOf(shown)}</span>
            </>
            : center ?? <>
              <span className="sl-pie-center-value">{format(total)}</span>
              {unit && <span className="sl-pie-center-label">{unit}</span>}
            </>}
        </div>}
      </div>
      {count > 1 && <ul className="sl-pie-legend">
        {slices.map((slice, index) => <li key={slice.key} className="sl-pie-legend-item" data-shown={shownAt === index ? '' : undefined}
          onPointerMove={() => walk.hover({ index, series: 0 })} onPointerLeave={() => walk.hover(null)}>
          <span className="sl-chart-key" data-shape="rect" style={{ '--sl-chart-key': slice.color } as CSSProperties} aria-hidden="true" />
          <span className="sl-pie-legend-label">{slice.label}</span>
          <span className="sl-pie-legend-share">{shareOf(slice)}</span>
        </li>)}
      </ul>}
    </div>
    <ChartSummary id={`${id}-summary`}>{summary}</ChartSummary>
    <ChartTable label={label} data={tableData} format={format} unit={unit} visible={table} />
  </div>
})
