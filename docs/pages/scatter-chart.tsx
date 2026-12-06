import { ScatterChart, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// Recall and precision at 10 for twelve evaluation queries, two retrievers.
// Fixed numbers, so the server and the client draw the same chart.
const queries = ['Refund policy', 'Rate limits', 'SSO setup', 'Webhook retries', 'Data export', 'Audit log',
  'Seat pricing', 'API keys', 'Regions', 'Uptime', 'Deletion', 'Invoices']
const bm25 = [[0.42, 0.81], [0.55, 0.74], [0.61, 0.69], [0.38, 0.62], [0.68, 0.62], [0.74, 0.68],
  [0.47, 0.77], [0.59, 0.55], [0.33, 0.71], [0.52, 0.66], [0.64, 0.49], [0.71, 0.53]]
const dense = [[0.58, 0.86], [0.66, 0.8], [0.71, 0.77], [0.52, 0.73], [0.79, 0.7], [0.88, 0.64],
  [0.61, 0.83], [0.73, 0.68], [0.49, 0.79], [0.69, 0.75], [0.82, 0.6], [0.84, 0.66]]
const pointsOf = (pairs: number[][]) => pairs.map(([x, y], index) => ({ x, y, label: queries[index] }))
const retrievers = [
  { id: 'bm25', label: 'BM25', points: pointsOf(bm25) },
  { id: 'dense', label: 'Dense', points: pointsOf(dense) },
]
const twoPlaces = (value: number) => value.toFixed(2)

function Demo() {
  return <Stack gap={14}>
    <Text muted>Dense retrieval finds more of what is relevant <strong>and</strong> ranks it better on 11 of 12 queries.</Text>
    <ScatterChart label="Retrieval quality by query" xLabel="Recall at 10" yLabel="Precision at 10"
      formatX={twoPlaces} formatY={twoPlaces} series={retrievers} />
    <Text variant="hint">Focus the chart and use the arrow keys: Left and Right step through the queries by recall, Up and Down jump to the nearest query of the other retriever. Press a name in the legend to hide its points.</Text>
  </Stack>
}

// Scatter chart: points on two numeric axes, on the chart core.
const page: DocPage = {
  Demo,
  usage: `import { ScatterChart } from '@tutn/slant'

// One series: x and y pairs, each with an optional label.
const points = [{ x: 0.42, y: 0.81, label: 'Refund policy' }, { x: 0.55, y: 0.74, label: 'Rate limits' }, /* … */]
<ScatterChart data={points} label="Retrieval quality" xLabel="Recall" yLabel="Precision"
  formatX={v => v.toFixed(2)} formatY={v => v.toFixed(2)} />

// Several series: a legend names them, and its buttons show and hide each one.
<ScatterChart label="Retrieval quality" xLabel="Recall" yLabel="Precision"
  series={[{ id: 'bm25', label: 'BM25', points: bm25 }, { id: 'dense', label: 'Dense', points: dense }]} />

// Fixed domains instead of fitting the data; the table shown under the chart.
<ScatterChart data={points} label="Retrieval quality" xDomain={[0, 1]} yDomain={[0, 1]} table />

// Uncontrolled, the legend starts from defaultHidden and the cursor from
// defaultActive; pass hidden/onHiddenChange and active/onActiveChange to drive them.
<ScatterChart series={series} label="Retrieval quality" hidden={hidden} onHiddenChange={setHidden}
  active={point} onActiveChange={setPoint} />`,
  components: ['ScatterChart'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root. The HTML `hidden` attribute is not among them: `hidden` is the legend\'s list of hidden series.' },
    { name: 'ScatterDatum', type: '{ x: number; y: number; label?: string }', description: 'One point. `label` names it in the tooltip, the table and announcements.' },
    { name: 'ScatterSeries', type: '{ id: string; label: string; points: ScatterDatum[]; color?: 1 | 2 | 3 | 4 | 5 }', description: 'One series. Its colour is the slot of its place in `series` unless `color` says.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the plot, a single tab stop, and shows the cursor\'s point' },
    { keys: 'Right / Left', does: 'moves to the next or previous point by x (then y), without wrapping' },
    { keys: 'Down / Up', does: 'moves to the nearest point by x in the next or previous series; stays at the last' },
    { keys: 'Home / End', does: 'moves to the first or last point' },
    { keys: 'Escape', does: 'hides the tooltip until the next step' },
    { keys: 'Enter / Space', does: 'on a legend name, shows or hides that series' },
  ],
  a11y: [
    'The plot is a group with the `chart` role description, named by `label` and described by a summary: how many points show, then each axis\' range, read by the axes\' names (“24 points. Recall at 10 from 0.33 to 0.88. Precision at 10 from 0.49 to 0.86.”).',
    'Every step of the walk is announced through the root\'s polite live region: the series (with several), the point\'s label, then both values by the axes\' names, “Dense, Rate limits, Recall at 10 0.66, Precision at 10 0.80”. Without `xLabel` and `yLabel` the values are read as `x` and `y`.',
    'The drawing is hidden from assistive technology; the data is always there as a table for screen readers, with the series, the point (its label, or its place in the series), x and y. `table` shows it to everyone. It keeps every point, hidden series and points outside a fixed domain too.',
    'With two or more series the legend names them, so no series is told apart by colour alone. Its names are toggle buttons in a group named “Show series”, with `aria-pressed` true while a series shows; a hidden series\' key goes hollow and its name is struck through. The last series showing is `aria-disabled` and can\'t be hidden.',
    'Hovering shows the point nearest the pointer within 16px without moving the cursor or speaking. Under reduced motion the points appear without fading in.',
  ],
  notes: <>
    <p>Both axes fit the data, rounded out to nice ticks, with no forced zero; <code>xDomain</code> and <code>yDomain</code> fix them instead, with the nice ticks inside. A point outside a fixed domain isn't drawn or walked. <code>formatX</code> and <code>formatY</code> write the ticks as well as the values; without them the ticks are short numbers (1.2K) and the values plain digits.</p>
    <p>Each point is a slanted pixel in its series' colour, or the accent for one series, ringed in the surface so overlapping points stay apart. A hidden series leaves the drawing, the scales, the walk and the summary, so the shown points spread out to fill the plot. The walk's order is every shown point by x, so <code>active</code> is an index into that order, and it changes when a series is shown or hidden.</p>
    <p>The axis titles are drawn level, in rows of their own: <code>xLabel</code> centred under the tick labels, <code>yLabel</code> over the value ticks at the top-left, so neither crowds a tick label however narrow the chart. The drawing is physical: under <code>dir="rtl"</code> the smallest x stays on the left and Right still moves to the next point; the legend and the table follow the page's direction.</p>
  </>,
  related: ['line-chart', 'bar-chart', 'area-chart', 'heatmap'],
}

export default page
