import { useState } from 'react'
import { Button, Row, Stack, Stepper, Text } from '@tutn/slant'

const steps = [
  { name: 'Plan', detail: 'Goal and checks agreed' },
  { name: 'Build', detail: 'Agent works from the checkpoint' },
  { name: 'Review', detail: 'You approve the outcome' },
  { name: 'Ship', detail: 'Merged and released' },
]

// A multi-step progress. Completed steps are checked; the current one carries
// the slanted pixel and aria-current="step".
export default function ProgressSteps() {
  const [current, setCurrent] = useState(1)
  const done = current === steps.length
  return <Stack>
    <Stepper steps={steps} current={current} label="Release progress" />
    <Row justify="between">
      <Button variant="ghost" onClick={() => setCurrent(value => Math.max(0, value - 1))} disabled={current === 0}>Back</Button>
      {done
        ? <Button onClick={() => setCurrent(0)}>Start again</Button>
        : <Button variant="primary" onClick={() => setCurrent(value => value + 1)}>{current === steps.length - 1 ? 'Ship it' : 'Next'}</Button>}
    </Row>
    <Text variant="hint" aria-live="polite">{done ? 'All steps complete.' : `Step ${current + 1} of ${steps.length}: ${steps[current].name}`}</Text>
  </Stack>
}
