import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Badge, Button, Chip, List, ListItem, Row, SearchField, Stack, Text, ToggleGroup, type Tone } from '@tutn/slant'

const statuses = ['All', 'Open', 'In review', 'Done'] as const
type Status = typeof statuses[number]
const labels = ['Design', 'Web', 'iOS', 'Infra'] as const
type Label = typeof labels[number]
type Task = { id: string; title: string; status: Exclude<Status, 'All'>; labels: Label[] }

const tasks: Task[] = [
  { id: 'TASK-31', title: 'Redesign the pricing page', status: 'Open', labels: ['Design', 'Web'] },
  { id: 'TASK-32', title: 'Ship the iOS share sheet', status: 'In review', labels: ['iOS'] },
  { id: 'TASK-33', title: 'Move previews to the edge', status: 'Done', labels: ['Web', 'Infra'] },
  { id: 'TASK-34', title: 'Audit focus rings on Paper', status: 'Open', labels: ['Design'] },
  { id: 'TASK-35', title: 'Cache the build on CI', status: 'In review', labels: ['Infra'] },
  { id: 'TASK-36', title: 'Widget for today’s tasks', status: 'Open', labels: ['iOS', 'Design'] },
  { id: 'TASK-37', title: 'Rotate the deploy keys', status: 'Done', labels: ['Infra'] },
  { id: 'TASK-38', title: 'Search across projects', status: 'In review', labels: ['Web'] },
]
const tones: Record<Task['status'], Tone> = { Open: 'accent', 'In review': 'warning', Done: 'success' }
const statusItems = statuses.map(status => ({ value: status, label: status }))

// A filter bar over a task list: search ("/" jumps to it), a status toggle
// group and label chips. Filters combine: a task must match the search, the
// status and any one of the chosen labels. The active filters repeat as
// removable chips, and the count follows every change.
export default function FilterBar() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status>('All')
  const [chosen, setChosen] = useState<Label[]>([])
  const search = useRef<HTMLInputElement>(null)
  const active = useRef<HTMLElement>(null)

  const needle = query.trim().toLowerCase()
  const visible = tasks.filter(task => (status === 'All' || task.status === status)
    && (!chosen.length || task.labels.some(label => chosen.includes(label)))
    && (!needle || `${task.id} ${task.title}`.toLowerCase().includes(needle)))
  // Chosen labels keep the chips' order, not the order they were clicked in.
  const toggle = (label: Label, on: boolean) => setChosen(list => labels.filter(item => item === label ? on : list.includes(item)))
  const filters = [
    ...(needle ? [{ key: 'search', text: `Search: ${query.trim()}`, clear: () => setQuery('') }] : []),
    ...(status === 'All' ? [] : [{ key: 'status', text: `Status: ${status}`, clear: () => setStatus('All') }]),
    ...chosen.map(label => ({ key: label, text: label, clear: () => toggle(label, false) })),
  ]

  // A removed chip takes its button with it, so focus moves to the chip that
  // took its place, the one before it, or back to the search when none are left.
  const remove = (index: number) => {
    flushSync(filters[index].clear)
    const buttons = [...(active.current?.querySelectorAll<HTMLButtonElement>('.sl-chip-remove') ?? [])]
    const next = buttons[Math.min(index, buttons.length - 1)] ?? search.current
    next?.focus()
  }
  const clearAll = () => {
    flushSync(() => {
      setQuery('')
      setStatus('All')
      setChosen([])
    })
    search.current?.focus()
  }

  return <Stack gap={12}>
    <SearchField ref={search} label="Search tasks" placeholder="Search tasks…" shortcut="/" value={query} onValueChange={setQuery} />
    <ToggleGroup label="Status" size="sm" items={statusItems} value={[status]}
      onValueChange={next => setStatus((next[0] ?? 'All') as Status)} />
    <Row gap={6} role="group" aria-label="Labels">
      {labels.map(label => <Chip key={label} selected={chosen.includes(label)} onSelectedChange={on => toggle(label, on)}>{label}</Chip>)}
    </Row>
    {filters.length > 0 && <Row ref={active} gap={6} role="group" aria-label="Active filters">
      {filters.map((filter, index) => <Chip key={filter.key} onRemove={() => remove(index)}>{filter.text}</Chip>)}
      <Button variant="ghost" size="sm" onClick={clearAll}>Clear all</Button>
    </Row>}
    {visible.length
      ? <List aria-label="Tasks">
        {visible.map(task => <ListItem key={task.id}>
          <div>
            <Text variant="title">{task.title}</Text>
            <Text variant="mono" muted as="p">{task.id} · {task.labels.join(', ')}</Text>
          </div>
          <Badge tone={tones[task.status]} pixel>{task.status}</Badge>
        </ListItem>)}
      </List>
      : <p className="rc-filter-empty">No tasks match these filters.</p>}
    <Text variant="hint" role="status">{visible.length} of {tasks.length} tasks</Text>
  </Stack>
}
