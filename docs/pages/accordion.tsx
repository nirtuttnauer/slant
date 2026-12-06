import { useState } from 'react'
import { Accordion, Badge, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const questions = [
  { id: 'offline', title: 'Does it work offline?', content: 'Yes. Tasks and checkpoints live in a local project folder and sync when you reconnect.' },
  { id: 'context', title: 'Can agents share context?', content: 'Every handoff carries the goal, what changed, and the next step, so the next session starts warm.' },
  { id: 'data', title: 'Where is my data stored?', content: 'On your machine, in plain files you can read, back up, or put under version control.' },
]

function Demo() {
  const [open, setOpen] = useState<string[]>(['offline'])
  return <Stack gap={18}>
    <Accordion items={questions} value={open} onValueChange={setOpen} />
    <Accordion multiple defaultValue={['shortcuts']}>
      <Accordion.Item value="shortcuts" title="Keyboard shortcuts">
        <Text>Up and Down move between the toggles, Home and End jump to the first and last.</Text>
      </Accordion.Item>
      <Accordion.Item value="sync" title={<>Sync <Badge mono>soon</Badge></>} disabled>
        <Text>Not available yet.</Text>
      </Accordion.Item>
      <Accordion.Item value="export" title="Export">
        <Text>Markdown, JSON, or a zip of the whole project folder.</Text>
      </Accordion.Item>
    </Accordion>
  </Stack>
}

// Accordion: a group of disclosures, one open at a time or several.
const page: DocPage = {
  Demo,
  usage: `import { Accordion, Text } from '@tutn/slant'

// Uniform sections: an items array.
const items = [
  { id: 'offline', title: 'Does it work offline?', content: 'Yes, and it syncs when you reconnect.' },
  { id: 'data', title: 'Where is my data stored?', content: 'On your machine, in plain files.' },
  { id: 'sync', title: 'Sync', content: 'Not available yet.', disabled: true },
]

// Uncontrolled: starts from defaultValue (nothing open when omitted).
<Accordion items={items} defaultValue={['offline']} />
// Controlled: you hold the open ids. One at a time unless multiple.
const [open, setOpen] = useState<string[]>([])
<Accordion items={items} value={open} onValueChange={setOpen} />

// One item always open: its toggle can't close it, and says so with aria-disabled.
<Accordion items={items} defaultValue={['offline']} collapsible={false} />

// Rich sections: the compound part, several open at once, in the outline as h2s.
<Accordion multiple heading="h2">
  <Accordion.Item value="shortcuts" title="Keyboard shortcuts">
    <Text>Up and Down move between the toggles.</Text>
  </Accordion.Item>
  <Accordion.Item value="export" title="Export">
    <Text>Markdown, JSON, or a zip of the project folder.</Text>
  </Accordion.Item>
</Accordion>`,
  components: ['Accordion'],
  props: [
    { name: 'Accordion.Item value', type: 'string', required: true, description: 'Which item this is: the id the accordion\'s value carries.' },
    { name: 'Accordion.Item title', type: 'ReactNode', required: true, description: 'The toggle\'s visible text.' },
    { name: 'Accordion.Item disabled', type: 'boolean', description: 'Takes the item\'s toggle out of clicks, keys and the tab order.' },
    { name: 'Accordion.Item heading', type: '\'h2\' | \'h3\' | \'h4\' | \'div\'', description: 'The element wrapping this item\'s toggle; the accordion\'s heading by default.' },
    { name: 'Accordion.Item toggleProps', type: 'ButtonHTMLAttributes', description: 'Extra attributes for the toggle button, as on Disclosure.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root div, and on each Accordion.Item\'s own root div.' },
  ],
  notes: <>
    <p>An item is <code>{'{ id, title, content, disabled? }'}</code>. The value is always an array of open ids; without <code>multiple</code> it holds at most one, and opening an item closes the other. With <code>collapsible={'{false}'}</code> the open item stays open: its toggle carries <code>aria-disabled="true"</code>, stays focusable, and a press does nothing.</p>
    <p>Each item is a <a href="/lab/slant/docs/disclosure">Disclosure</a>, so its toggle sits in a heading (<code>h3</code> by default; pick the level that fits the page with <code>heading</code>) and controls its panel with <code>aria-expanded</code>. Every toggle stays in the tab order. Up and Down move between this accordion's toggles and wrap at the ends; Home and End jump to the first and last. Disabled toggles are skipped, and a nested accordion's toggles keep their own keys.</p>
  </>,
}

export default page
