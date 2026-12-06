import type { Meta, StoryObj } from '@storybook/react-vite'
import { Calendar, Slant, Stack } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// A fixed today, so the story looks the same on any date.
const today = new Date(2026, 9, 14)

// The gridcell holding the day button with this name.
const cellOf = (day: HTMLElement) => day.closest('[role="gridcell"]')

// The computed transform of the chevron in a month button.
const chevronOf = (button: HTMLElement) => getComputedStyle(button.querySelector('svg') as SVGSVGElement).transform

const meta = {
  title: 'Slant/Data/Calendar',
  component: Calendar,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Due date', today, defaultMonth: today, onValueChange: fn(), onMonthChange: fn() },
} satisfies Meta<typeof Calendar>
export default meta
type Story = StoryObj<typeof meta>

export const SingleDate: Story = { name: 'Single date' }

// Range: the first click picks a start, the second an end, and every day
// between is selected; a click before the start, or after a full range, starts over.
export const Range: Story = {
  args: { range: true, label: 'Trip' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    await expect(canvas.getByRole('grid', { name: 'Trip, October 2026' })).toBeInTheDocument()
    await userEvent.click(day('Wednesday, October 14'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 14) })
    await expect(cellOf(day('Wednesday, October 14'))).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(day('Saturday, October 17'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 14), to: new Date(2026, 9, 17) })
    for (const name of ['Wednesday, October 14', 'Thursday, October 15', 'Friday, October 16', 'Saturday, October 17']) {
      await expect(cellOf(day(name))).toHaveAttribute('aria-selected', 'true')
    }
    await expect(cellOf(day('Tuesday, October 13'))).toHaveAttribute('aria-selected', 'false')
    await expect(cellOf(day('Sunday, October 18'))).toHaveAttribute('aria-selected', 'false')
    await userEvent.click(day('Saturday, October 10'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 10) })
    await expect(cellOf(day('Thursday, October 15'))).toHaveAttribute('aria-selected', 'false')
    await userEvent.click(day('Thursday, October 8'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 8) })
    await userEvent.click(day('Friday, October 9'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 8), to: new Date(2026, 9, 9) })
  },
}

// Today is the one tab stop and is marked current. The arrows move focus by a
// day or a week, Page Down and Page Up by a month (the heading and the grid's
// name follow), and Enter picks the focused day.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    const focused = (name: string) => waitFor(() => expect(day(name)).toHaveFocus())
    const start = day('Wednesday, October 14')
    await expect(start).toHaveAttribute('tabindex', '0')
    await expect(start).toHaveAttribute('aria-current', 'date')
    const grid = canvas.getByRole('grid', { name: 'Due date, October 2026' })
    await expect(within(grid).getAllByRole('button').filter(button => button.tabIndex === 0)).toEqual([start])
    start.focus()
    await userEvent.keyboard('{ArrowRight}')
    await focused('Thursday, October 15')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Thursday, October 22')
    await userEvent.keyboard('{ArrowLeft}')
    await focused('Wednesday, October 21')
    await userEvent.keyboard('{ArrowUp}')
    await focused('Wednesday, October 14')
    await userEvent.keyboard('{PageDown}')
    await focused('Saturday, November 14')
    await expect(canvas.getByText('November 2026')).toBeInTheDocument()
    await expect(canvas.getByRole('grid', { name: 'Due date, November 2026' })).toBeInTheDocument()
    await userEvent.keyboard('{PageUp}')
    await focused('Wednesday, October 14')
    await expect(canvas.getByText('October 2026')).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect(cellOf(day('Wednesday, October 14'))).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 14) })
  },
}

// Page keys keep the day where it exists and stop at a shorter month's end.
export const MonthEnd: Story = {
  name: 'Month-end keyboard paging',
  args: { defaultValue: { from: new Date(2026, 0, 31) }, defaultMonth: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    const focused = (name: string) => waitFor(() => expect(day(name)).toHaveFocus())
    day('Saturday, January 31').focus()
    await userEvent.keyboard('{PageDown}')
    await focused('Saturday, February 28')
    await expect(canvas.getByRole('grid', { name: 'Due date, February 2026' })).toBeInTheDocument()
    await userEvent.keyboard('{PageDown}')
    await focused('Saturday, March 28')
    await userEvent.click(day('Tuesday, March 31'))
    await userEvent.keyboard('{PageUp}')
    await focused('Saturday, February 28')
    await userEvent.keyboard('{PageUp}')
    await focused('Wednesday, January 28')
    await userEvent.click(day('Saturday, January 31'))
    await userEvent.keyboard('{PageUp}')
    await focused('Wednesday, December 31')
    await expect(canvas.getByRole('grid', { name: 'Due date, December 2025' })).toBeInTheDocument()
    await userEvent.keyboard('{PageDown}')
    await focused('Saturday, January 31')
  },
}

export const LeapMonthEnd: Story = {
  name: 'Leap-year month-end paging',
  args: { defaultValue: { from: new Date(2028, 0, 31) }, defaultMonth: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Monday, January 31' }).focus()
    await userEvent.keyboard('{PageDown}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Tuesday, February 29' })).toHaveFocus())
    await expect(canvas.getByRole('grid', { name: 'Due date, February 2028' })).toBeInTheDocument()
  },
}

// A click picks one date (a later click replaces it); the head buttons page months.
export const ClickPicks: Story = {
  name: 'Click picks',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    await userEvent.click(day('Friday, October 16'))
    await expect(cellOf(day('Friday, October 16'))).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 16) })
    await userEvent.click(day('Tuesday, October 20'))
    await expect(cellOf(day('Friday, October 16'))).toHaveAttribute('aria-selected', 'false')
    await expect(cellOf(day('Tuesday, October 20'))).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 20) })
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }))
    await expect(canvas.getByText('November 2026')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }))
    await expect(canvas.getByText('September 2026')).toBeInTheDocument()
  },
}

// Uncontrolled: defaultValue seeds the selection, which the calendar then keeps
// itself. With no defaultMonth it opens on the selection's month, and the
// selected day, not today, is the tab stop. The month pages itself and reports
// each move with the first of the month.
export const Uncontrolled: Story = {
  args: { defaultValue: { from: new Date(2026, 11, 24) }, defaultMonth: undefined },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    await expect(canvas.getByRole('grid', { name: 'Due date, December 2026' })).toBeInTheDocument()
    await expect(cellOf(day('Thursday, December 24'))).toHaveAttribute('aria-selected', 'true')
    await expect(day('Thursday, December 24')).toHaveAttribute('tabindex', '0')
    await userEvent.click(day('Thursday, December 31'))
    await expect(cellOf(day('Thursday, December 31'))).toHaveAttribute('aria-selected', 'true')
    await expect(cellOf(day('Thursday, December 24'))).toHaveAttribute('aria-selected', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 11, 31) })
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }))
    await expect(canvas.getByRole('grid', { name: 'Due date, January 2027' })).toBeInTheDocument()
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2027, 0, 1))
    await expect(args.onMonthChange).toHaveBeenCalledTimes(1)
  },
}

// A controlled month: `month` (any date in it) wins over defaultMonth, and the
// head buttons only ask for a change through onMonthChange. This caller never
// moves it, so March stays.
export const ControlledMonth: Story = {
  name: 'Controlled month',
  args: { month: new Date(2027, 2, 15) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('grid', { name: 'Due date, March 2027' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }))
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2027, 3, 1))
    await expect(canvas.getByRole('grid', { name: 'Due date, March 2027' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }))
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2027, 1, 1))
    await expect(canvas.getByRole('grid', { name: 'Due date, March 2027' })).toBeInTheDocument()
    // Today is off screen, so the 1st is the tab stop.
    await expect(canvas.getByRole('button', { name: 'Monday, March 1' })).toHaveAttribute('tabindex', '0')
  },
}

// `name` submits the selection as an ISO date: from/to for a range, the start
// alone while the end is open, and empty while nothing is picked.
export const FormValue: Story = {
  name: 'Form value',
  args: { range: true, label: 'Trip', name: 'trip', defaultValue: { from: new Date(2026, 9, 14), to: new Date(2026, 9, 17) } },
  render: args => <form data-testid="form">
    <Calendar {...args} />
    <Calendar label="Return" name="return" today={today} defaultMonth={today} />
  </form>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trip = within(canvas.getByRole('grid', { name: 'Trip, October 2026' }))
    const submitted = (field: string) => new FormData(canvas.getByTestId('form') as HTMLFormElement).get(field)
    await expect(submitted('trip')).toBe('2026-10-14/2026-10-17')
    await expect(submitted('return')).toBe('')
    await userEvent.click(trip.getByRole('button', { name: 'Tuesday, October 20' }))
    await expect(submitted('trip')).toBe('2026-10-20')
    await userEvent.click(trip.getByRole('button', { name: 'Thursday, October 22' }))
    await expect(submitted('trip')).toBe('2026-10-20/2026-10-22')
  },
}

// Under RTL the week runs from the right, Left moves to the next day and Right
// to the previous one, and the month chevrons mirror: Previous sits at the
// inline start (the right) and points right.
export const RightToLeft: Story = {
  name: 'Right to left',
  decorators: [Story => <Slant dir="rtl"><Story /></Slant>],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    const focused = (name: string) => waitFor(() => expect(day(name)).toHaveFocus())
    const x = (element: Element) => element.getBoundingClientRect().left
    await expect(x(day('Tuesday, October 13'))).toBeGreaterThan(x(day('Wednesday, October 14')))
    day('Wednesday, October 14').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await focused('Thursday, October 15')
    await userEvent.keyboard('{ArrowRight}')
    await focused('Wednesday, October 14')
    await userEvent.keyboard('{ArrowRight}')
    await focused('Tuesday, October 13')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Tuesday, October 20')
    const previous = canvas.getByRole('button', { name: 'Previous month' })
    const next = canvas.getByRole('button', { name: 'Next month' })
    await expect(x(previous)).toBeGreaterThan(x(next))
    for (const button of [previous, next]) {
      await expect(chevronOf(button)).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    }
  },
}

// The month buttons are named by the root's messages (here renamed); in
// left-to-right text their chevrons are not mirrored.
export const Messages: Story = {
  decorators: [Story => <Slant messages={{ previousMonth: 'Earlier', nextMonth: 'Later' }}><Story /></Slant>],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button', { name: 'Previous month' })).not.toBeInTheDocument()
    const later = canvas.getByRole('button', { name: 'Later' })
    await expect(chevronOf(later)).toBe('none')
    await userEvent.click(later)
    await expect(canvas.getByText('November 2026')).toBeInTheDocument()
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(new Date(2026, 10, 1))
    await userEvent.click(canvas.getByRole('button', { name: 'Earlier' }))
    await expect(canvas.getByText('October 2026')).toBeInTheDocument()
  },
}

// min and max: the days outside are dimmed and aria-disabled, and a click on
// one only focuses it. The month buttons are aria-disabled (still focusable)
// on the limits' months, and the arrow and Page keys stop at the limits.
export const Limits: Story = {
  args: { min: new Date(2026, 9, 10), max: new Date(2026, 10, 20) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    const focused = (name: string) => waitFor(() => expect(day(name)).toHaveFocus())
    const previous = canvas.getByRole('button', { name: 'Previous month' })
    const next = canvas.getByRole('button', { name: 'Next month' })
    await expect(day('Friday, October 9')).toHaveAttribute('aria-disabled', 'true')
    await expect(day('Saturday, October 10')).not.toHaveAttribute('aria-disabled')
    await expect(previous).toHaveAttribute('aria-disabled', 'true')
    await expect(next).not.toHaveAttribute('aria-disabled')
    await userEvent.click(previous)
    await expect(canvas.getByText('October 2026')).toBeInTheDocument()
    await expect(previous).toHaveFocus()
    await expect(args.onMonthChange).not.toHaveBeenCalled()
    await userEvent.click(day('Friday, October 9'))
    await expect(cellOf(day('Friday, October 9'))).toHaveAttribute('aria-selected', 'false')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await focused('Saturday, October 10')
    await userEvent.keyboard('{ArrowUp}')
    await focused('Saturday, October 10')
    await userEvent.keyboard('{PageDown}')
    await focused('Tuesday, November 10')
    await expect(previous).not.toHaveAttribute('aria-disabled')
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await expect(day('Saturday, November 21')).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{PageDown}')
    await focused('Friday, November 20')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Friday, November 20')
    await userEvent.click(next)
    await expect(canvas.getByText('November 2026')).toBeInTheDocument()
    await expect(args.onMonthChange).toHaveBeenCalledTimes(1)
    day('Friday, November 20').focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 10, 20) })
  },
}

// isDateDisabled: the days it rules out are dimmed and aria-disabled. The
// arrows still reach them, but neither Enter nor a click picks them.
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6
export const DisabledDates: Story = {
  name: 'Disabled dates',
  args: { isDateDisabled: weekend },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const day = (name: string) => canvas.getByRole('button', { name })
    const focused = (name: string) => waitFor(() => expect(day(name)).toHaveFocus())
    await expect(day('Saturday, October 17')).toHaveAttribute('aria-disabled', 'true')
    await expect(day('Sunday, October 18')).toHaveAttribute('aria-disabled', 'true')
    await expect(day('Friday, October 16')).not.toHaveAttribute('aria-disabled')
    day('Wednesday, October 14').focus()
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}')
    await focused('Tuesday, October 20')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await focused('Sunday, October 18')
    await userEvent.keyboard('{Enter}')
    await expect(cellOf(day('Sunday, October 18'))).toHaveAttribute('aria-selected', 'false')
    await userEvent.click(day('Saturday, October 17'))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowLeft}')
    await focused('Friday, October 16')
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 16) })
  },
}

// With nothing picked, focus starts on today, or, when today can't be picked,
// on the nearest day that can: the next weekday here, and the last day before
// `max` (whose month the calendar then opens on) below.
export const StartsAvailable: Story = {
  name: 'Starts on a day that can be picked',
  args: { today: new Date(2026, 9, 17), defaultMonth: undefined, isDateDisabled: weekend },
  render: args => <Stack gap={20}>
    <Calendar {...args} />
    <Calendar label="Return" today={today} max={new Date(2026, 8, 30)} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const due = within(canvas.getByRole('grid', { name: 'Due date, October 2026' }))
    await expect(due.getByRole('button', { name: 'Saturday, October 17' })).toHaveAttribute('aria-current', 'date')
    await expect(due.getByRole('button', { name: 'Monday, October 19' })).toHaveAttribute('tabindex', '0')
    const back = within(canvas.getByRole('grid', { name: 'Return, September 2026' }))
    await expect(back.getByRole('button', { name: 'Wednesday, September 30' })).toHaveAttribute('tabindex', '0')
    await expect(back.getByRole('button', { name: 'Thursday, October 1' })).toHaveAttribute('aria-disabled', 'true')
  },
}

export const DocsDemo = docsDemo('calendar')
