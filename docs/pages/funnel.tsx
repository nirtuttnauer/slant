import { useState } from 'react'
import { Button, Funnel, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const before = [
  { label: 'Visited', value: 8400 },
  { label: 'Started', value: 4200 },
  { label: 'Reviewed', value: 1950 },
  { label: 'Completed', value: 760 },
]
const after = before.map(step => step.label === 'Completed' ? { ...step, value: 1510 } : step)
const count = new Intl.NumberFormat('en').format

function Demo() {
  const [improved, setImproved] = useState(false)
  return <Stack gap={20}>
    <Row justify="between">
      <Text variant="title">From first visit to completion</Text>
      <Button size="sm" aria-pressed={improved} onClick={() => setImproved(value => !value)}>{improved ? 'Show original' : 'Improve the final step'}</Button>
    </Row>
    <Funnel data={improved ? after : before} label="Sample completion funnel" format={count} />
    <Text variant="hint">Illustrative counts. Each percentage compares a step with the one before it. The largest drop moves when the data changes.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Funnel } from '@tutn/slant'

const steps = [
  { label: 'Visited', value: 8400 },
  { label: 'Started', value: 4200 },
  { label: 'Reviewed', value: 1950 },
  { label: 'Completed', value: 760 },
]

<Funnel data={steps} label="Completion funnel"
  format={value => value.toLocaleString('en')} />

// Change the highlight and the height of the bars.
<Funnel data={steps} label="Completion funnel" tone="warning"
  className="completion-funnel" />

.completion-funnel { --sl-funnel-height: 12rem; }`,
  components: ['Funnel'],
  props: [
    { name: '…rest', type: "Omit<HTMLAttributes<HTMLDivElement>, 'children'>", description: 'className, style, other attributes and the ref reach the outer div.' },
  ],
  notes: <>
    <h3>Counts and changes</h3>
    <p>Pass steps in journey order. Bars scale to the largest count, while each percentage compares with the immediately preceding step. A smaller count shows a negative change and a larger count shows a positive change. The largest percentage drop receives the chosen <code>tone</code>, a slanted pixel and a text label; ties highlight the first drop. A journey with no decreases has no highlighted step.</p>
    <p>Negative and non-finite counts read as zero. A step following zero has no meaningful percentage baseline, so its change is an em dash. An increase too large to represent as a finite percentage also uses the dash. Zero stays zero in the artwork; it is never given a decorative minimum bar. An empty array shows the kit's empty-chart message.</p>
    <h3>Layout and accessibility</h3>
    <p>The data is an ordered list with visible labels, counts and changes. Screen readers receive a change relative to the previous named step, and the largest drop is identified in words as well as colour. There are no hidden values behind tooltips and no chart-specific keyboard controls. Steps follow the reading direction, including RTL.</p>
    <p>Columns share the available width, with a 60px minimum each. Long journeys scroll inside their container; an overflowing scroll area takes keyboard focus. Set <code>--sl-funnel-height</code> to change the bars' height from <code>10rem</code>. Use <a href="/lab/slant/docs/bar-chart">BarChart</a> for unrelated categories or multiple series.</p>
  </>,
  a11y: [
    'The list is named by label; each step exposes its count and signed change as readable text.',
    'Largest drop is written out and marked with a pixel, so colour is not the only cue.',
    'Long journeys scroll inside a keyboard-focusable viewport without widening the page.',
  ],
  related: ['bar-chart', 'stat', 'scroll-area'],
}

export default page
