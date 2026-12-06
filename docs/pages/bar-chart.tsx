import { BarChart, Segmented, Stack, Text } from '@tutn/slant'
import { useState } from 'react'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const hours = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22']
const sessions = [64, 38, 22, 96, 284, 431, 512, 603, 548, 417, 356, 189]
const data = hours.map((hour, index) => ({ label: `${hour}:00`, value: sessions[index] }))

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const runs = [
  { id: 'passed', label: 'Passed', values: [42, 51, 38, 47, 33] },
  { id: 'flaky', label: 'Flaky', values: [6, 4, 9, 5, 7] },
  { id: 'failed', label: 'Failed', values: [3, 5, 2, 4, 6] },
]
const layouts = [{ value: 'grouped', label: 'Grouped' }, { value: 'stacked', label: 'Stacked' }] as const

// Accuracy with its 95% interval, lying down: names at the start, whiskers, values at the ends.
const models = [
  { label: 'Retriever + rerank', value: 0.82, low: 0.78, high: 0.86 },
  { label: 'Retriever only', value: 0.74, low: 0.69, high: 0.8 },
  { label: 'Long context', value: 0.69, low: 0.61, high: 0.76 },
  { label: 'Baseline', value: 0.58, low: 0.52, high: 0.64 },
]
const twoPlaces = (value: number) => value.toFixed(2)

function Demo() {
  const [variant, setVariant] = useState<'grouped' | 'stacked'>('grouped')
  return <Stack gap={14}>
    <Text muted><strong style={{ color: 'var(--sl-text)' }}>{sessions.reduce((sum, value) => sum + value, 0).toLocaleString('en')}</strong> sessions today</Text>
    <BarChart data={data} label="Agent sessions by hour" unit="sessions" ticks={['00:00', '06:00', '12:00', '18:00', '23:00']} defaultActive={7} />
    <Segmented options={layouts} value={variant} onValueChange={setVariant} label="Layout" size="sm" />
    <BarChart categories={days} series={runs} variant={variant} label="Test runs by day" unit="runs" yAxis height={140} />
    <BarChart data={models} orientation="horizontal" label="Answer accuracy by setup" format={twoPlaces} valueLabels yAxis />
    <Text variant="hint">Tab to a chart, then use the arrow keys: on the upright charts Left and Right move between categories and Up and Down between series; on the horizontal one Up and Down move between rows. Each step is announced.</Text>
  </Stack>
}

// Bar chart: one series, or several grouped or stacked, upright or lying down, on the chart core.
const page: DocPage = {
  Demo,
  piece: pieceById('bar-chart'),
  usage: `import { BarChart } from '@tutn/slant'

// One series: a bar per entry.
const data = [{ label: '00:00', value: 64 }, { label: '02:00', value: 38 }, /* … */]
<BarChart data={data} label="Agent sessions by hour" unit="sessions"
  ticks={['00:00', '06:00', '12:00', '18:00', '23:00']} defaultActive={7} />

// Several series: grouped side by side, or stacked, with a value axis.
const series = [
  { id: 'passed', label: 'Passed', values: [42, 51, 38, 47, 33] },
  { id: 'failed', label: 'Failed', values: [3, 5, 2, 4, 6] },
]
<BarChart categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} series={series}
  variant="stacked" label="Test runs by day" unit="runs" yAxis />

// Horizontal: a 28px row per category, its name at the start, the value axis
// along the bottom, and each value at its bar's end. Up and Down walk the rows.
<BarChart data={models} orientation="horizontal" label="Accuracy by setup" yAxis valueLabels />

// Whiskers: an interval per value, from low to high ("0.82, 0.78 to 0.86").
<BarChart label="Accuracy by model" format={value => value.toFixed(2)} data={[
  { label: 'Model A', value: 0.82, low: 0.78, high: 0.86 },
  { label: 'Model B', value: 0.74, low: 0.69, high: 0.8 },
]} />
// With several series, the intervals ride on each series.
<BarChart categories={days} series={[{ id: 'p50', label: 'p50', values: p50, intervals: [[104, 151], null, …] }, …]} />

// Negative values grow the other way from a stronger zero line.
<BarChart data={[{ label: 'Mon', value: 12 }, { label: 'Tue', value: -8 }]} label="Change in runs" yAxis />

// Values formatted for the tooltip, the table and announcements; the data table shown.
<BarChart data={data} label="Revenue by month" format={value => \`$\${value}k\`} table />

// Uncontrolled, the cursor starts at defaultActive; pass active and
// onActiveChange to drive it from outside.
<BarChart data={data} label="Agent sessions by hour" active={hour} onActiveChange={setHour} />`,
  components: ['BarChart'],
  props: [
    { name: 'ChartSeries', type: '{ id: string; label: string; values: (number | null)[]; color?: 1 | 2 | 3 | 4 | 5; intervals?: ([low, high] | null)[] }', description: 'One entry of series. intervals draws a whisker per value; null draws none.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, which carries data-orientation="horizontal" when lying down.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the plot, a single tab stop, and shows the cursor’s tooltip' },
    { keys: 'Right / Left', does: 'the next or previous category (horizontal: the next or previous series in the row)' },
    { keys: 'Down / Up', does: 'the next or previous series in the category (horizontal: the next or previous row)' },
    { keys: 'Home / End', does: 'the first or the last category' },
    { keys: 'Escape', does: 'hides the tooltip until the next step' },
  ],
  a11y: [
    'The plot is a group with the `chart` role description, named by `label` and described by a text summary: how many points, and each series’ highest and lowest value. The drawing itself is hidden.',
    'Every step is spoken through the root’s polite live region: “Tue, Failed: 5 runs”, and with an interval, the value then `messages.chartInterval` (“Model A, 0.82, 0.78 to 0.86”). Nothing wraps; at either end the cursor stays.',
    'The full data is always a table for screen readers (the intervals included); `table` shows it under the chart. A long name cut with an ellipsis in a horizontal chart is still whole in the table, the tooltip and the announcements.',
    'With two or more series a legend names them, so no series is told apart by colour alone. Series take `--sl-chart-1` to `--sl-chart-5` in order, or their `color` slot.',
    'Hovering a category’s band (a horizontal row, its name included) shows its tooltip without moving the cursor or speaking.',
  ],
  notes: <>
    <h3>Horizontal</h3>
    <p><code>orientation="horizontal"</code> lays the categories down the plot, one row each (28px a row unless <code>height</code> says otherwise), with each name at the start of its row, cut with an ellipsis past about 40% of the width. Bars grow rightward from the value axis’s zero, and <code>yAxis</code> draws that axis’s ticks along the bottom with vertical gridlines. Since the rows run down, Up and Down walk them and Left and Right walk the series in a row.</p>
    <h3>Negative values, whiskers and value labels</h3>
    <p>The value axis always holds zero, so a negative value grows from it the other way (down, or toward the start when horizontal), rounded at its data end, and a stronger zero line runs under the bars. Stacks pile positive values only: a negative one adds nothing to its stack.</p>
    <p>A datum’s <code>low</code> and <code>high</code> (or a series’ <code>intervals</code>) draw a whisker: a hairline from low to high with end caps across the bar’s centre, in the text colour softened so it shows on every bar colour. The scale reaches the interval ends too. Stacked bars draw no whiskers, though the tooltip, table and announcements still read them.</p>
    <p><code>valueLabels</code> writes each bar’s formatted value past its end, clear of its whisker: above an upright bar (under a negative one), after a horizontal one. A label that would cross a neighbour, the names or the edge is left out. Stacked, each stack shows its total.</p>
    <h3>Direction</h3>
    <p>The drawing is physical: SVG never mirrors, so under <code>dir="rtl"</code> the first bar stays on the left, a horizontal chart’s names stay at the left with its bars growing rightward, the arrow keys follow the drawing, and the axis labels keep their order.</p>
    <p>Before 0.10 each bar was its own tab stop in a list; now the chart is one stop and the walk is announced, like every chart on the core.</p>
  </>,
  related: ['line-chart', 'area-chart', 'segment-bar', 'pie-chart', 'scatter-chart', 'sparkline'],
}

export default page
