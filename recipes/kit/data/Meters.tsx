import { useState } from 'react'
import { Button, Meter, Row, Stack, Text } from '@tutn/slant'

// A continuous meter and a pixel-segment meter whose value steps up and down.
export default function Meters() {
  const [storage, setStorage] = useState(18)
  const step = (change: number) => setStorage(value => Math.min(100, Math.max(0, value + change)))

  return <Stack gap={16}>
    <Stack gap={8}>
      <Row justify="between"><Text>Upload</Text><Text variant="mono" muted>72%</Text></Row>
      <Meter value={72} label="Upload" />
    </Stack>
    <Stack gap={8}>
      <Row justify="between"><Text>Storage</Text><Text variant="mono" muted aria-live="polite">{storage}%</Text></Row>
      <Meter value={storage} label="Storage" variant="pixels" />
    </Stack>
    <Row>
      <Button className="rc-step" aria-label="Decrease storage" onClick={() => step(-6)} disabled={storage === 0}>−</Button>
      <Button className="rc-step" aria-label="Increase storage" onClick={() => step(6)} disabled={storage === 100}>+</Button>
      <Text variant="mono" muted className="rc-step-note">{storage} GB of 100 GB</Text>
    </Row>
  </Stack>
}
