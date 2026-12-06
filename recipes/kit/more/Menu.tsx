import { useState } from 'react'
import { List, ListItem, Menu, Stack, Text, type MenuItem } from '@tutn/slant'

type Task = { title: string; priority: number; due: string; dueOrder: number; owner: string; updated: number; archived?: boolean }

const sorts = ['Recent', 'Priority', 'Due date', 'Owner'] as const
type Sort = typeof sorts[number]
const tasks: Task[] = [
  { title: 'Persist checkpoints', priority: 1, due: 'Oct 31', dueOrder: 3, owner: 'Aftur', updated: 4 },
  { title: 'Review UI refresh', priority: 2, due: 'Oct 29', dueOrder: 1, owner: 'Review bot', updated: 3 },
  { title: 'Schema guide', priority: 3, due: 'Nov 4', dueOrder: 4, owner: 'Docs agent', updated: 1 },
  { title: 'Release 2.4', priority: 1, due: 'Oct 30', dueOrder: 2, owner: 'Aftur', updated: 2 },
  { title: 'Old import notes', priority: 3, due: 'Sep 12', dueOrder: 0, owner: 'Docs agent', updated: 0, archived: true },
]
const orders: Record<Sort, (a: Task, b: Task) => number> = {
  'Recent': (a, b) => b.updated - a.updated,
  'Priority': (a, b) => a.priority - b.priority || b.updated - a.updated,
  'Due date': (a, b) => a.dueOrder - b.dueOrder,
  'Owner': (a, b) => a.owner.localeCompare(b.owner) || a.priority - b.priority,
}

// A dropdown menu with a single-choice sort group and a checkbox item; the task
// list below follows it. Arrows move, typing jumps to an item, Enter or Space
// chooses, Escape closes and returns focus to the button, Tab closes and moves on.
export default function SortMenu() {
  const [sort, setSort] = useState<Sort>('Recent')
  const [archived, setArchived] = useState(false)
  const items: MenuItem[] = [
    ...sorts.map(name => ({ id: name, label: name, kind: 'radio' as const, checked: sort === name, group: 'Sort by' })),
    { separator: true },
    { id: 'archived', label: 'Show archived', kind: 'checkbox', checked: archived },
  ]
  const select = (id: string) => {
    if (id === 'archived') setArchived(value => !value)
    else setSort(id as Sort)
  }
  const visible = tasks.filter(task => archived || !task.archived).sort(orders[sort])

  return <Stack>
    <Menu label="Sort and filter" trigger={<><Text as="span" muted>Sort:</Text>{sort}</>} items={items} onSelect={select} />
    <List aria-live="polite" aria-label={`Tasks, sorted by ${sort.toLowerCase()}`}>
      {visible.map(task => <ListItem key={task.title} size="sm" className={task.archived ? 'rc-archived' : undefined}>
        <span>{task.title}</span>
        <Text variant="mono" muted>{sort === 'Owner' ? task.owner : sort === 'Priority' ? `P${task.priority}` : task.due}</Text>
      </ListItem>)}
    </List>
  </Stack>
}
