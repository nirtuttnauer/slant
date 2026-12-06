import { useState } from 'react'
import { Row, Segmented, Sparkline, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

type Week = 'this' | 'last'
const weeks = [{ value: 'this', label: 'This week' }, { value: 'last', label: 'Last week' }] as const
const sessions: Record<Week, number[]> = { this: [3, 5, 4, 8, 7, 9, 12], last: [11, 9, 10, 7, 8, 6, 5] }
const trend: Record<Week, string> = { this: 'Sessions this week, rising', last: 'Sessions last week, falling' }

// Switching weeks hands the sparklines a new series, which replays the draw-in.
function Demo() {
  const [week, setWeek] = useState<Week>('this')
  const series = sessions[week]
  return <Stack gap={16}>
    <Row><Segmented size="sm" label="Week" options={weeks} value={week} onValueChange={setWeek} /></Row>
    <Sparkline series={series} width={240} height={48} label={trend[week]} />
    <Row gap={12}>
      <Text variant="mono">{series.reduce((sum, value) => sum + value, 0)} sessions</Text>
      <Sparkline series={series} />
    </Row>
    <Text variant="hint">The first is an image named "{trend[week]}". The second, at the default 96 × 32, is decorative: the number beside it carries the data.</Text>
  </Stack>
}

// Sparkline: a tiny line chart of a series, for a trend beside a number.
const page: DocPage = {
  Demo,
  usage: `import { Row, Sparkline, Text } from '@tutn/slant'

// A label makes it an image for screen readers. Name the trend, not the numbers.
<Sparkline series={[3, 5, 4, 8, 7, 9, 12]} label="Sessions this week, rising" />

// Any size in pixels; the line stretches to fill it.
<Sparkline series={series} width={240} height={48} label="Sessions this week, rising" />

// Without a label it is decorative, for a line beside text that already says it.
<Row gap={12}>
  <Text variant="mono">48 sessions</Text>
  <Sparkline series={series} />
</Row>`,
  components: ['Sparkline'],
  props: [
    { name: '…rest', type: 'SVGAttributes<SVGSVGElement>', description: 'className, other attributes and the ref go on the svg. style is merged over the width and height.' },
  ],
  a11y: [
    'With `label`, the svg has `role="img"` and the label as its name. Say what the trend means ("Sessions this week, rising"); the points themselves aren\'t read.',
    'Without `label`, the svg is `aria-hidden`. Use that only when nearby text carries the data, as StatCard does.',
    'It has no focus, hover or tooltips. For values people need to read, use a BarChart or a Table.',
    'The draw-in stops under `prefers-reduced-motion`, and the line appears already drawn.',
  ],
  notes: <p>The line spans the series' own range: its lowest value sits at the bottom and its highest at the top, so it shows the shape of a trend, not its scale. A flat series draws along the bottom. The stroke is the theme's accent and stays 1.6px wide at any size. A new <code>series</code> replays the draw-in.</p>,
  related: ['stat-card', 'bar-chart', 'meter'],
}

export default page
