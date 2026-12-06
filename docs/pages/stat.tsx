import { useState } from 'react'
import { Badge, Row, Segmented, Stack, Stat } from '@tutn/slant'
import type { DocPage } from '../types'

type Period = 'week' | 'month'
const periods = [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const
const figures: Record<Period, { sessions: string; delta: string; focus: string; onTime: string }> = {
  week: { sessions: '1,284', delta: '+12.4%', focus: '26.5', onTime: '71' },
  month: { sessions: '4,907', delta: '+8.1%', focus: '112', onTime: '68' },
}

// Three figures that change with the period; the list is a polite live
// region, so the new figures are read out after the switch.
function Demo() {
  const [period, setPeriod] = useState<Period>('week')
  const figure = figures[period]
  return <Stack gap={20}>
    <Row><Segmented size="sm" label="Period" options={periods} value={period} onValueChange={setPeriod} /></Row>
    <Row as="ul" gap={36} align="start" aria-live="polite">
      <Stat as="li" label="Sessions" value={figure.sessions} badge={<Badge mono tone="success">{figure.delta}</Badge>} />
      <Stat as="li" label="Focus" value={figure.focus} unit="h" description="In sessions over 25 min" />
      <Stat as="li" label="On schedule" value={figure.onTime} unit="%" size="md" />
    </Row>
  </Stack>
}

// Stat: one figure, large, with its label, unit and badge.
const page: DocPage = {
  Demo,
  usage: `import { Badge, List, RollingNumber, Stat } from '@tutn/slant'

<Stat label="Sessions" value="1,284" badge={<Badge mono tone="success">+12.4%</Badge>} />

// A unit after the figure, a line under it, the smaller size.
<Stat label="Focus" value="26.5" unit="h" description="In sessions over 25 min" size="md" />

// A RollingNumber rolls each digit to the new value; aria-live reads it out.
<Stat label="Sessions" value={<RollingNumber value={sessions} />} aria-live="polite" />

// Several in a List, each as an li.
<List>{figures.map(figure => <Stat key={figure.id} as="li" {...figure} />)}</List>`,
  components: ['Stat'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, aria-live, other attributes and the ref go on the root (div or li).' },
  ],
  notes: <>
    <p>A stat is one figure written large: the label above it in the hint style, the figure in monospace with tabular numbers, a smaller unit beside it and a badge on its baseline, and an optional line of description under it. It draws only the number. For a figure with a delta, a sparkline or progress toward a target, use a <a href="/lab/slant/docs/stat-card">StatCard</a>; for a reading on a scale, a <a href="/lab/slant/docs/range-meter">RangeMeter</a>.</p>
    <p>It holds no state and handles no events, so it renders the same on the server. The label, figure, unit, badge and description are read in that order. When the figure changes while someone works nearby (a period switch, a chart they are exploring), put <code>aria-live="polite"</code> on the Stat or on the list that holds it, so the new figure is read out without interrupting. A <a href="/lab/slant/docs/rolling-number">RollingNumber</a> as the value rolls each digit to the new one, and shows it at once under <code>prefers-reduced-motion</code>.</p>
  </>,
}

export default page
