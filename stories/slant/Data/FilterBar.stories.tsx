import { createRef, useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, FilterBar, Slant, type FilterBarProps, type FilterCondition, type FilterView } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const conditions = [
  { id: 'state', label: 'State', value: 'In progress' },
  { id: 'owner', label: 'Owner', value: 'Me' },
  { id: 'priority', label: 'Priority', value: 'High' },
]
const meta = {
  title: 'Slant/Data/FilterBar',
  component: FilterBar,
  tags: ['slant'],
  ...slantStory,
  args: { conditions, label: 'Issue filters', onRemove: fn() },
} satisfies Meta<typeof FilterBar>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ args, canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Issue filters' })
    const remove = within(group).getByRole('button', { name: 'Remove State: In progress' })
    await userEvent.click(remove)
    await expect(args.onRemove).toHaveBeenCalledWith('state')
    // The caller owns state; the bar does not remove a condition by itself.
    await expect(remove).toBeInTheDocument()
  },
}

export const KeyboardRemoval: Story = {
  render: function Render(args) {
    const [current, setCurrent] = useState(args.conditions)
    return <FilterBar {...args} conditions={current}
      onRemove={id => setCurrent(items => items.filter(item => item.id !== id))}>
      <Button size="sm">Add filter</Button>
    </FilterBar>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const state = canvas.getByRole('button', { name: 'Remove State: In progress' })
    state.focus()
    await userEvent.keyboard('{Delete}')
    await expect(state).not.toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Remove Owner: Me' })).toHaveFocus()
    await userEvent.keyboard('{Backspace}')
    await expect(canvas.getByRole('button', { name: 'Remove Priority: High' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('button', { name: 'Add filter' })).toHaveFocus()
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).toBeNull()
  },
}

export const ClearAll: Story = {
  render: function Render(args) {
    const [current, setCurrent] = useState(args.conditions)
    return <FilterBar {...args} conditions={current} onClear={() => setCurrent([])}>
      <Button size="sm">Add filter</Button>
    </FilterBar>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Clear all' }))
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).toBeNull()
    await expect(canvas.queryByRole('button', { name: 'Clear all' })).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Add filter' })).toHaveFocus()
  },
}

export const DelayedUpdate: Story = {
  render: function Render(args) {
    const [current, setCurrent] = useState(args.conditions)
    const [pending, setPending] = useState<string | null>(null)
    return <>
      <FilterBar {...args} conditions={current} onRemove={setPending} />
      <Button onClick={() => setCurrent(items => items.filter(item => item.id !== pending))}>Apply pending removal</Button>
    </>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Remove State: In progress' }))
    const outside = canvas.getByRole('button', { name: 'Apply pending removal' })
    await userEvent.click(outside)
    await expect(canvas.queryByRole('button', { name: 'Remove State: In progress' })).toBeNull()
    await expect(outside).toHaveFocus()
  },
}

const ref = createRef<HTMLDivElement>()
export const EmptyFocusFallback: Story = {
  args: { conditions: conditions.slice(0, 1) },
  render: function Render(args) {
    const [current, setCurrent] = useState(args.conditions)
    return <FilterBar {...args} ref={ref} className="project-filters" data-testid="filters"
      conditions={current} onRemove={() => setCurrent([])} />
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Issue filters' })
    await expect(ref.current).toBe(group)
    await expect(group).toHaveClass('sl-filter-bar', 'project-filters')
    await userEvent.click(canvas.getByRole('button', { name: 'Remove State: In progress' }))
    await expect(group).toHaveFocus()
    await expect(group).toHaveAttribute('tabindex', '-1')
  },
}

const longConditions: FilterCondition[] = [
  { id: 'state', label: 'Workflow state', value: 'Ready for review or waiting for approval' },
  { id: 'owner', label: 'Owner', value: 'someone.with.a.very.long.address@example-team.invalid' },
]
export const Narrow: Story = {
  args: { conditions: longConditions },
  render: args => <div style={{ width: 240 }}><FilterBar {...args} onClear={fn()}><Button size="sm">Add filter</Button></FilterBar></div>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Issue filters' })
    await expect(group.scrollWidth).toBeLessThanOrEqual(240)
    for (const button of within(group).getAllByRole('button')) await expect(button).toBeVisible()
  },
}

export const Localized: Story = {
  render: args => <Slant dir="rtl" messages={{ remove: 'הסרת', clearFilters: 'ניקוי הכל' }}>
    <FilterBar {...args} conditions={[{ id: 'state', label: 'מצב', value: 'פעיל' }]} onClear={fn()} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'הסרת מצב: פעיל' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'ניקוי הכל' })).toBeVisible()
  },
}

// Saved views. Each view keeps its own conditions; the app swaps them in when
// a view is chosen and works out whether the live ones still match.
const views: FilterView[] = [
  { id: 'mine', label: 'My open issues' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'all', label: 'All issues' },
]
const priority: FilterCondition = { id: 'priority', label: 'Priority', value: 'High' }
const viewConditions: Record<string, readonly FilterCondition[]> = {
  mine: conditions.slice(0, 2),
  urgent: [priority],
  all: [],
}
const same = (a: readonly FilterCondition[], b: readonly FilterCondition[]) =>
  a.length === b.length && a.every((condition, index) => condition.id === b[index].id && condition.value === b[index].value)
// The view picker's list is portaled to the end of the body.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const viewPicker = (canvasElement: HTMLElement) => within(canvasElement).getByRole('combobox', { name: 'Saved view' })

// The app's side of saved views: choosing a view swaps the conditions,
// Reset puts the view's back, Update saves the live ones into the view.
function SavedViewsExample(args: FilterBarProps) {
  const [saved, setSaved] = useState(viewConditions)
  const [view, setView] = useState('mine')
  const [current, setCurrent] = useState(viewConditions.mine)
  return <FilterBar {...args} views={views} view={view} conditions={current} modified={!same(current, saved[view])}
    onViewChange={id => { setView(id); setCurrent(saved[id]) }}
    onRemove={id => setCurrent(items => items.filter(item => item.id !== id))}
    onResetView={() => { args.onResetView?.(); setCurrent(saved[view]) }}
    onUpdateView={() => { args.onUpdateView?.(); setSaved(all => ({ ...all, [view]: current })) }}>
    <Button size="sm" disabled={current.some(item => item.id === priority.id)}
      onClick={() => setCurrent(items => [...items, priority])}>Add priority</Button>
  </FilterBar>
}

// Uncontrolled: the picker leads the bar, a small Select named "Saved view"
// showing the current view. A view chosen by pointer or by keys is reported
// and shown; while nothing is modified the live region is empty and there
// are no actions.
export const SavedViews: Story = {
  args: { views, defaultView: 'mine', onViewChange: fn() },
  play: async ({ args, canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Issue filters' })
    const picker = viewPicker(canvasElement)
    await expect(group).toContainElement(picker)
    await expect(picker).toHaveAttribute('data-size', 'sm')
    await expect(picker).toHaveTextContent('My open issues')
    const firstCondition = within(group).getByRole('button', { name: 'Remove State: In progress' })
    await expect(picker.compareDocumentPosition(firstCondition) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await realClick(picker)
    await realClick(await page(canvasElement).findByRole('option', { name: 'Urgent' }))
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('urgent'))
    await expect(picker).toHaveTextContent('Urgent')
    await expect(picker).toHaveFocus()

    await press('{ArrowDown}')
    await waitFor(() => expect(page(canvasElement).getByRole('listbox')).toBeVisible())
    await press('{ArrowDown}')
    await press('{Enter}')
    await waitFor(() => expect(args.onViewChange).toHaveBeenLastCalledWith('all'))
    await expect(picker).toHaveTextContent('All issues')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()

    await expect(within(group).getByRole('status')).toBeEmptyDOMElement()
    await expect(within(group).queryByRole('button', { name: 'Reset' })).toBeNull()
    await expect(within(group).queryByRole('button', { name: 'Update view' })).toBeNull()
  },
}

// Controlled: the picker shows `view` (the placeholder for null), and the app
// swaps the conditions when it hears the choice.
export const ControlledView: Story = {
  args: { views, onViewChange: fn() },
  render: function Render(args) {
    const [view, setView] = useState<string | null>(null)
    const [current, setCurrent] = useState<readonly FilterCondition[]>([])
    return <FilterBar {...args} view={view} conditions={current}
      onViewChange={id => { args.onViewChange?.(id); setView(id); setCurrent(viewConditions[id]) }} />
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const picker = viewPicker(canvasElement)
    await expect(picker).toHaveTextContent('Choose…')
    await realClick(picker)
    await realClick(await page(canvasElement).findByRole('option', { name: 'Urgent' }))
    await waitFor(() => expect(picker).toHaveTextContent('Urgent'))
    await expect(args.onViewChange).toHaveBeenCalledWith('urgent')
    await expect(canvas.getByRole('button', { name: 'Remove Priority: High' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /^Remove State/ })).toBeNull()
  },
}

// A controlled view the app doesn't change stays put: the choice is only a request.
export const ControlledViewRefused: Story = {
  args: { views, view: 'mine', onViewChange: fn() },
  play: async ({ args, canvasElement }) => {
    const picker = viewPicker(canvasElement)
    await realClick(picker)
    await realClick(await page(canvasElement).findByRole('option', { name: 'All issues' }))
    await waitFor(() => expect(args.onViewChange).toHaveBeenCalledWith('all'))
    await expect(picker).toHaveTextContent('My open issues')
  },
}

// Modified: the "Modified" badge arrives in a status region that was there all
// along (so it is announced) and describes the picker; Reset and Update
// follow, both small. Reset by pointer and Update by keys call back, and when
// the app's conditions match the view again, focus lands on the picker.
export const ModifiedView: Story = {
  args: { onResetView: fn(), onUpdateView: fn() },
  render: args => <SavedViewsExample {...args} />,
  play: async ({ args, canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Issue filters' })
    const picker = viewPicker(canvasElement)
    const status = within(group).getByRole('status')
    await expect(status).toBeEmptyDOMElement()
    await expect(picker).not.toHaveAttribute('aria-describedby')

    await realClick(within(group).getByRole('button', { name: 'Remove State: In progress' }))
    await waitFor(() => expect(status).toHaveTextContent('Modified'))
    await expect(within(group).getByRole('status')).toBe(status)
    await expect(picker).toHaveAccessibleDescription('Modified')
    const reset = within(group).getByRole('button', { name: 'Reset' })
    const update = within(group).getByRole('button', { name: 'Update view' })
    await expect(reset).toHaveAttribute('data-size', 'sm')
    await expect(update).toHaveAttribute('data-size', 'sm')
    // Picker, badge, Reset, Update, then the conditions.
    const order = [picker, status, reset, update, within(group).getByRole('button', { name: 'Remove Owner: Me' })]
    for (let index = 1; index < order.length; index++) {
      await expect(order[index - 1].compareDocumentPosition(order[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }

    await realClick(reset)
    await waitFor(() => expect(args.onResetView).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(picker).toHaveFocus())
    await expect(reset).not.toBeInTheDocument()
    await expect(status).toBeEmptyDOMElement()
    await expect(within(group).getByRole('button', { name: 'Remove State: In progress' })).toBeVisible()

    within(group).getByRole('button', { name: 'Remove Owner: Me' }).focus()
    await press('{Delete}')
    await waitFor(() => expect(within(group).getByRole('button', { name: 'Remove State: In progress' })).toHaveFocus())
    await expect(status).toHaveTextContent('Modified')
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(within(group).getByRole('button', { name: 'Update view' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(args.onUpdateView).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(picker).toHaveFocus())
    await expect(status).toBeEmptyDOMElement()
    // Update keeps the live conditions: they are the view's now.
    await expect(within(group).queryByRole('button', { name: 'Remove Owner: Me' })).toBeNull()
    await expect(within(group).getByRole('button', { name: 'Remove State: In progress' })).toBeVisible()
    await expect(args.onResetView).toHaveBeenCalledTimes(1)
  },
}

// `modified` turning false by another path, such as an app shortcut, while
// Reset has focus: focus moves to the picker rather than the page.
export const ModifiedClearedUnderFocus: Story = {
  args: { views, defaultView: 'mine', onResetView: fn(), onUpdateView: fn() },
  render: function Render(args) {
    const [modified, setModified] = useState(true)
    useEffect(() => {
      const shortcut = (event: KeyboardEvent) => { if (event.key === 'u') setModified(false) }
      document.addEventListener('keydown', shortcut)
      return () => document.removeEventListener('keydown', shortcut)
    }, [])
    return <FilterBar {...args} modified={modified} />
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const reset = canvas.getByRole('button', { name: 'Reset' })
    reset.focus()
    await press('u')
    await waitFor(() => expect(reset).not.toBeInTheDocument())
    await waitFor(() => expect(viewPicker(canvasElement)).toHaveFocus())
    await expect(args.onResetView).not.toHaveBeenCalled()
  },
}

// An app that settles Reset later doesn't pull focus back once the user has moved on.
export const DelayedViewReset: Story = {
  args: { views, defaultView: 'mine', onResetView: fn() },
  render: function Render(args) {
    const [modified, setModified] = useState(true)
    return <>
      <FilterBar {...args} modified={modified} />
      <Button onClick={() => setModified(false)}>Apply pending reset</Button>
    </>
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const reset = canvas.getByRole('button', { name: 'Reset' })
    await realClick(reset)
    await waitFor(() => expect(args.onResetView).toHaveBeenCalledTimes(1))
    await expect(reset).toBeInTheDocument()
    const outside = canvas.getByRole('button', { name: 'Apply pending reset' })
    await realClick(outside)
    await waitFor(() => expect(reset).not.toBeInTheDocument())
    await expect(outside).toHaveFocus()
  },
}

// The same when the user moves on to nothing in particular: a click on plain
// text leaves focus on the page, and the later reset leaves it there.
export const DelayedViewResetAfterLeaving: Story = {
  args: { views, defaultView: 'mine' },
  render: function Render(args) {
    const [modified, setModified] = useState(true)
    return <>
      <FilterBar {...args} modified={modified} onResetView={() => { window.setTimeout(() => setModified(false), 300) }} />
      <p>Issues refresh as filters change.</p>
    </>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const reset = canvas.getByRole('button', { name: 'Reset' })
    await realClick(reset)
    await expect(reset).toHaveFocus()
    await realClick(canvas.getByText('Issues refresh as filters change.'))
    await waitFor(() => expect(reset).not.toHaveFocus())
    await waitFor(() => expect(reset).not.toBeInTheDocument(), { timeout: 2000 })
    await expect(viewPicker(canvasElement)).not.toHaveFocus()
    await expect(canvasElement.ownerDocument.activeElement).toBe(canvasElement.ownerDocument.body)
  },
}

// With a picker, the last removal still prefers an action after the
// conditions; with none, focus goes to the picker rather than the group.
export const ViewsLastRemoval: Story = {
  args: { views, defaultView: 'mine', conditions: conditions.slice(0, 1) },
  render: function Render(args) {
    const [withAction, setWithAction] = useState(args.conditions)
    const [withoutAction, setWithoutAction] = useState(args.conditions)
    return <>
      <FilterBar {...args} label="With an action" conditions={withAction} onRemove={() => setWithAction([])}>
        <Button size="sm">Add filter</Button>
      </FilterBar>
      <FilterBar {...args} label="Without an action" conditions={withoutAction} onRemove={() => setWithoutAction([])} />
    </>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = canvas.getByRole('group', { name: 'With an action' })
    await realClick(within(first).getByRole('button', { name: 'Remove State: In progress' }))
    await waitFor(() => expect(within(first).getByRole('button', { name: 'Add filter' })).toHaveFocus())
    const second = canvas.getByRole('group', { name: 'Without an action' })
    await realClick(within(second).getByRole('button', { name: 'Remove State: In progress' }))
    await waitFor(() => expect(within(second).getByRole('combobox', { name: 'Saved view' })).toHaveFocus())
  },
}

// Narrow: the picker, its badge and actions wrap with the conditions and
// nothing overflows; a long view name is cut short inside the picker.
export const NarrowViews: Story = {
  args: {
    conditions: longConditions, defaultView: 'team', modified: true, onResetView: fn(), onUpdateView: fn(),
    views: [{ id: 'team', label: 'Everything my team owns this quarter, across projects' }, ...views],
  },
  render: args => <div style={{ width: 240 }}><FilterBar {...args} onClear={fn()}><Button size="sm">Add filter</Button></FilterBar></div>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Issue filters' })
    await expect(group.scrollWidth).toBeLessThanOrEqual(240)
    const picker = viewPicker(canvasElement)
    await expect(picker).toBeVisible()
    await expect(picker.getBoundingClientRect().width).toBeLessThanOrEqual(240)
    for (const button of within(group).getAllByRole('button')) await expect(button).toBeVisible()
  },
}

// RTL: the picker leads from the right, its badge and actions follow to its
// left, and the hairline that sets them off from the conditions comes last.
export const ViewsRtl: Story = {
  args: { views, defaultView: 'mine', modified: true, onResetView: fn(), onUpdateView: fn() },
  render: args => <Slant dir="rtl" messages={{ savedView: 'תצוגה שמורה', viewModified: 'שונה', resetView: 'איפוס', updateView: 'עדכון תצוגה' }}>
    <FilterBar {...args} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const picker = canvas.getByRole('combobox', { name: 'תצוגה שמורה' })
    await expect(canvas.getByRole('status')).toHaveTextContent('שונה')
    const reset = canvas.getByRole('button', { name: 'איפוס' })
    const update = canvas.getByRole('button', { name: 'עדכון תצוגה' })
    await expect(reset).toBeVisible()
    await expect(update).toBeVisible()
    const chip = canvas.getByRole('button', { name: 'Remove State: In progress' })
    const right = (element: Element) => element.getBoundingClientRect().right
    await expect(right(picker)).toBeGreaterThan(right(reset))
    await expect(right(reset)).toBeGreaterThan(right(update))
    await expect(right(update)).toBeGreaterThan(right(chip))
    const section = picker.closest('.sl-filter-bar-view')
    if (!section) throw new Error('No view section')
    await expect(getComputedStyle(section, '::after').width).toBe('1px')
  },
}

export const DocsDemo = docsDemo('filter-bar')
