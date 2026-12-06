import { forwardRef, useId, type CSSProperties, type HTMLAttributes, type PointerEvent } from 'react'
import { cx } from '../cx'
import { safeId, useControllableState, useSlant } from '../internal'
import {
  axisTitleBand, axisWidth, ChartAxis, ChartAxisTitle, ChartGrid, ChartLegend, ChartPlot, ChartReadout, ChartSummary, ChartSvg, ChartTable, ChartTooltip,
  ChartXTicks, labelBand, linearScale, normalizeSeries, pointScale, readoutWidth, sayValue, seriesColor, stack, summarize, useChartWalk, useChartWidth,
  type ChartDatum, type ChartPoint, type ChartSeries, type Normalized, type PlotBox,
} from './core'

// `hidden` is the legend's list of hidden series here, not the HTML attribute.
export type LineChartProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'hidden'> & {
  /** One series: a point per entry, in order from the left. A `null` value leaves a gap. */
  data?: ChartDatum[]
  /** Several series: the category names along the bottom, one per point. */
  categories?: string[]
  /** Several series, each `{ id, label, values }` with one value per category (`null` for a gap). Takes over from `data`. */
  series?: ChartSeries[]
  /** The chart's accessible name. */
  label: string
  /** Read after each value, e.g. "requests". */
  unit?: string
  /**
   * The height of the plot in pixels; the axis labels add their own row. The width follows the container.
   * @default 160
   */
  height?: number
  /**
   * Formats each value in the tooltip, the table and announcements.
   * @default value => String(value)
   */
  format?: (value: number) => string
  /** Labels spread evenly along the bottom edge, first to last, in place of the category names. Pass `[]` for none. */
  ticks?: string[]
  /**
   * Draws the value axis: round ticks at the left with hairline gridlines.
   * @default true
   */
  yAxis?: boolean
  /**
   * Shows the data table under the chart. It is always there for screen readers.
   * @default false
   */
  table?: boolean
  /**
   * Puts a dot on every point. Without it, only each line's last point, any point standing alone between gaps, and the point shown have one.
   * @default false
   */
  markers?: boolean
  /** The category the keyboard cursor sits on, for a controlled chart. */
  active?: number
  /**
   * The category the keyboard cursor starts on.
   * @default 0
   */
  defaultActive?: number
  /** Called with the category index when the keyboard moves the cursor. */
  onActiveChange?: (index: number) => void
  /**
   * One number per category, ascending: a training step, a size, a time. With it the points sit at those
   * positions on a linear x-axis with nice numeric ticks, instead of evenly, and announcements read the x value.
   * Without `categories` (or `data` labels), the categories are named by the formatted x values.
   */
  x?: readonly number[]
  /**
   * Formats an x value in the tooltip, the crosshair's readout, the table and announcements, and on the axis.
   * Without it, x values read as plain digits and the axis ticks as short numbers (1.2K).
   * @default value => String(value)
   */
  formatX?: (value: number) => string
  /** The x-axis title, under the axis; with `x`, the x value's name in announcements: "Step". */
  xLabel?: string
  /** The y-axis title, over the value axis; with `x`, the value's name in announcements: "Loss". */
  yLabel?: string
  /** The ids of the series hidden from the drawing, for a controlled legend. With two or more series, the legend's buttons show and hide them. */
  hidden?: readonly string[]
  /**
   * The ids of the series hidden at first, when uncontrolled.
   * @default []
   */
  defaultHidden?: readonly string[]
  /** Called with the new list of hidden ids, in series order, when a legend button is pressed. */
  onHiddenChange?: (ids: string[]) => void
  /**
   * Adds a horizontal hairline at the shown point's value to the vertical one, and small readouts on the axes
   * with its x (the category, or the formatted `x`) and its value. Visual only: announcements already read both.
   * @default false
   */
  crosshair?: boolean
}

// What LineChart and AreaChart share: AreaChart is this with fills under the
// lines. Internal; charts/index.ts exports only the two charts.
type LineAreaProps = LineChartProps & { kind: 'line' | 'area'; variant?: 'overlap' | 'stacked' }

// Room at the plot's sides and top for a dot: radius 4 plus its 2px ring.
const inset = 6
const markerRadius = 4, shownRadius = 5
const noHidden: readonly string[] = []

type Point = { index: number; x: number; y: number; base: number; top: number }
const isValue = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const at = (point: Point, y = point.y) => `${Math.round(point.x * 100) / 100},${Math.round(y * 100) / 100}`

// A series' points split into runs at every missing value: a null breaks the line, and the area under it.
function runsOf(count: number, pointAt: (index: number) => Point | null) {
  const runs: Point[][] = []
  let run: Point[] = []
  for (let index = 0; index < count; index++) {
    const point = pointAt(index)
    if (point) run.push(point)
    else if (run.length) { runs.push(run); run = [] }
  }
  if (run.length) runs.push(run)
  return runs
}
const linePath = (run: Point[]) => `M${run.map(point => at(point)).join('L')}`
// Along the line, then back along its base: the zero line, or the series below when stacked.
const areaPath = (run: Point[]) => `${linePath(run)}L${[...run].reverse().map(point => at(point, point.base)).join('L')}Z`

export const LineAreaChart = forwardRef<HTMLDivElement, LineAreaProps>(function LineAreaChart({
  kind, variant = 'overlap', data, categories, series, label, unit, height = 160, format = value => String(value), ticks, yAxis = true,
  table = false, markers = false, active, defaultActive = 0, onActiveChange, x: xs, formatX, xLabel, yLabel,
  hidden, defaultHidden = noHidden, onHiddenChange, crosshair = false, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const [plotRef, width] = useChartWidth<HTMLDivElement>()
  const given = normalizeSeries({ data, categories, series }, unit ?? label)
  const sayX = formatX ?? String
  const total = given.categories.length
  // With `x` and nothing else to name them, the categories are the formatted x values.
  const named = series?.length ? Boolean(categories?.length) : Boolean(data?.some(row => row.label))
  const xText = (index: number) => { const value = xs?.[index]; return isValue(value) ? sayX(value) : messages.chartNoValue }
  const normalized: Normalized = xs && !named ? { ...given, categories: given.categories.map((_, index) => xText(index)) } : given
  const { categories: names, series: rows, single } = normalized
  const area = kind === 'area'

  // The legend's toggles: the hidden series leave the drawing, the scale, the
  // walk, the tooltip and the summary; the table keeps every series. One
  // series always shows, whatever `hidden` says.
  const [hiddenIds, setHidden] = useControllableState<readonly string[]>({
    value: hidden, defaultValue: defaultHidden, onChange: ids => onHiddenChange?.([...ids]),
  })
  const listed = single ? [] : rows.map((_, on) => on).filter(on => !hiddenIds.includes(rows[on].id))
  const visible = listed.length ? listed : rows.map((_, on) => on)
  const off = rows.filter((_, on) => !visible.includes(on)).map(entry => entry.id)
  const toggle = (key: string) => {
    const next = off.includes(key) ? off.filter(item => item !== key) : [...off, key]
    if (rows.every(entry => next.includes(entry.id))) return
    setHidden(rows.map(entry => entry.id).filter(item => next.includes(item)))
  }

  const stacks = area && variant === 'stacked' && !single ? stack(visible.map(on => rows[on].values), total) : null
  const values = stacks ? stacks.flatMap(entry => entry.map(([, top]) => top)) : visible.flatMap(on => rows[on].values.filter(isValue))
  // A y-axis title takes a band of its own above the plot.
  const top = yLabel ? axisTitleBand : 0
  const scale = linearScale(values, [top + height, top + inset])
  // With the crosshair, the gutter at the left fits the widest value readout
  // too, so the readout covers tick labels there and never the first points.
  const readoutRoom = crosshair && values.length ? Math.max(...values.map(value => readoutWidth(format(value)))) + 3 : 0
  const box: PlotBox = { x0: Math.max(yAxis ? axisWidth(scale) : 0, readoutRoom), x1: width, top: top + inset, bottom: top + height }
  const span: [number, number] = [box.x0 + inset, box.x1 - inset]
  const even = pointScale(total, span)
  // A numeric x-axis: nice ticks about every 80px, fitted to the x values (no forced zero).
  const xScale = xs ? linearScale(xs.slice(0, total).filter(isValue), span, Math.max(2, Math.min(8, Math.round((span[1] - span[0]) / 80))), { zero: false }) : null
  const xAt = (index: number) => {
    if (!xScale) return even(index)
    const value = xs?.[index]
    return isValue(value) ? xScale(value) : Number.NaN
  }
  const zero = scale(0)
  const showAxis = ticks ? ticks.length > 0 : total > 0
  const axisBottom = top + height + (showAxis ? labelBand : 0)
  const svgHeight = axisBottom + (xLabel ? axisTitleBand : 0)

  // Where visible series `v` is drawn at a category: its value, or the top of its stack.
  const pointAt = (v: number, index: number): Point | null => {
    const value = rows[visible[v]]?.values[index]
    const px = xAt(index)
    if (!isValue(value) || !Number.isFinite(px)) return null
    if (stacks) { const [low, high] = stacks[v][index]; return { index, x: px, y: scale(high), base: scale(low), top: high } }
    return { index, x: px, y: scale(value), base: zero, top: value }
  }
  const runs = visible.map((_, v) => runsOf(total, index => pointAt(v, index)))
  // One series wears the accent; several take their categorical slots, by
  // their place in `series`, so hiding one recolours none.
  const colorOf = (entry: ChartSeries, on: number) => single ? 'var(--sl-accent)' : seriesColor(entry, on)
  const mark = (entry: ChartSeries, on: number) => ({ '--sl-chart-mark': colorOf(entry, on) }) as CSSProperties

  const describe = ({ index, series: v }: ChartPoint) => {
    const entry = rows[visible[v] ?? visible[0]]
    const value = sayValue(entry?.values[index] ?? null, format, unit, messages)
    // With x: "[category, ][series, ]Step 250, Loss 0.42".
    if (xs) return [named ? names[index] : null, single ? null : entry.label,
      messages.chartXY(xLabel ?? messages.chartXName, xText(index), yLabel ?? messages.chartYName, value)].filter(Boolean).join(', ')
    return single ? `${names[index]}, ${value}` : `${names[index]}, ${entry.label}: ${value}`
  }
  const walk = useChartWalk({ count: total, seriesCount: visible.length, active, defaultActive, onActiveChange, describe })
  const shown = walk.shown && total ? walk.shown : null
  // The keyboard cursor, as opposed to a hovered column (which picks no
  // series): it marks its series' row in the tooltip and rings its dot.
  const cursor = shown && walk.focused && shown.index === walk.point.index && shown.series === walk.point.series ? shown : null

  // The shown column's dots, the cursor's last so it sits on top.
  const shownDots = shown
    ? visible.flatMap((on, v) => { const point = pointAt(v, shown.index); return point ? [{ entry: rows[on], on, v, point }] : [] })
      .sort((a, b) => Number(a.v === cursor?.series) - Number(b.v === cursor?.series))
    : []
  const peak = Math.min(...shownDots.map(dot => dot.point.y))
  const tooltip = shown ? <ChartTooltip x={xAt(shown.index)} y={(Number.isFinite(peak) ? peak : zero) - inset - 4} width={width}
    title={names[shown.index]} keyShape={area ? 'rect' : 'line'}
    rows={single
      ? [{ key: 'value', value: sayValue(rows[0].values[shown.index] ?? null, format, undefined, messages) }]
      : visible.map((on, v) => ({ key: rows[on].id, label: rows[on].label, color: colorOf(rows[on], on), active: cursor?.series === v,
        value: sayValue(rows[on].values[shown.index] ?? null, format, undefined, messages) }))} /> : null

  // The crosshair's point: the shown series' at the shown category (the
  // cursor's, or on hover the line nearest the pointer).
  const focus = crosshair && shown ? pointAt(shown.series, shown.index) : null
  const readouts = crosshair && shown ? (() => {
    const xValue = xs ? xText(shown.index) : names[shown.index]
    const xWide = readoutWidth(xValue)
    const left = Math.min(Math.max(xAt(shown.index) - xWide / 2, 0), Math.max(0, width - xWide))
    const yValue = focus ? format(focus.top) : null
    return <>
      <ChartReadout axis="x" x={left} y={top + height + labelBand / 2}>{xValue}</ChartReadout>
      {focus && yValue !== null && <ChartReadout axis="y" x={Math.max(0, box.x0 - 3 - readoutWidth(yValue))} y={focus.y}>{yValue}</ChartReadout>}
    </>
  })() : null

  // A hover column per category, from the midpoint before it to the one after.
  const edge = (index: number) => index <= 0 ? box.x0 : index >= total ? box.x1 : (xAt(index - 1) + xAt(index)) / 2
  // With the crosshair, hovering picks the line nearest the pointer in the column.
  const hoverAt = (index: number) => (event: PointerEvent<SVGRectElement>) => {
    if (!crosshair || visible.length < 2) return walk.hover({ index, series: 0 })
    const bounds = event.currentTarget.ownerSVGElement?.getBoundingClientRect()
    const y = bounds ? event.clientY - bounds.top : 0
    let nearest = 0, distance = Number.POSITIVE_INFINITY
    visible.forEach((_, v) => {
      const point = pointAt(v, index)
      if (point && Math.abs(point.y - y) < distance) { nearest = v; distance = Math.abs(point.y - y) }
    })
    walk.hover({ index, series: nearest })
  }

  return <div ref={ref} className={cx('sl-chart', className)} data-kind={kind} data-variant={area && !single ? variant : undefined}
    data-showing={shown ? '' : undefined} {...rest}>
    {!single && <ChartLegend shape={area ? 'rect' : 'line'} hidden={off} onToggle={toggle}
      items={rows.map((entry, on) => ({ key: entry.id, label: entry.label, color: colorOf(entry, on) }))} />}
    <div className="sl-chart-frame">
      <ChartPlot ref={plotRef} label={label} summaryId={`${id}-summary`} {...walk.plotProps} onPointerLeave={() => walk.hover(null)}>
        <ChartSvg width={width} height={svgHeight}>
          {yLabel && <ChartAxisTitle axis="y" box={box} y={axisTitleBand - 5}>{yLabel}</ChartAxisTitle>}
          {yAxis && <ChartGrid scale={scale} box={box} />}
          {/* Every fill under every line, so no area tints another series' line. */}
          {area && visible.map((on, v) => runs[v].length > 0 &&
            <path key={rows[on].id} className="sl-chart-area" d={runs[v].map(areaPath).join('')} style={mark(rows[on], on)} />)}
          {shown && <line className="sl-chart-crosshair" x1={Math.round(xAt(shown.index)) + 0.5} x2={Math.round(xAt(shown.index)) + 0.5} y1={top} y2={top + height} />}
          {focus && <line className="sl-chart-crosshair" data-axis="y" x1={box.x0} x2={box.x1} y1={Math.round(focus.y) + 0.5} y2={Math.round(focus.y) + 0.5} />}
          {visible.map((on, v) => <g key={rows[on].id} className="sl-chart-series" data-series={on} style={mark(rows[on], on)}>
            {runs[v].length > 0 && <path className="sl-chart-line" d={runs[v].map(linePath).join('')} pathLength={1} />}
            {runs[v].flatMap((run, which) => run
              // A dot on every point with markers; else on the last point, and on any point a gap leaves alone.
              .filter((_, step) => markers || run.length === 1 || (which === runs[v].length - 1 && step === run.length - 1))
              .map(point => <circle key={point.index} className="sl-chart-dot" cx={point.x} cy={point.y} r={markerRadius} />))}
          </g>)}
          {shownDots.map(({ entry, on, v, point }) => <circle key={entry.id} className="sl-chart-dot" data-shown="" data-series={on}
            data-cursor={cursor?.series === v ? '' : undefined} cx={point.x} cy={point.y} r={shownRadius} style={mark(entry, on)} />)}
          {showAxis && (xScale && !ticks
            ? <ChartXTicks scale={xScale} height={axisBottom} width={width} format={formatX} />
            : <ChartAxis labels={names} positions={xAt} box={box} height={axisBottom} ticks={ticks} />)}
          {xLabel && <ChartAxisTitle axis="x" box={box} y={svgHeight - 4}>{xLabel}</ChartAxisTitle>}
          {names.map((_, index) => <rect key={index} className="sl-chart-hit" data-shown={shown?.index === index ? '' : undefined}
            x={edge(index)} y={top} width={Math.max(0, edge(index + 1) - edge(index))} height={height}
            onPointerMove={hoverAt(index)} />)}
        </ChartSvg>
      </ChartPlot>
      {tooltip}
      {readouts}
    </div>
    <ChartSummary id={`${id}-summary`}>{summarize({ ...normalized, series: visible.map(on => rows[on]) }, format, unit, messages)}</ChartSummary>
    <ChartTable label={label} data={normalized} format={format} unit={unit} visible={table}
      header={xs && !named ? xLabel ?? messages.chartXName : undefined}
      columns={xs && named ? [{ header: xLabel ?? messages.chartXName, cells: names.map((_, index) => xText(index)) }] : undefined} />
  </div>
})

// Lines through one series or several, drawn on the chart core. The plot is
// one tab stop: Left and Right walk the categories, Up and Down the series at
// one, Home and End jump to the ends, and each step is announced. Hovering a
// category's column shows every series' value there. A null value breaks the
// line. With `x` the points sit at numeric positions on a linear axis; with
// two or more series the legend's buttons show and hide them; `crosshair`
// adds a level hairline and readouts on the axes.
//
// The plot is physical, not logical: SVG never mirrors, so under dir="rtl"
// the first point still sits on the left, the arrow keys follow the drawing,
// and the axis labels keep their left-to-right order.
export const LineChart = forwardRef<HTMLDivElement, LineChartProps>(function LineChart(props, ref) {
  return <LineAreaChart ref={ref} {...props} kind="line" />
})
