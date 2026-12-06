import { forwardRef, useEffect, useId, useMemo, useRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { clamp, safeId, useControllableState, useSlant } from '../internal'
import { ChartPlot, ChartSummary, ChartTable, sayValue, summarize, useChartWalk, type Normalized } from './core'

export type HeatmapDatum = {
  /** The day, as an ISO date (`2026-10-05`) read as a UTC day. Entries on the same day add up. */
  date: string
  /** The day's value. A day in the range with no entry counts as 0. */
  value: number
}

export type HeatmapProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The days and their values, in any order. */
  data: HeatmapDatum[]
  /** The chart's accessible name. */
  label: string
  /** Read after each value, e.g. "commits". */
  unit?: string
  /** Formats each value in the readout, the table and announcements. */
  format?: (value: number) => string
  /**
   * The first day shown, as an ISO date.
   * @default the data's first day
   */
  start?: string
  /**
   * The last day shown, as an ISO date.
   * @default the data's last day
   */
  end?: string
  /** The day at the top of each week's column: 1 for Monday, 0 for Sunday. */
  weekStartsOn?: 0 | 1
  /** For the month and weekday names and the dates read out. */
  locale?: string
  /** How many colour steps sit above an empty day. */
  levels?: number
  /**
   * The value that reaches the top step; larger values draw there too.
   * @default the largest value shown
   */
  max?: number
  /** Shows the data table under the chart. It is always there for screen readers. */
  table?: boolean
  /** The day the keyboard cursor sits on, as an ISO date, for a controlled chart. */
  active?: string
  /**
   * The day the keyboard cursor starts on, as an ISO date.
   * @default the last day
   */
  defaultActive?: string
  /** Called with the day, as an ISO date, when the keyboard moves the cursor. */
  onActiveChange?: (date: string) => void
}

const dayMs = 86_400_000

// An ISO day, `2026-10-05`, as its UTC midnight, so the arithmetic never
// crosses a daylight-saving shift (as in Calendar); NaN when it isn't a real day.
function dayOf(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date)
  if (!match) return Number.NaN
  const year = Number(match[1]), month = Number(match[2]) - 1, day = Number(match[3])
  const ms = Date.UTC(year, month, day)
  const back = new Date(ms)
  return back.getUTCFullYear() === year && back.getUTCMonth() === month && back.getUTCDate() === day ? ms : Number.NaN
}
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// The grid: `lead` padding cells before the first day, then one value per day
// from `from`, then padding to the end of the last week. Cells run down each
// week's column, so cell `i` is in column ⌊i / 7⌋ and row i mod 7.
function layoutOf(data: readonly HeatmapDatum[], start: string | undefined, end: string | undefined, weekStartsOn: number) {
  const totals = new Map<number, number>()
  let first = Number.POSITIVE_INFINITY, last = Number.NEGATIVE_INFINITY
  for (const { date, value } of data) {
    const day = dayOf(date)
    if (!Number.isFinite(day) || !Number.isFinite(value)) continue
    totals.set(day, (totals.get(day) ?? 0) + value)
    first = Math.min(first, day)
    last = Math.max(last, day)
  }
  const from = start === undefined ? first : dayOf(start)
  const to = end === undefined ? last : dayOf(end)
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) return { from: 0, lead: 0, values: [] as number[], count: 0 }
  const lead = (new Date(from).getUTCDay() - weekStartsOn + 7) % 7
  const values = Array.from({ length: Math.round((to - from) / dayMs) + 1 }, (_, index) => totals.get(from + index * dayMs) ?? 0)
  return { from, lead, values, count: Math.ceil((lead + values.length) / 7) * 7 }
}

// Where the month labels go: over the column holding each month's first day
// shown. A label with under two columns before the next one is dropped, so
// no two collide; each keeps the columns up to the next as its room.
function monthMarks(from: number, lead: number, length: number, columns: number) {
  const marks: { column: number; day: number }[] = []
  for (let index = 0; index < length; index++) {
    const day = from + index * dayMs
    if (index > 0 && new Date(day).getUTCDate() !== 1) continue
    const column = Math.floor((lead + index) / 7)
    if (marks[marks.length - 1]?.column === column) marks.pop()
    marks.push({ column, day })
  }
  const roomy = marks.filter((mark, index) => marks.length === 1 || (marks[index + 1]?.column ?? columns) - mark.column >= 2)
  return roomy.map((mark, index) => ({ ...mark, span: (roomy[index + 1]?.column ?? columns) - mark.column }))
}

// A contribution grid: a column per week and a row per weekday, each day a
// slanted pixel on a ramp from the empty surface to the accent. The plot is
// one tab stop: Up and Down move a day, Left and Right a week, Home and End
// jump to the first and last day, and each step is announced; the padding
// around the range is skipped. The readout under the grid shows the hovered
// or focused day, and the total otherwise.
//
// The grid is physical, like every chart: under dir="rtl" the weeks still run
// from left to right and Right still moves to the next week. The readout and
// the key under it follow the reading direction.
export const Heatmap = forwardRef<HTMLDivElement, HeatmapProps>(function Heatmap({
  data, label, unit, format = value => String(value), start, end, weekStartsOn = 1, locale = 'en', levels = 4, max, table = false,
  active, defaultActive, onActiveChange, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const plotRef = useRef<HTMLDivElement>(null)
  const { from, lead, values, count } = useMemo(() => layoutOf(data, start, end, weekStartsOn), [data, start, end, weekStartsOn])
  const columns = count / 7
  const formats = useMemo(() => ({
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    day: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
  }), [locale])

  const dayAt = (cell: number) => from + (cell - lead) * dayMs
  const valueAt = (cell: number) => values[cell - lead] ?? 0
  const padding = (cell: number) => cell < lead || cell >= lead + values.length

  // The ramp: level 0 is an empty day, levels 1…steps mix ever more accent in.
  const steps = Math.max(1, Math.round(levels))
  let largest = 0, total = 0
  for (const value of values) { largest = Math.max(largest, value); total += value }
  const top = max ?? largest
  const levelOf = (value: number) => value <= 0 ? 0 : top > 0 ? Math.min(steps, Math.ceil((value / top) * steps)) : steps
  const mix = (level: number) => (level ? { '--sl-heatmap-mix': `${Math.round((level / steps) * 100)}%` } as CSSProperties : undefined)

  // The cursor is held as a day, not a cell, so it stays on its day when the
  // range moves; a day outside the range sits on the nearest end.
  const [day, setDay] = useControllableState<string | undefined>({
    value: active, defaultValue: defaultActive, onChange: next => { if (next) onActiveChange?.(next) },
  })
  const cellOf = (date: string | undefined) => {
    const at = date === undefined ? Number.NaN : dayOf(date)
    const offset = Number.isFinite(at) ? Math.round((at - from) / dayMs) : values.length - 1
    return lead + clamp(offset, 0, Math.max(values.length - 1, 0))
  }
  const describe = ({ index }: { index: number }) => `${formats.long.format(dayAt(index))}, ${sayValue(valueAt(index), format, unit, messages)}`
  const walk = useChartWalk({ count, rows: 7, skip: padding, active: cellOf(day), onActiveChange: cell => setDay(iso(dayAt(cell))), describe })
  const shown = walk.shown

  // When the weeks outrun the plot it scrolls sideways; keep the cursor's
  // week in view, from the first frame (the last day, by default) on.
  const cursor = walk.point.index
  useEffect(() => {
    const plot = plotRef.current
    const cell = plot?.querySelectorAll<HTMLElement>('.sl-heatmap-cell')[cursor]
    if (!plot || !cell || plot.scrollWidth <= plot.clientWidth) return
    const box = plot.getBoundingClientRect(), at = cell.getBoundingClientRect()
    if (at.left < box.left + 8) plot.scrollLeft -= box.left + 8 - at.left
    else if (at.right > box.right - 8) plot.scrollLeft += at.right - box.right + 8
  }, [cursor])

  const dates = values.map((_, index) => formats.day.format(from + index * dayMs))
  const normalized: Normalized = { categories: dates, series: [{ id: 'value', label: unit ?? label, values }], single: true }
  // Weekday names on every other row; 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, row) => row % 2 ? '' : formats.weekday.format(Date.UTC(2023, 0, 1 + ((weekStartsOn + row) % 7))))

  return <div ref={ref} className={cx('sl-chart', 'sl-heatmap', className)} data-kind="heatmap" data-showing={shown ? '' : undefined} {...rest}>
    <ChartPlot ref={plotRef} className="sl-heatmap-plot" label={label} summaryId={`${id}-summary`} {...walk.plotProps} onPointerLeave={() => walk.hover(null)}>
      <div className="sl-heatmap-layout" aria-hidden="true">
        <div className="sl-heatmap-months">
          {monthMarks(from, lead, values.length, columns).map(mark => <span key={mark.day} className="sl-heatmap-month"
            style={{ gridColumn: `${mark.column + 1} / span ${mark.span}` }}>{formats.month.format(mark.day)}</span>)}
        </div>
        <div className="sl-heatmap-weekdays">
          {weekdays.map((name, row) => <span key={row} className="sl-heatmap-weekday">{name}</span>)}
        </div>
        <div className="sl-heatmap-grid">
          {Array.from({ length: count }, (_, cell) => {
            if (padding(cell)) return <span key={cell} className="sl-heatmap-cell" data-pad="" />
            const level = levelOf(valueAt(cell))
            return <span key={cell} className="sl-heatmap-cell" data-level={level} data-date={iso(dayAt(cell))} style={mix(level)}
              data-shown={shown?.index === cell ? '' : undefined} onPointerMove={() => walk.hover({ index: cell, series: 0 })} />
          })}
        </div>
      </div>
    </ChartPlot>
    <div className="sl-heatmap-foot" aria-hidden="true">
      <p className="sl-heatmap-readout">
        {shown && !padding(shown.index)
          ? <><span className="sl-heatmap-readout-value">{sayValue(valueAt(shown.index), format, unit, messages)}</span>
            <span className="sl-heatmap-readout-label">{formats.long.format(dayAt(shown.index))}</span></>
          : <span className="sl-heatmap-readout-label">{messages.chartTotal(sayValue(total, format, unit, messages))}</span>}
      </p>
      <div className="sl-heatmap-key">
        <span className="sl-heatmap-key-label">{messages.fewer}</span>
        {Array.from({ length: steps + 1 }, (_, level) => <span key={level} className="sl-heatmap-swatch" data-level={level} style={mix(level)} />)}
        <span className="sl-heatmap-key-label">{messages.most}</span>
      </div>
    </div>
    <ChartSummary id={`${id}-summary`}>{summarize(normalized, format, unit, messages)}</ChartSummary>
    <ChartTable label={label} data={normalized} format={format} unit={unit} visible={table} header={messages.chartDate} />
  </div>
})
