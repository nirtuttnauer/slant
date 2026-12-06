import { Badge, List, ListItem, Tabs, Text } from '@tutn/slant'

const activity = [
  { what: 'Checkpoint saved', when: '2m' },
  { what: 'Review requested', when: '1h' },
  { what: 'Task created', when: '3h' },
]
const files = [
  { name: 'handoff.md', size: '4 KB' },
  { name: 'schema.json', size: '18 KB' },
  { name: 'notes.txt', size: '2 KB' },
]

// Tabs with automatic activation: arrows, Home and End move between tabs, and
// an indicator slides under the selected one.
export default function TaskTabs() {
  const items = [
    {
      id: 'overview', label: 'Overview', content: <dl className="rc-facts">
        <div><dt>Task</dt><dd>TASK-24 · Persist checkpoints</dd></div>
        <div><dt>Agent</dt><dd>Aftur</dd></div>
        <div><dt>Status</dt><dd><Badge tone="accent" pixel>In review</Badge></dd></div>
      </dl>,
    },
    {
      id: 'activity', label: 'Activity', content: <List>
        {activity.map(item => <ListItem key={item.what} size="sm"><span>{item.what}</span><Text as="span" muted>{item.when}</Text></ListItem>)}
      </List>,
    },
    {
      id: 'files', label: 'Files', content: <List>
        {files.map(file => <ListItem key={file.name} size="sm"><Text variant="mono">{file.name}</Text><Text as="span" muted>{file.size}</Text></ListItem>)}
      </List>,
    },
  ]
  return <Tabs items={items} defaultValue="overview" label="Task details" />
}
