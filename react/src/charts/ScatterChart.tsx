import { forwardRef, useId, type CSSProperties, type HTMLAttributes, type PointerEvent } from 'react'
import { cx } from '../cx'
import { safeId, useControllableState, useSlant } from '../internal'
import {
  axisTitleBand, axisWidth, ChartAxisTitle, ChartGrid, ChartLegend, ChartPlot, ChartSummary, ChartSvg, ChartTooltip, ChartXTicks,
  compactNumber, labelBand, linearScale, seriesColor, useChartWalk, useChartWidth, type ChartPoint, type PlotBox,
} from './core'

export type ScatterDatum = {
  /** The point's position on the x-axis. */
  x: number
  /** The point's position on the y-axis. */
  y: number
  /** The point's name, read first in the tooltip, the table and announcements: "Doc 4". */
  label?: string
}

export type ScatterSeries = {
  /** A stable key for the series. */
  id: string
  /** The series name, in the legend, the tooltip, the table and announcements. */
  label: string
  /** The series' points, in any order. */
  points: readonly ScatterDatum[]
  /** The categorical colour slot, 1–5. By default a series takes the slot of its position. */
  color?: 1 | 2 | 3 | 4 | 5
}

// `hidden` is the legend's list of hidden series here, not the HTML attribute.
export type ScatterChartProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'hidden'> & {
  /** One series: a point per entry. */
  data?: readonly ScatterDatum[]
  /** Several series, each `{ id, label, points }`. Takes over from `data`. */
  series?: readonly ScatterSeries[]
  /** The chart's accessible name. */
  label: string
  /** The x-axis title, under the axis, and the x value's name in announcements: "Recall". */
  xLabel?: string
  /** The y-axis title, over the value axis, and the y value's name in announcements: "Precision". */
  yLabel?: string
  /**
   * Formats an x value on the axis, in the tooltip, the table and announcements.
   * Without it, values read as plain digits and the axis ticks as short numbers (1.2K).
   * @default value => String(value)
   */
  formatX?: (value: number) => string
  /**
   * Formats a y value the same way.
   * @default value => String(value)
   */
  formatY?: (value: number) => string
  /** A fixed x domain, `[min, max]`. By default it fits the data, rounded out to nice ticks. Points outside a fixed domain aren't drawn or walked; the table keeps them. */
  xDomain?: readonly [number, number]
  /** A fixed y domain, `[min, max]`. */
  yDomain?: readonly [number, number]
  /**
   * The height of the plot in pixels; the axis labels and titles add their own rows. The width follows the container.
   * @default 220
   */
  height?: number
  /** The ids of the series left out, for a controlled legend. */
  hidden?: readonly string[]
  /**
   * The ids of the series left out at first, when uncontrolled.
   * @default []
   */
  defaultHidden?: readonly string[]
  /** Called with the new list of hidden ids, in series order, when a legend button is pressed. */
  onHiddenChange?: (hidden: string[]) => void
  /**
   * Shows the data table under the chart. It is always there for screen readers.
   * @default false
   */
  table?: boolean
  /** The point the keyboard cursor sits on, as its index in the walk (every shown point, by x), for a controlled chart. */
  active?: number
  /**
   * The point the keyboard cursor starts on.
   * @default 0
   */
  defaultActive?: number
  /** Called with the walk index when the keyboard moves the cursor. */
  onActiveChange?: (index: number) => void
}

// Room inside the grid's edges for a point: half its 8px side plus its ring.
const inset = 6
const half = 4, shownHalf = 5
// How near (in pixels) the pointer has to be for a point to show.
const reach = 16
const noHidden: readonly string[] = []

type Placed = { series: number; index: number; datum: ScatterDatum; x: number; y: number }
const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const within = (value: number, domain?: readonly [number, number]) =>
  !domain || (value >= Math.min(domain[0], domain[1]) - 1e-9 && value <= Math.max(domain[0], domain[1]) + 1e-9)
const extent = (values: readonly number[]) => [Math.min(...values), Math.max(...values)] as const

// Points on two numeric axes, for one series or several, drawn on the chart
// core: slanted-pixel squares in the series' colour (the accent for one),
// over a grid both ways with nice ticks and the axis titles. The plot is one
// tab stop that walks every shown point in order of x (then y): Left and
// Right step, Home and End jump, Up and Down move to the nearest point by x
// in the next or previous series, and each step is announced. Hovering
// shows the point nearest the pointer within 16px, without speaking. With
// two or more series the legend's buttons show and hide them.
//
// Physical, like every chart: under dir="rtl" the smallest x stays on the
// left and Right still moves to the next point.
export const ScatterChart = forwardRef<HTMLDivElement, ScatterChartProps>(function ScatterChart({
  data, series, label, xLabel, yLabel, formatX, formatY, xDomain, yDomain, height = 220, hidden, defaultHidden = noHidden, onHiddenChange,
  table = false, active, defaultActive = 0, onActiveChange, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const [plotRef, width] = useChartWidth<HTMLDivElement>()
  const sayX = formatX ?? String, sayY = formatY ?? String
  const xName = xLabel ?? messages.chartXName, yName = yLabel ?? messages.chartYName
  const groups: readonly ScatterSeries[] = series?.length ? series : [{ id: 'value', label, points: data ?? [] }]
  const single = groups.length === 1

  // The legend's toggles, as LineChart's: a hidden series leaves the drawing,
  // the scales, the walk and the summary; the table keeps it. One always shows.
  const [hiddenIds, setHidden] = useControllableState<readonly string[]>({
    value: hidden, defaultValue: defaultHidden, onChange: ids => onHiddenChange?.([...ids]),
  })
  const listed = single ? [] : groups.map((_, on) => on).filter(on => !hiddenIds.includes(groups[on].id))
  const visible = listed.length ? listed : groups.map((_, on) => on)
  const off = groups.filter((_, on) => !visible.includes(on)).map(entry => entry.id)
  const toggle = (key: string) => {
    const next = off.includes(key) ? off.filter(item => item !== key) : [...off, key]
    if (groups.every(entry => next.includes(entry.id))) return
    setHidden(groups.map(entry => entry.id).filter(item => next.includes(item)))
  }

  // The shown points: every finite point of every visible series, inside the fixed domains.
  const kept = visible.flatMap(on => groups[on].points.flatMap((datum, index) =>
    isValue(datum.x) && isValue(datum.y) && within(datum.x, xDomain) && within(datum.y, yDomain) ? [{ series: on, index, datum }] : []))

  // A y-axis title takes a band above the plot; the x labels and title, rows below it.
  const top = yLabel ? axisTitleBand : 0
  const yScale = linearScale(kept.map(point => point.datum.y), [top + height - inset, top + inset], Math.max(2, Math.round(height / 55)),
    yDomain ? { domain: yDomain } : { zero: false })
  const tickY = formatY ?? compactNumber
  // The grid fills the domain exactly; its left edge clears the value ticks.
  const grid: PlotBox = { x0: axisWidth(yScale, tickY) + 4, x1: width - inset, top: top + inset, bottom: top + height - inset }
  const xScale = linearScale(kept.map(point => point.datum.x), [grid.x0, grid.x1], Math.max(2, Math.min(8, Math.round((grid.x1 - grid.x0) / 90))),
    xDomain ? { domain: xDomain } : { zero: false })
  const axisBottom = top + height + labelBand
  const svgHeight = axisBottom + (xLabel ? axisTitleBand : 0)

  const placed: Placed[] = kept.map(point => ({ ...point, x: xScale(point.datum.x), y: yScale(point.datum.y) }))
  // The walk's order: by x, then y, then the series' order and the point's.
  const order = [...placed].sort((a, b) => a.datum.x - b.datum.x || a.datum.y - b.datum.y || a.series - b.series || a.index - b.index)

  const colorOf = (on: number) => single ? 'var(--sl-accent)' : seriesColor(groups[on], on)
  const mark = (on: number) => ({ '--sl-chart-mark': colorOf(on) }) as CSSProperties

  const describe = ({ index }: ChartPoint) => {
    const point = order[index]
    if (!point) return messages.chartEmpty
    return [single ? null : groups[point.series].label, point.datum.label || null,
      messages.chartXY(xName, sayX(point.datum.x), yName, sayY(point.datum.y))].filter(Boolean).join(', ')
  }
  // Up and Down: the nearest point by x (then y) in the next or previous
  // shown series that has any; at the last series the cursor stays.
  const step = (key: string, { index }: ChartPoint) => {
    if ((key !== 'ArrowDown' && key !== 'ArrowUp') || visible.length < 2) return undefined
    const from = order[index]
    if (!from) return null
    const nearer = (a: Placed, b: Placed) => {
      const dx = Math.abs(a.datum.x - from.datum.x) - Math.abs(b.datum.x - from.datum.x)
      return dx < 0 || (dx === 0 && Math.abs(a.datum.y - from.datum.y) < Math.abs(b.datum.y - from.datum.y))
    }
    const direction = key === 'ArrowDown' ? 1 : -1
    for (let v = visible.indexOf(from.series) + direction; v >= 0 && v < visible.length; v += direction) {
      let best = -1
      order.forEach((point, which) => { if (point.series === visible[v] && (best < 0 || nearer(point, order[best]))) best = which })
      if (best >= 0) return { index: best, series: 0 }
    }
    return null
  }
  const walk = useChartWalk({ count: order.length, active, defaultActive, onActiveChange, describe, step })
  const shown = walk.shown ? order[walk.shown.index] ?? null : null
  const cursor = shown && walk.focused && walk.shown?.index === walk.point.index

  // Hovering shows the point nearest the pointer, if one is within reach.
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const ratio = bounds.width ? width / bounds.width : 1
    const x = (event.clientX - bounds.left) * ratio, y = event.clientY - bounds.top
    let best = -1, distance = reach * reach
    order.forEach((point, which) => {
      const away = (point.x - x) ** 2 + (point.y - y) ** 2
      if (away <= distance) { best = which; distance = away }
    })
    walk.hover(best >= 0 ? { index: best, series: 0 } : null)
  }

  const titleOf = (point: Placed) => [single ? null : groups[point.series].label, point.datum.label || null].filter(Boolean).join(' · ') || groups[point.series].label
  const tooltip = shown ? (() => {
    const title = titleOf(shown)
    const rows = [{ key: 'x', label: xName, value: sayX(shown.datum.x) }, { key: 'y', label: yName, value: sayY(shown.datum.y) }]
    // About half the tooltip's width (its mono digits are about 7px), so it lines up with a side before it would overflow it.
    const edge = Math.max(title.length, ...rows.map(row => row.value.length + 1 + row.label.length)) * 3.5 + 16
    return <ChartTooltip x={shown.x} y={shown.y - shownHalf - 6} width={width} title={title} rows={rows} edge={edge} />
  })() : null

  // How many points show, then each axis' range: "24 points. Recall from 0.41 to 0.93. …"
  const range = (name: string, values: number[], say: (value: number) => string) => {
    const [low, high] = extent(values)
    return messages.chartAxisRange(name, say(low), say(high))
  }
  const summary = order.length
    ? [messages.chartPointCount(order.length), range(xName, order.map(point => point.datum.x), sayX), range(yName, order.map(point => point.datum.y), sayY)].join(' ')
    : messages.chartEmpty

  const square = (point: Placed, size: number) => ({ x: point.x - size, y: point.y - size, width: size * 2, height: size * 2 })

  return <div ref={ref} className={cx('sl-chart', 'sl-scatter', className)} data-kind="scatter" data-showing={shown ? '' : undefined} {...rest}>
    {!single && <ChartLegend shape="rect" hidden={off} onToggle={toggle}
      items={groups.map((entry, on) => ({ key: entry.id, label: entry.label, color: colorOf(on) }))} />}
    <div className="sl-chart-frame">
      <ChartPlot ref={plotRef} label={label} summaryId={`${id}-summary`} {...walk.plotProps}
        onPointerMove={onPointerMove} onPointerLeave={() => walk.hover(null)}>
        <ChartSvg width={width} height={svgHeight}>
          {yLabel && <ChartAxisTitle axis="y" box={grid} y={axisTitleBand - 5}>{yLabel}</ChartAxisTitle>}
          <ChartGrid scale={yScale} box={grid} x={xScale} format={tickY} />
          {!order.length && <text className="sl-scatter-empty" x={(grid.x0 + grid.x1) / 2} y={(grid.top + grid.bottom) / 2} dy="0.32em" textAnchor="middle">{messages.chartEmpty}</text>}
          {visible.map(on => <g key={groups[on].id} className="sl-chart-series" data-series={on} style={mark(on)}>
            {placed.filter(point => point.series === on).map(point =>
              <rect key={point.index} className="sl-scatter-point" rx={1.5} {...square(point, half)} />)}
          </g>)}
          {shown && <rect className="sl-scatter-point" data-shown="" data-series={shown.series} data-cursor={cursor ? '' : undefined}
            rx={1.5} {...square(shown, shownHalf)} style={mark(shown.series)} />}
          <ChartXTicks scale={xScale} height={axisBottom} width={width} format={formatX} />
          {xLabel && <ChartAxisTitle axis="x" box={grid} y={svgHeight - 4}>{xLabel}</ChartAxisTitle>}
        </ChartSvg>
      </ChartPlot>
      {tooltip}
    </div>
    <ChartSummary id={`${id}-summary`}>{summary}</ChartSummary>
    {table ? <ScatterTable label={label} groups={groups} single={single} xName={xName} yName={yName} sayX={sayX} sayY={sayY} />
      : <div className="sl-sr"><ScatterTable label={label} groups={groups} single={single} xName={xName} yName={yName} sayX={sayX} sayY={sayY} /></div>}
  </div>
})

// Every point of every series, hidden ones too: the series (with several),
// the point (its label, or its place in the series), then x and y. The
// chart core's table is a grid of categories, so this one is written here,
// in its classes.
function ScatterTable({ label, groups, single, xName, yName, sayX, sayY }: {
  label: string; groups: readonly ScatterSeries[]; single: boolean; xName: string; yName: string
  sayX: (value: number) => string; sayY: (value: number) => string
}) {
  const { messages } = useSlant()
  const say = (value: number, format: (value: number) => string) => isValue(value) ? format(value) : messages.chartNoValue
  return <table className="sl-chart-table">
    <caption className="sl-chart-table-caption">{messages.chartTable(label)}</caption>
    <thead>
      <tr>
        {!single && <th className="sl-chart-table-head" scope="col">{messages.chartSeriesName}</th>}
        <th className="sl-chart-table-head" scope="col">{messages.chartPointName}</th>
        <th className="sl-chart-table-head" scope="col">{xName}</th>
        <th className="sl-chart-table-head" scope="col">{yName}</th>
      </tr>
    </thead>
    <tbody>
      {groups.flatMap(group => group.points.map((point, index) => <tr key={`${group.id}-${index}`}>
        {!single && <td className="sl-chart-table-cell">{group.label}</td>}
        <th className="sl-chart-table-head" scope="row">{point.label || String(index + 1)}</th>
        <td className="sl-chart-table-cell">{say(point.x, sayX)}</td>
        <td className="sl-chart-table-cell">{say(point.y, sayY)}</td>
      </tr>))}
    </tbody>
  </table>
}
