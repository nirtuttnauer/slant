import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../../cx'
import { useSlant } from '../../internal'
import type { LinearScale } from './scale'
import { compactNumber, sayValue, type Normalized, type ValueFormat } from './series'

// The focusable plot: one tab stop named by the chart's label and described
// by its summary. The drawing inside is hidden from assistive technology;
// the walk (useChartWalk) speaks the data through the announcer instead.
export type ChartPlotProps = HTMLAttributes<HTMLDivElement> & { label: string; summaryId: string }
export const ChartPlot = forwardRef<HTMLDivElement, ChartPlotProps>(function ChartPlot({ label, summaryId, className, children, ...rest }, ref) {
  const { messages } = useSlant()
  return <div ref={ref} className={cx('sl-chart-plot', className)} role="group" aria-roledescription={messages.chart}
    aria-label={label} aria-describedby={summaryId} {...rest}>
    {children}
  </div>
})

// The SVG the marks are drawn in, at the plot's measured size. It is physical
// (direction: ltr in charts.css), so text anchors and positions never mirror.
export function ChartSvg({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return <svg className="sl-chart-svg" width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    {children}
  </svg>
}

// The rectangle the marks fill, inside the SVG's margins.
export type PlotBox = { x0: number; x1: number; top: number; bottom: number }

// Room for the value axis: mono digits are about 6px wide at the axis's 10px.
// `format` is how the ticks are written (short numbers by default).
export const axisWidth = (scale: LinearScale, format: ValueFormat = compactNumber) => 8 + Math.max(...scale.ticks.map(tick => format(tick).length)) * 6
// Room under the plot for the category labels.
export const labelBand = 18
// Room for an axis title: a row under the x-axis's labels, or above the plot for the y-axis's.
export const axisTitleBand = 16

// Hairline gridlines at each value tick, with the tick labels at the left edge.
// With `x` (a numeric x-axis' scale), vertical gridlines at its ticks too,
// from the box's top to its bottom. `format` writes the value ticks.
export function ChartGrid({ scale, box, labels = true, x, format = compactNumber }: {
  scale: LinearScale; box: PlotBox; labels?: boolean; x?: LinearScale; format?: ValueFormat
}) {
  return <g className="sl-chart-grid">
    {x?.ticks.map(tick => {
      const at = Math.round(x(tick)) + 0.5
      return <line key={`x${tick}`} className="sl-chart-gridline" data-axis="x" data-zero={tick === 0 ? '' : undefined} x1={at} x2={at} y1={box.top} y2={box.bottom} />
    })}
    {scale.ticks.map(tick => {
      const y = Math.round(scale(tick)) + 0.5
      return <g key={tick}>
        <line className="sl-chart-gridline" data-zero={tick === 0 ? '' : undefined} x1={box.x0} x2={box.x1} y1={y} y2={y} />
        {labels && <text className="sl-chart-value-tick" x={box.x0 - 6} y={y} dy="0.32em" textAnchor="end">{format(tick)}</text>}
      </g>
    })}
  </g>
}

// Tick labels along the bottom of a numeric x-axis, at the scale's nice
// values (LineChart's `x`, ScatterChart). `height` is the bottom of the label
// row, as for ChartAxis. Labels thin out to every second or fifth when they
// would crowd, and one near an edge slides inside the drawing (`width` wide)
// rather than overflow it. The vertical gridlines are ChartGrid's `x`.
export function ChartXTicks({ scale, height, width, format = compactNumber }: {
  scale: LinearScale; height: number; width: number; format?: ValueFormat
}) {
  const y = height - 4
  const labels = scale.ticks.map(tick => format(tick))
  const room = Math.max(1, ...labels.map(text => text.length)) * 6 + 12
  const pitch = scale.ticks.length > 1 ? Math.abs(scale(scale.ticks[1]) - scale(scale.ticks[0])) : Number.POSITIVE_INFINITY
  const every = room <= pitch ? 1 : room <= pitch * 2 ? 2 : Math.ceil(room / pitch / 5) * 5
  return <g className="sl-chart-axis" data-axis="x">
    {scale.ticks.map((tick, index) => {
      if (index % every !== 0) return null
      const half = labels[index].length * 3
      const x = Math.min(Math.max(scale(tick), half), width - half)
      return <text key={tick} className="sl-chart-tick" x={x} y={y} textAnchor="middle">{labels[index]}</text>
    })}
  </g>
}

// An axis title, drawn level so it reads at a glance: the x title centred in
// its own row under the axis labels (`y` is its baseline, in the last
// axisTitleBand of the drawing), the y title at the drawing's top-left, over
// the value ticks, in a band of its own above the plot. Neither shares a row
// with tick labels, so they never overlap, however narrow the chart.
export function ChartAxisTitle({ axis, box, y, children }: { axis: 'x' | 'y'; box: PlotBox; y: number; children: string }) {
  return axis === 'x'
    ? <text className="sl-chart-axis-title" data-axis="x" x={(box.x0 + box.x1) / 2} y={y} textAnchor="middle">{children}</text>
    : <text className="sl-chart-axis-title" data-axis="y" x={0} y={y} textAnchor="start">{children}</text>
}

// About how wide a readout pill is: 10px mono digits, its padding and border.
export const readoutWidth = (text: string) => text.length * 6 + 10

// A crosshair's readout: a small pill on an axis in the tooltip's surface,
// with the value where the crosshair meets it. `x` is its left edge and `y`
// its vertical centre, in pixels inside the frame. Visual only, like the
// tooltip: the announcer already reads the same values.
export const ChartReadout = ({ axis, x, y, children }: { axis: 'x' | 'y'; x: number; y: number; children: string }) =>
  <span className="sl-chart-readout" data-axis={axis} aria-hidden="true" style={{ left: x, top: y }}>{children}</span>

// Category labels along the bottom. `positions` are the categories' x; labels
// thin out to what fits, always keeping the first and the last, which anchor
// to the plot's edges so they never overflow it. With `ticks`, those strings
// are spread evenly from edge to edge instead.
export function ChartAxis({ labels, positions, box, height, ticks }: {
  labels: readonly string[]; positions: (index: number) => number; box: PlotBox; height: number; ticks?: readonly string[]
}) {
  const y = height - 4
  const spread = ticks ?? labels
  const at = ticks
    ? (index: number) => (ticks.length > 1 ? box.x0 + ((box.x1 - box.x0) * index) / (ticks.length - 1) : (box.x0 + box.x1) / 2)
    : positions
  const longest = Math.max(1, ...spread.map(label => label.length))
  const fits = Math.max(2, Math.floor((box.x1 - box.x0) / (longest * 6 + 14)))
  const every = ticks ? 1 : Math.max(1, Math.ceil(spread.length / fits))
  return <g className="sl-chart-axis">
    {spread.map((label, index) => {
      const last = index === spread.length - 1
      if (index % every !== 0 && !last) return null
      // Drop a thinned label that would crowd the last one.
      if (!last && index > 0 && (spread.length - 1 - index) < every / 2) return null
      const anchor = spread.length > 1 && index === 0 ? 'start' : spread.length > 1 && last ? 'end' : 'middle'
      const x = ticks ? at(index) : anchor === 'start' ? Math.min(at(index), box.x0) : anchor === 'end' ? Math.max(at(index), box.x1) : at(index)
      return <text key={index} className="sl-chart-tick" x={x} y={y} textAnchor={anchor}>{label}</text>
    })}
  </g>
}

export type TooltipRow = { key: string; label?: string; value: string; color?: string; active?: boolean }

// The tooltip over the plot: the category (or slice, or day) first, then one
// row per series with the value leading. Visual only: the announcer speaks
// the same values. `x` and `y` are pixels inside the frame; near a side it
// aligns to that side instead of centring, and too near the top to fit above
// the point (where it would cover the legend) it hangs below it. `edge` is
// how near a side counts as near: about half the tooltip's width, so a chart
// with long names (ScatterChart) passes more than the default 56.
export function ChartTooltip({ x, y, width, title, rows, keyShape = 'line', edge = 56 }: {
  x: number; y: number; width: number; title: string; rows: TooltipRow[]; keyShape?: 'line' | 'rect'; edge?: number
}) {
  const align = x < edge ? 'start' : x > width - edge ? 'end' : 'center'
  const tall = rows.length === 1 && !rows[0].label ? 26 : 24 + rows.length * 17
  const side = y < tall ? 'below' : undefined
  return <div className="sl-chart-tooltip" aria-hidden="true" data-align={align} data-side={side} style={{ left: x, top: y }}>
    <span className="sl-chart-tooltip-label">{title}</span>
    {rows.length === 1 && !rows[0].label
      ? <span className="sl-chart-tooltip-value">{rows[0].value}</span>
      : <span className="sl-chart-tooltip-rows">
        {rows.map(row => <span key={row.key} className="sl-chart-tooltip-row" data-active={row.active ? '' : undefined}>
          {row.color && <span className="sl-chart-key" data-shape={keyShape} style={{ '--sl-chart-key': row.color } as CSSProperties} />}
          <span className="sl-chart-tooltip-value">{row.value}</span>
          {row.label && <span className="sl-chart-tooltip-series">{row.label}</span>}
        </span>)}
      </span>}
  </div>
}

export type LegendItem = { key: string; label: string; color: string }

// The series names with their colour keys, shown for two or more series, so
// identity never rests on colour alone. Keys mirror the mark: a line for
// lines, a block for bars, areas, slices and points.
//
// With `onToggle`, each name is a toggle button that shows and hides its
// series, in a group named by messages.chartToggleSeries around the list:
// pressed while the series shows, its key hollow while hidden. The last
// series still showing can't be hidden (aria-disabled). `hidden` holds the
// keys hidden now.
export function ChartLegend({ items, shape, hidden, onToggle }: {
  items: LegendItem[]; shape: 'line' | 'rect'; hidden?: ReadonlySet<string> | readonly string[]; onToggle?: (key: string) => void
}) {
  const { messages } = useSlant()
  if (!onToggle) return <ul className="sl-chart-legend">
    {items.map(item => <li key={item.key} className="sl-chart-legend-item">
      <span className="sl-chart-key" data-shape={shape} style={{ '--sl-chart-key': item.color } as CSSProperties} aria-hidden="true" />
      {item.label}
    </li>)}
  </ul>
  const off = new Set(hidden)
  const showing = items.filter(item => !off.has(item.key)).length
  return <div className="sl-chart-legend-group" role="group" aria-label={messages.chartToggleSeries}>
    <ul className="sl-chart-legend">
      {items.map(item => {
        const on = !off.has(item.key)
        const last = on && showing <= 1
        return <li key={item.key} className="sl-chart-legend-item">
          <button type="button" className="sl-chart-legend-toggle" aria-pressed={on} aria-disabled={last || undefined}
            onClick={() => { if (!last) onToggle(item.key) }}>
            <span className="sl-chart-key" data-shape={shape} data-hollow={on ? undefined : ''} style={{ '--sl-chart-key': item.color } as CSSProperties} aria-hidden="true" />
            {item.label}
          </button>
        </li>
      })}
    </ul>
  </div>
}

// The chart's data as a table: hidden for screen readers to browse by
// default, shown under the chart with `visible` (a chart's `table` prop).
// Hidden, it sits in an sl-sr box rather than carrying sl-sr itself: a table
// is never narrower than its content, so a 1px table would still stretch the
// page sideways on a phone.
export function ChartTable({ visible, ...props }: {
  label: string; data: Normalized; format: ValueFormat; unit?: string; visible?: boolean; header?: string; columns?: readonly TableColumn[]
}) {
  return visible ? <DataTable {...props} /> : <div className="sl-sr"><DataTable {...props} /></div>
}

// A column of ready-written cells after the category's, one per category:
// LineChart's x values beside named categories.
export type TableColumn = { header: string; cells: readonly string[] }

function DataTable({ label, data, format, unit, header, columns = [] }: {
  label: string; data: Normalized; format: ValueFormat; unit?: string; header?: string; columns?: readonly TableColumn[]
}) {
  const { messages } = useSlant()
  return <table className="sl-chart-table">
    <caption className="sl-chart-table-caption">{messages.chartTable(label)}</caption>
    <thead>
      <tr>
        <th className="sl-chart-table-head" scope="col">{header ?? messages.chartCategory}</th>
        {columns.map(column => <th key={`column-${column.header}`} className="sl-chart-table-head" scope="col">{column.header}</th>)}
        {data.series.map(entry => <th key={entry.id} className="sl-chart-table-head" scope="col">{entry.label}</th>)}
      </tr>
    </thead>
    <tbody>
      {data.categories.map((category, index) => <tr key={index}>
        <th className="sl-chart-table-head" scope="row">{category}</th>
        {columns.map(column => <td key={`column-${column.header}`} className="sl-chart-table-cell">{column.cells[index] ?? messages.chartNoValue}</td>)}
        {data.series.map(entry => <td key={entry.id} className="sl-chart-table-cell">{sayValue(entry.values[index] ?? null, format, unit, messages)}</td>)}
      </tr>)}
    </tbody>
  </table>
}

// The summary the plot's aria-describedby points at; screen-reader only.
export const ChartSummary = ({ id, children }: { id: string; children: string }) =>
  <p id={id} className="sl-sr">{children}</p>
