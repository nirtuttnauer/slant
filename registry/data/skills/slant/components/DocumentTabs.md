# DocumentTabs

Tabs for open documents, as in an editor. Manual activation: the arrows only move focus (a document can be slow to open), Enter or Space selects. Each tab closes from its close control (beside the tab, since a tab's children are presentational), Delete or a middle click; the tabs reorder by drag or Alt+Arrow keys; the ones that don't fit are reached from the open-tabs menu. The app owns `items`, so closing, adding and reordering are requests it carries out.

```tsx
import { DocumentTabs } from '@tutn/slant'
```

- Group: navigation. Since 0.18.0, stable.
- Docs: [Document tabs](https://tutn.io/lab/slant/docs/document-tabs)
- Source: [react/src/navigation/DocumentTabs.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/DocumentTabs.tsx)

## Usage

```tsx
import { DocumentTabs, type DocumentTab } from '@tutn/slant'

// The app owns the tabs: DocumentTabs asks to close, reorder and add, and you
// update items to carry it out.
const [files, setFiles] = useState<DocumentTab[]>([
  { id: 'readme', label: 'README.md', description: 'docs/README.md' },
  { id: 'app', label: 'App.tsx', dirty: true },
  { id: 'home', label: 'Home', closable: false },
])
const [active, setActive] = useState<string | null>('readme')

// Controlled. Closing the selected tab calls onValueChange with its neighbour
// first, then onClose. The children are the selected document, in one tab panel.
<DocumentTabs label="Open files" items={files} value={active} onValueChange={setActive}
  onClose={id => setFiles(files => files.filter(file => file.id !== id))}
  onAdd={() => { const file = newFile(); setFiles(files => [...files, file]); setActive(file.id) }}
  onReorder={(from, to) => setFiles(files => move(files, from, to))}>
  <Editor file={active} />
</DocumentTabs>

// Uncontrolled: DocumentTabs keeps the selection, starting from defaultValue
// (the first enabled tab without it). onValueChange still reports it.
<DocumentTabs items={files} defaultValue="app" onValueChange={open}
  onClose={id => setFiles(files => files.filter(file => file.id !== id))} />

// The open-tabs menu: while the tabs don't fit (the default), always, or never.
<DocumentTabs items={files} value={active} onValueChange={setActive} overflow="always" size="sm" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DocumentTabs`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly DocumentTab[]` | **required** | The open documents, in order. The app owns them: DocumentTabs never adds or removes one itself. |
| `value` | `string \| null` | — | The selected tab's id, when controlled; `null` for none. An id that names no tab selects nothing. |
| `defaultValue` | `string \| null` | `the first enabled tab` | The tab selected first, when uncontrolled. |
| `onValueChange` | `(id: string) => void` | — | Called with a tab's id when the user selects it, and with the neighbour's id when the selected tab closes. |
| `label` | `string` | `messages.openTabs` | The tablist's accessible name. |
| `onClose` | `(id: string) => void` | — | Asks the app to close a tab: from its close control, Delete or a middle click. Remove it from `items` to complete the close. Without it no tab shows a close control. |
| `onAdd` | `() => void` | — | Adds a new-tab button after the tabs. The app adds the tab (and selects it, if it controls `value`). |
| `addLabel` | `string` | `messages.newTab` | The new-tab button's accessible name. |
| `onReorder` | `(from: number, to: number) => void` | — | Makes the tabs reorderable by drag and by Alt+Arrow keys. Called once per step with the moving tab's index and its new one, both in `items` as it stands; reorder `items` to match. |
| `overflow` | `'auto' \| 'always' \| 'never'` | `'auto'` | When the open-tabs menu button shows: while the tabs don't fit (`auto`), whenever there are two or more tabs (`always`), or never. |
| `size` | `'sm' \| 'md'` | `'md'` | The bar's height: the tabs sit on the `sm` or `md` control height. |
| `children` | `ReactNode` | — | The selected document's content, rendered in one tab panel under the bar and labelled by the selected tab. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items[]` | `DocumentTab` | — | `{ id, label, textValue?, icon?, description?, closable?, dirty?, disabled? }`. Give `textValue` when the label is not plain text: it names the tab in announcements and the menu's typeahead. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root `div.sl-document-tabs`, which holds the bar and the panel. |

## Notes

### The app owns the tabs

DocumentTabs never adds, removes or reorders a tab itself. `onClose`, `onAdd` and `onReorder` are requests: update `items` to carry them out, or don't (ask about unsaved changes first, say). When the selected tab closes, `onValueChange` hears the neighbour (the next tab, else the previous) before `onClose` hears the closed one, so the next document is chosen in the same event. `onReorder(from, to)` comes once per step, from each Alt+Arrow press and each neighbour a drag passes, with both indexes in `items` as it stands.

### Pointer

A click selects. The close control shows on the selected tab and under the pointer; a dirty tab shows its dot there until hovered. A middle click closes a tab. Dragging a tab moves it live as the pointer passes each neighbour, and Escape during the drag puts it back; a drag that moved a tab doesn't select it, so reordering never opens a document.

### Overflow

The tabs scroll sideways inside the bar, with no scrollbar, and the selected one scrolls into view whenever it changes. The open-tabs menu reaches every tab: with `overflow="auto"` its button shows while the tabs don't fit, with `"always"` whenever there are two or more, and never with `"never"`. Labels truncate at about 180px; set `--sl-document-tab-max` on the root to change that.

### Shortcuts

⌘W and ⌘T (Ctrl+W, Ctrl+T) belong to the browser, which closes and opens its own tabs before a page hears them. DocumentTabs binds neither: give your app's own close and new-tab commands keys the browser leaves alone, in a [CommandBar](https://tutn.io/lab/slant/docs/command-bar) or with [KeyHints](https://tutn.io/lab/slant/docs/key-hints), and call your `onClose` and `onAdd` from them. In a desktop shell such as Electron or Tauri, the app can take them back.

### Tabs or DocumentTabs

For a fixed set of sections, use [Tabs](https://tutn.io/lab/slant/docs/tabs): automatic activation, an indicator, a panel per tab. DocumentTabs is for a changing set of documents the user opens, closes and arranges, with one panel for the selected one.

## Styles

Classes: `sl-document-tab`, `sl-document-tab-button`, `sl-document-tab-close`, `sl-document-tab-dirty`, `sl-document-tab-icon`, `sl-document-tab-label`, `sl-document-tabs`, `sl-document-tabs-add`, `sl-document-tabs-bar`, `sl-document-tabs-entry`, `sl-document-tabs-entry-detail`, `sl-document-tabs-entry-dirty`, `sl-document-tabs-entry-icon`, `sl-document-tabs-entry-label`, `sl-document-tabs-entry-text`, `sl-document-tabs-list`, `sl-document-tabs-overflow`, `sl-document-tabs-panel`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-control-md`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-document-tab-max`, `--sl-duration-fast`, `--sl-focus-ring`, `--sl-focus-ring-width`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-radius-small`, `--sl-shadow-sm`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
