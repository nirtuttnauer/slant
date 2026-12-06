import { useId, useState } from 'react'
import { Badge, List, ListItem, Row, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const tasks = [
  { name: 'Persist checkpoints', state: 'Done', tone: 'success' },
  { name: 'Draft the handoff', state: 'Review', tone: 'warning' },
  { name: 'Run the evals', state: 'Running', tone: 'accent' },
  { name: 'Ship the release notes', state: 'Queued', tone: 'neutral' },
] as const

// A list of tasks, with the hairlines behind a switch.
function Demo() {
  const id = useId()
  const [divided, setDivided] = useState(true)
  return <Stack gap={16}>
    <Row gap={8}><Switch id={`${id}-divided`} size="sm" checked={divided} onCheckedChange={setDivided} /><Text as="label" variant="label" htmlFor={`${id}-divided`}>divided</Text></Row>
    <List divided={divided} aria-label="Tasks">
      {tasks.map(task => <ListItem key={task.name}><Text>{task.name}</Text><Badge tone={task.tone}>{task.state}</Badge></ListItem>)}
    </List>
    <Text variant="mono" muted as="p">{divided ? '<List>' : '<List divided={false}>'}</Text>
  </Stack>
}

// List: a plain list of rows, with hairlines between them or without.
const page: DocPage = {
  Demo,
  usage: `import { Badge, List, ListItem, StatCard, Text } from '@tutn/slant'

// A ul with no bullets or padding, and hairlines between the rows.
<List>
  <ListItem><Text>Persist checkpoints</Text><Badge tone="success">Done</Badge></ListItem>
  <ListItem><Text>Draft the handoff</Text><Badge tone="warning">Review</Badge></ListItem>
</List>

// No hairlines: the rows sit closer, 4px above and below each.
<List divided={false}>…</List>

// Steps in order: an ol.
<List as="ol">{steps.map(step => <ListItem key={step.id}>…</ListItem>)}</List>

// Rows that aren't a list: a div of divs.
<List as="div"><ListItem as="div">…</ListItem></List>

// Components that render an li fit too.
<List>{stats.map(stat => <StatCard key={stat.label} as="li" {...stat} />)}</List>`,
  components: ['List'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, id, aria-* and handlers go on the ul, ol or div, and so does the ref.' },
  ],
  notes: <p>List draws no box of its own: no outer border and no padding, only the hairlines between rows. The rows are <a href="/lab/slant/docs/list-item">List items</a>, which spread their content to both ends. In a divided list the first row has no hairline and no space above it, so the list starts flush with whatever comes before. Put a list in a <a href="/lab/slant/docs/card">Card</a> to give it a surface.</p>,
  a11y: [
    'The default `ul` is announced as a list with its item count. Use `as="ol"` when the order means something, and `as="div"` (with `ListItem as="div"`) when the rows aren\'t a list.',
    'List removes the bullets, and Safari\'s VoiceOver then stops announcing it as a list. Add `role="list"` where the count matters.',
    'The hairlines are borders, not separators: nothing is announced between rows. Name the list with `aria-label` or `aria-labelledby` when more than one sits on a page.',
  ],
  related: ['list-item', 'stack', 'file-list', 'layout'],
}

export default page
