import { Button, CommandIcon, ShortcutSheet, Stack, Text, type Shortcut } from '@tutn/slant'
import type { DocPage } from '../types'

const shortcuts: Shortcut[] = [
  { id: 'search', keys: 'Mod+K', label: 'Search', group: 'General' },
  { id: 'new', keys: 'Alt+N', label: 'New task', group: 'General' },
  { id: 'help', keys: '?', label: 'Keyboard shortcuts', group: 'General' },
  { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move', group: 'List' },
  { id: 'open', keys: 'Enter', label: 'Open', group: 'List' },
  { id: 'rename', keys: 'F2', label: 'Rename', description: 'Rename the selected task', group: 'List' },
  { id: 'archive', keys: 'E', label: 'Archive', group: 'List', disabled: true, description: 'Nothing is selected' },
  { id: 'bold', keys: 'Mod+B', label: 'Bold', group: 'Editor' },
  { id: 'link', keys: 'Mod+Shift+K', label: 'Insert a link', group: 'Editor' },
  { id: 'save', keys: 'Mod+S', label: 'Save' },
]

// The sheet from a trigger: every shortcut, grouped, with search.
function Demo() {
  return <Stack gap={10}>
    <ShortcutSheet shortcuts={shortcuts} groups={['General', 'List']}
      trigger={<Button><CommandIcon size={14} /> Keyboard shortcuts</Button>} />
    <Text variant="hint">Type to filter by name, description, group or keys (“mod+k”, “ctrl”, “f2”). Escape clears the search, then closes the sheet. Save has no group, so it joins General.</Text>
  </Stack>
}

// ShortcutSheet: every shortcut in a dialog, grouped by where it works, with search.
const page: DocPage = {
  Demo,
  usage: `import { Button, KeyHints, ShortcutSheet, type Shortcut } from '@tutn/slant'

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
<ShortcutSheet shortcuts={shortcuts} trigger={<Button>Keyboard shortcuts</Button>} searchable={false} />`,
  components: ['ShortcutSheet'],
  props: [
    { name: 'ref', type: 'Ref<HTMLDialogElement>', description: 'Reaches the <dialog>. className and style go on it too, the dialog surface; there are no other attributes.' },
  ],
  keyboard: [
    { keys: 'Typing', does: 'filters the list, from the search field, which has focus when the sheet opens' },
    { keys: 'Escape', does: 'clears the search while it has text, then closes the sheet, with focus back where it was' },
    { keys: 'Tab / Shift+Tab', does: 'move between the search, the close button and the list (when it scrolls), and stay inside the sheet' },
  ],
  a11y: [
    'A modal Dialog named by its title ("Keyboard shortcuts" by default), with the rest of the page inert. The search field is named "Search shortcuts".',
    'Each group is a `<section>` named by its `<h3>`, holding a `<dl>`: the label (and description) in the `<dt>`, the keys in the `<dd>`.',
    'The keys read as their names ("Control+Shift+K", "ArrowUp / ArrowDown"), not as glyphs; the caps are hidden from screen readers.',
    'The number of matches is announced politely once the query settles, about 400 ms after the last keystroke; no match shows "No shortcuts for …".',
  ],
  notes: <>
    <h3>Groups</h3>
    <p>Sections follow <code>groups</code>, then any group it doesn't list, in the order they first appear in <code>shortcuts</code>. Shortcuts without a <code>group</code> go under "General" (<code>messages.generalShortcuts</code>), together with any group of that name. Every shortcut shows, whatever its <code>hint</code>; disabled ones are muted.</p>

    <h3>Search</h3>
    <p>The search matches, ignoring case, the label, the description, the group and the keys, both as written and as drawn: "mod+k", "ctrl+k", "⌘k" and "control" all find <code>Mod+K</code>. It is cleared each time the sheet closes. <code>searchable={'{false}'}</code> leaves it out, and focus goes to the close button on opening.</p>

    <h3>Opening it</h3>
    <p>Pass a <code>trigger</code>, or hold <code>open</code> yourself and open it from a key: a <code>?</code> shortcut with <code>onPress</code> in a <a href="/lab/slant/docs/key-hints">KeyHints</a> bar bound to the page does it. While the sheet is open, a bar bound to the document leaves the sheet's keys alone, so typing <code>?</code> in its search only searches. It is a <a href="/lab/slant/docs/dialog">Dialog</a>: Escape, the backdrop and the close button close it, and it is always rendered, so its rows are in the page's HTML.</p>
  </>,
  related: ['key-hints', 'dialog', 'search-field', 'kbd'],
}

export default page
