import { useState } from 'react'
import { Button, Row, Stack, Text, Timeline } from '@tutn/slant'

const steps = [
  { id: 'created', title: 'Task created', meta: 'From the backlog', time: '2h ago', done: true },
  { id: 'checkpoint', title: 'Checkpoint saved', meta: '3 files · next step recorded', time: '1h ago', done: true },
  { id: 'review', title: 'Review requested', meta: 'Handoff sent to the reviewer', time: '48m ago', done: true },
  { id: 'checks', title: 'Checks passed', meta: '42 tests · lint clean', time: '12m ago', done: true },
]

// An agent task's checkpoint history. Merging completes the final step.
export default function CheckpointTimeline() {
  const [merged, setMerged] = useState(false)
  const items = [...steps, {
    id: 'merge', title: merged ? 'Merged' : 'Merge', meta: merged ? 'Into main' : 'Waiting for you', time: merged ? 'just now' : '—',
    done: merged, fresh: merged, live: true,
  }]
  return <Stack gap={14}>
    <Text className="rc-task"><Text variant="mono" muted>TASK-24</Text> Persist agent checkpoints</Text>
    <Timeline items={items} />
    <Row>
      <Button variant="primary" disabled={merged} onClick={() => setMerged(true)}>{merged ? 'Merged' : 'Merge'}</Button>
      {merged && <Button variant="ghost" onClick={() => setMerged(false)}>Undo</Button>}
    </Row>
  </Stack>
}
