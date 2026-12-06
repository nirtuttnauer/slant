import { useState } from 'react'
import { Button, Meter, Row, Stack, Text, type MeterThreshold } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const storageMarks: MeterThreshold[] = [{ value: 80, label: 'Nearly full' }, { value: 95, label: 'Full', tone: 'danger' }]
const budgetMarks: MeterThreshold[] = [{ value: 400, label: 'Alert at $400' }]

// Storage steps through its thresholds (the tone follows them), and the
// month's forecast is an estimate, drawn hatched.
function Demo() {
  const [storage, setStorage] = useState(68)
  const step = (change: number) => setStorage(value => Math.min(100, Math.max(0, value + change)))
  return <Stack gap={16}>
    <Stack gap={6}>
      <Row justify="between"><Text>Upload</Text><Text variant="mono" muted>72%</Text></Row>
      <Meter value={72} label="Upload" />
    </Stack>
    <Stack gap={6}>
      <Row justify="between"><Text>Storage</Text><Text variant="mono" muted aria-live="polite">{storage}%</Text></Row>
      <Meter value={storage} label="Storage" variant="pixels" thresholds={storageMarks} valueText={`${storage} GB of 100 GB`} />
    </Stack>
    <Row>
      <Button aria-label="Decrease storage" onClick={() => step(-6)} disabled={storage === 0}>−</Button>
      <Button aria-label="Increase storage" onClick={() => step(6)} disabled={storage === 100}>+</Button>
      <Text variant="mono" muted>{storage} GB of 100 GB</Text>
    </Row>
    <Stack gap={6}>
      <Row justify="between"><Text>Spend forecast, this month</Text><Text variant="mono" muted>$365 of $500, estimated</Text></Row>
      <Meter value={365} max={500} label="Spend forecast" thresholds={budgetMarks} estimated valueText="$365 of $500" />
    </Stack>
  </Stack>
}

// Meter: usage meters as bars or pixel rows.
const page: DocPage = {
  Demo,
  piece: pieceById('meters'),
  usage: `import { Meter } from '@tutn/slant'

<Meter value={72} label="Upload" />
<Meter value={18} label="Storage" variant="pixels" />
<Meter value={92} max={100} label="Quota" tone="warning" segments={25} />

// Out-of-range values clamp: this one reads and draws as full.
<Meter value={130} max={100} label="Seats" tone="danger" />

// Thresholds: a mark at each, and once the value reaches one, the fill takes
// the tone of the highest reached (warning unless it says otherwise).
<Meter value={used} label="Storage" thresholds={[
  { value: 80, label: 'Nearly full' },
  { value: 95, label: 'Full', tone: 'danger' },
]} />

// Estimated: drawn hatched, and read as "$365 of $500, estimated".
<Meter value={365} max={500} label="Spend forecast" estimated valueText="$365 of $500" />`,
  components: ['Meter'],
  props: [
    { name: 'MeterThreshold', type: "{ value: number; label?: string; tone?: Tone }", description: 'One entry of thresholds: where it sits (0 to max), its name in the description, and the fill’s tone once reached (default warning).' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, the element with role="meter". Your aria-describedby is kept, ahead of the thresholds’ description.' },
  ],
  a11y: [
    'The root has `role="meter"`, named by `label`, with `aria-valuemin`, `aria-valuemax` and `aria-valuenow`; a value outside 0 to `max` is clamped for the fill and for `aria-valuenow`.',
    '`valueText` sets `aria-valuetext`, the value as read (“68 GB of 100 GB”). With `estimated` it becomes `messages.estimatedValue`, “$365 of $500, estimated”, or the percent when there is no `valueText` (“74%, estimated”).',
    'With `thresholds`, the meter is described (`aria-describedby`, a visually hidden span) by `messages.meterThresholds`: “Thresholds at Nearly full and Full”, each by its label or, without one, its percent of `max`.',
    'The tone that follows a threshold is never the only sign: the threshold marks sit on the track, and the description names them.',
  ],
  notes: <>
    <p>A meter is read-only: it shows the <code>value</code> you pass and holds no state. The tone colours the bar and the lit pixels.</p>
    <h3>Thresholds</h3>
    <p>Each threshold draws a hairline across the bar at its share of <code>max</code>, standing a little past the track on both sides; in the pixels variant, the cell that starts at a threshold has its leading edge marked (one at the very end marks the last cell’s far side). Once <code>value</code> reaches a threshold, the fill takes that threshold’s tone, and the root’s <code>data-tone</code> follows: with several reached, the highest wins. Below them all, the fill keeps <code>tone</code>.</p>
    <h3>Estimated</h3>
    <p><code>estimated</code> draws the fill, or each lit pixel, as a repeating diagonal stripe of the tone over its soft tint instead of a flat fill, for a forecast or a guess, and reads the value as estimated. Under <code>dir="rtl"</code> the track fills from the right and the thresholds mirror with it.</p>
  </>,
  related: ['range-meter', 'segment-bar', 'progress', 'goal-progress', 'stat-card'],
}

export default page
