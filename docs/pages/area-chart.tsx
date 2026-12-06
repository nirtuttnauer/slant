import { useState } from 'react'
import { AreaChart, Row, Segmented, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const weeks = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12']
const minutes = [
  { id: 'builds', label: 'Builds', values: [420, 460, 445, 510, 540, 528, 590, 620, 604, 655, 690, 712] },
  { id: 'reviews', label: 'Reviews', values: [180, 210, 195, 240, 260, 255, 300, 315, 330, 342, 360, 395] },
  { id: 'chats', label: 'Chats', values: [90, 95, 120, 110, 130, 150, 145, 170, 160, 185, 200, 210] },
]
const layouts = [{ value: 'stacked', label: 'Stacked' }, { value: 'overlap', label: 'Overlap' }] as const

function Demo() {
  const [variant, setVariant] = useState<'stacked' | 'overlap'>('stacked')
  return <Stack gap={14}>
    <Row justify="between">
      <Text muted><strong>1,317</strong> agent minutes in W12</Text>
      <Segmented size="sm" options={layouts} value={variant} onValueChange={setVariant} label="Layout" />
    </Row>
    <AreaChart label="Agent minutes by week" unit="minutes" categories={weeks} series={minutes} variant={variant} defaultActive={11} />
    <Text variant="hint">Stacked, the top line is the week's total; overlapping, each area starts from zero. Focus the chart and use the arrow keys to read the values.</Text>
  </Stack>
}

// Area chart: a line chart with a soft fill under each line, overlapping or stacked.
const page: DocPage = {
  Demo,
  usage: `import { AreaChart } from '@tutn/slant'

// One series: label and value pairs. A null breaks the line and its area.
<AreaChart data={data} label="Requests per day" unit="requests" />

// Several series, overlapping (the default): each area fills down to zero.
<AreaChart label="Agent minutes by week" unit="minutes" categories={weeks}
  series={[{ id: 'builds', label: 'Builds', values: builds }, { id: 'reviews', label: 'Reviews', values: reviews }]} />

// Stacked: each series sits on the ones before it, so the top line is the total.
<AreaChart label="Agent minutes by week" unit="minutes" categories={weeks} series={series} variant="stacked" />

// Uncontrolled, the cursor starts at defaultActive; pass active and
// onActiveChange to drive it from outside.
<AreaChart data={data} label="Requests per day" active={day} onActiveChange={setDay} />`,
  components: ['AreaChart'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root.' },
  ],
  notes: <>
    <p>AreaChart is a <a href="/lab/slant/docs/line-chart">LineChart</a> with a fill of each series' colour under its line, at about a tenth of its strength, and takes the same props plus <code>variant</code>. Stacked, the series pile up in the legend's order from the baseline; a missing or negative value adds nothing to the stack. The tooltip, the table and the announcements always give each series' own value, not the running total.</p>
    <p>Since 0.16 it has LineChart's additions too. With two or more series the legend's names are toggle buttons (<code>hidden</code>, <code>defaultHidden</code>, <code>onHiddenChange</code>): a hidden series leaves the drawing, the scale and the stack, so the areas left close up over it, while the table keeps it. <code>x</code> places the points on a numeric axis, <code>xLabel</code> and <code>yLabel</code> draw axis titles, and <code>crosshair</code> adds a level hairline and readouts on the axes; stacked, the value readout gives the top of the stack, where the hairline meets the axis.</p>

    <h3>Keyboard</h3>
    <p>The plot is one tab stop. Left and Right step through the categories, Up and Down through the series at one, and Home and End jump to the ends; nothing wraps. Each step is announced, as "W12, Reviews: 395 minutes", through the root's polite live region. Escape hides the tooltip until the next step. Up and Down skip a hidden series, and Enter or Space on a legend name shows or hides it.</p>

    <h3>Accessibility</h3>
    <p>The plot is a group named by <code>label</code> and described by a summary of the range and each series' highest and lowest value. The drawing is hidden from assistive technology; the data is always there as a table for screen readers, and <code>table</code> shows it. Two or more series get a legend, so none is told apart by colour alone. Hovering a column shows every series' value there without moving the cursor or speaking. Under reduced motion the lines and fills appear at once.</p>

    <h3>Right to left</h3>
    <p>The drawing is physical: under <code>dir="rtl"</code> the first category stays on the left, Right still moves to the next one, and the axis labels keep their order.</p>
  </>,
}

export default page
