import { Heatmap, LineChart, List, PieChart, Stack, StatCard, Text, type ChartSeries, type HeatmapDatum, type PieChartDatum } from '@tutn/slant'

// Requests per day, Oct 17 to Oct 30, from two sources (the dips are weekends).
const days = Array.from({ length: 14 }, (_, index) => `Oct ${17 + index}`)
const requests: ChartSeries[] = [
  { id: 'interactive', label: 'Interactive', values: [1240, 1180, 1610, 1720, 1690, 1840, 1910, 1320, 1250, 1880, 1960, 2040, 2110, 2230] },
  { id: 'batch', label: 'Batch', values: [620, 580, 940, 1010, 980, 1120, 1170, 700, 660, 1210, 1290, 1340, 1380, 1460] },
]
const totalRequests = requests.reduce((sum, series) => sum + series.values.reduce<number>((total, value) => total + (value ?? 0), 0), 0)

// Agent sessions per day for twelve weeks, Monday Aug 10 to Friday Oct 30:
// fixed numbers, quiet at weekends and climbing slowly.
const firstDay = Date.UTC(2026, 7, 10)
const sessions: HeatmapDatum[] = Array.from({ length: 82 }, (_, day) => ({
  date: new Date(firstDay + day * 86_400_000).toISOString().slice(0, 10),
  value: day % 7 >= 5 ? (day * 3 + Math.floor(day / 7)) % 6 : 8 + ((day * 37) % 23) + Math.floor(day / 6),
}))

// Tokens by model, in millions.
const models: PieChartDatum[] = [
  { label: 'Reasoning', value: 41.2 },
  { label: 'General', value: 28.7 },
  { label: 'Fast', value: 16.4 },
  { label: 'Embeddings', value: 7.3 },
]
const totalTokens = models.reduce((sum, model) => sum + model.value, 0)

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const stats = [
  { label: 'Requests', value: compact.format(totalRequests), delta: 12.6 },
  { label: 'Tokens', value: `${totalTokens.toFixed(1)}M`, delta: 8.1 },
  { label: 'p95 latency', value: '1.8s', delta: -6.2, lowerIsBetter: true },
  { label: 'Error rate', value: '0.42%', delta: -12, lowerIsBetter: true },
]

// Usage at a glance: headline numbers, then three charts. Each chart is one
// tab stop; the arrow keys walk it and every step is announced (in the grid,
// Up and Down move a day and Left and Right a week), and each carries a text
// summary and a data table for screen readers.
export default function UsageDashboard() {
  return <Stack gap={20}>
    <List className="rc-dash-stats" divided={false}>
      {stats.map(stat => <StatCard key={stat.label} as="li" {...stat} />)}
    </List>
    <Stack gap={8}>
      <Text variant="label" as="h4">Requests</Text>
      <LineChart categories={days} series={requests} label="Requests per day, last 14 days" unit="requests"
        format={value => value.toLocaleString('en')} height={140} defaultActive={days.length - 1} />
    </Stack>
    <Stack gap={8}>
      <Text variant="label" as="h4">Daily sessions</Text>
      <Heatmap data={sessions} label="Agent sessions per day, last 12 weeks" unit="sessions" />
    </Stack>
    <Stack gap={8}>
      <Text variant="label" as="h4">Tokens by model</Text>
      <PieChart data={models} label="Tokens by model" unit="M tokens" format={value => value.toFixed(1)} size={132} thickness={20} />
    </Stack>
  </Stack>
}
