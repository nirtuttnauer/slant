import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDownIcon, Kbd, LayersIcon, SearchIcon, SortAZIcon } from '@tutn/slant'
import { StatusMenu, Tabs, slug, type Status } from './parts'

type Task = { id: string; title: string; status: Status }
const start: Task[] = [
  { id: 'TASK-24', title: 'Persist agent checkpoints', status: 'In review' },
  { id: 'TASK-25', title: 'Refresh repository context', status: 'Ready' },
  { id: 'TASK-26', title: 'Create a clear task handoff', status: 'Ready' },
  { id: 'TASK-27', title: 'Review the mobile layout', status: 'In progress' },
  { id: 'TASK-28', title: 'Polish empty states', status: 'Ready' },
  { id: 'TASK-29', title: 'Prepare release notes', status: 'Backlog' },
]
const scopes = ['All tasks', 'Needs review', 'Ready'] as const
type Scope = typeof scopes[number]
const inScope = (task: Task, scope: Scope) => scope === 'All tasks' || task.status === (scope === 'Ready' ? 'Ready' : 'In review')
const groupOrder: Status[] = ['In progress', 'In review', 'Ready', 'Backlog', 'Done', 'Canceled']

// Aftur's task list: scope tabs with counts, search, grouping by status, and a
// status menu on every row. Arrow keys walk the rows; "/" jumps to search.
export default function TaskList() {
  const id = useId()
  const [tasks, setTasks] = useState(start)
  const [scope, setScope] = useState<Scope>('All tasks')
  const [query, setQuery] = useState('')
  const [grouped, setGrouped] = useState(true)
  const [byName, setByName] = useState(false)
  const [collapsed, setCollapsed] = useState<Status[]>([])
  const [selected, setSelected] = useState<string | null>('TASK-24')
  const [note, setNote] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const rows = useRef<HTMLDivElement>(null)

  const counts = Object.fromEntries(scopes.map(name => [name, tasks.filter(task => inScope(task, name)).length])) as Record<Scope, number>
  const visible = tasks
    .filter(task => inScope(task, scope) && `${task.id} ${task.title}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (grouped ? groupOrder.indexOf(a.status) - groupOrder.indexOf(b.status) : 0) || (byName ? a.title.localeCompare(b.title) : 0))
  const groups = grouped
    ? groupOrder.map(status => ({ status, rows: visible.filter(task => task.status === status) })).filter(group => group.rows.length)
    : [{ status: null, rows: visible }]

  const move = (task: Task, label: string, to: Status) => {
    setTasks(list => list.map(item => item.id === task.id ? { ...item, status: to } : item))
    setNote(`${task.id}: ${label}. Now ${to.toLowerCase()}.`)
  }
  const keys = (event: KeyboardEvent) => {
    if (event.key === '/' && !(event.target instanceof HTMLInputElement)) { event.preventDefault(); search.current?.focus(); return }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const buttons = [...(rows.current?.querySelectorAll<HTMLButtonElement>('.kw-row-title') ?? [])]
    const index = buttons.indexOf(event.target as HTMLButtonElement)
    if (index < 0) return
    event.preventDefault()
    buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))].focus()
  }
  const row = (task: Task) => <li key={task.id} className="kw-item kw-task" data-selected={selected === task.id ? '' : undefined}>
    <button type="button" className="kw-row-title" aria-pressed={selected === task.id} onClick={() => setSelected(task.id)}>
      <span className="kw-row-name">{task.title}</span><span className="kw-id">{task.id}</span>
    </button>
    <StatusMenu status={task.status} task={task.id} onMove={(label, to) => move(task, label, to)} />
  </li>

  return <div className="kw kw-tasks" data-density="compact" onKeyDown={keys}>
    <Tabs label="Task scope" tabs={scopes} value={scope} onValueChange={setScope} base={id} counts={counts} />
    <div className="kw-toolbar">
      <label className="kw-field">
        <SearchIcon size={15} />
        <input ref={search} type="search" aria-label="Search tasks" placeholder="Search tasks…" value={query}
          onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery('') }} />
        <Kbd>/</Kbd>
      </label>
      <div className="kw-toggles" role="group" aria-label="List options">
        <button type="button" className="kw-toggle" aria-pressed={grouped} aria-label="Group by status" title="Group by status" onClick={() => setGrouped(value => !value)}><LayersIcon size={15} /></button>
        <button type="button" className="kw-toggle" aria-pressed={byName} aria-label="Sort by name" title="Sort by name" onClick={() => setByName(value => !value)}><SortAZIcon size={15} /></button>
      </div>
    </div>
    <div ref={rows} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${slug(scope)}`} className="kw-groups">
      {groups.map(({ status, rows: items }) => <section key={status ?? 'all'} className="kw-group">
        {status && <h3><button type="button" className="kw-group-title" aria-expanded={!collapsed.includes(status)} aria-controls={`${id}-${slug(status)}`}
          onClick={() => setCollapsed(list => list.includes(status) ? list.filter(item => item !== status) : [...list, status])}>
          <ChevronDownIcon size={12} />{status}<span className="kw-count">{items.length}</span>
        </button></h3>}
        <ul id={`${id}-${status ? slug(status) : 'all'}`} className="kw-rows" hidden={status ? collapsed.includes(status) : false}>{items.map(row)}</ul>
      </section>)}
      {!visible.length && <p className="kw-empty">No tasks match.</p>}
    </div>
    <p className="kw-foot" role="status">{visible.length} of {tasks.length} tasks{note && <span> · {note}</span>}</p>
  </div>
}
