import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { DayGrid, Slant, type DayGridDatum } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// October 2026: the 1st is a Thursday, the 5th a Monday. With Monday-first
// weeks the grid starts on Monday 28 September, so the 28th to the 30th are
// empty cells before the range, and 29 October to 1 November empty after it.
const data: DayGridDatum[] = [
  { date: '2026-10-01', value: 2 },
  { date: '2026-10-02', value: 0 },
  { date: '2026-10-05', value: 4 },
  { date: '2026-10-06', value: 1 },
  { date: '2026-10-12', value: 9 },
  { date: '2026-10-14', value: 6 },
  { date: '2026-10-20', value: 3 },
  { date: '2026-10-28', value: 5 },
]

// Called with every day the grid selects.
const onValueChange = fn()

const meta = {
  title: 'Slant/Data/DayGrid',
  component: DayGrid,
  tags: ['slant'],
  ...slantStory,
  args: { data, label: 'Sessions per day', onValueChange },
} satisfies Meta<typeof DayGrid>
export default meta
type Story = StoryObj<typeof meta>

const gridOf = (canvasElement: HTMLElement, name = 'Sessions per day') => within(canvasElement).getByRole('grid', { name })
const dayCells = (grid: HTMLElement) => within(grid).getAllByRole('gridcell').filter(cell => cell.hasAttribute('data-date'))
const emptyCells = (grid: HTMLElement) => within(grid).getAllByRole('gridcell').filter(cell => !cell.hasAttribute('data-date'))
const dotWidth = (cell: HTMLElement) => (cell.querySelector('.sl-day-grid-dot') as HTMLElement).getBoundingClientRect().width

export const Playground: Story = {}

// Every day is named with its date and formatted value; a day without an
// entry reads as 0, and two entries for one day add up.
export const CellNames: Story = {
  name: 'Cell names',
  args: { data: [...data, { date: '2026-10-05', value: 3 }, { date: 'not a date', value: 7 }, { date: '2026-02-31', value: 7 }], format: value => `${value} sessions` },
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    await expect(within(grid).getByRole('gridcell', { name: 'Mon, 5 Oct 2026: 7 sessions' })).toHaveAttribute('data-date', '2026-10-05')
    await expect(within(grid).getByRole('gridcell', { name: 'Thu, 1 Oct 2026: 2 sessions' })).toBeInTheDocument()
    await expect(within(grid).getByRole('gridcell', { name: 'Sat, 3 Oct 2026: 0 sessions' })).toHaveAttribute('data-quiet')
    await expect(within(grid).getByRole('gridcell', { name: 'Fri, 2 Oct 2026: 0 sessions' })).toHaveAttribute('data-quiet')
    await expect(within(grid).getByRole('gridcell', { name: 'Wed, 28 Oct 2026: 5 sessions' })).not.toHaveAttribute('data-quiet')
    // Rows are headed by their weekday, Monday first.
    const headers = within(grid).getAllByRole('rowheader').map(header => header.textContent)
    await expect(headers).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    await expect(within(grid).getAllByRole('row')).toHaveLength(7)
  },
}

// Dots grow with the value, by its square root; quiet days share one small
// dot. A larger `max` shrinks every dot, and values above it draw the largest.
export const SizesFollowValues: Story = {
  name: 'Sizes follow values',
  render: args => <>
    <DayGrid {...args} />
    <DayGrid {...args} label="Against a max of 36" max={36} />
    <DayGrid {...args} label="Against a max of 4" max={4} />
  </>,
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const width = (date: string, inGrid = grid) => dotWidth(inGrid.querySelector(`[data-date="${date}"]`) as HTMLElement)
    const ordered = ['2026-10-02', '2026-10-06', '2026-10-01', '2026-10-20', '2026-10-05', '2026-10-28', '2026-10-14', '2026-10-12'].map(date => width(date))
    for (let index = 1; index < ordered.length; index++) await expect(ordered[index]).toBeGreaterThan(ordered[index - 1])
    await expect(width('2026-10-03')).toBe(width('2026-10-02'))
    // A max four times the busiest day shrinks it; a max below it caps every larger day at full size.
    const wide = gridOf(canvasElement, 'Against a max of 36')
    await expect(width('2026-10-12', wide)).toBeLessThan(width('2026-10-12'))
    const capped = gridOf(canvasElement, 'Against a max of 4')
    await expect(width('2026-10-05', capped)).toBeCloseTo(width('2026-10-12', capped), 1)
    await expect(width('2026-10-12', capped)).toBeCloseTo(width('2026-10-12'), 1)
  },
}

// The range runs from the data's first date to its last unless start and end
// say otherwise. Cells outside it are empty: unnamed and not focusable.
// Entries outside the range are left out of the drawing and the summary.
export const RangeEdges: Story = {
  name: 'Range edges',
  render: args => <>
    <DayGrid {...args} />
    <DayGrid {...args} label="From 29 September" start="2026-09-29" end="2026-10-20" />
  </>,
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    await expect(dayCells(grid)).toHaveLength(28)
    const dates = dayCells(grid).map(cell => cell.dataset.date).sort()
    await expect([dates[0], dates[dates.length - 1]]).toEqual(['2026-10-01', '2026-10-28'])
    await expect(emptyCells(grid)).toHaveLength(7)
    for (const cell of emptyCells(grid)) {
      await expect(cell).not.toHaveAttribute('tabindex')
      await expect(cell).not.toHaveAttribute('aria-label')
      await expect(cell.childElementCount).toBe(0)
    }
    // Five week columns: 28 September to 1 November.
    await expect(within(within(grid).getAllByRole('row')[0]).getAllByRole('gridcell')).toHaveLength(5)

    const custom = gridOf(canvasElement, 'From 29 September')
    // British English writes September short as "Sept".
    await expect(within(custom).getByRole('gridcell', { name: 'Tue, 29 Sept 2026: 0' })).toHaveAttribute('data-quiet')
    await expect(within(custom).queryByRole('gridcell', { name: /28 Sep/ })).toBeNull()
    await expect(within(custom).getByRole('gridcell', { name: 'Tue, 20 Oct 2026: 3' })).toBeInTheDocument()
    await expect(within(custom).queryByRole('gridcell', { name: /21 Oct/ })).toBeNull()
    await expect(within(custom).queryByRole('gridcell', { name: /28 Oct/ })).toBeNull()
    await expect(custom).toHaveAccessibleDescription('25 in total, on 6 of 22 days.')
  },
}

// weekStart picks the top row: Sunday-first weeks start the grid on 27 September.
export const WeekStart: Story = {
  name: 'Week start',
  args: { weekStart: 0 },
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const rows = within(grid).getAllByRole('row')
    await expect(within(grid).getAllByRole('rowheader').map(header => header.textContent)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
    const sundays = within(rows[0]).getAllByRole('gridcell')
    await expect(sundays).toHaveLength(5)
    await expect(sundays[0]).not.toHaveAttribute('data-date')
    await expect(sundays[1]).toHaveAccessibleName('Sun, 4 Oct 2026: 0')
    await expect(within(rows[4]).getAllByRole('gridcell')[0]).toHaveAccessibleName('Thu, 1 Oct 2026: 2')
    // Only Monday, Wednesday and Friday show their names; every row is still headed.
    const shown = within(grid).getAllByRole('rowheader').filter(header => !header.querySelector('.sl-sr')).map(header => header.textContent)
    await expect(shown).toEqual(['Mon', 'Wed', 'Fri'])
  },
}

// One tab stop, the last day when nothing is selected. Up and Down move a day,
// Left and Right a week, Home and End to the ends of the week, Page Up and Page
// Down four weeks, Ctrl+Home and Ctrl+End to the ends of the range; movement
// stops at the range, and Enter or Space selects.
export const Keyboard: Story = {
  args: { start: '2026-10-01', end: '2026-11-30' },
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const grid = gridOf(canvasElement)
    const cell = (date: string) => grid.querySelector(`[data-date="${date}"]`) as HTMLElement
    const focused = (date: string) => waitFor(() => expect(cell(date)).toHaveFocus())
    const tabStops = () => dayCells(grid).filter(item => item.tabIndex === 0)
    await expect(tabStops()).toEqual([cell('2026-11-30')])
    cell('2026-11-30').focus()
    await userEvent.keyboard('{ArrowDown}')
    await focused('2026-11-30')
    await userEvent.keyboard('{ArrowUp}')
    await focused('2026-11-29')
    await userEvent.keyboard('{ArrowLeft}')
    await focused('2026-11-22')
    await userEvent.keyboard('{ArrowRight}')
    await focused('2026-11-29')
    await userEvent.keyboard('{ArrowRight}')
    await focused('2026-11-30')
    await userEvent.keyboard('{PageUp}')
    await focused('2026-11-02')
    await userEvent.keyboard('{End}')
    await focused('2026-11-08')
    await userEvent.keyboard('{Home}')
    await focused('2026-11-02')
    await userEvent.keyboard('{PageUp}')
    await focused('2026-10-05')
    await userEvent.keyboard('{PageUp}')
    await focused('2026-10-01')
    await userEvent.keyboard('{ArrowLeft}')
    await focused('2026-10-01')
    await userEvent.keyboard('{ArrowUp}')
    await focused('2026-10-01')
    await userEvent.keyboard('{Home}')
    await focused('2026-10-01')
    await userEvent.keyboard('{End}')
    await focused('2026-10-04')
    await userEvent.keyboard('{PageDown}')
    await focused('2026-11-01')
    await userEvent.keyboard('{Control>}{End}{/Control}')
    await focused('2026-11-30')
    await userEvent.keyboard('{Control>}{Home}{/Control}')
    await focused('2026-10-01')
    // The tab stop follows focus; moving never selects.
    await expect(tabStops()).toEqual([cell('2026-10-01')])
    await expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(cell('2026-10-01')).toHaveAttribute('aria-selected', 'true')
    await expect(onValueChange).toHaveBeenLastCalledWith('2026-10-01')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard(' ')
    await expect(cell('2026-10-02')).toHaveAttribute('aria-selected', 'true')
    await expect(cell('2026-10-01')).toHaveAttribute('aria-selected', 'false')
    await expect(onValueChange).toHaveBeenLastCalledWith('2026-10-02')
    await expect(onValueChange).toHaveBeenCalledTimes(2)
  },
}

// Under RTL the weeks run from the right: Left moves to the next week and
// Right to the previous one. Up and Down don't depend on direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  decorators: [Story => <Slant dir="rtl"><Story /></Slant>],
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const cell = (date: string) => grid.querySelector(`[data-date="${date}"]`) as HTMLElement
    const focused = (date: string) => waitFor(() => expect(cell(date)).toHaveFocus())
    const x = (element: Element) => element.getBoundingClientRect().left
    await expect(x(cell('2026-10-14'))).toBeGreaterThan(x(cell('2026-10-21')))
    cell('2026-10-14').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await focused('2026-10-21')
    await userEvent.keyboard('{ArrowRight}')
    await focused('2026-10-14')
    await userEvent.keyboard('{ArrowRight}')
    await focused('2026-10-07')
    await userEvent.keyboard('{ArrowDown}')
    await focused('2026-10-08')
    // Clamped at the end of the range, as in left-to-right text.
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    await focused('2026-10-28')
  },
}

function Controlled() {
  const [day, setDay] = useState<string | null>('2026-10-05')
  return <>
    <DayGrid data={data} label="Sessions per day" value={day} onValueChange={next => { setDay(next); onValueChange(next) }} />
    <DayGrid data={data} label="Fixed" value="2026-10-14" onValueChange={onValueChange} />
  </>
}

// Controlled: the value is the selection and the tab stop. A parent that keeps
// its value (the second grid) hears the request but stays where it is.
export const ControlledSelection: Story = {
  name: 'Controlled selection',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const grid = gridOf(canvasElement)
    const cell = (date: string, inGrid = grid) => inGrid.querySelector(`[data-date="${date}"]`) as HTMLElement
    const selected = (inGrid: HTMLElement) => dayCells(inGrid).filter(item => item.getAttribute('aria-selected') === 'true')
    await expect(selected(grid)).toEqual([cell('2026-10-05')])
    await expect(dayCells(grid).filter(item => item.tabIndex === 0)).toEqual([cell('2026-10-05')])
    await userEvent.click(cell('2026-10-12'))
    await expect(onValueChange).toHaveBeenLastCalledWith('2026-10-12')
    await expect(selected(grid)).toEqual([cell('2026-10-12')])
    await expect(dayCells(grid).filter(item => item.tabIndex === 0)).toEqual([cell('2026-10-12')])

    const fixed = gridOf(canvasElement, 'Fixed')
    await userEvent.click(cell('2026-10-20', fixed))
    await expect(onValueChange).toHaveBeenLastCalledWith('2026-10-20')
    await expect(selected(fixed)).toEqual([cell('2026-10-14', fixed)])
  },
}

// Uncontrolled: defaultValue seeds the selection and the tab stop, then the
// grid keeps its own. Without one nothing is selected.
export const Uncontrolled: Story = {
  render: args => <>
    <DayGrid {...args} defaultValue="2026-10-12" />
    <DayGrid {...args} label="Nothing selected" />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const grid = gridOf(canvasElement)
    const cell = (date: string) => grid.querySelector(`[data-date="${date}"]`) as HTMLElement
    await expect(cell('2026-10-12')).toHaveAttribute('aria-selected', 'true')
    await expect(cell('2026-10-12')).toHaveAttribute('tabindex', '0')
    await userEvent.click(cell('2026-10-20'))
    await expect(cell('2026-10-20')).toHaveAttribute('aria-selected', 'true')
    await expect(cell('2026-10-12')).toHaveAttribute('aria-selected', 'false')
    await expect(onValueChange).toHaveBeenLastCalledWith('2026-10-20')
    await userEvent.keyboard('{ArrowUp}{Enter}')
    await expect(cell('2026-10-19')).toHaveAttribute('aria-selected', 'true')
    await expect(onValueChange).toHaveBeenCalledTimes(2)
    const none = gridOf(canvasElement, 'Nothing selected')
    await expect(dayCells(none).filter(item => item.getAttribute('aria-selected') === 'true')).toEqual([])
  },
}

// The summary under the grid is its description: the total (formatted), the
// active days and the days in the range. A node replaces it, `false` keeps the
// default for screen readers only, and the root's messages reword it.
export const Summary: Story = {
  render: args => <>
    <DayGrid {...args} format={value => `${value} h`} />
    <DayGrid {...args} label="Custom" summary={<>Busiest day: <strong>Mon 12 Oct</strong></>} />
    <DayGrid {...args} label="Hidden" summary={false} />
    <Slant messages={{ dayGridSummary: (total, active, days) => `${active}/${days} days, ${total} sessions` }}>
      <DayGrid {...args} label="Reworded" />
    </Slant>
  </>,
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const summaryOf = (element: HTMLElement) => document.getElementById(element.getAttribute('aria-describedby') ?? '') as HTMLElement
    await expect(grid).toHaveAccessibleDescription('30 h in total, on 7 of 28 days.')
    await expect(summaryOf(grid)).toHaveClass('sl-day-grid-summary')
    await expect(summaryOf(grid).tagName).toBe('P')
    await expect(summaryOf(grid)).toBeVisible()
    // The total is formatted; each day's value is too.
    await expect(within(grid).getByRole('gridcell', { name: 'Mon, 12 Oct 2026: 9 h' })).toBeInTheDocument()

    const custom = gridOf(canvasElement, 'Custom')
    await expect(custom).toHaveAccessibleDescription('Busiest day: Mon 12 Oct')
    const hidden = gridOf(canvasElement, 'Hidden')
    await expect(hidden).toHaveAccessibleDescription('30 in total, on 7 of 28 days.')
    await expect(summaryOf(hidden)).toHaveClass('sl-sr', 'sl-day-grid-summary')
    await expect(gridOf(canvasElement, 'Reworded')).toHaveAccessibleDescription('7/28 days, 30 sessions')
    // Every grid has its own summary id.
    const ids = within(canvasElement).getAllByRole('grid').map(element => element.getAttribute('aria-describedby'))
    await expect(new Set(ids).size).toBe(4)
  },
}

// Empty data draws the weekday rows and no days, with no tab stop; with a
// start and an end it draws that range of quiet days.
export const EmptyData: Story = {
  name: 'Empty data',
  render: () => <>
    <DayGrid data={[]} label="No sessions yet" />
    <DayGrid data={[]} label="A quiet fortnight" start="2026-10-05" end="2026-10-18" />
  </>,
  play: async ({ canvasElement }) => {
    const empty = gridOf(canvasElement, 'No sessions yet')
    await expect(within(empty).getAllByRole('row')).toHaveLength(7)
    await expect(within(empty).queryAllByRole('gridcell')).toHaveLength(0)
    await expect(empty).toHaveAccessibleDescription('0 in total, on 0 of 0 days.')
    const quiet = gridOf(canvasElement, 'A quiet fortnight')
    await expect(dayCells(quiet)).toHaveLength(14)
    await expect(dayCells(quiet).every(cell => cell.hasAttribute('data-quiet'))).toBe(true)
    await expect(dayCells(quiet).filter(cell => cell.tabIndex === 0)).toEqual([quiet.querySelector('[data-date="2026-10-18"]')])
    await expect(quiet).toHaveAccessibleDescription('0 in total, on 0 of 14 days.')
  },
}

// Hovering or focusing a day shows its date and value in a tooltip that
// screen readers skip (the day's name carries both).
export const Tooltip: Story = {
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const cell = (date: string) => grid.querySelector(`[data-date="${date}"]`) as HTMLElement
    const tip = () => canvasElement.querySelector('.sl-day-grid-tip')
    await expect(tip()).toBeNull()
    await userEvent.hover(cell('2026-10-12'))
    await waitFor(() => expect(tip()).toHaveTextContent('Mon, 12 Oct 2026'))
    await expect(tip()).toHaveTextContent('9')
    await expect(tip()).toHaveAttribute('aria-hidden', 'true')
    await userEvent.unhover(cell('2026-10-12'))
    await userEvent.unhover(grid)
    await waitFor(() => expect(tip()).toBeNull())
    cell('2026-10-28').focus()
    await waitFor(() => expect(tip()).toHaveTextContent('Wed, 28 Oct 2026'))
    cell('2026-10-28').blur()
    await waitFor(() => expect(tip()).toBeNull())
  },
}

// Dates follow `locale`: the names, the weekday rows and the month labels.
export const Locale: Story = {
  args: { locale: 'fr' },
  play: async ({ canvasElement }) => {
    const grid = gridOf(canvasElement)
    const monday = grid.querySelector('[data-date="2026-10-05"]') as HTMLElement
    await expect(monday.getAttribute('aria-label')).toMatch(/^lun\.? 5 oct\.? 2026: 4$/)
    await expect(within(grid).getAllByRole('rowheader')[0].textContent).toMatch(/^lun\.?$/)
    await expect(grid.querySelector('.sl-day-grid-months')?.textContent).toMatch(/oct/)
  },
}

// The tone colours the dots of active days; quiet days stay faint.
export const Tones: Story = {
  render: args => <>
    <DayGrid {...args} label="Accent" />
    <DayGrid {...args} label="Success" tone="success" />
  </>,
  play: async ({ canvasElement }) => {
    const dot = (name: string, date: string) => gridOf(canvasElement, name).querySelector(`[data-date="${date}"] .sl-day-grid-dot`) as HTMLElement
    const root = (name: string) => gridOf(canvasElement, name).closest('.sl-day-grid') as HTMLElement
    await expect(root('Accent')).toHaveAttribute('data-tone', 'accent')
    await expect(root('Success')).toHaveAttribute('data-tone', 'success')
    const busy = (name: string) => getComputedStyle(dot(name, '2026-10-12')).backgroundColor
    const quiet = (name: string) => getComputedStyle(dot(name, '2026-10-02')).backgroundColor
    await expect(busy('Accent')).not.toBe(busy('Success'))
    await expect(quiet('Accent')).toBe(quiet('Success'))
    await expect(busy('Accent')).not.toBe(quiet('Accent'))
  },
}

// The ref reaches the root, which holds the grid and its summary, and
// className and other attributes land on it.
const rootRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <DayGrid {...args} ref={rootRef} className="sessions" data-testid="sessions" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('sessions')
    await expect(rootRef.current).toBe(root)
    await expect(root).toHaveClass('sl-day-grid', 'sessions')
    await expect(root).toContainElement(gridOf(canvasElement))
    await expect(root.querySelector('.sl-day-grid-summary')).toBeInTheDocument()
  },
}

export const DocsDemo = docsDemo('day-grid')
