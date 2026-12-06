# Tree

The APG tree view, single selection. Up and Down walk the visible items, Home and End jump, Right opens a parent then enters it, Left closes it then climbs to the parent (the two swap under RTL), `*` opens every sibling, typing jumps to an item, Enter selects and acts, Space selects. One item is in the tab order: the focused one, else the selected one while it's shown, else the first. With loadChildren, a parent's children can arrive later. The ref and other attributes go on the `role="tree"` list.

```tsx
import { Tree } from '@tutn/slant'
```

- Group: navigation. Since 0.7.0, stable.
- Docs: [Tree](https://tutn.io/lab/slant/docs/tree)
- Source: [react/src/navigation/Tree.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/Tree.tsx)

## Usage

```tsx
import { Badge, Button, ContextMenu, FileIcon, FolderIcon, TrashIcon, Tree, type TreeNode } from '@tutn/slant'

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
</Tree>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Tree`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TreeNode[]` | — | The nodes as data, for a uniform tree. Leave it out and compose `Tree.Item`s as children instead. |
| `children` | `ReactNode` | — | The compound form, used when there are no `items`: `Tree.Item`s, nested for children. |
| `label` | `string` | — | The tree's accessible name. Required, unless `aria-labelledby` names the tree instead. |
| `value` | `string \| null` | — | The selected node's id, or `null` for none. Pass it with onValueChange to control the selection. |
| `defaultValue` | `string \| null` | `null` | The node selected at first, when uncontrolled. |
| `onValueChange` | `(id: string) => void` | — | Called with a node's id when the user selects it: a click, Enter, Space, or a move with `selectionFollowsFocus`. |
| `expanded` | `string[]` | — | The ids of the open parents. Pass it with onExpandedChange to control which are open. |
| `defaultExpanded` | `string[]` | `[]` | The parents open at first, when uncontrolled. |
| `onExpandedChange` | `(ids: string[]) => void` | — | Called with the ids of every open parent whenever one opens or closes. |
| `selectionFollowsFocus` | `boolean` | `false` | The arrow keys, Home, End and typeahead select the item they move to, as well as focusing it. |
| `onAction` | `(id: string) => void` | — | Called with a node's id on Enter or a double click: open a file, say. Enter also selects the node. |
| `loadChildren` | `(id: string) => Promise<unknown> \| void` | — | Fetches a parent's children the first time it opens, by any path: a click, Right, `*`, or an `expanded` that lists it at mount. It waits on data nodes with `hasChildren` and no `children`, and on `Tree.Item`s marked `parent` with no nested items. Supply the children by updating `items` (or the nested items). Return a promise to show the parent busy until it settles and, if it rejects, a row that retries; a function that returns nothing is done at once. The tree never asks twice for an id that loaded. |
| `size` | `'sm' \| 'md'` | `'sm'` | The row height, on the control scale. `sm` is the dense row of a desktop sidebar. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Tree.Item id` | `string` | **required** | The node's id, unique in the tree: what the tree's value, expanded and callbacks carry. |
| `Tree.Item label` | `ReactNode` | **required** | The row's visible content. |
| `Tree.Item icon` | `ReactNode` | — | A leading glyph, such as a folder or a file. Decorative: the label names the item. |
| `Tree.Item status` | `ReactNode` | — | A short status after the label, such as a badge, a count or a state word. It is part of the item's name. |
| `Tree.Item actions` | `ReactNode` | — | Controls at the row's inline end, shown while the row is hovered or the item has focus. A pointer shortcut: out of the tab order and hidden from screen readers, so give the same actions a keyboard path too. |
| `Tree.Item disabled` | `boolean` | — | Skipped by the arrow keys and typeahead, and can't be selected, opened or acted on. It stays visible. |
| `Tree.Item textValue` | `string` | — | The text typeahead matches, when the label is not plain text. |
| `Tree.Item parent` | `boolean` | — | Makes the item a parent without children, such as an empty folder. Nested items make it a parent anyway. With the tree's loadChildren, a parent with no nested items is one whose children are still to load. |
| `Tree.Item children` | `ReactNode` | — | Nested Tree.Items, rendered only while the item is open. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on the tree's role="tree" list, and on each Tree.Item's role="treeitem" li. |

## Notes

### Nodes

A node is `{ id, label, children?, hasChildren?, icon?, status?, actions?, disabled?, textValue? }`. Children of a closed parent are not rendered, so the keys, typeahead and the page's find only see what is shown. Selection is single: `value` is an id or `null`. Each treeitem carries its node's id as `data-value`, which tells a ContextMenu around the tree which row it opened on.

### Focus and selection

A click on a row selects and focuses it; a click on the chevron opens or closes without selecting. One item is in the tab order: the focused one, else the selected one while it is shown, else the first. When a parent closes over the focused item, focus moves to that parent. Disabled items stay visible but are skipped and can't be selected. With `selectionFollowsFocus`, every move selects too.

### Children on demand

With `loadChildren`, a parent can open before its children exist: a data node with `hasChildren` and no `children`, or a `Tree.Item` marked `parent` with no nested items (`children: []` is a loaded, empty parent). The first time it opens, by a click, Right, `*` or an `expanded` that lists it at mount, the tree calls `loadChildren(id)`; you add the children to `items` (or render the nested items), and the tree never asks again for an id that loaded. While the promise is pending, the parent is busy and shows a spinner where its children will go. If it rejects, the parent shows one child row reading the failure and Retry: Enter, Space or a click asks again. A function that returns nothing counts as loaded at once. The tree remembers each id's state only while it is mounted.

### Status and actions

`status` sits after the label and is read with it: a git letter, a count, "Running". `actions` sit at the row's inline end, keep their place while hidden so the text never moves, and show while the row is hovered or the item has focus. A click on them never selects, opens or acts on the row, and their controls are kept out of the tab order, so the tree stays one tab stop. That makes them a pointer shortcut only: offer the same actions from the keyboard, as the demo does with a ContextMenu (Shift+F10 or the menu key on the focused item).

## Keyboard

| Keys | Does |
| --- | --- |
| ↑ / ↓ | moves between the folders in the tree |
| ← / → | closes or opens a folder in the tree; on the handle, resizes the panes |
| Enter | opens the focused folder, in the tree or the table |
| Space | checks or unchecks the focused row |
| Shift + click | checks every row between the last one and this one |
| Escape | closes a row's menu and returns to its button |

## Accessibility

- The tree is a `tree` of `treeitem`s with `aria-expanded`; the open folder is its one selected item.
- Each row's checkbox and menu button are named after the row, and the header checkbox turns mixed when only some rows are checked.
- Every action reads out through a polite status line, and when rows go away focus moves to the table rather than the page.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.
- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [ContextMenu](ContextMenu.md): Menu's list, opened from a region instead of a button: by a right-click (or a long press) at the pointer, or by Shift+F10 or the menu key below the focused element.

## Lab recipes

- [File browser](https://tutn.io/lab/file-browser): A project's folders in a tree beside the open folder's files, with its path above, a bar for the checked rows, and a menu on every row. SwiftUI twin: `FileBrowser`.

## Styles

Classes: `sl-tree`, `sl-tree-actions`, `sl-tree-chevron`, `sl-tree-error`, `sl-tree-group`, `sl-tree-icon`, `sl-tree-item`, `sl-tree-label`, `sl-tree-loading`, `sl-tree-loading-mark`, `sl-tree-retry`, `sl-tree-row`, `sl-tree-status`, `sl-tree-twisty`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-control-md`, `--sl-control-sm`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-focus-ring`, `--sl-focus-ring-width`, `--sl-font-mono`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-sm`, `--sl-surface-2`, `--sl-text`, `--sl-tree-indent`, `--sl-tree-level`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
