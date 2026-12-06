import { useState } from 'react'
import { Disclosure, List, ListItem, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const questions = [
  { q: 'Does it work offline?', a: 'Yes. Tasks and checkpoints live in a local project folder and sync when you reconnect.' },
  { q: 'Can agents share context?', a: 'Every handoff carries the goal, what changed, and the next step, so the next session starts warm.' },
  { q: 'Where is my data stored?', a: 'On your machine, in plain files you can read, back up, or put under version control.' },
]

function Demo() {
  const [open, setOpen] = useState(0)
  return <Stack gap={18}>
    <List>
      {questions.map((item, index) => <ListItem key={item.q} as="li" style={{ display: 'block' }}>
        <Disclosure title={item.q} open={open === index} onOpenChange={next => setOpen(next ? index : -1)}>{item.a}</Disclosure>
      </ListItem>)}
    </List>
    <Disclosure title="An uncontrolled one" defaultOpen>
      <Text>Pass defaultOpen, or nothing, and leave the state to the component.</Text>
    </Disclosure>
  </Stack>
}

// Disclosure: expandable sections that animate open and closed.
const page: DocPage = {
  Demo,
  piece: pieceById('faq'),
  usage: `import { Disclosure, Text } from '@tutn/slant'

// Uncontrolled: it keeps its own state, starting from defaultOpen (false).
<Disclosure title="Does it work offline?" defaultOpen>
  Yes. Tasks and checkpoints live in a local project folder.
</Disclosure>

// Controlled, one open at a time: pass open, and update it in onOpenChange.
const [open, setOpen] = useState(0)
{questions.map((item, index) => <Disclosure key={item.q} title={item.q} open={open === index}
  onOpenChange={next => setOpen(next ? index : -1)}>{item.a}</Disclosure>)}

// The panel sets its own muted 13px text; pass plain text or Text, not <p>.
<Disclosure title="Where is my data stored?" heading="h2">
  <Text>On your machine, in plain files you can read and back up.</Text>
</Disclosure>`,
  components: ['Disclosure'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div.' },
  ],
}

export default page
