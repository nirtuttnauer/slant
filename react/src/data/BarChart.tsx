import { forwardRef, useId, type CSSProperties, type HTMLAttributes, type PointerEvent } from 'react'
import {
  axisWidth, bandScale, ChartAxis, ChartGrid, ChartLegend, ChartPlot, ChartSummary, ChartSvg, ChartTable, ChartTooltip,
  compactNumber, labelBand, linearScale, normalizeSeries, sayValue, seriesColor, stack, summarize, useChartWalk, useChartWidth,
  type ChartSeries, type Normalized, type PlotBox,
} from '../charts/core'
import { cx } from '../cx'
import { safeId, useSlant } from '../internal'

export type BarChartDatum = {
  /** The bar's name, read first in the tooltip and announcements. */
  label: string
  /** The bar's value; bars scale to the largest. A negative value grows the other way from zero. */
  value: number
  /** The low end of the value's interval (a confidence interval, the worst of several runs), drawn as a whisker to `high`. Alone, the whisker runs from it to the value. */
  low?: number
  /** The high end of the value's interval, drawn as a whisker from `low`. Alone, the whisker runs from the value to it. */
  high?: number
}

export type BarChartProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** One series: a bar per entry, in order from the left (from the top when horizontal). */
  data?: BarChartDatum[]
  /** Several series: the category names along the bottom (down the start when horizontal), one per group or stack. */
  categories?: string[]
  /** Several series, each `{ id, label, values }` with one value per category, and optionally `intervals` for whiskers. Takes over from `data`. */
  series?: ChartSeries[]
  /** With several series: bars side by side in each category, or stacked into one. A stack piles positive values only; a negative one adds nothing. */
  variant?: 'grouped' | 'stacked'
  /**
   * `vertical` bars rise from the bottom; `horizontal` bars grow rightward from the value axis's zero, one row per
   * category with its name at the start, and Up and Down walk the categories.
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal'
  /** The chart's accessible name. */
  label: string
  /** Read after each value, e.g. "sessions". */
  unit?: string
  /**
   * The height of the bars' area in pixels; the axis labels add their own row. The width follows the container.
   * Horizontal, it defaults to 28px per category instead.
   * @default 110
   */
  height?: number
  /** Formats each value in the tooltip, the table and announcements. */
  format?: (value: number) => string
  /** Labels spread evenly along the category axis, first to last, in place of the category names (down the rows when horizontal). Pass `[]` for none. */
  ticks?: string[]
  /** Draws the value axis: round ticks with hairline gridlines, at the left (vertical) or along the bottom (horizontal). */
  yAxis?: boolean
  /** Writes each bar's formatted value at its end (horizontal) or above it (vertical), where it fits. Stacked, each stack's total. */
  valueLabels?: boolean
  /** Shows the data table under the chart. It is always there for screen readers. */
  table?: boolean
  /** The category the keyboard cursor sits on, for a controlled chart. */
  active?: number
  /** The category the keyboard cursor starts on. */
  defaultActive?: number
  /** Called with the category index when the keyboard moves the cursor. */
  onActiveChange?: (index: number) => void
}

const gap = 6, innerGap = 2, maxBar = 24, radius = 4
// A horizontal chart's row per category, and the mono digits' width at 10px (as axisWidth counts them).
const rowHeight = 28, charWidth = 6

type Direction = 'up' | 'down' | 'right' | 'left'
// A bar's box, the way it grows from zero, and whether its data end is rounded.
type Bar = { x: number; y: number; w: number; h: number; direction: Direction; rounded: boolean }

// A bar in the box (x, y, width, height) whose data end is rounded and whose
// base, on the zero line, is square. `direction` is the way it grows.
function barPath(x: number, y: number, width: number, height: number, direction: Direction, rounded: boolean) {
  if (width <= 0 || height <= 0) return ''
  const along = direction === 'up' || direction === 'down' ? height : width
  const across = direction === 'up' || direction === 'down' ? width : height
  const r = rounded ? Math.min(radius, across / 2, along) : 0
  const x1 = x + width, y1 = y + height
  switch (direction) {
    case 'up': return `M${x},${y1}V${y + r}Q${x},${y} ${x + r},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${y1}Z`
    case 'down': return `M${x},${y}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x1 - r}Q${x1},${y1} ${x1},${y1 - r}V${y}Z`
    case 'right': return `M${x},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${y1 - r}Q${x1},${y1} ${x1 - r},${y1}H${x}Z`
    case 'left': return `M${x1},${y}H${x + r}Q${x},${y} ${x},${y + r}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x1}Z`
  }
}

// One datum's whisker as an interval: both ends, or one end and the value.
const intervalOf = (datum: BarChartDatum): readonly [number, number] | null =>
  datum.low === undefined && datum.high === undefined ? null : [datum.low ?? datum.value, datum.high ?? datum.value]

// A label cut to `chars` characters, with an ellipsis when it was longer.
function truncate(text: string, chars: number) {
  const points = Array.from(text)
  return points.length > chars ? `${points.slice(0, Math.max(1, chars - 1)).join('')}…` : text
}

// Bars that grow in, for one series or several, grouped or stacked, upright or
// lying down, drawn on the chart core. The plot is one tab stop: Left and Right
// walk the categories (Up and Down when horizontal), the other pair the series
// within one, Home and End jump to the ends, and each step is announced.
// Hovering a category shows its tooltip.
//
// The plot is physical, not logical: SVG never mirrors, so under dir="rtl"
// the first bar still sits on the left (a horizontal chart's names stay at the
// left and its bars grow rightward), the arrow keys follow the drawing, and
// the axis labels keep their left-to-right order.
export const BarChart = forwardRef<HTMLDivElement, BarChartProps>(function BarChart({
  data, categories, series, variant = 'grouped', orientation = 'vertical', label, unit, height, format = value => String(value), ticks,
  yAxis = false, valueLabels = false, table = false, active, defaultActive = 0, onActiveChange, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const [plotRef, width] = useChartWidth<HTMLDivElement>()
  const given = normalizeSeries({ data, categories, series }, unit ?? label)
  // One series from `data` carries its whiskers as intervals, as several series do.
  const normalized: Normalized = series?.length || !data?.some(datum => datum.low !== undefined || datum.high !== undefined) ? given
    : { ...given, series: [{ ...given.series[0], intervals: data.map(intervalOf) }] }
  const { categories: names, series: rows, single } = normalized
  const horizontal = orientation === 'horizontal'
  const stacked = variant === 'stacked' && !single
  const count = names.length
  const plotHeight = height ?? (horizontal ? rowHeight * Math.max(count, 1) : 110)

  // A value's interval, low to high, or null when it has none (or no value to hang on).
  const intervalAt = (on: number, index: number): readonly [number, number] | null => {
    const value = rows[on]?.values[index]
    const pair = rows[on]?.intervals?.[index]
    if (value === null || value === undefined || !Number.isFinite(value) || !pair) return null
    const [a, b] = pair
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null
    return a <= b ? [a, b] : [b, a]
  }
  const hasIntervals = rows.some((entry, on) => entry.values.some((_, index) => intervalAt(on, index) !== null))

  const stacks = stacked ? stack(rows.map(entry => entry.values), count) : null
  // The scale spans every value, and every whisker's ends (stacks draw none).
  const values = stacks
    ? stacks.flatMap(entry => entry.map(([, top]) => top))
    : rows.flatMap((entry, on) => entry.values.flatMap((value, index) => [value ?? 0, ...(intervalAt(on, index) ?? [])]))
  const negativeBars = !stacks && rows.some(entry => entry.values.some(value => value !== null && value < 0))
  const drawn = (value: number | null | undefined): value is number => value !== null && value !== undefined && Number.isFinite(value)

  // The value written at a bar's end, and its width in mono digits.
  const labelled = valueLabels
    ? stacks ? stacks[stacks.length - 1]?.map(([, top]) => format(top)) ?? [] : rows.flatMap(entry => entry.values.filter(drawn).map(format))
    : []
  const labelRoom = valueLabels ? Math.max(0, ...labelled.map(text => text.length)) * charWidth + 6 : 0

  // Vertical: the categories along x, the values up y. Horizontal: the categories
  // down y, each name at the left of its row, the values along x from the names' edge.
  const domain = linearScale(values, [0, 1])
  const halfTick = (tick: number | undefined) => tick === undefined ? 0 : Math.ceil((compactNumber(tick).length * charWidth) / 2)
  const rowLabels = ticks ?? names
  const showLabels = ticks ? ticks.length > 0 : count > 0
  const nameWidth = horizontal && showLabels ? Math.min(Math.round(width * 0.4), Math.max(0, ...rowLabels.map(text => Array.from(text).length)) * charWidth + 10) : 0
  const top = horizontal ? 0 : valueLabels ? 18 : 6
  const valueBottom = horizontal ? plotHeight : plotHeight - (valueLabels && negativeBars ? 14 : 0)
  const xStart = horizontal ? Math.max(nameWidth + (negativeBars ? labelRoom : 0), yAxis ? halfTick(domain.ticks[0]) : 0) : 0
  const xEnd = horizontal ? width - Math.max(labelRoom, yAxis ? halfTick(domain.ticks[domain.ticks.length - 1]) : 0, 4) : width
  const scale = horizontal ? linearScale(values, [xStart, Math.max(xStart + 1, xEnd)]) : linearScale(values, [valueBottom, top])
  const box: PlotBox = horizontal
    ? { x0: xStart, x1: xEnd, top: 0, bottom: plotHeight }
    : { x0: yAxis ? axisWidth(scale) : 0, x1: width, top, bottom: plotHeight }
  const band = horizontal ? bandScale(count, [0, plotHeight], gap) : bandScale(count, [box.x0, box.x1], gap)
  const showAxis = horizontal ? false : ticks ? ticks.length > 0 : count > 0
  const svgHeight = plotHeight + ((horizontal ? yAxis : showAxis) ? labelBand : 0)
  // Grouped bars share their band, each capped at 24px with a 2px gap between.
  const perGroup = stacked ? 1 : rows.length
  const barSize = Math.max(1, Math.min(maxBar, (band.width - innerGap * (perGroup - 1)) / perGroup))
  const groupSize = barSize * perGroup + innerGap * (perGroup - 1)
  const slotAt = (index: number, slot: number) => band.center(index) - groupSize / 2 + slot * (barSize + innerGap)
  const zero = scale(0)

  // "0.82 points, 0.78 to 0.86": the value, then its interval when it has one.
  const sayAt = (on: number, index: number, withUnit: boolean) => {
    const said = sayValue(rows[on]?.values[index] ?? null, format, withUnit ? unit : undefined, messages)
    const interval = intervalAt(on, index)
    return interval ? `${said}, ${messages.chartInterval(format(interval[0]), format(interval[1]))}` : said
  }
  const describe = ({ index, series: on }: { index: number; series: number }) =>
    single ? `${names[index]}, ${sayAt(on, index, true)}` : `${names[index]}, ${rows[on].label}: ${sayAt(on, index, true)}`
  const walk = useChartWalk({
    count, seriesCount: rows.length, active, defaultActive, onActiveChange, describe, positionKeys: horizontal ? 'vertical' : 'horizontal',
  })
  const shown = walk.shown

  // Hovering a category's band (its bars and the air around them) shows it;
  // over a bar, that bar's series is the one highlighted.
  const onHover = (index: number) => (event: PointerEvent<SVGGElement>) => {
    const on = Number((event.target as Element).getAttribute('data-series') ?? 0)
    walk.hover({ index, series: Number.isFinite(on) ? on : 0 })
  }

  // The farthest a category reaches from zero, its whiskers included: where its tooltip points.
  const reach = (index: number, sign: 1 | -1) => stacks
    ? (sign > 0 ? stacks[stacks.length - 1]?.[index]?.[1] ?? 0 : 0)
    : rows.reduce((far, entry, on) => {
      const value = entry.values[index]
      if (!drawn(value)) return far
      const interval = intervalAt(on, index)
      const end = sign > 0 ? Math.max(value, interval?.[1] ?? value) : Math.min(value, interval?.[0] ?? value)
      return sign > 0 ? Math.max(far, end) : Math.min(far, end)
    }, 0)
  // Horizontal, the tooltip points at the row's far end from above the row;
  // near the top, where the tooltip hangs 14px below its point instead, it
  // points from just under the row so it doesn't cover the bar. (Its height
  // is estimated as ChartTooltip does.)
  const tooltipTall = single ? 26 : 24 + rows.length * 17
  const tooltipAt = (index: number) => {
    if (!horizontal) return { x: band.center(index), y: scale(reach(index, 1)) - 6 }
    const high = reach(index, 1), low = reach(index, -1)
    const under = band.start(index) + band.width - 12
    return { x: scale(high > 0 || low === 0 ? high : low), y: under < tooltipTall ? under : band.start(index) - 2 }
  }
  const tooltip = shown && count ? <ChartTooltip {...tooltipAt(shown.index)} width={width}
    title={names[shown.index]} keyShape="rect"
    rows={single
      ? [{ key: 'value', value: sayAt(0, shown.index, false) }]
      : rows.map((entry, on) => ({ key: entry.id, label: entry.label, color: seriesColor(entry, on), active: on === shown.series,
        value: sayAt(on, shown.index, false) }))} /> : null

  // A bar's box and the way it grows, or null when it draws nothing.
  const barAt = (on: number, index: number, value: number): Bar | null => {
    const slot = stacks ? 0 : on
    const across = slotAt(index, slot)
    if (stacks) {
      const [bottom, top] = stacks[on][index]
      if (top === bottom) return null
      // A 2px surface gap separates each segment from the one below.
      const lift = bottom > 0 ? innerGap : 0
      const rounded = stacks.slice(on + 1).every(above => above[index][1] === above[index][0])
      if (horizontal) {
        const x = scale(bottom) + lift
        return { x, y: across, w: scale(top) - x, h: barSize, direction: 'right', rounded }
      }
      const y = scale(top)
      return { x: across, y, w: barSize, h: scale(bottom) - y - lift, direction: 'up', rounded }
    }
    if (value === 0) return { x: across, y: zero, w: 0, h: 0, direction: horizontal ? 'right' : 'up', rounded: true }
    if (horizontal) {
      const length = Math.max(3, Math.abs(scale(value) - zero))
      return value > 0
        ? { x: zero, y: across, w: length, h: barSize, direction: 'right', rounded: true }
        : { x: zero - length, y: across, w: length, h: barSize, direction: 'left', rounded: true }
    }
    const length = Math.max(3, Math.abs(zero - scale(value)))
    return value > 0
      ? { x: across, y: zero - length, w: barSize, h: length, direction: 'up', rounded: true }
      : { x: across, y: zero, w: barSize, h: length, direction: 'down', rounded: true }
  }

  // A hairline from low to high across the bar's centre, with caps at both ends.
  const whiskerAt = (bar: Bar, [low, high]: readonly [number, number]) => {
    const cap = Math.max(2, Math.min(5, barSize / 3))
    if (horizontal) {
      const y = Math.round(bar.y + bar.h / 2) + 0.5, x0 = scale(low), x1 = scale(high)
      return `M${x0},${y}H${x1}M${x0},${y - cap}V${y + cap}M${x1},${y - cap}V${y + cap}`
    }
    const x = Math.round(bar.x + bar.w / 2) + 0.5, y0 = scale(low), y1 = scale(high)
    return `M${x},${y1}V${y0}M${x - cap},${y1}H${x + cap}M${x - cap},${y0}H${x + cap}`
  }

  // The formatted value past the bar's end (and its whisker's), where it fits
  // without crossing a neighbour, the names or the plot's edge.
  const labelSlot = perGroup === 1 ? band.width + gap : barSize + innerGap
  const valueLabelAt = (key: string, bar: Bar, value: number, interval: readonly [number, number] | null) => {
    const text = format(value)
    const size = Array.from(text).length * charWidth
    const negative = bar.direction === 'down' || bar.direction === 'left'
    let x: number, y: number, anchor: 'start' | 'middle' | 'end', fits: boolean
    if (horizontal) {
      y = bar.y + bar.h / 2
      x = negative ? Math.min(bar.x, interval ? scale(interval[0]) : bar.x) - 4 : Math.max(bar.x + bar.w, interval ? scale(interval[1]) : 0) + 4
      anchor = negative ? 'end' : 'start'
      fits = negative ? x - size >= nameWidth : x + size <= width
    } else {
      x = bar.x + bar.w / 2
      y = negative ? Math.max(bar.y + bar.h, interval ? scale(interval[0]) : 0) + 11 : Math.min(bar.y, interval ? scale(interval[1]) : bar.y) - 4
      anchor = 'middle'
      fits = size <= labelSlot && (negative ? y <= plotHeight : y >= 9)
    }
    return fits ? <text key={key} className="sl-chart-value-label" x={x} y={y} dy={horizontal ? '0.32em' : undefined} textAnchor={anchor}>{text}</text> : null
  }
  // A stack's total, written past its top.
  const stackLabel = (index: number) => {
    const total = stacks?.[stacks.length - 1]?.[index]?.[1] ?? 0
    if (!(total > 0)) return null
    const bar: Bar = horizontal
      ? { x: zero, y: slotAt(index, 0), w: scale(total) - zero, h: barSize, direction: 'right', rounded: true }
      : { x: slotAt(index, 0), y: scale(total), w: barSize, h: zero - scale(total), direction: 'up', rounded: true }
    return valueLabelAt('total', bar, total, null)
  }

  // A horizontal chart's names: one per row, or `ticks` spread from the first row to the last.
  const rowLabelY = (at: number) => ticks
    ? (ticks.length > 1 && count > 1 ? band.center(0) + ((band.center(count - 1) - band.center(0)) * at) / (ticks.length - 1) : plotHeight / 2)
    : band.center(at)
  const nameChars = Math.max(1, Math.floor((nameWidth - 10) / charWidth))

  return <div ref={ref} className={cx('sl-chart', className)} data-kind="bar" data-variant={single ? undefined : variant}
    data-orientation={horizontal ? 'horizontal' : undefined} data-showing={shown ? '' : undefined} {...rest}>
    {!single && <ChartLegend shape="rect" items={rows.map((entry, on) => ({ key: entry.id, label: entry.label, color: seriesColor(entry, on) }))} />}
    <div className="sl-chart-frame">
      <ChartPlot ref={plotRef} label={label} summaryId={`${id}-summary`} {...walk.plotProps} onPointerLeave={() => walk.hover(null)}>
        <ChartSvg width={width} height={svgHeight}>
          {yAxis && !horizontal && <ChartGrid scale={scale} box={box} />}
          {yAxis && horizontal && <g className="sl-chart-grid">
            {scale.ticks.map(tick => {
              const x = Math.round(scale(tick)) + 0.5
              return <g key={tick}>
                <line className="sl-chart-gridline" data-zero={tick === 0 ? '' : undefined} x1={x} x2={x} y1={0} y2={plotHeight} />
                <text className="sl-chart-value-tick" x={x} y={svgHeight - 4} textAnchor="middle">{compactNumber(tick)}</text>
              </g>
            })}
          </g>}
          {/* Below zero, the zero line carries the bars both ways, so it is drawn stronger than the grid. */}
          {scale.domain[0] < 0 && (horizontal
            ? <line className="sl-chart-zero" x1={Math.round(zero) + 0.5} x2={Math.round(zero) + 0.5} y1={0} y2={plotHeight} />
            : <line className="sl-chart-zero" x1={box.x0} x2={box.x1} y1={Math.round(zero) + 0.5} y2={Math.round(zero) + 0.5} />)}
          {names.map((_, index) => <g key={index} className="sl-chart-group" data-shown={shown?.index === index ? '' : undefined}
            onPointerMove={onHover(index)}>
            {horizontal
              ? <rect className="sl-chart-hit" x={0} y={band.start(index) - gap / 2} width={width} height={band.width + gap} />
              : <rect className="sl-chart-hit" x={band.start(index) - gap / 2} y={0} width={band.width + gap} height={plotHeight} />}
            {rows.map((entry, on) => {
              const value = entry.values[index]
              if (!drawn(value)) return null
              const bar = barAt(on, index, value)
              if (!bar) return null
              return <path key={entry.id} className="sl-chart-bar" d={barPath(bar.x, bar.y, bar.w, bar.h, bar.direction, bar.rounded)}
                data-series={on} data-negative={bar.direction === 'down' || bar.direction === 'left' ? '' : undefined}
                data-cursor={shown?.index === index && shown.series === on && walk.focused ? '' : undefined}
                style={{ animationDelay: `${index * 40}ms`, ...(single ? null : { '--sl-chart-mark': seriesColor(entry, on) }) } as CSSProperties} />
            })}
            {!stacks && rows.map((entry, on) => {
              const value = entry.values[index]
              const interval = intervalAt(on, index)
              const bar = drawn(value) && interval ? barAt(on, index, value) : null
              return bar && interval ? <path key={entry.id} className="sl-chart-whisker" data-series={on} d={whiskerAt(bar, interval)} /> : null
            })}
            {valueLabels && (stacks ? stackLabel(index) : rows.map((entry, on) => {
              const value = entry.values[index]
              const bar = drawn(value) && value !== 0 ? barAt(on, index, value) : null
              return bar && drawn(value) ? valueLabelAt(entry.id, bar, value, intervalAt(on, index)) : null
            }))}
          </g>)}
          {horizontal && showLabels && <g className="sl-chart-axis">
            {rowLabels.map((text, at) => <text key={at} className="sl-chart-tick sl-chart-row-label" x={0} y={rowLabelY(at)} dy="0.32em" textAnchor="start">
              {truncate(text, nameChars)}
            </text>)}
          </g>}
          {showAxis && <ChartAxis labels={names} positions={band.center} box={box} height={svgHeight} ticks={ticks} />}
        </ChartSvg>
      </ChartPlot>
      {tooltip}
    </div>
    <ChartSummary id={`${id}-summary`}>{summarize(normalized, format, unit, messages)}</ChartSummary>
    {hasIntervals
      ? <IntervalTable label={label} names={names} rows={rows} cell={(on, index) => sayAt(on, index, true)} visible={table} />
      : <ChartTable label={label} data={normalized} format={format} unit={unit} visible={table} />}
  </div>
})

// The core's data table, with each value's interval read after it. Hidden,
// it sits in an sl-sr box, as ChartTable's does.
function IntervalTable({ label, names, rows, cell, visible }: {
  label: string; names: readonly string[]; rows: readonly ChartSeries[]; cell: (on: number, index: number) => string; visible: boolean
}) {
  const { messages } = useSlant()
  const body = <table className="sl-chart-table">
    <caption className="sl-chart-table-caption">{messages.chartTable(label)}</caption>
    <thead>
      <tr>
        <th className="sl-chart-table-head" scope="col">{messages.chartCategory}</th>
        {rows.map(entry => <th key={entry.id} className="sl-chart-table-head" scope="col">{entry.label}</th>)}
      </tr>
    </thead>
    <tbody>
      {names.map((name, index) => <tr key={index}>
        <th className="sl-chart-table-head" scope="row">{name}</th>
        {rows.map((entry, on) => <td key={entry.id} className="sl-chart-table-cell">{cell(on, index)}</td>)}
      </tr>)}
    </tbody>
  </table>
  return visible ? body : <div className="sl-sr">{body}</div>
}
