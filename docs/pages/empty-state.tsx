import { Button, Card, EmptyState, List, ListItem, SearchIcon, Stack, Text } from '@tutn/slant'
import { useEffect, useRef, useState } from 'react'
import type { DocPage } from '../types'

const checkpoints = [
  { id: 'c3', name: 'Before the auth refactor', when: '2 min ago' },
  { id: 'c2', name: 'Tests green', when: '18 min ago' },
  { id: 'c1', name: 'Session start', when: '1 h ago' },
]

function Demo() {
  const [items, setItems] = useState(checkpoints)
  // The button that was pressed disappears with the view it belonged to, so
  // focus moves to the next step: the empty state's first action, or back to
  // "Clear all".
  const clear = useRef<HTMLButtonElement>(null)
  const create = useRef<HTMLButtonElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    ;(items.length > 0 ? clear : create).current?.focus()
  }, [items])
  const update = (next: typeof checkpoints) => { moved.current = true; setItems(next) }

  return <Stack gap={14}>
    <Card title="Checkpoints" header={items.length > 0 && <Button ref={clear} size="sm" variant="ghost" onClick={() => update([])}>Clear all</Button>}>
      {items.length > 0
        ? <List>{items.map(item => <ListItem key={item.id}><Text>{item.name}</Text><Text variant="mono" muted>{item.when}</Text></ListItem>)}</List>
        : <EmptyState title="No checkpoints yet" actions={<>
            <Button ref={create} size="sm" variant="primary" onClick={() => update(checkpoints.slice(-1))}>Create checkpoint</Button>
            <Button size="sm" variant="ghost" onClick={() => update(checkpoints)}>Restore</Button>
          </>}>
            A checkpoint saves the workspace before each agent run, so you can roll back.
          </EmptyState>}
    </Card>
    <Card padding={false}>
      <EmptyState size="sm" titleAs="p" icon={<SearchIcon size={18} />} title="No results for “deploy”">
        Try a shorter search, or clear the filters.
      </EmptyState>
    </Card>
  </Stack>
}

// Empty state: what a view shows when there is nothing in it yet.
const page: DocPage = {
  Demo,
  usage: `import { Button, EmptyState, SearchIcon } from '@tutn/slant'

<EmptyState title="No checkpoints yet"
  actions={<Button size="sm" variant="primary" onClick={create}>Create checkpoint</Button>}>
  A checkpoint saves the workspace before each agent run, so you can roll back.
</EmptyState>

// Smaller, with your own icon, and a paragraph title inside a section that
// already has a heading.
<EmptyState size="sm" titleAs="p" icon={<SearchIcon size={18} />} title="No results for “deploy”">
  Try a shorter search, or clear the filters.
</EmptyState>`,
  components: ['EmptyState'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>EmptyState adds no focus stops of its own: the actions are ordinary buttons or links, in the tab order in the order you pass them. When a view empties because of something the reader did and the control they used goes with it (a "Clear all" button, say), move focus to the first action, as the demo does; otherwise leave focus where it is.</p>
    <h3>Accessibility</h3>
    <p>The title is a heading, <code>h3</code> unless <code>titleAs</code> says otherwise: pick the level that fits the page's outline, or <code>p</code> inside a card or panel that already has a heading. The mark above it, the default pixels or your <code>icon</code>, is decorative and hidden from screen readers, so the title has to say what is missing. The description is muted text that holds 4.5:1 in every theme. EmptyState is not a live region: if a view empties while someone is reading it, announce the change yourself, for example with an <a href="/lab/slant/docs/alert">Alert</a> and <code>announce</code>.</p>
    <h3>Direction</h3>
    <p>Everything is centred, and the layout is logical: under <code>dir="rtl"</code> the row of actions runs from the right and the pixel mark mirrors.</p>
  </>,
}

export default page
