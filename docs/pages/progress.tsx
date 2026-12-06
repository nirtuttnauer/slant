import { useEffect, useRef, useState } from 'react'
import { Button, Progress, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [value, setValue] = useState(38)
  const timer = useRef<number>()
  useEffect(() => () => clearInterval(timer.current), [])
  const run = () => {
    clearInterval(timer.current)
    setValue(0)
    timer.current = window.setInterval(() => setValue(current => {
      const next = Math.min(100, current + 5)
      if (next === 100) clearInterval(timer.current)
      return next
    }), 80)
  }
  return <Stack gap={14}>
    <Stack gap={6}>
      <Row justify="between"><Text>Upload</Text><Text variant="mono" muted aria-live="polite">{value}%</Text></Row>
      <Progress value={value} label="Upload" tone={value === 100 ? 'success' : 'accent'} />
    </Stack>
    <Stack gap={6}><Text>Connecting</Text><Progress label="Connecting" /></Stack>
    <Stack gap={6}><Text>Retrying</Text><Progress value={61} label="Retrying" tone="danger" /></Stack>
    <Stack gap={6}><Text>Queued</Text><Progress value={12} label="Queued" tone="neutral" /></Stack>
    <div><Button size="sm" onClick={run}>Run upload</Button></div>
  </Stack>
}

// Progress: determinate and indeterminate progress bars with tones.
const page: DocPage = {
  Demo,
  usage: `import { Progress } from '@tutn/slant'

<Progress value={38} label="Upload" />
<Progress value={100} label="Upload" tone="success" />
<Progress value={61} max={100} label="Retrying" tone="danger" />

// Out-of-range values are clamped: this one reads as 100 and fills the bar.
<Progress value={140} label="Upload" />

// No value: indeterminate. A block of slanted pixels sweeps along the bar
// until you pass one.
<Progress label="Connecting" />
<Progress value={connected ? 100 : undefined} label="Connecting" />`,
  components: ['Progress'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style and other attributes go on the progressbar element, which also takes the ref.' },
  ],
  notes: <>
    <p>Progress takes its value from you; it has no state of its own. A value below 0 or above <code>max</code> is clamped, both in the fill and in <code>aria-valuenow</code>.</p>
    <p>Leave <code>value</code> out while the amount is unknown. The bar is then indeterminate: it carries <code>data-indeterminate</code> and no <code>aria-valuenow</code> (nor a min or max), so screen readers report it as busy rather than as 0%, and a block of four slanted pixels sweeps from the inline start to the end. With reduced motion the block rests at the start as a static partial fill, its pixels fading toward the tail, so it still reads as working. Pass a value as soon as you have one.</p>
    <p>A progressbar takes no focus and has no keyboard behaviour; its <code>label</code> is its name. Under <code>dir="rtl"</code> the fill grows from the right and the indeterminate block sweeps right to left.</p>
    <p>For a value that measures something rather than tracks a task (storage used, quota), use a <a href="/lab/slant/docs/meter">Meter</a>, which also offers the pixel-row variant.</p>
  </>,
}

export default page
