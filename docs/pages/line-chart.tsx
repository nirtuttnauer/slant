import { LineChart, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00']
const latency = [
  { id: 'p50', label: 'p50', values: [112, 108, 104, 101, 118, 142, 156, 161, 149, 137, 128, 117] },
  { id: 'p95', label: 'p95', values: [248, 231, 226, 219, 274, 336, 362, 381, 344, 309, 288, 259] },
]

function Demo() {
  return <Stack gap={14}>
    <Text muted>p95 peaked at <strong>381 ms</strong> at 14:00.</Text>
    <LineChart label="Response time by hour" unit="ms" categories={hours} series={latency} yLabel="Milliseconds"
      ticks={['00:00', '06:00', '12:00', '18:00', '22:00']} defaultActive={7} crosshair />
    <Text variant="hint">Hover or focus the chart for the values at an hour: Left and Right move along the hours, Up and Down between the lines. Press a name in the legend to hide its line.</Text>
  </Stack>
}

// Line chart: one series or several over ordered categories or a numeric x, with a keyboard walk and tooltips.
const page: DocPage = {
  Demo,
  usage: `import { LineChart } from '@tutn/slant'

// One series: label and value pairs. A null leaves a gap in the line.
const data = [{ label: 'Mon', value: 120 }, { label: 'Tue', value: 132 }, { label: 'Wed', value: null }, /* … */]
<LineChart data={data} label="Requests per day" unit="requests" />

// Several series share the categories; colour follows each series' slot.
// The legend's names are buttons that show and hide each line.
<LineChart label="Response time by hour" unit="ms" categories={hours}
  series={[{ id: 'p50', label: 'p50', values: p50 }, { id: 'p95', label: 'p95', values: p95 }]}
  ticks={['00:00', '06:00', '12:00', '18:00', '22:00']} />

// A numeric x: points at their steps on a linear axis, with axis titles and a
// crosshair that reads the step and the value on the axes.
<LineChart label="Loss by step" x={[0, 50, 100, 200, 400, 800, 1600]} formatX={v => v.toLocaleString('en')}
  xLabel="Step" yLabel="Loss" crosshair
  series={[{ id: 'train', label: 'Train', values: train }, { id: 'eval', label: 'Eval', values: evalLoss }]} />

// A dot on every point, no value axis, and the table shown under the chart.
<LineChart data={data} label="Requests per day" markers yAxis={false} table />

// Uncontrolled, the cursor starts at defaultActive and the legend at
// defaultHidden; pass active/onActiveChange and hidden/onHiddenChange to drive them.
<LineChart data={data} label="Requests per day" active={day} onActiveChange={setDay} />
<LineChart categories={hours} series={latency} label="Response time" hidden={hidden} onHiddenChange={setHidden} />`,
  components: ['LineChart'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root. The HTML `hidden` attribute is not among them: `hidden` is the legend\'s list of hidden series.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the plot, a single tab stop, and shows the cursor\'s category' },
    { keys: 'Right / Left', does: 'moves to the next or previous category, without wrapping' },
    { keys: 'Down / Up', does: 'moves to the next or previous shown series at the category, in the legend\'s order' },
    { keys: 'Home / End', does: 'moves to the first or last category' },
    { keys: 'Escape', does: 'hides the tooltip until the next step' },
    { keys: 'Enter / Space', does: 'on a legend name, shows or hides that series' },
  ],
  a11y: [
    'The plot is a group with the `chart` role description, named by `label` and described by a summary: how many points it spans, then each shown series\' highest and lowest value.',
    'Every step is announced through the root\'s polite live region, as “14:00, p95: 381 ms”. With `x` it reads the x and the value by the axes\' names instead: “Eval, Step 200, Loss 1.46”, the category first when `categories` (or `data` labels) name them; without `xLabel` and `yLabel` the names are `x` and `y`.',
    'The drawing is hidden from assistive technology, and the data is always there as a table for screen readers; `table` shows it under the chart too. With `x` the table has an x column, and it keeps every series, hidden ones too.',
    'With two or more series the legend names them, so no series is told apart by colour alone. Its names are toggle buttons in a group named “Show series”, with `aria-pressed` true while a series shows; a hidden series\' key goes hollow and its name is struck through. The last series showing is `aria-disabled` and can\'t be hidden.',
    'Hovering a category\'s column shows every shown series\' value there without moving the keyboard cursor or speaking. The crosshair\'s readouts are visual only: the announcement already reads both values.',
  ],
  notes: <>
    <p>One series draws in the accent; several take <code>--sl-chart-1</code> … <code>--sl-chart-5</code> by their place in <code>series</code>, or by each series' <code>color</code>, so hiding one recolours none. A hidden series leaves the drawing, the value scale, the walk, the tooltip and the summary. A <code>null</code> value breaks the line, and the table and announcements read it as "no value". Each line's last point always has a dot; <code>markers</code> puts one on every point. Under reduced motion the lines appear whole instead of drawing in.</p>

    <h3>Numeric x</h3>
    <p><code>x</code> gives each category a number, ascending, and the points sit at those numbers on a linear axis instead of evenly, with nice numeric ticks fitted to the data (no forced zero). <code>formatX</code> writes the x values everywhere they're read and the ticks; without it the ticks are short numbers (1.2K). Without <code>categories</code> or <code>data</code> labels, the formatted x values name the categories. The hover columns still meet halfway between points, however uneven their spacing.</p>

    <h3>Axis titles and the crosshair</h3>
    <p><code>xLabel</code> and <code>yLabel</code> are drawn level, in rows of their own: the x title centred under the tick labels, the y title over the value ticks at the top-left, so neither crowds a tick label however narrow the chart. <code>crosshair</code> adds a level hairline at the shown point's value to the vertical one, and small readouts in the tooltip's surface on the axes: the x (the category, or the formatted <code>x</code>) at the bottom and the value at the left. It follows the keyboard cursor, Up and Down included; hovering picks the line nearest the pointer.</p>

    <h3>Right to left</h3>
    <p>The drawing is physical: SVG never mirrors, so under <code>dir="rtl"</code> the first category (or smallest x) stays on the left, Right still moves to the next one, and the axis labels keep their order. The legend and the table around the plot follow the page's direction.</p>
  </>,
  related: ['area-chart', 'scatter-chart', 'bar-chart', 'sparkline'],
}

export default page
