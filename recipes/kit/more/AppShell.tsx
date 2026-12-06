import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Avatar, Breadcrumb, Button, DocumentTabs, Field, KeyHints, PageHeader, Pixel, ShortcutSheet, Sidebar, Splitter, Stack, Text, Textarea,
  FileTextIcon, InboxIcon, LayersIcon, PencilIcon, PlusIcon, SidebarIcon,
  type DocumentTab, type Shortcut, type SidebarMode,
} from '@tutn/slant'

type Entry = { id: string; title: string; meta: string; notes: string }
type Saving = 'saved' | 'saving' | 'unsaved'
type Doc = { id: string; title: string; section: 'Workspace' | 'Drafts'; state: Saving; entries: Entry[] }

const entry = (id: string, title: string, meta: string, notes: string): Entry => ({ id, title, meta, notes })
const seed: Doc[] = [
  { id: 'inbox', title: 'Inbox', section: 'Workspace', state: 'saved', entries: [
    entry('tabs-review', 'Review the document tabs', 'Dana · 9:41', 'Close, add and reorder all work. Check the open-tabs menu in a narrow window.'),
    entry('paper-badges', 'Badge contrast on Paper', 'Ilan · Yesterday', 'Text on a soft fill takes the text colour on Paper.'),
    entry('rail-tips', 'Tooltips on the icon rail', 'Noa · Mon', 'Every icon shows its label on hover and on focus.'),
  ] },
  { id: 'releases', title: 'Releases', section: 'Workspace', state: 'saved', entries: [
    entry('r-0180', '0.18.0 · App shell', 'Draft · Oct 31', 'Sidebar, DocumentTabs, KeyHints, ShortcutSheet and PageHeader.'),
    entry('r-0150', '0.15.0 · Projects round', 'Shipped · Oct 30', 'Six internals and the projects reference.'),
    entry('r-0140', '0.14.0 · Hallmark', 'Shipped · Oct 29', 'The docs, redesigned.'),
    entry('r-0130', '0.13.0 · Compare', 'Shipped · Oct 24', 'Before and after, with a seam to drag.'),
  ] },
  { id: 'guides', title: 'Guides', section: 'Workspace', state: 'saved', entries: [
    entry('theming', 'Theming', 'Updated Oct 12', 'Four themes from one token file.'),
    entry('rtl', 'Right to left', 'Updated Oct 19', 'Logical properties, and arrows that follow the reading direction.'),
  ] },
  { id: 'launch', title: 'Launch post', section: 'Drafts', state: 'unsaved', entries: [
    entry('headline', 'Headline', 'You · 10:02', 'One kit, two platforms.'),
    entry('intro', 'Intro', 'You · 10:05', ''),
  ] },
]

const icons: Record<string, typeof InboxIcon> = { inbox: InboxIcon, releases: LayersIcon, guides: FileTextIcon }
const Glyph = ({ id, size }: { id: string; size?: number }) => {
  const Icon = icons[id] ?? PencilIcon
  return <Icon size={size} />
}
const count = (entries: number) => entries === 0 ? 'No entries' : entries === 1 ? '1 entry' : `${entries} entries`
const saving: Record<Saving, string> = { saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved changes' }

// The sidebar button cycles open → icons → hidden; its name says what it does next.
const nextMode: Record<SidebarMode, SidebarMode> = { open: 'icons', icons: 'hidden', hidden: 'open' }
const modeAction: Record<SidebarMode, string> = { open: 'Show the sidebar as icons', icons: 'Hide the sidebar', hidden: 'Show the sidebar' }
const modeNote: Record<SidebarMode, string> = { open: 'Sidebar open.', icons: 'Sidebar shows icons only.', hidden: 'Sidebar hidden.' }

const hint = 'Press ? for keyboard shortcuts.'
const lostFocus = (active: Element | null) => !active || active === document.body || !active.isConnected || active.closest('[hidden]') !== null

// An app's frame over a small workspace held in memory. The sidebar lists every
// document with its entry count and marks the open one; choosing one opens it in
// a tab, or brings its tab forward. The tabs close, reorder and add a new draft;
// the open document's header carries its path, its save state and its actions,
// over its entries beside the one picked. One list of shortcuts feeds the bar
// along the bottom and the sheet that "?" opens, and its keys work anywhere in
// the frame (not the rest of the page). In a card the sidebar starts as a rail
// of icons; its button in the tab strip cycles it open, icons, hidden.
export default function AppShell() {
  const [docs, setDocs] = useState(seed)
  const [tabs, setTabs] = useState(['releases', 'inbox', 'launch'])
  const [active, setActive] = useState<string | null>('releases')
  const [picks, setPicks] = useState<Record<string, string>>({})
  // Null until the frame is measured, so the sidebar mounts in its first mode rather than animating into it.
  const [mode, setMode] = useState<SidebarMode | null>(null)
  const [stacked, setStacked] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [note, setNote] = useState(hint)
  const made = useRef({ docs: 0, entries: 0 })
  const frame = useRef<HTMLDivElement>(null)
  const work = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const modeButton = useRef<HTMLButtonElement>(null)
  const focusEntry = useRef<string | null>(null)
  const rescue = useRef(false)
  const timers = useRef(new Set<number>())

  // The sidebar's first mode: a rail in a narrow frame (a card on the wall), open in a wide one.
  useLayoutEffect(() => {
    setMode((frame.current?.getBoundingClientRect().width ?? 0) < 600 ? 'icons' : 'open')
  }, [])
  // Under 440px of work area the list sits above the detail. Measured again as
  // the sidebar's mode changes, so its first mode never paints the wrong layout.
  useLayoutEffect(() => {
    const element = work.current
    if (!element || mode === null) return
    const measure = () => setStacked(element.getBoundingClientRect().width < 440)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [mode])
  useEffect(() => () => { for (const timer of timers.current) window.clearTimeout(timer) }, [])

  const doc = active !== null && tabs.includes(active) ? docs.find(item => item.id === active) : undefined
  const entries = doc?.entries ?? []
  const picked = doc ? entries.find(item => item.id === picks[doc.id]) ?? entries[0] : undefined

  // The picked entry stays in view inside the list pane (never the page).
  // biome-ignore lint/correctness/useExhaustiveDependencies: the document, the entry and the layout are when to look again, not inputs
  useLayoutEffect(() => {
    const pane = list.current
    const row = pane?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!pane || !row) return
    const outer = pane.getBoundingClientRect(), inner = row.getBoundingClientRect()
    if (inner.top < outer.top) pane.scrollTop -= outer.top - inner.top
    else if (inner.bottom > outer.bottom) pane.scrollTop += inner.bottom - outer.bottom
  }, [doc?.id, picked?.id, stacked])

  // After a render: focus an entry the keys moved to, and when an action hid or
  // removed the element holding focus (the sidebar went away, the document
  // changed), focus the selected tab, else the sidebar button, so the frame's keys keep working.
  useEffect(() => {
    const id = focusEntry.current
    focusEntry.current = null
    if (id !== null) list.current?.querySelector<HTMLElement>(`[data-entry="${id}"]`)?.focus()
    if (!rescue.current) return
    rescue.current = false
    if (!lostFocus(document.activeElement)) return
    const target = work.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? modeButton.current
    target?.focus()
  })

  const update = (id: string, change: (item: Doc) => Doc) => setDocs(current => current.map(item => item.id === id ? change(item) : item))

  const open = (id: string) => {
    const target = docs.find(item => item.id === id)
    if (!target) return
    rescue.current = true
    setTabs(current => current.includes(id) ? current : [...current, id])
    setActive(id)
    setNote(`Opened ${target.title}.`)
  }
  const addDoc = () => {
    const number = ++made.current.docs
    const id = `untitled-${number}`, title = `Untitled ${number}`
    rescue.current = true
    setDocs(current => [...current, { id, title, section: 'Drafts', state: 'unsaved', entries: [] }])
    setTabs(current => [...current, id])
    setActive(id)
    setNote(`Created ${title} in Drafts.`)
  }
  const close = (id: string) => {
    rescue.current = true
    setTabs(current => current.filter(item => item !== id))
    if (id === active && tabs.length === 1) setActive(null)
  }
  const reorder = (from: number, to: number) => setTabs(current => {
    const next = [...current]
    next.splice(to, 0, ...next.splice(from, 1))
    return next
  })
  const cycle = () => {
    const next = nextMode[mode ?? 'open']
    rescue.current = true
    setMode(next)
    setNote(modeNote[next])
  }

  const pick = (id: string, focus = false) => {
    if (!doc) return
    setPicks(current => ({ ...current, [doc.id]: id }))
    if (focus) focusEntry.current = id
  }
  const step = (by: number) => {
    if (!picked) return
    const index = entries.indexOf(picked)
    pick(entries[Math.min(Math.max(index + by, 0), entries.length - 1)].id)
  }
  const addEntry = () => {
    if (!doc) return
    const id = `entry-${++made.current.entries}`
    update(doc.id, item => ({ ...item, state: 'unsaved', entries: [...item.entries, entry(id, 'Untitled entry', 'You · just now', '')] }))
    pick(id)
    setNote(`Added an entry to ${doc.title}.`)
  }
  const edit = (notes: string) => {
    if (!doc || !picked) return
    update(doc.id, item => ({ ...item, state: 'unsaved', entries: item.entries.map(each => each.id === picked.id ? { ...each, notes } : each) }))
  }
  // A save takes a moment; the breadcrumb's status reads it out. An edit while it runs keeps the document unsaved.
  const save = () => {
    if (!doc) return
    const id = doc.id
    update(id, item => ({ ...item, state: 'saving' }))
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      update(id, item => item.state === 'saving' ? { ...item, state: 'saved' } : item)
    }, 700)
    timers.current.add(timer)
  }

  // ↑ / ↓ / Home / End move through the entries and open the one they land on.
  const roam = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = entries.length - 1
    const moves: Partial<Record<string, number>> = { ArrowDown: Math.min(index + 1, last), ArrowUp: Math.max(index - 1, 0), Home: 0, End: last }
    const next = moves[event.key]
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    pick(entries[next].id, true)
  }
  const crumb = (id: string) => {
    if (!doc) return
    const first = docs.find(item => item.section === doc.section)
    if (id === 'section' && first) open(first.id)
    else if (id === 'document' && entries[0]) pick(entries[0].id, true)
  }

  // One list for the bar and the sheet. Keys that need a document are off while none is open.
  const none = !doc
  const shortcuts: Shortcut[] = [
    { id: 'new', keys: 'N', label: 'New entry', group: 'Entries', disabled: none, onPress: addEntry },
    { id: 'save', keys: 'Mod+S', label: 'Save', group: 'Documents', disabled: none, onPress: save },
    { id: 'help', keys: '?', label: 'Shortcuts', onPress: () => setSheet(true) },
    { id: 'next', keys: 'J', label: 'Next', description: 'Opens the next entry', group: 'Entries', hint: 'secondary', disabled: none, onPress: () => step(1) },
    { id: 'previous', keys: 'K', label: 'Previous', description: 'Opens the previous entry', group: 'Entries', hint: 'secondary', disabled: none, onPress: () => step(-1) },
    { id: 'sidebar', keys: '[', label: 'Sidebar', description: 'Open, icons only, or hidden', group: 'View', hint: 'secondary', onPress: cycle },
    { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move through entries', description: 'In the entry list', group: 'Entries', hint: false },
    { id: 'new-document', keys: 'Shift+N', label: 'New document', group: 'Documents', hint: false, onPress: addDoc },
    { id: 'close', keys: 'Delete', label: 'Close tab', description: 'On a focused tab', group: 'Documents', hint: false },
    { id: 'reorder', keys: ['Alt+ArrowLeft', 'Alt+ArrowRight'], label: 'Move tab', description: 'On a focused tab', group: 'Documents', hint: false },
  ]

  const tabItems: DocumentTab[] = tabs.flatMap(id => {
    const item = docs.find(each => each.id === id)
    return item ? [{ id, label: item.title, icon: <Glyph id={id} size={14} />, description: `${item.section} · ${count(item.entries.length)}`, dirty: item.state !== 'saved' }] : []
  })
  const place = (item: Doc) => <Sidebar.Item key={item.id} icon={<Glyph id={item.id} />} count={item.entries.length || undefined}
    current={item.id === doc?.id} onClick={() => open(item.id)}>{item.title}</Sidebar.Item>
  const path = doc ? [{ id: 'section', label: doc.section }, { id: 'document', label: doc.title }, ...(picked ? [{ id: 'entry', label: picked.title }] : [])] : []

  return <Stack className="as">
    <div ref={frame} className="as-frame" data-stacked={stacked ? '' : undefined}>
      {mode && <Sidebar className="as-sidebar" label="Studio" mode={mode} collapse="never">
        <Sidebar.Header><span className="as-brand"><Pixel size={10} /><span className="as-brand-name">Studio</span></span></Sidebar.Header>
        <Sidebar.Section label="Workspace">{docs.filter(item => item.section === 'Workspace').map(place)}</Sidebar.Section>
        <Sidebar.Section label="Drafts">{docs.filter(item => item.section === 'Drafts').map(place)}</Sidebar.Section>
        <Sidebar.Footer><span className="as-account">
          <Avatar name="Maya Ortiz" size={26} aria-hidden="true" />
          <span className="as-account-text"><span className="as-account-name">Maya Ortiz</span><span className="as-account-role">Editor</span></span>
        </span></Sidebar.Footer>
      </Sidebar>}
      <div ref={work} className="as-work">
        {/* In the tab strip: DocumentTabs keeps its bar to itself, so the button sits over the bar's start, which the CSS keeps clear. */}
        <Button ref={modeButton} className="as-mode" variant="ghost" tone="neutral" size="sm" icon
          aria-label={modeAction[mode ?? 'open']} aria-keyshortcuts="[" onClick={cycle}>
          <SidebarIcon size={14} />
        </Button>
        <DocumentTabs className="as-tabs" size="sm" label="Open documents" items={tabItems} value={doc?.id ?? null} onValueChange={setActive}
          onClose={close} onAdd={addDoc} addLabel="New document" onReorder={reorder}>
          {doc ? <div className="as-page">
            <PageHeader className="as-header" level={4} eyebrow={count(entries.length)} title={doc.title}
              breadcrumb={<Breadcrumb label="Location" items={path} onSelect={crumb} status={saving[doc.state]} />}
              actions={<>
                <Button size="sm" className="as-add" onClick={addEntry}><PlusIcon size={14} /><span className="as-add-label">New entry</span></Button>
                <Button size="sm" variant="primary" loading={doc.state === 'saving'} onClick={save}>Save</Button>
              </>} />
            <Splitter className="as-split" orientation={stacked ? 'vertical' : 'horizontal'} defaultValue={40} min={25} max={75}
              label="Resize the entry list" format={value => `Entries ${Math.round(value)}%`}>
              <Splitter.Pane ref={list} className="as-pane">
                {entries.length > 0
                  ? <ul className="as-list" aria-label={`Entries in ${doc.title}`}>
                    {entries.map((item, index) => <li key={item.id}>
                      <button type="button" className="as-entry" data-entry={item.id} aria-current={item.id === picked?.id ? 'true' : undefined}
                        tabIndex={item.id === picked?.id ? 0 : -1} onClick={() => pick(item.id)} onKeyDown={event => roam(event, index)}>
                        <span className="as-entry-title">{item.title}</span>
                        <span className="as-entry-meta">{item.meta}</span>
                      </button>
                    </li>)}
                  </ul>
                  : <Text variant="hint" className="as-none">No entries yet. Press N, or New entry, to add one.</Text>}
              </Splitter.Pane>
              <Splitter.Pane className="as-pane as-detail">
                {picked
                  ? <>
                    <h5 className="as-detail-title">{picked.title}</h5>
                    <Text variant="hint">{picked.meta}</Text>
                    <Field>
                      <Field.Label>Notes</Field.Label>
                      <Textarea rows={3} value={picked.notes} onChange={event => edit(event.target.value)} />
                    </Field>
                  </>
                  : <Text variant="hint">The entry you pick shows here.</Text>}
              </Splitter.Pane>
            </Splitter>
          </div>
            : <div className="as-empty"><Text variant="hint">No documents open. Pick one in the sidebar, or open a new one.</Text></div>}
        </DocumentTabs>
        <KeyHints className="as-hints" shortcuts={shortcuts} bindKeys={frame} />
      </div>
    </div>
    {/* Outside the frame, so keys pressed in the sheet never reach the frame's shortcuts. */}
    <ShortcutSheet shortcuts={shortcuts} open={sheet} onOpenChange={setSheet} groups={['Entries', 'Documents', 'View']} />
    <Text variant="hint" className="as-status" role="status">{note}</Text>
  </Stack>
}
