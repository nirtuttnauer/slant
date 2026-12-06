import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, FieldDiff, Slant, type FieldDiffField, type FieldDiffProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const fields: FieldDiffField[] = [
  { id: 'title', label: 'Title', before: 'Spring sale', after: 'Spring sale, 20% off' },
  { id: 'slug', label: 'Slug', before: 'spring', after: 'spring' },
  { id: 'summary', label: 'Summary', after: 'Twenty percent off everything' },
  { id: 'ends', label: 'Ends', before: 'Sunday' },
]

const meta = {
  title: 'Slant/Content/FieldDiff',
  component: FieldDiff,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Changes to Spring sale', fields, onHideUnchangedChange: fn() },
} satisfies Meta<typeof FieldDiff>
export default meta
type Story = StoryObj<typeof meta>

const tableIn = (canvasElement: HTMLElement, name = 'Changes to Spring sale') => within(canvasElement).getByRole('table', { name })
// The fields the table shows, by their row headers, top to bottom.
const shownFields = (canvasElement: HTMLElement) => within(tableIn(canvasElement)).queryAllByRole('rowheader').map(header => header.textContent)
const rowOf = (canvasElement: HTMLElement, field: string) => {
  const row = within(tableIn(canvasElement)).getByRole('rowheader', { name: field }).closest('tr')
  if (!row) throw new Error(`No row for "${field}".`)
  return row
}
const cellOf = (row: HTMLElement, side: 'before' | 'after') => row.querySelector<HTMLElement>(`.sl-field-diff-cell[data-side="${side}"]`) as HTMLElement
const changeIn = (row: HTMLElement) => row.querySelector('.sl-field-diff-change')?.textContent
const switchIn = (canvasElement: HTMLElement) => within(canvasElement).getByRole('switch', { name: 'Hide unchanged' })
const hiddenLine = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-field-diff-hidden')?.textContent ?? null

// A row header per field, its two sides and a Badge saying what changed. A
// missing side is a dash hidden from screen readers, which hear "Not set".
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const table = tableIn(canvasElement)
    await expect(table.querySelector('caption')).toHaveClass('sl-sr')
    await expect(within(table).getAllByRole('columnheader').map(header => header.textContent)).toEqual(['Field', 'Before', 'After', 'Change'])
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Slug', 'Summary', 'Ends'])
    await expect(['Title', 'Slug', 'Summary', 'Ends'].map(field => changeIn(rowOf(canvasElement, field)))).toEqual(['Changed', 'Unchanged', 'Added', 'Removed'])
    await expect(rowOf(canvasElement, 'Title')).toHaveAttribute('data-change', 'changed')

    const added = cellOf(rowOf(canvasElement, 'Summary'), 'before')
    await expect(added).toHaveAttribute('data-empty')
    await expect(within(added).getByText('Not set')).toHaveClass('sl-sr')
    await expect(within(added).getByText('—')).toHaveAttribute('aria-hidden', 'true')
    await expect(cellOf(rowOf(canvasElement, 'Summary'), 'after')).toHaveTextContent('Twenty percent off everything')

    // Only the side that changed is marked: both of a change, the new side of an addition, the old of a removal.
    const marked = (field: string) => (['before', 'after'] as const).map(side => cellOf(rowOf(canvasElement, field), side).querySelector('[data-marked]') !== null)
    await expect(marked('Title')).toEqual([true, true])
    await expect(marked('Slug')).toEqual([false, false])
    await expect(marked('Summary')).toEqual([false, true])
    await expect(marked('Ends')).toEqual([true, false])

    // Wide, each cell's own side label is not drawn: the column headers carry it.
    await expect(getComputedStyle(cellOf(rowOf(canvasElement, 'Title'), 'before').querySelector('.sl-field-diff-side') as Element).display).toBe('none')
    await expect(within(canvasElement).queryByRole('switch')).toBeNull()
    await expect(hiddenLine(canvasElement)).toBeNull()
  },
}

// Without `change`: strings, numbers and booleans compare with Object.is,
// anything else counts as changed, a given change wins, and an empty string is
// a value that shows as missing.
export const WorkedOutChanges: Story = {
  args: {
    fields: [
      { id: 'same', label: 'Same number', before: 3, after: 3 },
      { id: 'number', label: 'Number', before: 3, after: 4 },
      { id: 'nan', label: 'Not a number', before: Number.NaN, after: Number.NaN },
      { id: 'zero', label: 'Signed zero', before: 0, after: -0 },
      { id: 'boolean', label: 'Boolean', before: true, after: false },
      { id: 'type', label: 'Type', before: '1', after: 1 },
      { id: 'element', label: 'Element', before: <strong>Bold</strong>, after: <strong>Bold</strong> },
      { id: 'given', label: 'Given', before: <strong>Bold</strong>, after: <strong>Bold</strong>, change: 'unchanged' },
      { id: 'neither', label: 'Neither side', before: null },
      { id: 'empty', label: 'Empty string', before: '', after: 'Now set' },
    ],
  },
  play: async ({ canvasElement }) => {
    const changes = Object.fromEntries(shownFields(canvasElement).map(field => [field, changeIn(rowOf(canvasElement, field as string))]))
    await expect(changes).toEqual({
      'Same number': 'Unchanged', Number: 'Changed', 'Not a number': 'Unchanged', 'Signed zero': 'Changed', Boolean: 'Changed',
      Type: 'Changed', Element: 'Changed', Given: 'Unchanged', 'Neither side': 'Unchanged', 'Empty string': 'Changed',
    })
    const boolean = rowOf(canvasElement, 'Boolean')
    await expect([cellOf(boolean, 'before').textContent, cellOf(boolean, 'after').textContent]).toEqual(['Beforetrue', 'Afterfalse'])
    await expect(cellOf(rowOf(canvasElement, 'Empty string'), 'before')).toHaveAttribute('data-empty')
    await expect(cellOf(rowOf(canvasElement, 'Neither side'), 'after')).toHaveAttribute('data-empty')
  },
}

// The Switch hides the unchanged rows and a line says how many; clicking its
// label flips it too. Uncontrolled, the component keeps the state.
export const ToggleByPointer: Story = {
  args: { toggle: true },
  play: async ({ canvasElement, args }) => {
    const toggle = switchIn(canvasElement)
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await realClick(toggle)
    await waitFor(() => expect(shownFields(canvasElement)).toEqual(['Title', 'Summary', 'Ends']))
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expect(hiddenLine(canvasElement)).toBe('1 unchanged field hidden')
    await expect(args.onHideUnchangedChange).toHaveBeenLastCalledWith(true)

    await realClick(within(canvasElement).getByText('Hide unchanged'))
    await waitFor(() => expect(shownFields(canvasElement)).toEqual(['Title', 'Slug', 'Summary', 'Ends']))
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await expect(hiddenLine(canvasElement)).toBeNull()
    await expect(args.onHideUnchangedChange).toHaveBeenLastCalledWith(false)
  },
}

// Tab reaches the Switch, then moves past the table (nothing in it is
// focusable); Space and Enter flip it.
export const ToggleByKeyboard: Story = {
  args: { toggle: true },
  render: args => <>
    <Button>Before the diff</Button>
    <FieldDiff {...args} style={{ marginBlock: 16 }} />
    <Button>After the diff</Button>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Before the diff' }).focus()
    await press('{Tab}')
    const toggle = switchIn(canvasElement)
    await waitFor(() => expect(toggle).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'))
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Summary', 'Ends'])
    await press('{Enter}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'))
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Slug', 'Summary', 'Ends'])
    await expect(toggle).toHaveFocus()
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'After the diff' })).toHaveFocus())
  },
}

// Uncontrolled, starting hidden.
export const DefaultHidden: Story = {
  args: { toggle: true, defaultHideUnchanged: true },
  play: async ({ canvasElement }) => {
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Summary', 'Ends'])
    await expect(switchIn(canvasElement)).toHaveAttribute('aria-checked', 'true')
    await expect(hiddenLine(canvasElement)).toBe('1 unchanged field hidden')
  },
}

function Controlled(args: FieldDiffProps) {
  const [hide, setHide] = useState(true)
  return <>
    <FieldDiff {...args} hideUnchanged={hide} onHideUnchangedChange={next => { args.onHideUnchangedChange?.(next); setHide(next) }} />
    <Button onClick={() => setHide(true)} style={{ marginBlockStart: 12 }}>Hide them again</Button>
  </>
}

// Controlled: the parent holds the state, the Switch asks for changes, and a
// control of the parent's own drives it too.
export const ControlledState: Story = {
  args: { toggle: true },
  render: args => <Controlled {...args} />,
  play: async ({ canvasElement, args }) => {
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Summary', 'Ends'])
    await realClick(switchIn(canvasElement))
    await waitFor(() => expect(shownFields(canvasElement)).toEqual(['Title', 'Slug', 'Summary', 'Ends']))
    await expect(args.onHideUnchangedChange).toHaveBeenLastCalledWith(false)
    await realClick(within(canvasElement).getByRole('button', { name: 'Hide them again' }))
    await waitFor(() => expect(shownFields(canvasElement)).toEqual(['Title', 'Summary', 'Ends']))
    await expect(switchIn(canvasElement)).toHaveAttribute('aria-checked', 'true')
  },
}

// A parent that keeps the prop fixed turns the change down: the Switch asks,
// and nothing moves.
export const ControlledRefusal: Story = {
  args: { toggle: true, hideUnchanged: false },
  play: async ({ canvasElement, args }) => {
    await realClick(switchIn(canvasElement))
    await waitFor(() => expect(args.onHideUnchangedChange).toHaveBeenLastCalledWith(true))
    await expect(switchIn(canvasElement)).toHaveAttribute('aria-checked', 'false')
    await expect(shownFields(canvasElement)).toEqual(['Title', 'Slug', 'Summary', 'Ends'])
  },
}

// Every row hidden, or no fields at all: one row says there are no changes.
export const NoChanges: Story = {
  args: {
    defaultHideUnchanged: true,
    fields: [{ id: 'slug', label: 'Slug', before: 'spring', after: 'spring' }, { id: 'sku', label: 'SKU', before: 4410, after: 4410 }],
  },
  render: args => <>
    <FieldDiff {...args} />
    <FieldDiff label="An empty record" fields={[]} style={{ marginBlockStart: 24 }} />
  </>,
  play: async ({ canvasElement }) => {
    const table = tableIn(canvasElement)
    await expect(within(table).queryAllByRole('rowheader')).toHaveLength(0)
    await expect(within(table).getByRole('cell', { name: 'No changes' })).toHaveAttribute('colspan', '4')
    await expect(hiddenLine(table.parentElement as HTMLElement)).toBe('2 unchanged fields hidden')
    const empty = tableIn(canvasElement, 'An empty record')
    await expect(within(empty).getByRole('cell', { name: 'No changes' })).toBeInTheDocument()
    await expect(empty.parentElement?.querySelector('.sl-field-diff-hidden')).toBeNull()
  },
}

// beforeLabel and afterLabel name the columns, and each cell's label when stacked.
export const VersionLabels: Story = {
  args: { beforeLabel: 'Live', afterLabel: 'Draft' },
  play: async ({ canvasElement }) => {
    await expect(within(tableIn(canvasElement)).getAllByRole('columnheader').map(header => header.textContent)).toEqual(['Field', 'Live', 'Draft', 'Change'])
    const title = rowOf(canvasElement, 'Title')
    await expect([cellOf(title, 'before'), cellOf(title, 'after')].map(cell => cell.querySelector('.sl-field-diff-side')?.textContent)).toEqual(['Live', 'Draft'])
  },
}

// In a narrow container each row stacks: the field and its Badge on top, then
// each side under its label. The column headers stay for screen readers.
export const Narrow: Story = {
  args: { toggle: true },
  render: args => <div style={{ width: 320, maxWidth: '100%' }} data-testid="container"><FieldDiff {...args} /></div>,
  play: async ({ canvasElement }) => {
    const title = rowOf(canvasElement, 'Title')
    await expect(getComputedStyle(title).display).toBe('grid')
    const side = cellOf(title, 'before').querySelector('.sl-field-diff-side') as HTMLElement
    await expect(getComputedStyle(side).display).toBe('block')
    await expect(side).toHaveAttribute('aria-hidden', 'true')
    await expect(within(tableIn(canvasElement)).getAllByRole('columnheader')).toHaveLength(4)
    const head = tableIn(canvasElement).querySelector('thead') as HTMLElement
    await expect(head.getBoundingClientRect().width).toBeLessThanOrEqual(1)

    const field = title.querySelector('th') as HTMLElement
    const badge = title.querySelector('.sl-field-diff-change') as HTMLElement
    const before = cellOf(title, 'before')
    await expect(Math.abs(field.getBoundingClientRect().top - badge.getBoundingClientRect().top)).toBeLessThan(4)
    await expect(before.getBoundingClientRect().top).toBeGreaterThanOrEqual(field.getBoundingClientRect().bottom)
    await expect(cellOf(title, 'after').getBoundingClientRect().top).toBeGreaterThanOrEqual(before.getBoundingClientRect().bottom)
    const container = within(canvasElement).getByTestId('container')
    await expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth)
  },
}

// A heading you show names the table through aria-labelledby, which reaches
// the table with aria-describedby; without `label` there is no caption.
export const LabelledByHeading: Story = {
  args: { label: undefined },
  render: args => <>
    <h3 id="spring-changes" style={{ margin: '0 0 12px', fontSize: 15 }}>Spring sale, draft against live</h3>
    <p id="spring-note" style={{ margin: '0 0 12px', fontSize: 13 }}>Saved values only.</p>
    <FieldDiff {...args} aria-labelledby="spring-changes" aria-describedby="spring-note" data-testid="diff" />
  </>,
  play: async ({ canvasElement }) => {
    const table = tableIn(canvasElement, 'Spring sale, draft against live')
    await expect(table).toHaveAccessibleDescription('Saved values only.')
    await expect(table.querySelector('caption')).toBeNull()
    const root = within(canvasElement).getByTestId('diff')
    await expect(root).not.toHaveAttribute('aria-labelledby')
    await expect(root).not.toHaveAttribute('aria-describedby')
  },
}

// Under right-to-left the field starts on the right and the Badge ends on the
// left; the Switch ends the bar, so it sits at the left edge.
export const RightToLeft: Story = {
  render: args => <Slant dir="rtl"><FieldDiff {...args} toggle /></Slant>,
  play: async ({ canvasElement }) => {
    const title = rowOf(canvasElement, 'Title')
    const field = (title.querySelector('th') as HTMLElement).getBoundingClientRect()
    const badge = (title.querySelector('.sl-field-diff-change') as HTMLElement).getBoundingClientRect()
    await expect(field.left).toBeGreaterThan(badge.right)
    const bar = canvasElement.querySelector('.sl-field-diff-bar') as HTMLElement
    const toggle = switchIn(canvasElement).getBoundingClientRect()
    await expect(toggle.left - bar.getBoundingClientRect().left).toBeLessThan(4)
  },
}

const diffRef = createRef<HTMLDivElement>()
export const RefAndAttributes: Story = {
  render: args => <FieldDiff {...args} ref={diffRef} className="revision-diff" data-testid="diff" style={{ maxWidth: 560 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('diff')
    await expect(diffRef.current).toBe(root)
    await expect(root).toHaveClass('sl-field-diff', 'revision-diff')
    await expect(root.style.maxWidth).toBe('560px')
    await expect(root.querySelector('table')).toBe(tableIn(canvasElement))
  },
}

export const DocsDemo = docsDemo('field-diff')
