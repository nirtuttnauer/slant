import { useState } from 'react'
import { Button, RangeMeter, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const minutes = (value: number) => `${value} min`

// A reading you can nudge, so the hump and the readout travel; a second in a
// status tone with its own scale; a third with the readout left out.
function Demo() {
  const [session, setSession] = useState(34)
  const step = (change: number) => setSession(value => Math.min(90, Math.max(0, value + change)))
  return <Stack gap={22}>
    <Stack gap={6}>
      <Row justify="between"><Text>Average session</Text><Text variant="hint">0 to 90 min</Text></Row>
      <RangeMeter value={session} max={90} label="Average session" format={minutes} tone={session > 60 ? 'warning' : 'accent'} />
      <Row>
        <Button size="sm" aria-label="Shorter sessions" onClick={() => step(-8)} disabled={session === 0}>−</Button>
        <Button size="sm" aria-label="Longer sessions" onClick={() => step(8)} disabled={session === 90}>+</Button>
        <Text variant="hint">Over an hour turns the meter to the warning tone.</Text>
      </Row>
    </Stack>
    <Stack gap={6}>
      <Row justify="between"><Text>Response time</Text><Text variant="hint">0 to 600 ms</Text></Row>
      <RangeMeter value={240} max={600} label="Response time" format={value => `${value} ms`} tone="success" ticks={31} />
    </Stack>
    <Stack gap={6}>
      <Row justify="between"><Text>Disk</Text><Text variant="mono" muted>71%</Text></Row>
      <RangeMeter value={71} label="Disk" hideValue tone="neutral" />
    </Stack>
  </Stack>
}

// Range meter: one reading on a fixed scale, as a ruler that rises around it.
const page: DocPage = {
  Demo,
  usage: `import { RangeMeter } from '@tutn/slant'

// Read-only: it shows the value you pass and keeps no state.
<RangeMeter value={34} max={90} label="Average session" format={value => \`\${value} min\`} />

// A scale that does not start at 0, a tone, fewer ticks.
<RangeMeter value={21.5} min={16} max={28} label="Room" format={value => \`\${value} °C\`} tone="success" ticks={25} />

// Out of range: drawn at the end, still read and written as given ("130 ms").
<RangeMeter value={130} max={100} label="Latency" format={value => \`\${value} ms\`} tone="danger" />

// The number written elsewhere: leave out the readout.
<RangeMeter value={71} label="Disk" hideValue />`,
  components: ['RangeMeter'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, which is the meter.' },
  ],
  notes: <>
    <p>A range meter shows one reading against a scale: a ruler of thin ticks, leaning back 9° like the slanted pixel, that rise in a smooth hump centred on the value. The ticks up to the value take the tone; the rest stay quiet. The value is written above the peak in monospace, and the readout slides with it but never leaves the meter, so a reading at either end stays legible. For a level that fills toward a maximum (storage, a quota), use a <a href="/lab/slant/docs/meter">Meter</a>; for a single headline number, a <a href="/lab/slant/docs/stat">Stat</a>.</p>
    <h3>Accessibility</h3>
    <p>The root is <code>role="meter"</code>, named by <code>label</code>, with <code>aria-valuemin</code>, <code>aria-valuemax</code> and <code>aria-valuenow</code>. A value outside the scale is drawn at the nearest end and reported there as <code>aria-valuenow</code>, while the readout and <code>aria-valuetext</code> (both from <code>format</code>) still say the value as given, so "130 ms" on a 0 to 100 scale is not read as 100. The ruler and the readout are hidden from assistive technology; the meter carries the value. It is read-only and takes no focus.</p>
    <h3>Direction and motion</h3>
    <p>The ticks run along the inline axis, so under <code>&lt;Slant dir="rtl"&gt;</code> the scale starts on the right; the lean stays the same, as it does for every slanted shape. A new value eases the hump and the readout across in <code>--sl-duration-slow</code>; under <code>prefers-reduced-motion</code> they move at once. Nothing runs between changes, so there is no animation to pause off screen.</p>
  </>,
}

export default page
