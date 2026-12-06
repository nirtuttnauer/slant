import { useState } from 'react'
import { List, Row, Segmented, Stack, StatCard } from '@tutn/slant'

type Range = '7d' | '30d'
type Stat = { label: string; value: string; delta: number; lowerIsBetter?: boolean; series: number[] }

const ranges = [{ value: '7d', label: '7d' }, { value: '30d', label: '30d' }] as const
const stats: Record<Range, Stat[]> = {
  '7d': [
    { label: 'Checkpoints saved', value: '1,284', delta: 12.4, series: [140, 162, 155, 190, 176, 214, 247] },
    { label: 'Tasks shipped', value: '86', delta: 6.1, series: [9, 11, 10, 14, 12, 13, 17] },
    { label: 'Avg. handoff', value: '42s', delta: -18, lowerIsBetter: true, series: [58, 55, 51, 49, 47, 44, 42] },
  ],
  '30d': [
    { label: 'Checkpoints saved', value: '4,907', delta: 31.8, series: [820, 870, 910, 1010, 1080, 1150, 1240] },
    { label: 'Tasks shipped', value: '342', delta: 14.2, series: [61, 70, 66, 74, 81, 79, 88] },
    { label: 'Avg. handoff', value: '47s', delta: -9.6, lowerIsBetter: true, series: [62, 60, 57, 55, 52, 50, 47] },
  ],
}

// Three metrics with sparklines; the range toggle swaps the series and redraws them.
export default function StatCards() {
  const [range, setRange] = useState<Range>('7d')
  return <Stack gap={12}>
    <Row><Segmented size="sm" label="Range" options={ranges} value={range} onValueChange={setRange} /></Row>
    <List>{stats[range].map(stat => <StatCard key={stat.label} as="li" {...stat} />)}</List>
  </Stack>
}
