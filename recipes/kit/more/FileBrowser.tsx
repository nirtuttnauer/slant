import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Breadcrumb, Button, Menu, Row, Splitter, Stack, Table, Text, Tree, VisuallyHidden,
  DownloadIcon, FileIcon, FolderIcon, MoreIcon, TrashIcon, XIcon,
  type Column, type MenuItem, type TreeNode,
} from '@tutn/slant'

type Entry = { id: string; name: string; parent: string | null; folder: boolean; kind: string; bytes: number; modified: string }

const kinds: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', css: 'CSS', md: 'Markdown', json: 'JSON', svg: 'SVG image', png: 'PNG image', pdf: 'PDF', fig: 'Figma file',
}

// An entry from its path. Ids are the paths entries start at, so they stay put when one moves.
function make(path: string, folder: boolean, bytes: number, modified: string): Entry {
  const cut = path.lastIndexOf('/')
  const name = path.slice(cut + 1)
  const dot = name.lastIndexOf('.')
  const kind = folder ? 'Folder' : kinds[dot > 0 ? name.slice(dot + 1).toLowerCase() : ''] ?? 'Text'
  return { id: path, name, parent: cut < 0 ? null : path.slice(0, cut), folder, kind, bytes, modified }
}
const dir = (path: string, modified: string) => make(path, true, 0, modified)
const file = (path: string, bytes: number, modified: string) => make(path, false, bytes, modified)

const rootId = 'slant'
const project: Entry[] = [
  dir('slant', '2026-10-30'),
  dir('slant/design', '2026-10-28'),
  dir('slant/design/icons', '2026-10-21'),
  file('slant/design/icons/chevron-right.svg', 412, '2026-10-21'),
  file('slant/design/icons/file.svg', 538, '2026-10-14'),
  file('slant/design/icons/folder.svg', 601, '2026-10-14'),
  file('slant/design/icons/more.svg', 296, '2026-10-09'),
  file('slant/design/icons/slanted-pixel.svg', 388, '2026-09-30'),
  file('slant/design/icons/trash.svg', 702, '2026-10-21'),
  dir('slant/design/themes', '2026-10-24'),
  file('slant/design/themes/ember.json', 2140, '2026-10-24'),
  file('slant/design/themes/moon.json', 2098, '2026-10-17'),
  file('slant/design/themes/paper.json', 2215, '2026-10-24'),
  file('slant/design/themes/sage.json', 2087, '2026-10-11'),
  file('slant/design/Slant.fig', 48_200_000, '2026-10-28'),
  file('slant/design/moodboard.png', 3_140_000, '2026-09-18'),
  file('slant/design/type-scale.pdf', 820_000, '2026-10-02'),
  file('slant/design/wall-layout.png', 1_460_000, '2026-10-25'),
  dir('slant/docs', '2026-10-30'),
  dir('slant/docs/guides', '2026-10-26'),
  file('slant/docs/guides/accessibility.md', 7900, '2026-10-26'),
  file('slant/docs/guides/getting-started.md', 5200, '2026-10-08'),
  file('slant/docs/guides/right-to-left.md', 3400, '2026-10-19'),
  file('slant/docs/guides/theming.md', 6100, '2026-10-12'),
  file('slant/docs/changelog.md', 12_300, '2026-10-30'),
  file('slant/docs/conventions.md', 9800, '2026-10-29'),
  file('slant/docs/roadmap.md', 4100, '2026-10-29'),
  file('slant/docs/tokens.md', 5600, '2026-10-22'),
  dir('slant/src', '2026-10-30'),
  dir('slant/src/layout', '2026-10-30'),
  file('slant/src/layout/Accordion.tsx', 6400, '2026-10-30'),
  file('slant/src/layout/ScrollArea.tsx', 4900, '2026-10-30'),
  file('slant/src/layout/Splitter.tsx', 7300, '2026-10-30'),
  file('slant/src/layout/index.ts', 512, '2026-10-29'),
  dir('slant/src/navigation', '2026-10-30'),
  file('slant/src/navigation/Breadcrumb.tsx', 5800, '2026-10-30'),
  file('slant/src/navigation/Menu.tsx', 11_200, '2026-10-27'),
  file('slant/src/navigation/Tabs.tsx', 9400, '2026-10-23'),
  file('slant/src/navigation/Tree.tsx', 12_600, '2026-10-30'),
  file('slant/src/navigation/index.ts', 1100, '2026-10-29'),
  dir('slant/src/styles', '2026-10-29'),
  file('slant/src/styles/base.css', 3900, '2026-10-20'),
  file('slant/src/styles/index.css', 410, '2026-10-29'),
  file('slant/src/styles/layout.css', 6800, '2026-10-29'),
  file('slant/src/styles/navigation.css', 14_200, '2026-10-29'),
  file('slant/src/styles/tokens.css', 8700, '2026-10-15'),
  file('slant/src/icons.tsx', 18_400, '2026-10-12'),
  file('slant/src/index.ts', 760, '2026-10-30'),
  file('slant/src/theme.ts', 2300, '2026-10-04'),
  file('slant/LICENSE', 1070, '2026-06-02'),
  file('slant/README.md', 4600, '2026-10-28'),
  file('slant/package.json', 1900, '2026-10-30'),
  file('slant/tsconfig.json', 640, '2026-08-11'),
]

// Reading the project: folders first, then by name.
const byName = (a: Entry, b: Entry) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name, 'en', { numeric: true })
const find = (entries: Entry[], id: string | null) => entries.find(entry => entry.id === id)
const childrenOf = (entries: Entry[], id: string) => entries.filter(entry => entry.parent === id).sort(byName)
const subtree = (entries: Entry[], id: string): string[] => [id, ...entries.filter(entry => entry.parent === id).flatMap(entry => subtree(entries, entry.id))]
const foldersUnder = (entries: Entry[], id: string): Entry[] =>
  childrenOf(entries, id).filter(entry => entry.folder).flatMap(entry => [entry, ...foldersUnder(entries, entry.id)])
function pathTo(entries: Entry[], id: string) {
  const trail: Entry[] = []
  for (let entry = find(entries, id); entry; entry = find(entries, entry.parent)) trail.unshift(entry)
  return trail
}
function bytesIn(entries: Entry[], ids: string[]) {
  const inside = new Set(ids.flatMap(id => subtree(entries, id)))
  return entries.reduce((sum, entry) => sum + (inside.has(entry.id) && !entry.folder ? entry.bytes : 0), 0)
}

// The outline holds folders only; one with no folders inside is a leaf, without a chevron.
function outline(entries: Entry[], folder: Entry): TreeNode {
  const inside = childrenOf(entries, folder.id).filter(entry => entry.folder).map(entry => outline(entries, entry))
  return { id: folder.id, label: folder.name, icon: <FolderIcon size={14} />, children: inside.length ? inside : undefined }
}

const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
const size = (bytes: number) => bytes < 1e3 ? `${bytes} B` : bytes < 1e6 ? `${decimal.format(bytes / 1e3)} KB` : `${decimal.format(bytes / 1e6)} MB`
const day = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const count = (items: number) => items === 0 ? 'Empty' : items === 1 ? '1 item' : `${items} items`
const describe = (picked: Entry[]) => picked.length === 1 ? picked[0].name : `${picked.length} items`

// "Menu.tsx" → ["Menu", ".tsx"]; folders and dotfiles keep their whole name.
function split(name: string, folder: boolean): [string, string] {
  const dot = name.lastIndexOf('.')
  return folder || dot <= 0 ? [name, ''] : [name.slice(0, dot), name.slice(dot)]
}
// `name` while it's free among `taken`, else "stem 2.ext", "stem 3.ext"…
function free(name: string, folder: boolean, taken: Set<string>) {
  if (!taken.has(name)) return name
  const [stem, ext] = split(name, folder)
  let number = 2
  while (taken.has(`${stem} ${number}${ext}`)) number++
  return `${stem} ${number}${ext}`
}

const hint = 'Select files to download, move or delete.'
const rowActions = (entry: Entry): MenuItem[] => [
  ...(entry.folder ? [{ id: 'open', label: 'Open' }] : []),
  { id: 'rename', label: 'Rename' },
  { id: 'duplicate', label: 'Duplicate' },
  { separator: true },
  { id: 'delete', label: 'Delete' },
]

// A file browser over a small project, held in memory. The path, the folder
// tree and the table follow one open folder: a crumb, a tree item, or a
// folder's name in the table (click or Enter) opens it, and opening reveals it
// in the tree. Checking rows swaps the summary line for a bar that downloads,
// moves, deletes or clears them; each row's menu opens, renames, duplicates or
// deletes it. Every action reads out through the status line, and when the
// element holding focus goes away, focus moves to the table, not the page.
export default function FileBrowser() {
  const [entries, setEntries] = useState(project)
  const [folder, setFolder] = useState('slant/src')
  const [expanded, setExpanded] = useState(['slant', 'slant/src'])
  const [selection, setSelection] = useState<string[]>([])
  const [note, setNote] = useState(hint)
  const [stacked, setStacked] = useState(false)
  const copies = useRef(0)
  const box = useRef<HTMLElement>(null)
  const files = useRef<HTMLDivElement>(null)
  const rescue = useRef(false)

  // Side by side from 520px wide; in a narrower column the tree sits above the table.
  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const measure = () => setStacked(element.getBoundingClientRect().width < 520)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // After an action that may have removed the focused element (its row, the
  // crumb that became current, the bar), focus the top of the table instead.
  useEffect(() => {
    if (!rescue.current) return
    rescue.current = false
    const active = document.activeElement
    if (active && active !== document.body && active.isConnected) return
    const target = files.current?.querySelector<HTMLElement>('input:not(:disabled), button') ?? files.current
    target?.focus()
  })

  const root = find(entries, rootId)
  const open = find(entries, folder)
  const rows = childrenOf(entries, folder)
  const selected = rows.filter(row => selection.includes(row.id))
  const moving = new Set(selection.flatMap(id => subtree(entries, id)))
  const destinations = [...(root ? [root] : []), ...foldersUnder(entries, rootId)].filter(entry => entry.id !== folder && !moving.has(entry.id))

  const go = (id: string) => {
    const target = find(entries, id)
    if (!target?.folder) return
    rescue.current = true
    setFolder(id)
    setSelection([])
    setExpanded(current => [...new Set([...current, ...pathTo(entries, id).slice(0, -1).map(entry => entry.id)])])
    setNote(`Opened ${target.name}: ${count(childrenOf(entries, id).length)}.`)
  }

  const remove = (ids: string[]) => {
    const picked = entries.filter(entry => ids.includes(entry.id))
    const doomed = new Set(picked.flatMap(entry => subtree(entries, entry.id)))
    rescue.current = true
    setEntries(current => current.filter(entry => !doomed.has(entry.id)))
    setSelection(current => current.filter(id => !doomed.has(id)))
    setExpanded(current => current.filter(id => !doomed.has(id)))
    setNote(`Deleted ${describe(picked)}.`)
  }

  const duplicate = (original: Entry) => {
    const [stem, ext] = split(original.name, original.folder)
    const name = free(`${stem} copy${ext}`, original.folder, new Set(childrenOf(entries, original.parent ?? '').map(entry => entry.name)))
    const tag = ++copies.current
    // The entry and everything inside it, under fresh ids.
    const copy = (source: Entry, as: string, parent: string | null): Entry[] => {
      const id = `${source.id}~${tag}`
      return [{ ...source, id, name: as, parent }, ...entries.filter(entry => entry.parent === source.id).flatMap(child => copy(child, child.name, id))]
    }
    const made = copy(original, name, original.parent)
    setEntries(current => [...current, ...made])
    setNote(`Duplicated ${original.name} as ${name}.`)
  }

  const move = (targetId: string) => {
    const target = find(entries, targetId)
    if (!target) return
    const taken = new Set(childrenOf(entries, targetId).map(entry => entry.name))
    const names = new Map(selected.map(entry => {
      const name = free(entry.name, entry.folder, taken)
      taken.add(name)
      return [entry.id, name]
    }))
    rescue.current = true
    setEntries(current => current.map(entry => names.has(entry.id) ? { ...entry, name: names.get(entry.id) ?? entry.name, parent: targetId } : entry))
    setSelection([])
    setNote(`Moved ${describe(selected)} to ${target.name}.`)
  }

  const act = (entry: Entry, action: string) => {
    if (action === 'open') go(entry.id)
    else if (action === 'rename') setNote(`Rename is a stub here: ${entry.name} keeps its name.`)
    else if (action === 'duplicate') duplicate(entry)
    else if (action === 'delete') remove([entry.id])
  }

  const columns: Column<Entry>[] = [
    // A folder's name is a button: a click or Enter opens it. The second click
    // of a double click lands on the new folder's rows, so it is ignored.
    { key: 'name', label: 'Name', compare: byName, render: entry => <span className="fb-name">
      {entry.folder ? <FolderIcon size={14} className="fb-icon fb-icon-folder" /> : <FileIcon size={14} className="fb-icon" />}
      {entry.folder
        ? <button type="button" className="fb-open" onClick={event => { if (event.detail < 2) go(entry.id) }}>{entry.name}</button>
        : <span className="fb-file">{entry.name}</span>}
    </span> },
    { key: 'kind', label: 'Kind', render: entry => <span className="fb-cell">{entry.kind}</span> },
    { key: 'bytes', label: 'Size', numeric: true, compare: (a, b) => (a.folder ? -1 : a.bytes) - (b.folder ? -1 : b.bytes),
      render: entry => <Text variant="mono" muted className="fb-cell">{entry.folder ? count(childrenOf(entries, entry.id).length) : size(entry.bytes)}</Text> },
    { key: 'modified', label: <span className="fb-modified">Modified</span>,
      render: entry => <Text as="time" variant="mono" muted className="fb-cell fb-modified" dateTime={entry.modified}>{day.format(new Date(entry.modified))}</Text> },
    { key: 'id', label: <VisuallyHidden>Actions</VisuallyHidden>, sortable: false,
      render: entry => <Menu className="fb-row-actions" label={`Actions for ${entry.name}`} placement="bottom-end" items={rowActions(entry)} onSelect={action => act(entry, action)}
        trigger={<><MoreIcon size={14} /><VisuallyHidden>{`More actions for ${entry.name}`}</VisuallyHidden></>} /> },
  ]
  // In a narrow column the table keeps the name, the size and the menu.
  const shown = stacked ? columns.filter(column => column.key !== 'kind' && column.key !== 'modified') : columns

  return <Stack ref={box} className="fb" data-stacked={stacked ? '' : undefined}>
    <Breadcrumb label="Folder path" items={pathTo(entries, folder).map(entry => ({ id: entry.id, label: entry.name }))} onSelect={go} />
    <Row className="fb-bar" wrap={false}>
      {selected.length === 0
        ? <Text variant="hint">{rows.length ? `${count(rows.length)} · ${size(bytesIn(entries, rows.map(row => row.id)))}` : 'This folder is empty.'}</Text>
        : <fieldset className="fb-bulk" aria-label="Checked rows">
          <Text as="span" className="fb-count">{selected.length} selected</Text>
          <Button className="fb-bulk-button" onClick={() => setNote(`Downloading ${describe(selected)} (${size(bytesIn(entries, selection))}).`)}>
            <DownloadIcon size={14} /><span className="fb-bar-label">Download</span>
          </Button>
          <Menu className="fb-move" label="Move to folder" trigger={<><FolderIcon size={14} /><span className="fb-bar-label">Move</span></>} onSelect={move}>
            {destinations.map(entry => {
              const trail = pathTo(entries, entry.id)
              return <Menu.Item key={entry.id} id={entry.id} textValue={entry.name} className="fb-move-item"
                style={{ '--fb-depth': trail.length - 1 } as CSSProperties} aria-label={trail.map(step => step.name).join(' / ')}>{entry.name}</Menu.Item>
            })}
          </Menu>
          <Button className="fb-bulk-button" tone="danger" onClick={() => remove(selected.map(entry => entry.id))}>
            <TrashIcon size={14} /><span className="fb-bar-label">Delete</span>
          </Button>
          <Button className="fb-bulk-button" variant="ghost" onClick={() => { rescue.current = true; setSelection([]); setNote('Selection cleared.') }}>
            <XIcon size={14} /><span className="fb-bar-label">Clear</span>
          </Button>
        </fieldset>}
    </Row>
    <Splitter className="fb-split" orientation={stacked ? 'vertical' : 'horizontal'} defaultValue={35} min={20} max={70}
      format={value => `Folders ${Math.round(value)}%`}>
      <Splitter.Pane className="fb-pane">
        <Tree label="Folders" items={root ? [outline(entries, root)] : []} value={folder} onValueChange={go}
          expanded={expanded} onExpandedChange={setExpanded} />
      </Splitter.Pane>
      <Splitter.Pane ref={files} className="fb-pane" tabIndex={-1}>
        <Table columns={shown} rows={rows} rowKey={entry => entry.id} caption={`Contents of ${open?.name ?? rootId}`}
          defaultSort={{ key: 'name', direction: 'ascending' }}
          selectable selection={selection} onSelectionChange={setSelection} rowLabel={entry => entry.name} />
      </Splitter.Pane>
    </Splitter>
    <Text variant="hint" className="fb-status" role="status">{note}</Text>
  </Stack>
}
