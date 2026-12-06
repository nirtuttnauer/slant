import { useState } from 'react'
import { Menu, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const sorts = ['Recent', 'Priority', 'Due date', 'Owner']

// The parts form for the rich sort menu, the items shorthand for the short one.
function Demo() {
  const [sort, setSort] = useState('Recent')
  const [archived, setArchived] = useState(false)
  const [last, setLast] = useState('')
  const select = (id: string) => {
    if (sorts.includes(id)) setSort(id)
    else if (id === 'archived') setArchived(value => !value)
    else setLast(id)
  }
  return <Stack gap={14}>
    <Row>
      <Menu label="Sort and filter" trigger={<><Text as="span" muted>Sort:</Text> {sort}</>} onSelect={select}>
        <Menu.Group label="Sort by">
          {sorts.map(name => <Menu.RadioItem key={name} id={name} checked={sort === name}>{name}</Menu.RadioItem>)}
        </Menu.Group>
        <Menu.Separator />
        <Menu.CheckboxItem id="archived" checked={archived}>Show archived</Menu.CheckboxItem>
        <Menu.Separator />
        <Menu.Item id="export">Export list…</Menu.Item>
        <Menu.Item id="delete" disabled>Delete list</Menu.Item>
      </Menu>
      <Menu label="More" trigger="More" placement="bottom-end" items={[{ id: 'rename', label: 'Rename' }, { id: 'duplicate', label: 'Duplicate' }]} onSelect={setLast} />
    </Row>
    <Text muted aria-live="polite">Sorted by {sort.toLowerCase()}{archived ? ', archived shown' : ''}{last ? ` · last action: ${last}` : ''}</Text>
  </Stack>
}

// Menu: a dropdown with items, radio groups, checkboxes and separators.
const page: DocPage = {
  Demo,
  piece: pieceById('menu'),
  usage: `import { Menu, type MenuItem } from '@tutn/slant'

// Parts, for rich content.
<Menu label="Sort and filter" trigger="Sort" onSelect={id => apply(id)}>
  <Menu.Group label="Sort by">
    <Menu.RadioItem id="recent" checked={sort === 'recent'}>Recent</Menu.RadioItem>
    <Menu.RadioItem id="priority" checked={sort === 'priority'}>Priority</Menu.RadioItem>
  </Menu.Group>
  <Menu.Separator />
  <Menu.CheckboxItem id="archived" checked={archived}>Show archived</Menu.CheckboxItem>
  <Menu.Sub label="Export as">
    <Menu.Item id="csv">CSV</Menu.Item>
    <Menu.Item id="pdf">PDF</Menu.Item>
  </Menu.Sub>
  <Menu.Item id="duplicate" shortcut="⌘D" keyshortcuts="Meta+D">Duplicate list</Menu.Item>
  <Menu.Item id="delete" disabled>Delete list</Menu.Item>
</Menu>

// The same as data: a run of entries sharing a group is one labelled group,
// and an entry with items is a submenu.
const items: MenuItem[] = [
  { id: 'recent', label: 'Recent', kind: 'radio', checked: sort === 'recent', group: 'Sort by' },
  { separator: true },
  { id: 'export', label: 'Export as', items: [{ id: 'csv', label: 'CSV' }, { id: 'pdf', label: 'PDF' }] },
  { id: 'delete', label: 'Delete list', disabled: true },
]
<Menu label="Sort and filter" trigger="Sort" items={items} onSelect={id => apply(id)} />

// It keeps its own open state; pass open and onOpenChange to control it.
<Menu label="More" trigger="More" placement="bottom-end" open={open} onOpenChange={setOpen} items={more} onSelect={run} />

// A long menu: maxHeight caps the list, which then scrolls, and a sticky
// group's label stays at its top while the group's items pass under it.
<Menu label="Open file" trigger="Open" maxHeight={320} onSelect={open}>
  <Menu.Group label="Recent" sticky>{recent.map(file => <Menu.Item key={file} id={file}>{file}</Menu.Item>)}</Menu.Group>
  <Menu.Group label="All files" sticky>{files.map(file => <Menu.Item key={file} id={file}>{file}</Menu.Item>)}</Menu.Group>
</Menu>
// As data, stickyGroup: true on any entry of a run makes its group sticky.`,
  components: ['Menu'],
  props: [
    { name: 'Menu.Item', type: '{ id: string; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'A plain item (menuitem); its children are the content. Choosing it calls onSelect(id) and closes the menu.' },
    { name: 'Menu.CheckboxItem', type: '{ id: string; checked?; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'An on/off item (menuitemcheckbox). Choosing it calls onSelect(id) and leaves the menu open.' },
    { name: 'Menu.RadioItem', type: '{ id: string; checked?; disabled?; textValue?; shortcut?; keyshortcuts? }', description: 'One choice of several (menuitemradio), usually inside a Menu.Group. Opening the menu from the button lands on the checked one.' },
    { name: 'shortcut', type: 'string', description: 'On any item: a hint shown at its inline end (⌘D). Hidden from assistive technology, and it binds nothing: handle the key yourself.' },
    { name: 'keyshortcuts', type: 'string', description: 'On any item: the key you bind, as aria-keyshortcuts spells it (Meta+D), so screen readers announce it.' },
    { name: 'Menu.Group', type: '{ label: string; sticky? }', description: 'Wraps items in a group whose accessible name is label. sticky also shows label as a heading that stays at the top of a scrolling menu while the group’s items pass under it.' },
    { name: 'Menu.Sub', type: '{ label: ReactNode; disabled?; textValue? }', description: 'An item (menuitem with aria-haspopup) that opens a submenu of its children beside it. label is the item’s content and names the submenu. Subs nest. The ref and attributes go on the item.' },
    { name: 'Menu.Separator', type: '{}', description: 'A rule between groups (separator).' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the wrapper around the button. Each part forwards its ref and attributes to its own element.' },
  ],
  keyboard: [
    { keys: '↓ / Enter / Space', does: 'on the button, open the menu on the checked radio item, or the first' },
    { keys: '↑', does: 'on the button, opens the menu on the last item' },
    { keys: '↓ / ↑', does: 'move to the next or previous item, wrapping and skipping disabled items and group headings' },
    { keys: 'Home / End', does: 'jump to the first or last item' },
    { keys: 'Letters', does: 'jump to the next item starting with the letters typed within half a second' },
    { keys: 'Enter / Space', does: 'choose the item: onSelect gets its id, and the menu closes with focus back on the button (a checkbox item leaves it open)' },
    { keys: '→ (← in right-to-left)', does: 'on a Menu.Sub item, opens its submenu on the first item' },
    { keys: '← (→ in right-to-left)', does: 'in a submenu, closes it and returns to its item' },
    { keys: 'Esc', does: 'closes the innermost list, returning focus to the button or the submenu’s item' },
    { keys: 'Tab / Shift+Tab', does: 'close the whole menu and move on from the button, as if the list were not there' },
  ],
  a11y: [
    'The button has `aria-haspopup="menu"`, `aria-expanded` and, while open, `aria-controls`. The list is a `role="menu"` named by `label`, with one roving tab stop.',
    'Items are `menuitem`, `menuitemcheckbox` or `menuitemradio` with `aria-checked`; disabled ones keep their place with `aria-disabled` and the arrows pass over them.',
    'A Menu.Group is a `role="group"` named by its `label`. A sticky group’s visible heading is `aria-hidden`, because the group already carries the same name: a screen reader hears it once, on entering the group.',
    'Shortcut hints are hidden from assistive technology; `keyshortcuts` sets `aria-keyshortcuts`, which is announced.',
  ],
  notes: <>
    <h3>Keys and focus</h3>
    <p>ArrowDown, Enter or Space on the button opens the menu on the checked radio item, or the first; ArrowUp opens it on the last. Inside, the arrows move and wrap past disabled items, Home and End jump, typing jumps to the next item starting with those letters, and Enter or Space chooses. Escape closes it and returns focus to the button; Tab closes it and moves on to the next control as if the list were not there. A press outside, or focus moving elsewhere, closes it too.</p>
    <h3>Submenus</h3>
    <p>A <code>Menu.Sub</code> item shows a chevron and opens its submenu beside it, at the inline end, on ArrowRight (ArrowLeft in right-to-left), Enter, Space or a click, landing on its first item; resting the pointer on it opens the submenu after a moment and leaves focus on the item. ArrowLeft (ArrowRight in right-to-left) or Escape closes only that submenu and returns to its item, and moving to another item of the parent list closes it too. Choosing anywhere in the tree closes all of it and returns focus to the button; Tab closes all of it and moves on; a press outside every open list closes all of it. A submenu with no room at the inline end opens on the other side. Shortcut hints are only hints: bind the keys yourself and name them with <code>keyshortcuts</code>.</p>
    <h3>Long menus and sticky groups</h3>
    <p><code>maxHeight</code> caps the list in pixels; past it, the list scrolls inside itself. A <code>Menu.Group</code> with <code>sticky</code> (or a run of entries where one sets <code>stickyGroup</code>) shows its label as a small heading above its items, on the menu’s own surface with a hairline under it. While the list scrolls, the heading stays at its top and the group’s items pass under it, until the group ends and the next group’s heading takes its place. An item the arrows reach scrolls clear of the heading. A list holding a sticky group scrolls even without <code>maxHeight</code>, stopping at the viewport’s height. Groups without <code>sticky</code> show no heading, as before: their label only names them.</p>
    <h3>Placement</h3>
    <p>The list renders in a portal at the end of the body, carrying its root’s theme, direction and density, so an <code>overflow: hidden</code> box or a stacking context around the menu cannot clip it. It hangs from the side <code>placement</code> names and flips to the other side when that one lacks room. Without <code>open</code> the menu keeps its own state, starting from <code>defaultOpen</code>.</p>
  </>,
  related: ['split-button', 'context-menu', 'command-bar', 'select'],
}

export default page
