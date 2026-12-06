import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Slant, Table, Text, type Column, type Sort } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

type Row = { task: string; owner: string; hours: number }
const columns: Column<Row>[] = [
  { key: 'task', label: 'Task' },
  { key: 'owner', label: 'Owner' },
  { key: 'hours', label: 'Hours', numeric: true },
]
const rows: Row[] = [
  { task: 'Persist checkpoints', owner: 'Ada', hours: 6 },
  { task: 'Draft handoff', owner: 'Juno', hours: 2 },
  { task: 'Review checks', owner: 'Tal', hours: 4 },
]

// Called with every sort a header click asks for.
const onSortChange = fn()

const meta = {
  title: 'Slant/Data/Table',
  component: Table,
  tags: ['slant'],
  ...slantStory,
  render: () => <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" onSortChange={onSortChange} />,
} satisfies Meta<typeof Table>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const Sortable: Story = {}

// The body's cells in one column, top to bottom.
function column(canvasElement: HTMLElement, index: number) {
  const table = within(canvasElement).getByRole('table', { name: 'Tasks this week' })
  return within(table).getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[index].textContent)
}
const sortOf = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('columnheader', { name }).getAttribute('aria-sort')

// Unsorted, rows keep their given order. A text column sorts ascending first,
// and a second click flips it.
export const SortsText: Story = {
  name: 'Sorts text',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(['Task', 'Owner', 'Hours'].map(name => sortOf(canvasElement, name))).toEqual(['none', 'none', 'none'])
    await expect(column(canvasElement, 0)).toEqual(['Persist checkpoints', 'Draft handoff', 'Review checks'])
    await userEvent.click(canvas.getByRole('button', { name: 'Task' }))
    await expect(sortOf(canvasElement, 'Task')).toBe('ascending')
    await expect(onSortChange).toHaveBeenLastCalledWith({ key: 'task', direction: 'ascending' })
    await expect(column(canvasElement, 0)).toEqual(['Draft handoff', 'Persist checkpoints', 'Review checks'])
    await userEvent.click(canvas.getByRole('button', { name: 'Task' }))
    await expect(sortOf(canvasElement, 'Task')).toBe('descending')
    await expect(onSortChange).toHaveBeenLastCalledWith({ key: 'task', direction: 'descending' })
    await expect(column(canvasElement, 0)).toEqual(['Review checks', 'Persist checkpoints', 'Draft handoff'])
    await expect(sortOf(canvasElement, 'Hours')).toBe('none')
  },
}

// A numeric column sorts descending first, numerically; a second click flips
// it, and sorting another column resets this one's aria-sort.
export const SortsNumbers: Story = {
  name: 'Sorts numbers',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Hours' }))
    await expect(sortOf(canvasElement, 'Hours')).toBe('descending')
    await expect(onSortChange).toHaveBeenLastCalledWith({ key: 'hours', direction: 'descending' })
    await expect(column(canvasElement, 2)).toEqual(['6', '4', '2'])
    await expect(column(canvasElement, 0)).toEqual(['Persist checkpoints', 'Review checks', 'Draft handoff'])
    await userEvent.click(canvas.getByRole('button', { name: 'Hours' }))
    await expect(sortOf(canvasElement, 'Hours')).toBe('ascending')
    await expect(column(canvasElement, 2)).toEqual(['2', '4', '6'])
    await userEvent.click(canvas.getByRole('button', { name: 'Owner' }))
    await expect(sortOf(canvasElement, 'Owner')).toBe('ascending')
    await expect(sortOf(canvasElement, 'Hours')).toBe('none')
    await expect(column(canvasElement, 1)).toEqual(['Ada', 'Juno', 'Tal'])
  },
}

// The root's polite live region: Slant writes into it a beat after clearing it.
const announced = (canvasElement: HTMLElement, text: string) => waitFor(() =>
  expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).toHaveTextContent(text))

// Each change of sort is announced as "<column>, sorted <direction>", in the
// words of the root's messages; a header with markup reads as its text.
export const AnnouncesSort: Story = {
  name: 'Announces sort',
  render: () => <Table columns={[...columns.slice(0, 2), { key: 'hours', label: <span>Hours</span>, numeric: true }]} rows={rows}
    rowKey={row => row.task} caption="Tasks this week" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).toHaveTextContent('')
    await userEvent.click(canvas.getByRole('button', { name: 'Task' }))
    await announced(canvasElement, 'Task, sorted ascending')
    await userEvent.click(canvas.getByRole('button', { name: 'Task' }))
    await announced(canvasElement, 'Task, sorted descending')
    await userEvent.click(canvas.getByRole('button', { name: 'Hours' }))
    await announced(canvasElement, 'Hours, sorted descending')
  },
}

// A controlled table whose parent pins the owner sort (it ignores requests to
// change it) and can sort by hours from a button of its own.
const controlledSort = fn()
function Controlled() {
  const [sort, setSort] = useState<Sort>({ key: 'owner', direction: 'ascending' })
  return <>
    <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" sort={sort}
      onSortChange={next => { controlledSort(next); if (next.key !== 'owner') setSort(next) }} />
    <Button onClick={() => setSort({ key: 'hours', direction: 'ascending' })}>Fewest hours first</Button>
  </>
}

// Controlled, the table announces the sort its parent sets, and nothing when
// the parent keeps the sort it had.
export const AnnouncesControlledSort: Story = {
  name: 'Announces controlled sort',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvasElement.querySelector('[data-sl-announcer="polite"]')
    await expect(sortOf(canvasElement, 'Owner')).toBe('ascending')
    await userEvent.click(canvas.getByRole('button', { name: 'Owner' }))
    await expect(controlledSort).toHaveBeenLastCalledWith({ key: 'owner', direction: 'descending' })
    await expect(sortOf(canvasElement, 'Owner')).toBe('ascending')
    await new Promise(resolve => setTimeout(resolve, 120))
    await expect(region).toHaveTextContent('')
    await userEvent.click(canvas.getByRole('button', { name: 'Fewest hours first' }))
    await announced(canvasElement, 'Hours, sorted ascending')
    await expect(column(canvasElement, 2)).toEqual(['2', '4', '6'])
  },
}

// The ref reaches the scrolling wrapper, and className and other attributes land on it.
const tableRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <Table ref={tableRef} className="tasks-table" data-testid="tasks" columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('tasks')
    await expect(tableRef.current).toBe(root)
    await expect(root).toHaveClass('sl-table', 'tasks-table')
    await expect(root).toContainElement(within(canvasElement).getByRole('table', { name: 'Tasks this week' }))
  },
}

// Selection. The checkbox column comes first, so a body row's cells are
// [checkbox, task, owner, hours].
const checkbox = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('checkbox', { name })
const rowOf = (canvasElement: HTMLElement, name: string) => checkbox(canvasElement, name).closest('tr') as HTMLTableRowElement
const checkedNames = (canvasElement: HTMLElement) => within(canvasElement).getAllByRole('checkbox')
  .filter(box => (box as HTMLInputElement).checked).map(box => box.getAttribute('aria-label'))

// Called with every selection a checkbox asks for.
const onSelectionChange = fn()

// The header's checkbox: unchecked with nothing selected, mixed with some,
// checked with all; pressing it selects every row, and pressing it again clears them.
export const SelectsAll: Story = {
  name: 'Selects all',
  render: () => <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" selectable onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const all = checkbox(canvasElement, 'Select all rows') as HTMLInputElement
    await expect(all).not.toBeChecked()
    await expect(all).not.toBePartiallyChecked()
    await userEvent.click(checkbox(canvasElement, 'Select Draft handoff'))
    await expect(all).toBePartiallyChecked()
    await expect(all.indeterminate).toBe(true)
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Draft handoff'])
    await userEvent.click(all)
    await expect(all).toBeChecked()
    await expect(all.indeterminate).toBe(false)
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Draft handoff', 'Review checks'])
    await expect(checkedNames(canvasElement)).toEqual(['Select all rows', 'Select Persist checkpoints', 'Select Draft handoff', 'Select Review checks'])
    await userEvent.click(all)
    await expect(all).not.toBeChecked()
    await expect(all).not.toBePartiallyChecked()
    await expect(onSelectionChange).toHaveBeenLastCalledWith([])
    await expect(checkedNames(canvasElement)).toEqual([])
  },
}

// A row's checkbox, named after the first column, selects that row alone: the
// row gets data-selected, aria-selected="true" and the accent-soft background.
export const SelectsARow: Story = {
  name: 'Selects a row',
  render: () => <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" selectable onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const row = rowOf(canvasElement, 'Select Review checks')
    const other = rowOf(canvasElement, 'Select Persist checkpoints')
    await expect(row).not.toHaveAttribute('data-selected')
    await expect(row).not.toHaveAttribute('aria-selected')
    const unselected = getComputedStyle(row).backgroundColor
    await userEvent.click(checkbox(canvasElement, 'Select Review checks'))
    await expect(checkbox(canvasElement, 'Select Review checks')).toBeChecked()
    await expect(row).toHaveAttribute('data-selected', '')
    await expect(row).toHaveAttribute('aria-selected', 'true')
    await expect(getComputedStyle(row).backgroundColor).not.toBe(unselected)
    await expect(other).not.toHaveAttribute('data-selected')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Review checks'])
    // Space on the focused checkbox toggles it too.
    checkbox(canvasElement, 'Select Persist checkpoints').focus()
    await userEvent.keyboard(' ')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Review checks'])
    await expect(other).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(checkbox(canvasElement, 'Select Review checks'))
    await expect(row).not.toHaveAttribute('data-selected')
    await expect(row).not.toHaveAttribute('aria-selected')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints'])
  },
}

type File = { name: string; kind: string; size: number; locked?: boolean }
const files: File[] = [
  { name: 'handoff.md', kind: 'Doc', size: 4 },
  { name: 'schema.json', kind: 'Data', size: 18 },
  { name: 'agent.log', kind: 'Log', size: 220, locked: true },
  { name: 'notes.txt', kind: 'Doc', size: 2 },
  { name: 'build.zip', kind: 'Archive', size: 940 },
]
const fileColumns: Column<File>[] = [
  { key: 'name', label: 'Name' },
  { key: 'kind', label: 'Kind' },
  { key: 'size', label: 'Size (KB)', numeric: true },
]
// The files' names top to bottom, as the table shows them.
const shownFiles = (canvasElement: HTMLElement) => within(within(canvasElement).getByRole('table', { name: 'Files' }))
  .getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[1].textContent)

// Shift+click selects from the last clicked row to this one in the order the
// table shows (here, by size), and a shift+click on a selected row clears the
// range. The keys still come back in the rows' given order.
export const ShiftClickRange: Story = {
  name: 'Shift-click range',
  render: () => <Table columns={fileColumns} rows={files} rowKey={row => row.name} caption="Files" selectable onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const user = userEvent.setup()
    const canvas = within(canvasElement)
    await user.click(canvas.getByRole('button', { name: 'Size (KB)' }))
    await expect(shownFiles(canvasElement)).toEqual(['build.zip', 'agent.log', 'schema.json', 'handoff.md', 'notes.txt'])
    await user.click(checkbox(canvasElement, 'Select agent.log'))
    await user.keyboard('{Shift>}')
    await user.click(checkbox(canvasElement, 'Select handoff.md'))
    await user.keyboard('{/Shift}')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['handoff.md', 'schema.json', 'agent.log'])
    await expect(checkedNames(canvasElement)).toEqual(['Select agent.log', 'Select schema.json', 'Select handoff.md'])
    // Upwards from the new anchor (handoff.md), and clearing: schema.json is selected, so the range clears.
    await user.keyboard('{Shift>}')
    await user.click(checkbox(canvasElement, 'Select schema.json'))
    await user.keyboard('{/Shift}')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['agent.log'])
    // A plain click after that toggles one row only.
    await user.click(checkbox(canvasElement, 'Select notes.txt'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['agent.log', 'notes.txt'])
  },
}

// The selection is a set of keys, so sorting moves the selected rows with
// their data, reports nothing, and keeps the keys in the rows' given order.
export const SelectionSurvivesSort: Story = {
  name: 'Selection survives sort',
  render: () => <Table columns={fileColumns} rows={files} rowKey={row => row.name} caption="Files" selectable onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(checkbox(canvasElement, 'Select build.zip'))
    await userEvent.click(checkbox(canvasElement, 'Select schema.json'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['schema.json', 'build.zip'])
    const calls = onSelectionChange.mock.calls.length
    await userEvent.click(canvas.getByRole('button', { name: 'Name' }))
    await expect(shownFiles(canvasElement)).toEqual(['agent.log', 'build.zip', 'handoff.md', 'notes.txt', 'schema.json'])
    await expect(onSelectionChange).toHaveBeenCalledTimes(calls)
    await expect(checkedNames(canvasElement)).toEqual(['Select build.zip', 'Select schema.json'])
    await expect(rowOf(canvasElement, 'Select build.zip')).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(checkbox(canvasElement, 'Select agent.log'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['schema.json', 'agent.log', 'build.zip'])
  },
}

// isRowSelectable: a locked file gets a disabled checkbox. "Select all" and
// shift-click ranges pass over it, and it counts for neither.
export const UnselectableRows: Story = {
  name: 'Unselectable rows',
  render: () => <Table columns={fileColumns} rows={files} rowKey={row => row.name} caption="Files" selectable
    isRowSelectable={row => !row.locked} onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const user = userEvent.setup()
    const all = checkbox(canvasElement, 'Select all rows')
    await expect(checkbox(canvasElement, 'Select agent.log')).toBeDisabled()
    await user.click(checkbox(canvasElement, 'Select schema.json'))
    await user.keyboard('{Shift>}')
    await user.click(checkbox(canvasElement, 'Select notes.txt'))
    await user.keyboard('{/Shift}')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['schema.json', 'notes.txt'])
    await expect(rowOf(canvasElement, 'Select agent.log')).not.toHaveAttribute('data-selected')
    await user.click(all)
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['handoff.md', 'schema.json', 'notes.txt', 'build.zip'])
    await expect(all).toBeChecked()
    await expect(all).not.toBePartiallyChecked()
    await expect(checkbox(canvasElement, 'Select agent.log')).not.toBeChecked()
  },
}

// With `name`, each checked row submits its key under that name, so a plain
// form carries the selection; a disabled row never submits.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <form data-testid="form">
    <Table columns={fileColumns} rows={files} rowKey={row => row.name} caption="Files" selectable name="files"
      defaultSelection={['schema.json']} isRowSelectable={row => !row.locked} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByTestId('form') as HTMLFormElement
    await expect(new FormData(form).getAll('files')).toEqual(['schema.json'])
    await expect(checkbox(canvasElement, 'Select schema.json')).toHaveAttribute('value', 'schema.json')
    await userEvent.click(checkbox(canvasElement, 'Select handoff.md'))
    await expect(new FormData(form).getAll('files')).toEqual(['handoff.md', 'schema.json'])
    await userEvent.click(checkbox(canvasElement, 'Select all rows'))
    await expect(new FormData(form).getAll('files')).toEqual(['handoff.md', 'schema.json', 'notes.txt', 'build.zip'])
  },
}

// A controlled selection. The parent refuses Draft handoff, clears from a
// button of its own, and holds a key from another page that the table keeps.
const controlledSelection = fn()
function ControlledSelection() {
  const [selection, setSelection] = useState<string[]>(['Older task', 'Review checks'])
  return <>
    <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" selectable selection={selection}
      onSelectionChange={next => { controlledSelection(next); if (!next.includes('Draft handoff')) setSelection(next) }} />
    <Button onClick={() => setSelection([])}>Clear selection</Button>
  </>
}
export const ControlledSelectionStory: Story = {
  name: 'Controlled selection',
  render: () => <ControlledSelection />,
  play: async ({ canvasElement }) => {
    const all = checkbox(canvasElement, 'Select all rows')
    await expect(checkedNames(canvasElement)).toEqual(['Select Review checks'])
    await expect(all).toBePartiallyChecked()
    await userEvent.click(checkbox(canvasElement, 'Select Draft handoff'))
    await expect(controlledSelection).toHaveBeenLastCalledWith(['Older task', 'Draft handoff', 'Review checks'])
    await expect(checkbox(canvasElement, 'Select Draft handoff')).not.toBeChecked()
    await expect(rowOf(canvasElement, 'Select Draft handoff')).not.toHaveAttribute('data-selected')
    await userEvent.click(checkbox(canvasElement, 'Select Persist checkpoints'))
    await expect(controlledSelection).toHaveBeenLastCalledWith(['Older task', 'Persist checkpoints', 'Review checks'])
    await expect(checkedNames(canvasElement)).toEqual(['Select Persist checkpoints', 'Select Review checks'])
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Clear selection' }))
    await expect(checkedNames(canvasElement)).toEqual([])
    await expect(all).not.toBePartiallyChecked()
    await expect(within(canvasElement).getAllByRole('row').filter(row => row.hasAttribute('data-selected'))).toEqual([])
  },
}

// Uncontrolled, the table starts from defaultSelection and keeps its own.
export const DefaultSelection: Story = {
  name: 'Default selection',
  render: () => <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" selectable
    defaultSelection={['Persist checkpoints', 'Draft handoff', 'Review checks']} onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    await expect(checkbox(canvasElement, 'Select all rows')).toBeChecked()
    await userEvent.click(checkbox(canvasElement, 'Select Draft handoff'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Review checks'])
    await expect(checkbox(canvasElement, 'Select Draft handoff')).not.toBeChecked()
    await expect(checkbox(canvasElement, 'Select all rows')).toBePartiallyChecked()
  },
}

// rowLabel names each checkbox; without it the first column's value does.
export const RowLabels: Story = {
  name: 'Row labels',
  render: () => <Table columns={fileColumns} rows={files.slice(0, 2)} rowKey={row => row.name} caption="Files" selectable
    rowLabel={row => `${row.name}, ${row.kind.toLowerCase()}`} />,
  play: async ({ canvasElement }) => {
    const names = within(canvasElement).getAllByRole('checkbox').map(box => box.getAttribute('aria-label'))
    await expect(names).toEqual(['Select all rows', 'Select handoff.md, doc', 'Select schema.json, data'])
  },
}

// Right to left, the checkbox column still leads, now on the right.
export const SelectionRightToLeft: Story = {
  name: 'Selection right to left',
  render: () => <Slant dir="rtl">
    <Table columns={columns} rows={rows} rowKey={row => row.task} caption="Tasks this week" selectable defaultSelection={['Draft handoff']} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table', { name: 'Tasks this week' })
    const cell = checkbox(canvasElement, 'Select Draft handoff').closest('td') as HTMLElement
    const task = within(rowOf(canvasElement, 'Select Draft handoff')).getByText('Draft handoff')
    await expect(Math.round(cell.getBoundingClientRect().right)).toBe(Math.round(table.getBoundingClientRect().right))
    await expect(task.getBoundingClientRect().right).toBeLessThanOrEqual(cell.getBoundingClientRect().left + 1)
  },
}

// Stacked records, details and bands. Tasks with a status to band them by, a
// note for the detail row, and an owner column that doesn't sort.
type Task = { task: string; owner: string; status: string; hours: number; note: string }
const tasks: Task[] = [
  { task: 'Persist checkpoints', owner: 'Ada', status: 'Doing', hours: 6, note: 'Writes a checkpoint after every step.' },
  { task: 'Draft handoff', owner: 'Juno', status: 'Next', hours: 2, note: 'Sums up the run for the next agent.' },
  { task: 'Review checks', owner: 'Tal', status: 'Doing', hours: 4, note: 'Reads the failing checks first.' },
  { task: 'Ship release', owner: 'Ada', status: 'Done', hours: 3, note: 'Tags the release.' },
  { task: 'Trim logs', owner: 'Juno', status: 'Next', hours: 1, note: 'Keeps a week of logs.' },
]
const taskColumns: Column<Task>[] = [
  { key: 'task', label: 'Task' },
  { key: 'owner', label: 'Owner', sortable: false },
  { key: 'hours', label: 'Hours', numeric: true },
]
const note = (row: Task) => <Text variant="hint">{row.note}</Text>

// A body row's first data cell, as text: its value only when stacked, since
// the cell also holds its column's label then.
function taskOf(row: Element) {
  const cell = row.querySelector('.sl-table-cell:not(.sl-table-select):not(.sl-table-expand-cell)')
  return (cell?.querySelector('.sl-table-cell-value') ?? cell)?.textContent
}
const tasksShown = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll('.sl-table-row')).map(taskOf)
// Each band as its heading's text, then its rows' tasks, top to bottom.
const bandsShown = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll('tbody.sl-table-group'))
  .map(body => [body.querySelector('.sl-table-group-header')?.textContent, ...Array.from(body.querySelectorAll('.sl-table-row')).map(taskOf)])
const box = (element: Element) => element.getBoundingClientRect()

// layout="stack" in a wrapper under 36rem: every row is a record, with the
// checkbox on top and each cell as its column's label (hidden from screen
// readers) beside its value. The elements keep explicit table roles, and the
// header is a strip of sort buttons that still sorts; the unsortable Owner
// header stays for screen readers only.
export const StacksWhenNarrow: Story = {
  name: 'Stacks when narrow',
  render: () => <div style={{ inlineSize: 360 }}>
    <Table layout="stack" columns={taskColumns} rows={tasks.slice(0, 3)} rowKey={row => row.task} caption="Tasks this week" selectable onSortChange={onSortChange} />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = canvas.getByRole('table', { name: 'Tasks this week' })
    await expect(table).toHaveAttribute('role', 'table')
    await expect(Array.from(table.querySelectorAll('thead, tbody')).map(group => group.getAttribute('role'))).toEqual(['rowgroup', 'rowgroup'])
    await expect(Array.from(table.querySelectorAll('tr')).map(row => row.getAttribute('role'))).toEqual(['row', 'row', 'row', 'row'])
    await expect(Array.from(table.querySelectorAll('th')).map(header => header.getAttribute('role'))).toEqual(['columnheader', 'columnheader', 'columnheader', 'columnheader'])
    await expect(Array.from(table.querySelectorAll('td')).every(cell => cell.getAttribute('role') === 'cell')).toBe(true)

    const row = rowOf(canvasElement, 'Select Draft handoff')
    const [check, task, owner, hours] = Array.from(row.children)
    await expect(getComputedStyle(row).display).toBe('flex')
    const labels = Array.from(row.querySelectorAll('.sl-table-cell-label'))
    await expect(labels.map(label => label.textContent)).toEqual(['Task', 'Owner', 'Hours'])
    await expect(labels.map(label => [label.getAttribute('aria-hidden'), getComputedStyle(label).display])).toEqual([['true', 'block'], ['true', 'block'], ['true', 'block']])
    await expect(box(check).bottom).toBeLessThanOrEqual(box(task).top + 1)
    await expect(box(task).bottom).toBeLessThanOrEqual(box(owner).top + 1)
    await expect(box(owner).bottom).toBeLessThanOrEqual(box(hours).top + 1)
    const [label, value] = Array.from(task.children)
    await expect(box(label).right).toBeLessThanOrEqual(box(value).left + 1)
    // The cell is named by its value alone.
    await expect(within(row).getByRole('cell', { name: 'Draft handoff' })).toBe(task)

    const sortTask = canvas.getByRole('button', { name: 'Task' })
    const sortHours = canvas.getByRole('button', { name: 'Hours' })
    await expect(Math.abs(box(sortTask).top - box(sortHours).top)).toBeLessThan(4)
    await expect(box(canvas.getByRole('columnheader', { name: 'Owner' })).width).toBeLessThanOrEqual(1)
    await expect(canvas.getByRole('checkbox', { name: 'Select all rows' })).toBeVisible()
    await userEvent.click(sortHours)
    await waitFor(() => expect(sortOf(canvasElement, 'Hours')).toBe('descending'))
    await expect(onSortChange).toHaveBeenLastCalledWith({ key: 'hours', direction: 'descending' })
    await expect(tasksShown(canvasElement)).toEqual(['Persist checkpoints', 'Review checks', 'Draft handoff'])
  },
}

// The same table with room to spare stays a table: cells side by side, the
// labels not shown, the headers in place.
export const WideStaysATable: Story = {
  name: 'Wide stays a table',
  render: () => <Table layout="stack" columns={taskColumns} rows={tasks.slice(0, 3)} rowKey={row => row.task} caption="Tasks this week" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const table = canvas.getByRole('table', { name: 'Tasks this week' })
    await expect(getComputedStyle(table).display).toBe('table')
    const row = table.querySelector('.sl-table-row') as HTMLElement
    const tops = Array.from(row.children).map(cell => Math.round(box(cell).top))
    await expect(new Set(tops).size).toBe(1)
    await expect(Array.from(table.querySelectorAll('.sl-table-cell-label')).every(label => getComputedStyle(label).display === 'none')).toBe(true)
    await expect(box(canvas.getByRole('columnheader', { name: 'Owner' })).width).toBeGreaterThan(20)
    await userEvent.click(canvas.getByRole('button', { name: 'Task' }))
    await waitFor(() => expect(tasksShown(canvasElement)).toEqual(['Draft handoff', 'Persist checkpoints', 'Review checks']))
  },
}

// Called with every set of open rows a toggle asks for.
const onExpandedChange = fn()

// renderExpanded: each row leads with a toggle named after it. A click or
// Enter opens the detail row under it (the toggle's aria-controls), one cell
// across every column; a second click or Space closes it. The header over the
// toggles is a plain cell, not an empty header.
export const ExpandsRows: Story = {
  name: 'Expands rows',
  render: () => <Table columns={taskColumns} rows={tasks.slice(0, 3)} rowKey={row => row.task} caption="Tasks this week"
    renderExpanded={note} onExpandedChange={onExpandedChange} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const head = canvas.getAllByRole('row')[0]
    await expect(head.firstElementChild?.tagName).toBe('TD')
    await expect(head.querySelectorAll('th')).toHaveLength(3)
    const toggle = canvas.getByRole('button', { name: 'Details for Draft handoff' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).not.toHaveAttribute('aria-controls')
    await expect(canvasElement.querySelector('.sl-table-detail')).toBeNull()
    await realClick(toggle)
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'true'))
    await expect(onExpandedChange).toHaveBeenLastCalledWith(['Draft handoff'])
    const detail = canvasElement.ownerDocument.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement
    await expect(detail).toHaveClass('sl-table-detail')
    await expect(detail.previousElementSibling).toBe(toggle.closest('tr'))
    await expect(detail.querySelector('td')?.colSpan).toBe(4)
    await expect(detail).toHaveTextContent('Sums up the run for the next agent.')
    const icon = toggle.querySelector('svg') as SVGElement
    await waitFor(() => expect(new DOMMatrix(getComputedStyle(icon).transform).b).toBeCloseTo(1))

    const first = canvas.getByRole('button', { name: 'Details for Persist checkpoints' })
    first.focus()
    await press('{Enter}')
    await waitFor(() => expect(first).toHaveAttribute('aria-expanded', 'true'))
    await expect(onExpandedChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Draft handoff'])
    await expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(2)
    await press(' ')
    await waitFor(() => expect(first).toHaveAttribute('aria-expanded', 'false'))
    await expect(onExpandedChange).toHaveBeenLastCalledWith(['Draft handoff'])
    await expect(first).toHaveFocus()

    await realClick(toggle)
    await waitFor(() => expect(canvasElement.querySelector('.sl-table-detail')).toBeNull())
    await expect(onExpandedChange).toHaveBeenLastCalledWith([])
    await expect(toggle).not.toHaveAttribute('aria-controls')
  },
}

// A controlled set of open rows. The parent refuses Draft handoff, closes
// everything from a button of its own, and holds a key from another page.
const controlledExpanded = fn()
function ControlledExpansion() {
  const [open, setOpen] = useState<string[]>(['Older task', 'Review checks'])
  return <>
    <Table columns={taskColumns} rows={tasks.slice(0, 3)} rowKey={row => row.task} caption="Tasks this week" renderExpanded={note}
      expanded={open} onExpandedChange={next => { controlledExpanded(next); if (!next.includes('Draft handoff')) setOpen(next) }} />
    <Button onClick={() => setOpen([])}>Collapse all</Button>
  </>
}
export const ControlledExpansionStory: Story = {
  name: 'Controlled expansion',
  render: () => <ControlledExpansion />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggleOf = (name: string) => canvas.getByRole('button', { name: `Details for ${name}` })
    await expect(toggleOf('Review checks')).toHaveAttribute('aria-expanded', 'true')
    await expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(1)
    await userEvent.click(toggleOf('Draft handoff'))
    await expect(controlledExpanded).toHaveBeenLastCalledWith(['Older task', 'Draft handoff', 'Review checks'])
    await expect(toggleOf('Draft handoff')).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggleOf('Persist checkpoints'))
    await expect(controlledExpanded).toHaveBeenLastCalledWith(['Older task', 'Persist checkpoints', 'Review checks'])
    await waitFor(() => expect(toggleOf('Persist checkpoints')).toHaveAttribute('aria-expanded', 'true'))
    await expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(2)
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse all' }))
    await waitFor(() => expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(0))
    await expect(canvas.getAllByRole('button', { name: /^Details for/ }).map(toggle => toggle.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'false'])
  },
}

// Uncontrolled from defaultExpanded, with isRowExpandable turning down
// finished tasks: they get no toggle, and their key opens nothing.
export const UnexpandableRows: Story = {
  name: 'Unexpandable rows',
  render: () => <Table columns={taskColumns} rows={tasks} rowKey={row => row.task} caption="Tasks this week" renderExpanded={note}
    isRowExpandable={row => row.status !== 'Done'} defaultExpanded={['Ship release', 'Trim logs']} onExpandedChange={onExpandedChange} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: 'Details for Ship release' })).toBeNull()
    const shipped = Array.from(canvasElement.querySelectorAll('.sl-table-row')).find(row => taskOf(row) === 'Ship release') as HTMLElement
    await expect(shipped.querySelector('.sl-table-expand-cell')).toBeEmptyDOMElement()
    await expect(shipped).not.toHaveAttribute('data-expanded')
    await expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(1)
    await expect(canvas.getByRole('button', { name: 'Details for Trim logs' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Details for Trim logs' }))
    await expect(onExpandedChange).toHaveBeenLastCalledWith(['Ship release'])
    await waitFor(() => expect(canvasElement.querySelectorAll('.sl-table-detail')).toHaveLength(0))
  },
}

// groupBy bands the rows, each band its own row group under a heading row
// (th scope="rowgroup" across every column) with its name and count. The
// order is `groups` (an empty band doesn't show), then first appearance.
// Sorting sorts inside each band; the bands keep their order.
export const GroupBands: Story = {
  name: 'Group bands',
  render: () => <Table columns={taskColumns} rows={tasks} rowKey={row => row.task} caption="Tasks by status"
    groupBy={row => row.status} groups={['Blocked', 'Next', 'Doing']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(bandsShown(canvasElement)).toEqual([
      ['Next 2 rows', 'Draft handoff', 'Trim logs'],
      ['Doing 2 rows', 'Persist checkpoints', 'Review checks'],
      ['Done 1 row', 'Ship release'],
    ])
    const headings = canvas.getAllByRole('rowheader')
    await expect(headings.map(heading => [heading.getAttribute('scope'), (heading as HTMLTableCellElement).colSpan])).toEqual([['rowgroup', 3], ['rowgroup', 3], ['rowgroup', 3]])
    await expect(headings.map(heading => heading.closest('tr')?.previousElementSibling)).toEqual([null, null, null])
    await userEvent.click(canvas.getByRole('button', { name: 'Hours' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Hours' }))
    await waitFor(() => expect(sortOf(canvasElement, 'Hours')).toBe('ascending'))
    await expect(bandsShown(canvasElement)).toEqual([
      ['Next 2 rows', 'Trim logs', 'Draft handoff'],
      ['Doing 2 rows', 'Review checks', 'Persist checkpoints'],
      ['Done 1 row', 'Ship release'],
    ])
  },
}

// renderGroup draws a band's heading from its name and rows.
export const GroupHeadings: Story = {
  name: 'Group headings',
  render: () => <Table columns={taskColumns} rows={tasks} rowKey={row => row.task} caption="Tasks by owner" groupBy={row => row.owner}
    renderGroup={(owner, rows) => <>{owner}: {rows.reduce((sum, row) => sum + row.hours, 0)} hours</>} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole('rowheader').map(heading => heading.textContent)).toEqual(['Ada: 9 hours', 'Juno: 3 hours', 'Tal: 4 hours'])
  },
}

// Selection across bands: select all takes every band, and a shift-click
// range runs in the order the rows show, from one band into the next.
export const SelectsAcrossBands: Story = {
  name: 'Selects across bands',
  render: () => <Table columns={taskColumns} rows={tasks} rowKey={row => row.task} caption="Tasks by status" selectable
    groupBy={row => row.status} groups={['Next', 'Doing']} defaultSort={{ key: 'hours', direction: 'ascending' }} onSelectionChange={onSelectionChange} />,
  play: async ({ canvasElement }) => {
    const user = userEvent.setup()
    await expect(tasksShown(canvasElement)).toEqual(['Trim logs', 'Draft handoff', 'Review checks', 'Persist checkpoints', 'Ship release'])
    await expect((within(canvasElement).getAllByRole('rowheader')[0] as HTMLTableCellElement).colSpan).toBe(4)
    await user.click(checkbox(canvasElement, 'Select all rows'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Draft handoff', 'Review checks', 'Ship release', 'Trim logs'])
    await user.click(checkbox(canvasElement, 'Select all rows'))
    await expect(onSelectionChange).toHaveBeenLastCalledWith([])
    await user.click(checkbox(canvasElement, 'Select Draft handoff'))
    await user.keyboard('{Shift>}')
    await user.click(checkbox(canvasElement, 'Select Persist checkpoints'))
    await user.keyboard('{/Shift}')
    await expect(onSelectionChange).toHaveBeenLastCalledWith(['Persist checkpoints', 'Draft handoff', 'Review checks'])
    await expect(checkedNames(canvasElement)).toEqual(['Select Draft handoff', 'Select Review checks', 'Select Persist checkpoints'])
    await expect(checkbox(canvasElement, 'Select all rows')).toBePartiallyChecked()
  },
}

// All three at once, narrow: banded records, each with its checkbox and
// toggle on its top line, a detail row under an open one, select all, and
// the sort strip working from the keyboard.
export const AllTogether: Story = {
  name: 'All together',
  render: () => <div style={{ inlineSize: 380 }}>
    <Table layout="stack" columns={taskColumns} rows={tasks} rowKey={row => row.task} caption="Tasks by status" selectable
      renderExpanded={note} groupBy={row => row.status} groups={['Doing', 'Next']} defaultSort={{ key: 'hours', direction: 'ascending' }} />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('table', { name: 'Tasks by status' })).toHaveAttribute('role', 'table')
    await expect(bandsShown(canvasElement)).toEqual([
      ['Doing 2 rows', 'Review checks', 'Persist checkpoints'],
      ['Next 2 rows', 'Trim logs', 'Draft handoff'],
      ['Done 1 row', 'Ship release'],
    ])
    await expect(canvas.getAllByRole('rowheader').map(heading => heading.getAttribute('role'))).toEqual(['rowheader', 'rowheader', 'rowheader'])
    const row = rowOf(canvasElement, 'Select Review checks')
    const [check, expander, task] = Array.from(row.children)
    await expect(Math.abs(box(check).top - box(expander).top)).toBeLessThan(4)
    await expect(box(check).right).toBeLessThanOrEqual(box(expander).left + 1)
    await expect(box(expander).bottom).toBeLessThanOrEqual(box(task).top + 1)

    // Tab goes from a record's checkbox to its toggle; Enter opens it.
    checkbox(canvasElement, 'Select Review checks').focus()
    await press('{Tab}')
    const toggle = canvas.getByRole('button', { name: 'Details for Review checks' })
    await waitFor(() => expect(toggle).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'true'))
    const detail = row.nextElementSibling as HTMLElement
    await expect(detail).toHaveAttribute('role', 'row')
    await expect(detail.querySelector('td')).toHaveAttribute('role', 'cell')
    await expect(detail).toHaveTextContent('Reads the failing checks first.')
    await expect(box(detail).top).toBeGreaterThanOrEqual(box(row).bottom - 1)

    await userEvent.click(checkbox(canvasElement, 'Select all rows'))
    await expect(checkedNames(canvasElement)).toHaveLength(6)
    canvas.getByRole('button', { name: 'Task' }).focus()
    await press('{Enter}')
    await waitFor(() => expect(sortOf(canvasElement, 'Task')).toBe('ascending'))
    await expect(bandsShown(canvasElement)).toEqual([
      ['Doing 2 rows', 'Persist checkpoints', 'Review checks'],
      ['Next 2 rows', 'Draft handoff', 'Trim logs'],
      ['Done 1 row', 'Ship release'],
    ])
    await expect(rowOf(canvasElement, 'Select Review checks').nextElementSibling).toHaveClass('sl-table-detail')
  },
}

// Right to left, a stacked record keeps its order from the right: the
// checkbox and toggle at the right edge, each label right of its value, and
// the closed toggle's chevron pointing left.
export const StackedRightToLeft: Story = {
  name: 'Stacked right to left',
  render: () => <Slant dir="rtl">
    <div style={{ inlineSize: 360 }}>
      <Table layout="stack" columns={taskColumns} rows={tasks.slice(0, 3)} rowKey={row => row.task} caption="Tasks this week" selectable renderExpanded={note} />
    </div>
  </Slant>,
  play: async ({ canvasElement }) => {
    const row = rowOf(canvasElement, 'Select Draft handoff')
    const [check, expander, task] = Array.from(row.children)
    await expect(box(check).left).toBeGreaterThanOrEqual(box(expander).right - 1)
    await expect(box(row).right - box(check).right).toBeLessThan(12)
    const [label, value] = Array.from(task.children)
    await expect(box(label).left).toBeGreaterThanOrEqual(box(value).right - 1)
    const icon = expander.querySelector('svg') as SVGElement
    await expect(new DOMMatrix(getComputedStyle(icon).transform).a).toBeCloseTo(-1)
  },
}

export const DocsDemo = docsDemo('table')
