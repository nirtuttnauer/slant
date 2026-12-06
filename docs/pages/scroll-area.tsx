import { Chip, List, ListItem, ScrollArea, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const events = [
  'Checkpoint saved', 'Review requested', 'Tests passed', 'Branch rebased', 'Handoff written', 'Schema changed',
  'Docs regenerated', 'Preview deployed', 'Comment resolved', 'Release tagged', 'Cache cleared', 'Task closed',
]
const tags = ['design', 'research', 'handoff', 'review', 'release', 'docs', 'infra', 'tests', 'billing', 'search', 'sync']

function Demo() {
  return <Stack gap={18}>
    <ScrollArea label="Recent activity" style={{ maxHeight: 200 }}>
      <List>
        {events.map((event, index) => <ListItem key={event} size="sm"><Text>{event}</Text><Text variant="mono" muted>{index + 1}h</Text></ListItem>)}
      </List>
    </ScrollArea>
    <ScrollArea orientation="horizontal" label="Tags" fadeSize={40}>
      <div style={{ display: 'flex', gap: 8, width: 'max-content', paddingBlock: 4 }}>
        {tags.map(tag => <Chip key={tag}>{tag}</Chip>)}
      </div>
    </ScrollArea>
  </Stack>
}

// ScrollArea: a scrolling region whose edges fade where more is hidden.
const page: DocPage = {
  Demo,
  usage: `import { List, ScrollArea } from '@tutn/slant'

// Vertical by default: give it a height, and the top and bottom fade only
// where content is hidden past them.
<ScrollArea label="Recent activity" style={{ maxHeight: 200 }}>
  <List>{rows}</List>
</ScrollArea>

// Sideways, with a longer fade; start and end follow the text direction.
<ScrollArea orientation="horizontal" fadeSize={40} label="Tags">
  <div style={{ display: 'flex', gap: 8, width: 'max-content' }}>{chips}</div>
</ScrollArea>

// Both axes, no fade: just the thin scrollbar.
<ScrollArea orientation="both" fade={false} style={{ height: 320 }}>
  <Table columns={columns} rows={rows} />
</ScrollArea>

// The ref is the scrolling element itself.
const ref = useRef<HTMLDivElement>(null)
ref.current?.scrollTo({ top: 0 })`,
  components: ['ScrollArea'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the scrolling div itself; there is no wrapper.' },
  ],
  notes: <>
    <p>ScrollArea is one element: the div that scrolls. It sets <code>data-overflow-top</code>, <code>-bottom</code>, <code>-start</code> and <code>-end</code> on the edges with content hidden past them, as it scrolls and whenever it or its first child changes size, and the stylesheet fades those edges with a mask. Start and end are logical, so under right-to-left text the start is on the right. The fade is dropped while the area has keyboard focus, so the focus ring shows in full.</p>
    <p>While its content overflows, the area is in the tab order, so the arrow keys, Page Up and Page Down can scroll it. Give it a <code>label</code> to make it a named region a screen reader can find; without one it is a plain div. Its scrollbar is the thin one, coloured from the theme.</p>
  </>,
}

export default page
