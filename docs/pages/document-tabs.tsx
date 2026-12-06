import { useRef, useState } from 'react'
import { DocumentTabs, FileIcon, FileTextIcon, Stack, Text, type DocumentTab } from '@tutn/slant'
import type { DocPage } from '../types'

const opened: DocumentTab[] = [
  { id: 'readme', label: 'README.md', icon: <FileTextIcon size={14} />, description: 'docs/README.md' },
  { id: 'app', label: 'App.tsx', icon: <FileIcon size={14} />, description: 'src/App.tsx', dirty: true },
  { id: 'tabs', label: 'DocumentTabs.tsx', icon: <FileIcon size={14} />, description: 'src/navigation/DocumentTabs.tsx' },
  { id: 'styles', label: 'navigation.css', icon: <FileIcon size={14} />, description: 'src/styles/navigation.css' },
  { id: 'notes', label: 'release-notes-for-the-next-version.md', icon: <FileTextIcon size={14} /> },
]

const move = <T,>(list: readonly T[], from: number, to: number) => {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// An editor's open files: the app keeps the list and carries out every close,
// reorder and new tab; DocumentTabs asks for them.
function Demo() {
  const [files, setFiles] = useState(opened)
  const [active, setActive] = useState<string | null>('app')
  const count = useRef(0)
  const file = files.find(item => item.id === active)
  const add = () => {
    count.current += 1
    const id = `untitled-${count.current}`
    setFiles(list => [...list, { id, label: `Untitled-${count.current}`, icon: <FileTextIcon size={14} /> }])
    setActive(id)
  }
  return <Stack gap={14}>
    <DocumentTabs label="Open files" items={files} value={active} onValueChange={setActive}
      onClose={id => setFiles(list => list.filter(item => item.id !== id))}
      onReorder={(from, to) => setFiles(list => move(list, from, to))} onAdd={add}
      style={{ border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius-small)', overflow: 'hidden', maxWidth: 640 }}>
      <div style={{ padding: 16, minHeight: 72 }}>
        <Text>{file ? <>Editing <strong>{file.label}</strong>{file.description ? ` (${file.description})` : ''}.</> : 'No file open.'}</Text>
      </div>
    </DocumentTabs>
    <Text variant="hint">
      Arrows move between tabs, Enter or Space opens one. Delete or a middle click closes, Alt+Arrow keys or a drag
      reorder, and the chevron lists every tab once they don't fit.
    </Text>
  </Stack>
}

// DocumentTabs: tabs for open documents that close, reorder, overflow into a menu, and add a new one.
const page: DocPage = {
  Demo,
  usage: `import { DocumentTabs, type DocumentTab } from '@tutn/slant'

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
<DocumentTabs items={files} value={active} onValueChange={setActive} overflow="always" size="sm" />`,
  components: ['DocumentTabs'],
  props: [
    { name: 'items[]', type: 'DocumentTab', description: '`{ id, label, textValue?, icon?, description?, closable?, dirty?, disabled? }`. Give `textValue` when the label is not plain text: it names the tab in announcements and the menu\'s typeahead.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root `div.sl-document-tabs`, which holds the bar and the panel.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves into the tabs, to the selected one (else the first enabled), and on to the open-tabs and new-tab buttons: the tabs are one tab stop' },
    { keys: '← / →', does: 'move focus to the previous or next tab without selecting it; they wrap at the ends, skip disabled tabs and swap under right-to-left text' },
    { keys: 'Home / End', does: 'move focus to the first or last tab' },
    { keys: 'Enter / Space', does: 'select the focused tab' },
    { keys: 'Delete', does: 'closes the focused tab, when it is closable and `onClose` is set; focus moves to the tab that takes its place. On a Mac keyboard, Fn+Delete' },
    { keys: 'Alt+← / Alt+→', does: 'move the focused tab one place, with `onReorder`; focus stays on it and the new place is announced' },
    { keys: 'Alt+Home / Alt+End', does: 'move the focused tab to the first or last place' },
    { keys: 'Escape', does: 'during a drag, puts the tab back where the drag began' },
    { keys: 'Enter / Space / ↓', does: 'on the open-tabs button, open the menu on the selected tab; ↑ opens it on the last. The menu then follows Menu\'s keys, and choosing a tab selects and focuses it' },
  ],
  a11y: [
    'The bar is a `role="tablist"` named by `label` ("Open tabs" by default), each tab a `role="tab"` button with `aria-selected`. With children, one `role="tabpanel"` follows the bar, labelled by the selected tab, which points at it with `aria-controls`; without children there is no panel.',
    'Manual activation: the arrows move focus only, so a screen reader user hears each tab before opening it, and a slow document never opens on the way past.',
    'A tab\'s children are presentational, so the close control can\'t sit inside it. It sits beside the tab button in a `role="presentation"` wrapper, `aria-hidden` and out of the tab order (`tabIndex={-1}`, its mousedown held back so a press never moves focus): a pointer shortcut. Keyboard and screen reader users close with Delete, which closable tabs advertise with `aria-keyshortcuts="Delete"`.',
    'A dirty tab\'s name reads its label, then "Unsaved changes" (`messages.unsavedChanges`). The dot is decorative.',
    'Closing is announced politely once the app removes the tab ("App.tsx closed", `messages.tabClosed`), and so is each move ("App.tsx, moved to 2 of 5"). When focus was on the closed tab, it moves to the tab that took its place; if you had already moved on, it stays where you put it.',
    'The open-tabs button (`messages.openTabs`) and the new-tab button (`addLabel`, else `messages.newTab`) are named icon buttons. The menu lists each tab as a `menuitemradio`, the selected one checked.',
    'A tab\'s `description` is its tooltip, and its accessible description. A label cut short with no description shows its full text there instead.',
  ],
  notes: <>
    <h3>The app owns the tabs</h3>
    <p>DocumentTabs never adds, removes or reorders a tab itself. <code>onClose</code>, <code>onAdd</code> and <code>onReorder</code> are requests: update <code>items</code> to carry them out, or don't (ask about unsaved changes first, say). When the selected tab closes, <code>onValueChange</code> hears the neighbour (the next tab, else the previous) before <code>onClose</code> hears the closed one, so the next document is chosen in the same event. <code>onReorder(from, to)</code> comes once per step, from each Alt+Arrow press and each neighbour a drag passes, with both indexes in <code>items</code> as it stands.</p>
    <h3>Pointer</h3>
    <p>A click selects. The close control shows on the selected tab and under the pointer; a dirty tab shows its dot there until hovered. A middle click closes a tab. Dragging a tab moves it live as the pointer passes each neighbour, and Escape during the drag puts it back; a drag that moved a tab doesn't select it, so reordering never opens a document.</p>
    <h3>Overflow</h3>
    <p>The tabs scroll sideways inside the bar, with no scrollbar, and the selected one scrolls into view whenever it changes. The open-tabs menu reaches every tab: with <code>overflow="auto"</code> its button shows while the tabs don't fit, with <code>"always"</code> whenever there are two or more, and never with <code>"never"</code>. Labels truncate at about 180px; set <code>--sl-document-tab-max</code> on the root to change that.</p>
    <h3>Shortcuts</h3>
    <p>⌘W and ⌘T (Ctrl+W, Ctrl+T) belong to the browser, which closes and opens its own tabs before a page hears them. DocumentTabs binds neither: give your app's own close and new-tab commands keys the browser leaves alone, in a <a href="/lab/slant/docs/command-bar">CommandBar</a> or with <a href="/lab/slant/docs/key-hints">KeyHints</a>, and call your <code>onClose</code> and <code>onAdd</code> from them. In a desktop shell such as Electron or Tauri, the app can take them back.</p>
    <h3>Tabs or DocumentTabs</h3>
    <p>For a fixed set of sections, use <a href="/lab/slant/docs/tabs">Tabs</a>: automatic activation, an indicator, a panel per tab. DocumentTabs is for a changing set of documents the user opens, closes and arranges, with one panel for the selected one.</p>
  </>,
  related: ['tabs', 'menu', 'sidebar', 'key-hints'],
}

export default page
