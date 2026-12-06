import { useState } from 'react'
import { Button, GoalProgress, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [done, setDone] = useState(18)
  return <Stack gap={16}>
    <GoalProgress label="Launch the workspace" value={done / 36 * 100} elapsed={64}
      summary="Example goal · Review due Friday"
      breakdown={[{ id: 'done', label: 'Done', value: done, tone: 'success' }, { id: 'review', label: 'In review', value: 36 - done, tone: 'warning' }]} />
    <Row><Button onClick={() => setDone(value => Math.min(36, value + 3))} disabled={done === 36}>Complete 3 items</Button><Button variant="ghost" onClick={() => setDone(18)}>Reset</Button></Row>
    <Text variant="hint">Illustrative counts. Work and time are separate readings; the component does not predict the deadline.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  components: ['GoalProgress'],
  usage: `import { GoalProgress } from '@tutn/slant'

<GoalProgress label="Launch the workspace" value={50} elapsed={64}
  summary="Review due Friday"
  breakdown={[
    { id: 'done', label: 'Done', value: 18, tone: 'success' },
    { id: 'review', label: 'In review', value: 18, tone: 'warning' },
  ]}
/>`,
  notes: <><p>Compare completed work with time used on the same 0–100 scale. Pass your own <code>summary</code> for a deadline or health assessment. The component never infers whether a goal is on track.</p><p><code>breakdown</code> adds a proportional strip and a readable list of counts. Invalid and negative counts become zero; percentages clamp to 0–100. Labels can be translated with Slant's <code>goalWorkDone</code> and <code>goalTimeElapsed</code> messages.</p></>,
  a11y: ['Each meter includes the goal and reading in its accessible name.', 'The breakdown strip is decorative; list labels and counts carry the information without relying on colour.'],
  related: ['meter', 'stat-card', 'issue-card'],
}
export default page
