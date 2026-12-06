import { useRef, useState } from 'react'
import { KeyHints, Stack, Text, type Shortcut } from '@tutn/slant'
import type { DocPage } from '../types'

const mail = ['Release notes draft', 'Design review at three', 'Sidebar drawer bug', 'Weekly digest']

// An inbox whose keys work while it has focus: the bar shows them, and each
// hint is a button that does the same.
function Demo() {
  const inboxRef = useRef<HTMLDivElement>(null)
  const [inbox, setInbox] = useState(mail)
  const [archived, setArchived] = useState<string[]>([])
  const [index, setIndex] = useState(0)
  const at = Math.max(0, Math.min(index, inbox.length - 1))
  const current = inbox[at]
  const archive = () => {
    if (!current) return
    setArchived(list => [current, ...list])
    setInbox(list => list.filter(item => item !== current))
  }
  const undo = () => {
    const [last, ...rest] = archived
    if (!last) return
    setArchived(rest)
    setInbox(list => mail.filter(item => item === last || list.includes(item)))
    setIndex(mail.filter(item => item === last || inbox.includes(item)).indexOf(last))
  }
  const shortcuts: Shortcut[] = [
    { id: 'next', keys: ['J', 'ArrowDown'], label: 'Next', onPress: () => setIndex(Math.min(at + 1, inbox.length - 1)) },
    { id: 'previous', keys: ['K', 'ArrowUp'], label: 'Previous', onPress: () => setIndex(Math.max(at - 1, 0)) },
    { id: 'archive', keys: 'E', label: 'Archive', onPress: archive },
    { id: 'undo', keys: 'Mod+Z', label: 'Undo', hint: 'secondary', onPress: undo },
    { id: 'tab', keys: 'Tab', label: 'Leave the inbox', hint: 'secondary' },
  ]
  return <Stack gap={10}>
    <div ref={inboxRef} role="group" aria-label="Inbox"
      style={{ display: 'grid', gap: 10, padding: 12, border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)' }}>
      <Text role="status">{current ? `${at + 1} of ${inbox.length}: ${current}` : 'Inbox zero.'}</Text>
      <KeyHints shortcuts={shortcuts} bindKeys={inboxRef} />
    </div>
    <Text variant="hint">Press a hint, or Tab to the bar and press J, K or E. The keys are bound to the inbox only, so the rest of the page keeps its own. The secondary tier steps aside when the bar is narrow.</Text>
  </Stack>
}

// KeyHints: a bar of the keys that work right now, each one pressable.
const page: DocPage = {
  Demo,
  usage: `import { KeyHints, ShortcutSheet, type Shortcut } from '@tutn/slant'

// One list of shortcuts as data, for the bar and the sheet.
const shortcuts: Shortcut[] = [
  { id: 'open', keys: 'Enter', label: 'Open', group: 'List', onPress: open },
  { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move', group: 'List' },   // no onPress: a hint, not a button
  { id: 'new', keys: 'Mod+N', label: 'New task', group: 'General', onPress: create },
  { id: 'search', keys: 'Mod+K', label: 'Search', group: 'General', hint: 'secondary', onPress: search },
  { id: 'help', keys: '?', label: 'Shortcuts', group: 'General', hint: 'secondary', onPress: () => setSheet(true) },
  { id: 'rename', keys: 'F2', label: 'Rename', description: 'Rename the selected task', group: 'List', hint: false },
]

// The bar, with the keys bound on the whole page.
<KeyHints shortcuts={shortcuts} bindKeys />
<ShortcutSheet shortcuts={shortcuts} open={sheet} onOpenChange={setSheet} groups={['General', 'List']} />

// Bound to one element: the keys work only while focus is inside it.
const panel = useRef<HTMLDivElement>(null)
<div ref={panel} tabIndex={-1}>
  <TaskList />
  <KeyHints shortcuts={shortcuts} bindKeys={panel} label="Task list keys" size="md" />
</div>

// No bindKeys: the bar only shows the keys and presses them; your app handles the keys.
<KeyHints shortcuts={shortcuts} />`,
  components: ['KeyHints'],
  props: [
    { name: 'Shortcut.id', type: 'string', required: true, description: 'A stable id, unique in the list.' },
    { name: 'Shortcut.keys', type: 'string | readonly string[]', required: true, description: 'The keys as text: modifiers, then the key, joined with "+" ("Mod+Shift+K", "Alt+ArrowUp", "?", "F2"). Mod is ⌘ on Apple platforms and Ctrl elsewhere. An array lists alternatives, written "↑ / ↓".' },
    { name: 'Shortcut.label', type: 'string', required: true, description: 'What it does, in a few words: the hint\'s text and the sheet\'s row.' },
    { name: 'Shortcut.description', type: 'string', description: 'A longer explanation, shown in the ShortcutSheet only.' },
    { name: 'Shortcut.group', type: 'string', description: 'Where it works: its ShortcutSheet section. Without one it goes under "General" (messages.generalShortcuts).' },
    { name: 'Shortcut.hint', type: '\'primary\' | \'secondary\' | false', default: '\'primary\'', description: 'Where the bar shows it: the primary tier, the muted secondary tier that hides when the bar is narrow, or not at all (the sheet only).' },
    { name: 'Shortcut.onPress', type: '() => void', description: 'Runs it. The hint becomes a button, and with bindKeys the keys run it too.' },
    { name: 'Shortcut.disabled', type: 'boolean', description: 'Shown muted; the button is disabled and the keys don\'t run it.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, the role="toolbar" (or "group") div.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves into the bar, to the last hint that had focus (else the first enabled one), and on out of it: the bar is one tab stop' },
    { keys: '← / →', does: 'move focus to the previous or next pressable hint; they wrap at the ends, skip disabled and hidden hints, and swap under right-to-left text' },
    { keys: 'Home / End', does: 'jump to the first or last pressable hint' },
    { keys: 'Enter / Space', does: 'press the focused hint: its onPress runs' },
    { keys: 'A shortcut\'s keys', does: 'with `bindKeys`, run its onPress, on the whole page or inside the bound element' },
  ],
  a11y: [
    'A `role="toolbar"` named `label` ("Keyboard shortcuts" by default) when any hint is pressable, else a `role="group"`. Pressable hints are native buttons with `aria-keyshortcuts`; the others are plain text.',
    'The caps are drawn with Kbd inside one `<kbd>` per combo and hidden from screen readers, which read the keys\' names instead ("Control+Shift+K", "Meta+K"), not glyphs such as ⌘ and ⇧.',
    'The secondary tier is hidden, not just squeezed, below about 32rem of the bar\'s width: out of the tab order and the arrows, and still listed in the ShortcutSheet.',
    'Keys typed into a field (input, textarea, select, contenteditable) only run shortcuts with Mod, Ctrl, Alt or Meta, so typing never fires a single-key shortcut.',
  ],
  notes: <>
    <h3>Shortcuts as data</h3>
    <p>A shortcut is <code>{'{ id, keys, label, description?, group?, hint?, onPress?, disabled? }'}</code>. The same list drives the bar and the <a href="/lab/slant/docs/shortcut-sheet">ShortcutSheet</a>: the bar shows the keys that work right now, the sheet every one of them, grouped. Swap the list as the context changes (a list focused, a dialog open) and the bar follows. <code>hint: false</code> keeps a shortcut to the sheet.</p>

    <h3>Tiers</h3>
    <p>Primary hints come first. Secondary ones follow at the inline end, muted, and step aside when the bar is narrower than about 32rem: a container query on the bar itself, so it holds before hydration too. The bar is its own container and takes its width from where it sits, so in a flex row give it room (<code>flex: 1</code>).</p>

    <h3>Binding keys</h3>
    <p><code>bindKeys</code> runs the first enabled shortcut with <code>onPress</code> whose keys (any alternative) match the keydown, and prevents its default. <code>true</code> listens on the document; a ref takes only keys pressed inside that element (the listener stays on the document, so a key a component inside already handled counts as taken). It skips keys another handler already took (<code>defaultPrevented</code>), held-down repeats, Enter and Space on a focused button or link (they press it), keys typed into a field unless the combo has Mod, Ctrl, Alt or Meta, and, on the document, keys from inside an open modal dialog that doesn't hold the bar. Shortcuts the browser keeps for itself, such as ⌘W, ⌘T and ⌘N, still bind, but the browser may take them first; prefer combos it leaves alone.</p>

    <h3>Platforms</h3>
    <p>The keys are written once, with <code>Mod</code> for the primary modifier, and drawn for the reader's platform: ⌘ ⇧ K on a Mac, Ctrl Shift K elsewhere. A server render and the first client render draw the non-Apple caps, so the markup matches, then the browser's own. A combo that doesn't parse shows as written, with one console warning in development.</p>
  </>,
  related: ['shortcut-sheet', 'kbd', 'toolbar', 'command-bar'],
}

export default page
