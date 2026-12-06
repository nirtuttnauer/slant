import {
  Badge, LineChart, Meter, RelativeTime, Row, SegmentBar, SpanTimeline, Stack, Text,
  type ChartSeries, type MeterThreshold, type SegmentBarSegment, type TimelineSpan,
} from '@tutn/slant'

const minute = 60_000

// The run last reported at 14:24 UTC on Oct 30, and the demo's clock stands
// two minutes later, so every visit reads "2 minutes ago". In an app, leave
// `now` out: the time keeps itself current, and turns the warning colour once
// the run has been quiet for longer than `staleAfter`.
const reportedAt = Date.UTC(2026, 9, 30, 14, 24)
const clock = () => reportedAt + 2 * minute

// Where the run's 96 minutes went. Each phase keeps its colour in the trace below.
const phases: SegmentBarSegment[] = [
  { id: 'queue', label: 'Queued', value: 4, color: 4 },
  { id: 'data', label: 'Data prep', value: 14, color: 2 },
  { id: 'train', label: 'Training', value: 62, color: 1 },
  { id: 'eval', label: 'Evaluation', value: 10, color: 3 },
  { id: 'failed', label: 'Failed eval', value: 6, tone: 'danger' },
]

// The spend forecast at the last step, against a $400 budget: an alert goes
// out at $300, and the run stops itself at $360. The meter reads them as
// "Thresholds at $300 (alert) and $360 (stop)".
const budget = { spent: 268, forecast: 342, max: 400 }
const limits: MeterThreshold[] = [{ value: 300, label: '$300 (alert)' }, { value: 360, label: '$360 (stop)', tone: 'danger' }]
const usd = (value: number) => `$${value}`

// Loss as logged: often early on, then every 200 steps (800 steps an epoch).
// Eval flattens out while train keeps falling.
const steps = [0, 50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1400, 1600, 1800, 1900]
const loss: ChartSeries[] = [
  { id: 'train', label: 'Train', color: 1, values: [2.31, 1.86, 1.52, 1.21, 1.04, 0.93, 0.81, 0.72, 0.66, 0.61, 0.57, 0.53, 0.49, 0.48] },
  { id: 'eval', label: 'Eval', color: 3, values: [2.34, 1.94, 1.63, 1.33, 1.17, 1.06, 0.95, 0.86, 0.83, 0.8, 0.78, 0.77, 0.76, 0.76] },
]

// The run's trace, in minutes from the start. The second eval ran out of
// memory and was retried with a smaller batch; the third epoch is still going.
const trace: TimelineSpan[] = [
  { id: 'run', label: 'Run', start: 0, end: 96, tone: 'neutral', detail: 'Still running', children: [
    { id: 'queue', label: 'Queue', start: 0, end: 4, color: 4, detail: 'Waiting for a GPU node' },
    { id: 'data', label: 'Prepare data', start: 4, end: 18, color: 2, children: [
      { id: 'download', label: 'Download', start: 4, end: 9, color: 2, detail: '24 shards' },
      { id: 'tokenize', label: 'Tokenize', start: 9, end: 18, color: 2 },
    ] },
    { id: 'train', label: 'Train', start: 18, end: 96, color: 1, children: [
      { id: 'epoch-1', label: 'Epoch 1', start: 18, end: 44, color: 1 },
      { id: 'eval-1', label: 'Eval 1', start: 44, end: 49, color: 3 },
      { id: 'epoch-2', label: 'Epoch 2', start: 49, end: 75, color: 1 },
      { id: 'eval-2', label: 'Eval 2', start: 75, end: 81, tone: 'danger', detail: 'Out of memory, exit 137' },
      { id: 'retry', label: 'Retry', start: 81, end: 86, color: 3, detail: 'Eval 2 again, batch size halved' },
      { id: 'epoch-3', label: 'Epoch 3', start: 86, end: 96, color: 1, detail: 'Running' },
    ] },
  ] },
]
const minutes = (value: number) => `${value.toLocaleString('en', { maximumFractionDigits: 1 })} min`

// One training run in detail: its status and when it last reported, where
// its time went, the spend forecast against the budget, loss by step, and the
// trace. Each chart is one tab stop that the arrow keys walk, announcing every
// step; in the trace, Right and Left also open and fold a span, and + and −
// zoom around it. The trace's cursor starts on the failed eval.
export default function RunDetail() {
  return <Stack gap={20}>
    <Stack gap={4}>
      <Row justify="between" align="start" wrap={false}>
        <Text variant="title" as="h4" className="rc-run-name"><Text variant="mono" muted>run-0412</Text> Fine-tune ranker-v3</Text>
        <Badge tone="accent" pixel>Running</Badge>
      </Row>
      <Text variant="hint">Step 1,900 of 2,400 · Updated <RelativeTime date={reportedAt} staleAfter={15 * minute} now={clock} /></Text>
    </Stack>
    <SegmentBar label="Time by phase" unit="min" segments={phases} />
    <Stack gap={8}>
      <Row justify="between"><Text>Budget</Text><Text variant="mono" muted>{usd(budget.forecast)} of {usd(budget.max)}, forecast</Text></Row>
      <Meter label="Budget forecast" value={budget.forecast} max={budget.max} thresholds={limits} estimated
        valueText={`${usd(budget.forecast)} of ${usd(budget.max)}`} />
      <Text variant="hint">{usd(budget.spent)} spent so far. An alert goes out at $300, and the run stops itself at $360.</Text>
    </Stack>
    <Stack gap={8}>
      <Text variant="label" as="h4">Loss by step</Text>
      <LineChart label="Loss by step" x={steps} formatX={value => value.toLocaleString('en')} xLabel="Step" yLabel="Loss"
        series={loss} format={value => value.toFixed(2)} height={140} defaultActive={steps.length - 1} crosshair />
    </Stack>
    <Stack gap={8}>
      <Text variant="label" as="h4">Trace</Text>
      <SpanTimeline label="Run trace" spans={trace} format={minutes} defaultExpanded={['run', 'train']} defaultActive="eval-2" />
    </Stack>
  </Stack>
}
