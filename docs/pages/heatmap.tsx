import { Heatmap, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const dayMs = 86_400_000
const first = Date.UTC(2026, 4, 4) // Monday 4 May 2026

// Twenty-six weeks of made-up commits, fixed so the page prerenders the same
// on the server and in the browser: quiet weekends, busier weekdays.
const commits = Array.from({ length: 182 }, (_, index) => {
  const day = first + index * dayMs
  const weekend = new Date(day).getUTCDay() % 6 === 0
  const value = weekend ? (index * 5) % 3 - 1 : ((index * 7919 + 13) % 11) - 1
  return { date: new Date(day).toISOString().slice(0, 10), value: Math.max(0, value) }
})

function Demo() {
  return <Stack gap={14}>
    <Heatmap data={commits} label="Commits, May to October 2026" unit="commits" />
    <Text variant="hint">Hover or focus a day for its count; arrow keys move a day or a week, Home and End to the first and last day.</Text>
  </Stack>
}

// Heatmap: a contribution grid of slanted-pixel days with a themed colour ramp and a readout.
const page: DocPage = {
  Demo,
  usage: `import { Heatmap } from '@tutn/slant'

// One entry per day, as an ISO date; days in the range with no entry count as 0.
const data = [{ date: '2026-05-04', value: 3 }, { date: '2026-05-05', value: 7 }, /* … */]

<Heatmap data={data} label="Commits, May to October 2026" unit="commits" />

// A fixed range, weeks from Sunday, three colour steps that top out at 10.
<Heatmap data={data} label="Deploys this quarter" unit="deploys"
  start="2026-07-01" end="2026-09-30" weekStartsOn={0} levels={3} max={10} />

// The cursor keeps its own day, starting from the last one. Start it elsewhere
// and hear about moves, or pass \`active\` to hold it yourself.
<Heatmap data={data} label="Commits" defaultActive="2026-10-01" onActiveChange={setDay} />`,
  components: ['Heatmap'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root.' },
  ],
  notes: <>
    <p>Each column is a week and each row a weekday, starting on Monday (<code>weekStartsOn=&#123;0&#125;</code> for Sunday). Dates are read as UTC days, so a range never shifts with the reader's time zone or a daylight-saving change. The days before <code>start</code> and after <code>end</code> that fill out the first and last weeks are left blank.</p>
    <p>The colour ramp runs from the raised surface (<code>--sl-surface-2</code>, an empty day) to the theme's accent, in <code>levels</code> steps mixed in oklab, so its lightness moves one way in every theme: up in the dark ones, down in Paper. A day's step is its share of <code>max</code>, the largest value by default. The key under the grid shows the steps from <code>messages.fewer</code> to <code>messages.most</code>.</p>
    <p>The grid is one tab stop, named by <code>label</code> and described by a text summary of the range and its highest and lowest day. Up and Down move a day within the week, Left and Right a week, Home and End to the first and last day; nothing wraps, the blank days are skipped, and every move is announced with the day's full date and value. Hovering a day shows it in the readout under the grid without moving the cursor; otherwise the readout shows the total. The month and weekday names, the readout and the key are visual only. The data table is always there for screen readers, and <code>table</code> shows it.</p>
    <p>The grid is physical, like every chart: under <code>dir="rtl"</code> the weeks still run from left to right and Right still moves to the next week. The readout and the key follow the reading direction. Month and weekday names follow <code>locale</code>. When the weeks outrun the container, the grid scrolls sideways and keeps the cursor's week in view.</p>
  </>,
}

export default page
