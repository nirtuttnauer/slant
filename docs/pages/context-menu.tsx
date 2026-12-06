import { useState } from 'react'
import { ContextMenu, List, ListItem, Stack, Text, type MenuItem } from '@tutn/slant'
import type { DocPage } from '../types'

const files = [{ name: 'report.pdf', size: '2.4 MB' }, { name: 'roadmap.key', size: '18 MB' }, { name: 'budget.xlsx', size: '96 KB' }]
const items: MenuItem[] = [
  { id: 'open', label: 'Open' },
  { id: 'rename', label: 'Rename' },
  { id: 'move', label: 'Move to', items: [{ id: 'inbox', label: 'Inbox' }, { id: 'archive', label: 'Archive' }] },
  { separator: true },
  { id: 'delete', label: 'Delete', shortcut: 'Del', keyshortcuts: 'Delete' },
]
const done: Record<string, string> = { open: 'Opened', rename: 'Renaming', inbox: 'Moved to Inbox:', archive: 'Moved to Archive:', delete: 'Deleted' }

// A file list whose rows are the regions (asChild, so each li stays a list
// item), with a submenu and a Delete key the hint names and the row binds.
function Demo() {
  const [last, setLast] = useState('')
  const run = (id: string, name: string) => setLast(`${done[id]} ${name}`)
  return <Stack gap={14}>
    <List aria-label="Files">
      {files.map(file => <ContextMenu key={file.name} asChild label={`Actions for ${file.name}`} items={items} onSelect={id => run(id, file.name)}>
        <ListItem size="sm" tabIndex={0} onKeyDown={event => { if (event.key === 'Delete') run('delete', file.name) }}>
          <span>{file.name}</span>
          <Text as="span" muted>{file.size}</Text>
        </ListItem>
      </ContextMenu>)}
    </List>
    <Text muted aria-live="polite">{last || 'Right-click a file, or focus one and press Shift+F10.'}</Text>
  </Stack>
}

// Context menu: Menu's list, opened at the pointer from a region.
const page: DocPage = {
  Demo,
  usage: `import { ContextMenu, type MenuItem } from '@tutn/slant'

// Data: a right-click anywhere in the region opens the menu at the pointer.
// An entry with items is a submenu.
const items: MenuItem[] = [
  { id: 'open', label: 'Open' },
  { id: 'move', label: 'Move to', items: [{ id: 'inbox', label: 'Inbox' }, { id: 'archive', label: 'Archive' }] },
  { separator: true },
  { id: 'delete', label: 'Delete', shortcut: 'Del', keyshortcuts: 'Delete' },
]
<ContextMenu label="File actions" items={items} onSelect={run}>
  <div tabIndex={0} className="file-row">report.pdf</div>
</ContextMenu>

// Parts, and asChild to make the row itself the region, with no wrapper.
<ContextMenu label="File actions" onSelect={run} asChild menu={<>
  <ContextMenu.Item id="open">Open</ContextMenu.Item>
  <ContextMenu.Sub label="Move to">
    <ContextMenu.Item id="inbox">Inbox</ContextMenu.Item>
    <ContextMenu.Item id="archive">Archive</ContextMenu.Item>
  </ContextMenu.Sub>
  <ContextMenu.Separator />
  <ContextMenu.Item id="delete">Delete</ContextMenu.Item>
</>}>
  <li tabIndex={0}>report.pdf</li>
</ContextMenu>

// It keeps its own open state; pass open and onOpenChange to control it.
// Opened that way, it hangs below the region.
<ContextMenu label="File actions" items={items} onSelect={run} open={open} onOpenChange={setOpen}>…</ContextMenu>`,
  components: ['ContextMenu'],
  props: [
    { name: 'ContextMenu.Item', type: '{ id: string; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'A plain item (menuitem). Choosing it calls onSelect(id) and closes the menu. Menu.Item itself.' },
    { name: 'ContextMenu.CheckboxItem', type: '{ id: string; checked?; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'An on/off item (menuitemcheckbox). Choosing it calls onSelect(id) and leaves the menu open.' },
    { name: 'ContextMenu.RadioItem', type: '{ id: string; checked?; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'One choice of several (menuitemradio), usually inside a ContextMenu.Group.' },
    { name: 'ContextMenu.Group', type: '{ label: string }', description: 'Wraps items in a group whose accessible name is label.' },
    { name: 'ContextMenu.Sub', type: '{ label: ReactNode; disabled?; textValue? }', description: 'An item that opens a submenu of its children beside it. label is the item’s content and names the submenu.' },
    { name: 'ContextMenu.Separator', type: '{}', description: 'A rule between groups (separator).' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the region’s div, or with asChild on the child. The region gets data-open while its menu is open. Each part forwards its ref and attributes to its own element.' },
  ],
  notes: <>
    <p>A right-click anywhere in the region opens the menu at the pointer, its start corner on the point (in right-to-left text it hangs the other way, its right edge on the point). Shift+F10 or the menu key on a focused element inside the region opens it below that element. Opened through <code>open</code> or <code>defaultOpen</code>, it hangs below the region, which is why the region keeps a box of its own. Near the bottom or the end of the viewport the list flips above the point or slides back into view, and when a container scrolls, it moves with what was clicked.</p>
    <p>Focus lands on the first item. Inside, the keys are Menu’s: the arrows move, Home and End jump, typing jumps to an item, Enter or Space chooses, ArrowRight (ArrowLeft in right-to-left) opens a submenu and the arrow back closes it. Escape closes the innermost list; closing the menu with Escape or by choosing returns focus to the element that had it before the menu opened, normally the row that was right-clicked. Tab closes it and moves on from that element. A press outside closes it; a right-click elsewhere in the region moves it there.</p>
    <p>The browser’s own context menu stays away while this one is in charge, including on the open list. <code>disabled</code> hands right-clicks and the keys back to the browser. A context menu is hard to discover, and touch browsers differ (Android opens it on a long press, iOS Safari never does), so offer the same actions somewhere visible too: a Menu button on the row, or keys like Delete, which the <code>shortcut</code> hint can name and <code>keyshortcuts</code> can announce. The hint binds nothing; handle the key yourself.</p>
  </>,
}

export default page
