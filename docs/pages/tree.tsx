import { useRef, useState, type SyntheticEvent } from 'react'
import {
  Badge, Button, ContextMenu, FileIcon, FileTextIcon, FolderIcon, ImageIcon, PencilIcon, Stack, Text, TrashIcon, Tree, type TreeNode,
} from '@tutn/slant'
import type { DocPage } from '../types'

const folder = <FolderIcon size={14} />
const file = <FileIcon size={14} />
const files: TreeNode[] = [
  { id: 'src', label: 'src', icon: folder, children: [
    { id: 'components', label: 'components', icon: folder, children: [
      { id: 'button', label: 'Button.tsx', icon: file, status: <Badge mono tone="warning">M</Badge> },
      { id: 'tree', label: 'Tree.tsx', icon: file, status: <Badge mono tone="success">A</Badge> },
    ] },
    { id: 'styles', label: 'styles', icon: folder, children: [] },
    { id: 'index', label: 'index.ts', icon: file },
  ] },
  { id: 'packages', label: 'packages', icon: folder, hasChildren: true },
  { id: 'assets', label: 'assets', icon: folder, children: [
    { id: 'logo', label: 'logo.svg', icon: <ImageIcon size={14} /> },
  ] },
  { id: 'readme', label: 'README.md', icon: <FileTextIcon size={14} /> },
  { id: 'lockfile', label: 'package-lock.json', icon: file, disabled: true },
]
// What the packages folder lists once it has loaded.
const packages: TreeNode[] = [
  { id: 'slant', label: 'slant', icon: folder, children: [] },
  { id: 'slant-mcp', label: 'slant-mcp', icon: folder, children: [] },
]

const fileActions = [{ id: 'rename', label: 'Rename' }, { id: 'delete', label: 'Delete' }]
const without = (nodes: TreeNode[], id: string): TreeNode[] => nodes.filter(node => node.id !== id)
  .map(node => node.children ? { ...node, children: without(node.children, id) } : node)
const nameOf = (nodes: TreeNode[], id: string): string | undefined => {
  for (const node of nodes) {
    if (node.id === id) return typeof node.label === 'string' ? node.label : id
    const found = node.children && nameOf(node.children, id)
    if (found) return found
  }
  return undefined
}

function Demo() {
  const [nodes, setNodes] = useState(files)
  const [selected, setSelected] = useState<string | null>('tree')
  const [last, setLast] = useState<string | null>(null)
  // The row a right-click or Shift+F10 opened the menu on.
  const row = useRef<string | undefined>(undefined)
  const aim = (event: SyntheticEvent) => {
    row.current = (event.target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.value
  }
  const run = (action: string, id: string | undefined) => {
    if (!id) return
    setLast(`${action === 'delete' ? 'Deleted' : 'Renaming'} ${nameOf(nodes, id) ?? id}`)
    if (action === 'delete') setNodes(current => without(current, id))
  }
  // The packages folder takes a moment to list.
  const loadChildren = (id: string) => new Promise(resolve => setTimeout(resolve, 800))
    .then(() => setNodes(current => current.map(node => node.id === id ? { ...node, children: packages } : node)))
  // Each file row gets a pointer shortcut for the context menu's actions.
  const withActions = (list: TreeNode[]): TreeNode[] => list.map(node => node.children || node.hasChildren
    ? { ...node, children: node.children && withActions(node.children) }
    : node.disabled ? node : { ...node, actions: <>
      <Button size="sm" variant="ghost" icon aria-label="Rename" onClick={() => run('rename', node.id)}><PencilIcon size={14} /></Button>
      <Button size="sm" variant="ghost" icon aria-label="Delete" onClick={() => run('delete', node.id)}><TrashIcon size={14} /></Button>
    </> })
  return <Stack gap={14}>
    <ContextMenu label="File actions" items={fileActions} onSelect={action => run(action, row.current)} onContextMenu={aim} onKeyDown={aim}>
      <Tree items={withActions(nodes)} label="Project files" value={selected} onValueChange={setSelected}
        defaultExpanded={['src', 'components']} loadChildren={loadChildren} style={{ maxWidth: 320 }} />
    </ContextMenu>
    <Text variant="hint">Selected: {selected ?? 'nothing'}{last ? `. ${last}` : ''}. Arrows move, Right and Left open and close, and packages loads as it opens. Hover a file for its actions, or press Shift+F10 on it.</Text>
  </Stack>
}

// Tree: the APG tree view, with roving focus, typeahead and arrow keys that open and close.
const page: DocPage = {
  Demo,
  usage: `import { Badge, Button, ContextMenu, FileIcon, FolderIcon, TrashIcon, Tree, type TreeNode } from '@tutn/slant'

// Uniform nodes: an items array. A node with children (even []) is a parent.
const files: TreeNode[] = [
  { id: 'src', label: 'src', icon: <FolderIcon size={14} />, children: [
    { id: 'button', label: 'Button.tsx', icon: <FileIcon size={14} /> },
  ] },
  { id: 'empty', label: 'empty', icon: <FolderIcon size={14} />, children: [] },
  { id: 'lockfile', label: 'package-lock.json', disabled: true },
]

// Uncontrolled: the tree keeps its own selection and open parents.
<Tree items={files} label="Project files" defaultValue="button" defaultExpanded={['src']} />

// Controlled: you hold both. onAction fires on Enter and on a double click.
<Tree items={files} label="Project files"
  value={selected} onValueChange={setSelected}
  expanded={expanded} onExpandedChange={setExpanded}
  onAction={openFile} />

// Children on demand: hasChildren marks a parent whose children aren't loaded.
// loadChildren runs the first time it opens, however it opens; supply the
// children by updating items. A rejected promise shows a row that retries.
const [nodes, setNodes] = useState<TreeNode[]>([
  { id: 'src', label: 'src', hasChildren: true },
  { id: 'readme', label: 'README.md' },
])
<Tree items={nodes} label="Project files" loadChildren={async id => {
  const children = await listFolder(id)
  setNodes(current => withChildren(current, id, children))
}} />

// A status after the label (part of the item's name), and actions at the
// row's end, shown on hover and focus. The actions are a pointer shortcut, out
// of the tab order: give the same actions a keyboard path, such as a
// ContextMenu around the tree (Shift+F10, the menu key, or a right-click).
const row = useRef<string>()
// Each treeitem carries its node's id as data-value.
const aim = (event: SyntheticEvent) => {
  row.current = (event.target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.value
}
<ContextMenu label="File actions" items={[{ id: 'rename', label: 'Rename' }, { id: 'delete', label: 'Delete' }]}
  onSelect={action => run(action, row.current)} onContextMenu={aim} onKeyDown={aim}>
  <Tree label="Project files" items={[
    { id: 'button', label: 'Button.tsx', status: <Badge mono tone="warning">M</Badge>,
      actions: <Button size="sm" variant="ghost" icon aria-label="Delete" onClick={() => run('delete', 'button')}>
        <TrashIcon size={14} />
      </Button> },
  ]} />
</ContextMenu>

// Rich rows: the compound form. Nested items make a parent; parent marks an
// empty one, or, with loadChildren, one whose nested items come later.
<Tree label="Project files" defaultExpanded={['src']} loadChildren={loadFolder}>
  <Tree.Item id="src" label="src" icon={<FolderIcon size={14} />}>
    <Tree.Item id="button" label={<>Button.tsx <Badge mono>M</Badge></>} textValue="Button.tsx" />
  </Tree.Item>
  <Tree.Item id="assets" label="assets" parent status="3 files">
    {assets?.map(asset => <Tree.Item key={asset.id} id={asset.id} label={asset.name} />)}
  </Tree.Item>
</Tree>`,
  components: ['Tree'],
  props: [
    { name: 'Tree.Item id', type: 'string', required: true, description: 'The node\'s id, unique in the tree: what the tree\'s value, expanded and callbacks carry.' },
    { name: 'Tree.Item label', type: 'ReactNode', required: true, description: 'The row\'s visible content.' },
    { name: 'Tree.Item icon', type: 'ReactNode', description: 'A leading glyph, such as a folder or a file. Decorative: the label names the item.' },
    { name: 'Tree.Item status', type: 'ReactNode', description: 'A short status after the label, such as a badge, a count or a state word. It is part of the item\'s name.' },
    { name: 'Tree.Item actions', type: 'ReactNode', description: 'Controls at the row\'s inline end, shown while the row is hovered or the item has focus. A pointer shortcut: out of the tab order and hidden from screen readers, so give the same actions a keyboard path too.' },
    { name: 'Tree.Item disabled', type: 'boolean', description: 'Skipped by the arrow keys and typeahead, and can\'t be selected, opened or acted on. It stays visible.' },
    { name: 'Tree.Item textValue', type: 'string', description: 'The text typeahead matches, when the label is not plain text.' },
    { name: 'Tree.Item parent', type: 'boolean', description: 'Makes the item a parent without children, such as an empty folder. Nested items make it a parent anyway. With the tree\'s loadChildren, a parent with no nested items is one whose children are still to load.' },
    { name: 'Tree.Item children', type: 'ReactNode', description: 'Nested Tree.Items, rendered only while the item is open.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the tree\'s role="tree" list, and on each Tree.Item\'s role="treeitem" li.' },
  ],
  keyboard: [
    { keys: '↓ / ↑', does: 'moves to the next or previous visible item, skipping disabled ones, without wrapping' },
    { keys: 'Home / End', does: 'moves to the first or last visible item' },
    { keys: '→', does: 'opens a closed parent, loading its children the first time with loadChildren; on an open parent, moves to its first child (or the retry row). ← under right-to-left' },
    { keys: '←', does: 'closes an open parent; otherwise moves to the item\'s parent. → under right-to-left' },
    { keys: '*', does: 'opens every parent among the focused item\'s siblings, loading any that aren\'t loaded' },
    { keys: 'Enter', does: 'selects the item and calls onAction; on the retry row, loads the children again' },
    { keys: 'Space', does: 'selects the item; on the retry row, loads the children again' },
    { keys: 'Letters', does: 'move to the next visible item whose text starts with the letters typed' },
    { keys: 'Tab', does: 'leaves the tree: one item is a tab stop, and the rows\' actions are none' },
  ],
  a11y: [
    'The list is a `tree` named by `label` (or `aria-labelledby`); each item is a `treeitem` with `aria-level`, `aria-selected`, and `aria-expanded` on parents. Open children sit in a `group` inside their parent, which browsers leave out of the parent\'s name.',
    'An item is named from its row: the label, then the `status`. The icon, the chevron and the `actions` are `aria-hidden`.',
    'While a parent\'s children load, the parent is `aria-busy="true"` and the spinner where they will appear is hidden. A failed load is announced politely, and the parent gets one child `treeitem` reading "Couldn’t load" and "Retry", which the arrow keys reach like any child.',
    'The `actions` are a pointer shortcut: Tree sets `tabIndex={-1}` on every control inside them after each render, and they show only while the row is hovered or the item has focus. Anyone on a keyboard or a screen reader needs the same actions another way: a ContextMenu around the tree, `onAction`, or a toolbar acting on the selected item.',
    'Disabled items keep `aria-disabled="true"`, stay in the reading order, and are skipped by the keys.',
  ],
  notes: <>
    <h3>Nodes</h3>
    <p>A node is <code>{'{ id, label, children?, hasChildren?, icon?, status?, actions?, disabled?, textValue? }'}</code>. Children of a closed parent are not rendered, so the keys, typeahead and the page's find only see what is shown. Selection is single: <code>value</code> is an id or <code>null</code>. Each treeitem carries its node's id as <code>data-value</code>, which tells a ContextMenu around the tree which row it opened on.</p>

    <h3>Focus and selection</h3>
    <p>A click on a row selects and focuses it; a click on the chevron opens or closes without selecting. One item is in the tab order: the focused one, else the selected one while it is shown, else the first. When a parent closes over the focused item, focus moves to that parent. Disabled items stay visible but are skipped and can't be selected. With <code>selectionFollowsFocus</code>, every move selects too.</p>

    <h3>Children on demand</h3>
    <p>With <code>loadChildren</code>, a parent can open before its children exist: a data node with <code>hasChildren</code> and no <code>children</code>, or a <code>Tree.Item</code> marked <code>parent</code> with no nested items (<code>children: []</code> is a loaded, empty parent). The first time it opens, by a click, Right, <code>*</code> or an <code>expanded</code> that lists it at mount, the tree calls <code>loadChildren(id)</code>; you add the children to <code>items</code> (or render the nested items), and the tree never asks again for an id that loaded. While the promise is pending, the parent is busy and shows a spinner where its children will go. If it rejects, the parent shows one child row reading the failure and Retry: Enter, Space or a click asks again. A function that returns nothing counts as loaded at once. The tree remembers each id's state only while it is mounted.</p>

    <h3>Status and actions</h3>
    <p><code>status</code> sits after the label and is read with it: a git letter, a count, "Running". <code>actions</code> sit at the row's inline end, keep their place while hidden so the text never moves, and show while the row is hovered or the item has focus. A click on them never selects, opens or acts on the row, and their controls are kept out of the tab order, so the tree stays one tab stop. That makes them a pointer shortcut only: offer the same actions from the keyboard, as the demo does with a ContextMenu (Shift+F10 or the menu key on the focused item).</p>
  </>,
  related: ['context-menu', 'menu', 'spinner', 'table-of-contents'],
}

export default page
