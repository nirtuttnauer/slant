# ShortcutSheet

Every shortcut in a dialog, grouped by where it works, with a search over them. Built on Dialog: the ref reaches the <dialog>, and className and style its surface. Escape in a non-empty search clears it; Escape again closes.

```tsx
import { ShortcutSheet } from '@tutn/slant'
```

- Group: navigation. Since 0.18.0, stable.
- Docs: [Shortcut sheet](https://tutn.io/lab/slant/docs/shortcut-sheet)
- Source: [react/src/navigation/ShortcutSheet.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/ShortcutSheet.tsx)

## Usage

```tsx
import { Button, KeyHints, ShortcutSheet, type Shortcut } from '@tutn/slant'

// The list a KeyHints bar takes. group is the section; description shows here only.
const shortcuts: Shortcut[] = [
  { id: 'new', keys: 'Mod+N', label: 'New task', group: 'General', onPress: create },
  { id: 'help', keys: '?', label: 'Shortcuts', group: 'General', onPress: () => setSheet(true) },
  { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move', group: 'List' },
  { id: 'rename', keys: 'F2', label: 'Rename', description: 'Rename the selected task', group: 'List', hint: false },
]

// Controlled, opened by "?" through the bar's bound keys.
const [sheet, setSheet] = useState(false)
<KeyHints shortcuts={shortcuts} bindKeys />
<ShortcutSheet shortcuts={shortcuts} open={sheet} onOpenChange={setSheet} groups={['General', 'List']} />

// Uncontrolled, from a trigger; no search for a short list.
<ShortcutSheet shortcuts={shortcuts} trigger={<Button>Keyboard shortcuts</Button>} searchable={false} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ShortcutSheet`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `shortcuts` | `readonly Shortcut[]` | **required** | The shortcuts, as data: the same list a KeyHints bar takes. Every one shows here, whatever its `hint`. |
| `open` | `boolean` | — | Whether it is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. |
| `defaultOpen` | `boolean` | `false` | Whether it starts open, when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the new state whenever it opens or closes: the trigger, Escape, the backdrop, the close button. |
| `trigger` | `ReactElement` | — | An element that opens it when clicked (a Button, say), rendered just before it with `aria-haspopup="dialog"`. |
| `title` | `ReactNode` | `'Keyboard shortcuts'` | The dialog's title, which names it. From the root's `messages.keyboardShortcuts`. |
| `groups` | `readonly string[]` | `[]` | The sections' order, by group name. Groups it doesn't list follow, in the order they first appear in `shortcuts`. |
| `searchable` | `boolean` | `true` | Shows a search field over the list, focused on opening, that filters by label, description, group and keys. |
| `className` | `string` | — | A class for the dialog surface. |
| `style` | `CSSProperties` | — | Styles for the dialog surface; `--sl-dialog-width` sets its width. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ref` | `Ref<HTMLDialogElement>` | — | Reaches the <dialog>. className and style go on it too, the dialog surface; there are no other attributes. |

## Notes

### Groups

Sections follow `groups`, then any group it doesn't list, in the order they first appear in `shortcuts`. Shortcuts without a `group` go under "General" (`messages.generalShortcuts`), together with any group of that name. Every shortcut shows, whatever its `hint`; disabled ones are muted.

### Search

The search matches, ignoring case, the label, the description, the group and the keys, both as written and as drawn: "mod+k", "ctrl+k", "⌘k" and "control" all find `Mod+K`. It is cleared each time the sheet closes. `searchable={false}` leaves it out, and focus goes to the close button on opening.

### Opening it

Pass a `trigger`, or hold `open` yourself and open it from a key: a `?` shortcut with `onPress` in a [KeyHints](https://tutn.io/lab/slant/docs/key-hints) bar bound to the page does it. While the sheet is open, a bar bound to the document leaves the sheet's keys alone, so typing `?` in its search only searches. It is a [Dialog](https://tutn.io/lab/slant/docs/dialog): Escape, the backdrop and the close button close it, and it is always rendered, so its rows are in the page's HTML.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [KeyHints](KeyHints.md): A bar of the keys that work right now: each hint is its caps and a label, and a pressable one is a button in a toolbar (one tab stop, arrows between them).

## Styles

Classes: `sl-shortcut-description`, `sl-shortcut-group`, `sl-shortcut-group-title`, `sl-shortcut-keys`, `sl-shortcut-label`, `sl-shortcut-list`, `sl-shortcut-row`, `sl-shortcut-sheet`, `sl-shortcut-sheet-body`, `sl-shortcut-sheet-close`, `sl-shortcut-sheet-empty`, `sl-shortcut-sheet-header`, `sl-shortcut-sheet-search`, `sl-shortcut-sheet-title`, `sl-shortcut-term`.

Tokens its styles read: `--sl-accent`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
