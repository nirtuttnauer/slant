import { useState } from 'react'
import { Avatar, Button, IssueCard, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [done, setDone] = useState(false)
  return <Stack gap={16}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 16, alignItems: 'start' }}>
      <IssueCard serial="SL-142" title="Build the ticket preview" priority="High priority"
        status={{ label: done ? 'Done' : 'In progress', tone: done ? 'success' : 'accent' }} tags={['components', 'preview']}
        subtasks={{ done: done ? 4 : 2, total: 4 }} due={<time dateTime="2026-11-04">Due Nov 4</time>}
        assignee={<Avatar name="Alex Morgan" size={24} />}>
        <Button size="sm" onClick={() => setDone(value => !value)}>{done ? 'Reopen issue' : 'Mark complete'}</Button>
      </IssueCard>
      <IssueCard serial="SL-146" title={<a href="/lab/slant/docs/gradient">Tune the light in the gradient field</a>}
        status={{ label: 'Ready for review' }} tags={['motion']}
        subtasks={{ done: 3, total: 3 }} assignee={<Avatar name="Sam Lee" size={24} />} />
    </div>
    <Text variant="hint" role="status">{done ? 'SL-142 is complete in this demo.' : 'Sample work items. Mark the first complete or follow the second title to Gradient.'}</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Avatar, IssueCard, LaneBoard } from '@tutn/slant'

<IssueCard
  serial="SL-142"
  title={<a href="/issues/SL-142">Build the ticket preview</a>}
  status={{ label: 'In progress', tone: 'accent' }}
  priority="High priority"
  tags={['components', 'preview']}
  subtasks={{ done: 2, total: 4 }}
  due={<time dateTime="2026-11-04">Due Nov 4</time>}
  assignee={<Avatar name="Alex Morgan" size={24} />}
/>

// Keep only the information this item needs.
<IssueCard title="Write the release notes" />

// LaneBoard owns dragging and keyboard focus. Its card content stays static.
<LaneBoard label="Sprint board" defaultLanes={lanes}
  renderCard={card => <IssueCard title={card.title} serial={card.id}
    style={{ border: 0, padding: 0, background: 'none' }} />}
/>`,
  components: ['IssueCard'],
  props: [{ name: '…rest', type: "Omit<HTMLAttributes<HTMLDivElement>, 'title'>", description: 'Native attributes, className, style and the ref reach the outer div. Children add a final row for details or real actions.' }],
  notes: <>
    <h3>Choose the useful fields</h3>
    <p>Only <code>title</code> is required. Supply an identifier, a readable status, a priority, tags, an owner or a date where they help someone understand the work. Omitted fields leave no placeholder. The status carries text as well as colour; priority is also plain text.</p>
    <h3>Subtasks</h3>
    <p><code>subtasks</code> shows a readable completed count and total, with a decorative progress line. Counts become non-negative whole numbers; completion stops at the total. Invalid numbers become zero, and a zero total draws an empty line. Set <code>subtasks.label</code> to translate “Subtasks” or name a different checklist.</p>
    <h3>Actions and boards</h3>
    <p>Use a native link in <code>title</code> to open an issue, or a real button among the children for an action. The card itself adds no interaction. Inside <a href="/lab/slant/docs/lane-board">LaneBoard</a>, use only static content in <code>renderCard</code> and let the board own keyboard focus and dragging. Clear the inner border and padding as shown above.</p>
    <h3>Names and dates</h3>
    <p><code>assignee</code> and <code>due</code> accept content, so you can reuse Avatar, show an owner's full name, or provide a date in your own locale. Use <code>&lt;time dateTime="…"&gt;</code> when the date has a machine-readable value. IssueCard does not infer overdue status from the clock.</p>
  </>,
  a11y: [
    'Status, priority and subtask counts remain readable text; colour and the progress line are supplementary.',
    'The root adds no role or tab stop. Native links and buttons inside keep their normal keyboard behaviour.',
    'Use static title and content when the card is inside an interactive LaneBoard card.',
  ],
  related: ['lane-board', 'badge', 'avatar', 'card'],
}

export default page
