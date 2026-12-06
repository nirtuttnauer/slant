import { useState } from 'react'
import { Disclosure, List, ListItem } from '@tutn/slant'

const questions = [
  { q: 'Does it work offline?', a: 'Yes. Tasks and checkpoints live in a local project folder and sync when you reconnect.' },
  { q: 'Can agents share context?', a: 'Every handoff carries the goal, what changed, and the next step, so the next session starts warm.' },
  { q: 'Where is my data stored?', a: 'On your machine, in plain files you can read, back up, or put under version control.' },
]

// A one-open-at-a-time disclosure list.
export default function Faq() {
  const [open, setOpen] = useState(0)
  return <List>
    {questions.map((item, index) => <ListItem key={item.q} className="rc-faq-item">
      <Disclosure title={item.q} open={open === index} onOpenChange={isOpen => setOpen(isOpen ? index : -1)}>
        {item.a}
      </Disclosure>
    </ListItem>)}
  </List>
}
