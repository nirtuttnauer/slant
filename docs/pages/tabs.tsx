import { useState } from 'react'
import { Badge, List, ListItem, Stack, Tabs, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Tab = 'overview' | 'activity' | 'files'

function Demo() {
  const [tab, setTab] = useState<Tab>('overview')
  const items = [
    { id: 'overview' as const, label: 'Overview', content: <List divided={false}>
      <ListItem size="sm"><Text muted>Task</Text><Text variant="mono">TASK-24</Text></ListItem>
      <ListItem size="sm"><Text muted>Status</Text><Badge tone="accent" pixel>In review</Badge></ListItem>
    </List> },
    { id: 'activity' as const, label: 'Activity', content: <List>
      <ListItem size="sm"><Text>Checkpoint saved</Text><Text muted>2m</Text></ListItem>
      <ListItem size="sm"><Text>Review requested</Text><Text muted>1h</Text></ListItem>
    </List> },
    { id: 'files' as const, label: 'Files', content: <List>
      <ListItem size="sm"><Text variant="mono">handoff.md</Text><Text muted>4 KB</Text></ListItem>
      <ListItem size="sm"><Text variant="mono">schema.json</Text><Text muted>18 KB</Text></ListItem>
    </List> },
  ]
  return <Stack gap={14}>
    <Tabs items={items} value={tab} onValueChange={setTab} label="Task details" />
    <Text variant="hint">Arrow keys, Home and End move between tabs and activate them; the indicator slides under the selected one.</Text>
  </Stack>
}

// Tabs: a tablist with a sliding indicator and arrow-key navigation.
const page: DocPage = {
  Demo,
  piece: pieceById('tabs'),
  usage: `import { Badge, Tabs } from '@tutn/slant'

// Uniform tabs: an items array.
const items = [
  { id: 'overview', label: 'Overview', content: <Overview /> },
  { id: 'activity', label: 'Activity', content: <Activity /> },
  { id: 'files', label: 'Files', content: <Files />, disabled: true },
] as const

// Uncontrolled: starts at defaultValue (the first enabled tab when omitted).
<Tabs items={items} defaultValue="overview" label="Task details" />
// Controlled: you hold the value.
<Tabs items={items} value={tab} onValueChange={setTab} label="Task details" />

// Rich tabs: the compound parts, here as a column beside the panels.
<Tabs defaultValue="activity" orientation="vertical">
  <Tabs.List label="Task details">
    <Tabs.Tab value="overview">Overview</Tabs.Tab>
    <Tabs.Tab value="activity">Activity <Badge mono>3</Badge></Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="overview"><Overview /></Tabs.Panel>
  <Tabs.Panel value="activity"><Activity /></Tabs.Panel>
</Tabs>`,
  components: ['Tabs'],
  props: [
    { name: 'Tabs.List label', type: 'string', description: 'The tablist\'s accessible name; falls back to the root\'s label.' },
    { name: 'Tabs.Tab value', type: 'string', required: true, description: 'Which tab this is; the Tabs.Panel with the same value is its panel.' },
    { name: 'Tabs.Tab disabled', type: 'boolean', description: 'Takes the tab out of clicks and arrow keys.' },
    { name: 'Tabs.Panel value', type: 'string', required: true, description: 'The Tabs.Tab this panel belongs to.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on each part\'s own element: the root div, the tablist div, the tab button and the panel div.' },
  ],
  notes: <>
    <p>An item is <code>{'{ id, label, content, disabled? }'}</code>; the ids type <code>value</code> and <code>onValueChange</code>. Activation is automatic: the arrows select as they move, and skip disabled tabs. In a row, left and right swap under right-to-left text; in a column, up and down move.</p>
    <p>Every panel stays mounted, so its state survives a tab switch, and the unselected ones are <code>hidden</code>. The indicator follows the selected tab whenever the list or a tab changes size.</p>
  </>,
}

export default page
