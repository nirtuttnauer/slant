import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, DatePicker, Dialog, Field, Row, Slant, Stack, type DatePickerProps } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A fixed today, Wednesday, October 14, 2026, so the stories read the same on any date.
const today = new Date(2026, 9, 14)
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6

const meta = {
  title: 'Slant/Forms/DatePicker',
  component: DatePicker,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Due date', locale: 'en-US', today, onValueChange: fn(), onOpenChange: fn(), style: { maxWidth: 320 } },
} satisfies Meta<typeof DatePicker>
export default meta
type Story = StoryObj<typeof meta>

// The calendar is portaled to the end of the body (or into a Dialog), so it is
// found on the whole page; the field stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const textbox = (canvasElement: HTMLElement, name = 'Due date') => within(canvasElement).getByRole<HTMLInputElement>('textbox', { name })
const groupOf = (input: HTMLElement) => input.closest('.sl-date-picker') as HTMLElement
const opener = (input: HTMLElement) => within(groupOf(input)).getByRole('button', { name: 'Choose date' })
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// The calendar rises 3px into place as it opens; measure where it rests.
const settled = (element: HTMLElement) => Promise.all(element.getAnimations().map(animation => animation.finished))
const dayIn = (popup: HTMLElement, name: string) => within(popup).getByRole('button', { name })

export const Playground: Story = {}

// An InputGroup: a text input with a numeric keypad, the locale's format as
// its placeholder and in its description, and a calendar button that
// announces a dialog. Nothing is open yet.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    await expect(input).toHaveAttribute('type', 'text')
    await expect(input).toHaveAttribute('inputmode', 'numeric')
    await expect(input).toHaveAttribute('placeholder', '10/14/2026')
    await expect(input).toHaveAccessibleDescription('Format: 10/14/2026')
    await expect(groupOf(input)).toHaveClass('sl-input-group', 'sl-date-picker')
    const button = opener(input)
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).not.toHaveAttribute('aria-controls')
    await expect(page(canvasElement).queryByRole('dialog')).toBeNull()
  },
}

// en-US reads month, day, year. Typing alone reports nothing; blur (here Tab)
// or Enter commits, and the text is rewritten in the locale's format. Any
// separators do, and a two-digit year is in the 2000s.
export const TypedUS: Story = {
  name: 'Typed, en-US order',
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    await userEvent.type(input, '11/3/2026')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.tab()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3))
    await expect(input).toHaveValue('11/03/2026')
    await userEvent.clear(input)
    await userEvent.type(input, '1.2.27{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2027, 0, 2))
    await expect(input).toHaveValue('01/02/2027')
    await expect(input).not.toHaveAttribute('aria-invalid')
  },
}

// en-GB reads day, month, year: the same keys give another date.
export const TypedGB: Story = {
  name: 'Typed, en-GB order',
  args: { locale: 'en-GB' },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    await expect(input).toHaveAttribute('placeholder', '14/10/2026')
    await userEvent.type(input, '3/11/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3))
    await expect(input).toHaveValue('03/11/2026')
    await userEvent.clear(input)
    await userEvent.type(input, '11 3 26{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 2, 11))
    await expect(input).toHaveValue('11/03/2026')
  },
}

// An ISO date reads the same in every locale, and is written back in the field's.
export const IsoDates: Story = {
  name: 'ISO dates',
  render: args => <Stack gap={12}>
    <DatePicker {...args} label="US date" />
    <DatePicker {...args} label="UK date" locale="en-GB" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const us = textbox(canvasElement, 'US date'), uk = textbox(canvasElement, 'UK date')
    await userEvent.type(us, '2026-11-03{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3))
    await expect(us).toHaveValue('11/03/2026')
    await userEvent.type(uk, '2026-11-03{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3))
    await expect(uk).toHaveValue('03/11/2026')
  },
}

// Text that isn't a date keeps the value, marks the field invalid until the
// text changes, and announces the expected format. Empty text sets null.
export const InvalidText: Story = {
  name: 'Invalid text',
  args: { defaultValue: new Date(2026, 9, 20) },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    await expect(input).toHaveValue('10/20/2026')
    await userEvent.clear(input)
    await userEvent.type(input, 'next week{Enter}')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAttribute('data-invalid')
    await expect(input).toHaveValue('next week')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await waitFor(() => expect(announced(canvasElement)).toBe('Enter a date like 10/14/2026'))
    await userEvent.type(input, '!')
    await expect(input).not.toHaveAttribute('aria-invalid')
    await expect(input).not.toHaveAttribute('data-invalid')
    // No February 30th, no thirteenth month.
    for (const text of ['2/30/2026', '13/01/2026', '10/20']) {
      await userEvent.clear(input)
      await userEvent.type(input, text)
      await userEvent.tab()
      await expect(input).toHaveAttribute('aria-invalid', 'true')
    }
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.clear(input)
    await userEvent.tab()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(input).toHaveValue('')
    await expect(input).not.toHaveAttribute('aria-invalid')
  },
}

// min, max and isDateDisabled refuse typed dates as invalid, and the calendar
// dims the same days: they can't be picked, and the month buttons stop at the limits.
export const Limits: Story = {
  args: { min: new Date(2026, 9, 10), max: new Date(2026, 10, 20), isDateDisabled: weekend },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement), body = page(canvasElement)
    for (const text of ['10/5/2026', '11/21/2026', '10/17/2026']) {
      await userEvent.clear(input)
      await userEvent.type(input, `${text}{Enter}`)
      await expect(input).toHaveAttribute('aria-invalid', 'true')
    }
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.clear(input)
    await userEvent.type(input, '10/16/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 9, 16))

    await userEvent.click(opener(input))
    const popup = body.getByRole('dialog', { name: 'Due date' })
    await waitFor(() => expect(dayIn(popup, 'Friday, October 16')).toHaveFocus())
    await expect(dayIn(popup, 'Friday, October 9')).toHaveAttribute('aria-disabled', 'true')
    await expect(dayIn(popup, 'Saturday, October 17')).toHaveAttribute('aria-disabled', 'true')
    await expect(within(popup).getByRole('button', { name: 'Previous month' })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(dayIn(popup, 'Saturday, October 17'))
    await expect(body.getByRole('dialog', { name: 'Due date' })).toBe(popup)
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    const next = within(popup).getByRole('button', { name: 'Next month' })
    await userEvent.click(next)
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await expect(dayIn(popup, 'Monday, November 23')).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(dayIn(popup, 'Monday, November 2'))
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 2))
    await expect(input).toHaveValue('11/02/2026')
  },
}

// A click on the button opens the calendar under the field, lined up with its
// end edge, focused on today. A click on a day picks it, writes it, closes the
// calendar and returns focus to the button; a second click on the button closes it.
export const PointerPicks: Story = {
  name: 'Pointer picks',
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement), button = opener(input), body = page(canvasElement)
    await userEvent.click(button)
    const popup = body.getByRole('dialog', { name: 'Due date' })
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', popup.id)
    await expect(canvasElement).not.toContainElement(popup)
    await expect(groupOf(input)).toHaveAttribute('data-open')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await waitFor(() => expect(dayIn(popup, 'Wednesday, October 14')).toHaveFocus())
    await expect(popup).toHaveAttribute('data-side', 'bottom')
    await expect(near(popup.getBoundingClientRect().right, groupOf(input).getBoundingClientRect().right)).toBe(true)
    await userEvent.click(dayIn(popup, 'Friday, October 16'))
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 9, 16))
    await expect(input).toHaveValue('10/16/2026')
    await expect(button).toHaveFocus()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await userEvent.click(button)
    await waitFor(() => expect(dayIn(body.getByRole('dialog'), 'Friday, October 16')).toHaveFocus())
    await userEvent.click(button)
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(button).toHaveFocus()
  },
}

// Enter or Space on the button opens the calendar on the chosen day; the
// calendar's keys move (arrows by day and week, Page Up and Down by month)
// and Enter picks. Escape closes without picking. Alt+ArrowDown in the input
// opens it too. Focus comes back to the button each time.
export const Keyboard: Story = {
  args: { defaultValue: new Date(2026, 10, 3) },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement), button = opener(input), body = page(canvasElement)
    const focused = (name: string) => waitFor(() => expect(dayIn(body.getByRole('dialog'), name)).toHaveFocus())
    button.focus()
    await userEvent.keyboard('{Enter}')
    await focused('Tuesday, November 3')
    await userEvent.keyboard('{ArrowRight}')
    await focused('Wednesday, November 4')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Wednesday, November 11')
    await userEvent.keyboard('{PageUp}')
    await focused('Sunday, October 11')
    await userEvent.keyboard('{PageDown}')
    await focused('Wednesday, November 11')
    await userEvent.keyboard('{Enter}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 11))
    await expect(input).toHaveValue('11/11/2026')
    await expect(button).toHaveFocus()
    await userEvent.keyboard(' ')
    await focused('Wednesday, November 11')
    await userEvent.keyboard('{ArrowLeft}{Escape}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(button).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    input.focus()
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    await focused('Wednesday, November 11')
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(button).toHaveFocus()
  },
}

// A press outside closes the calendar: focus goes where the press put it (a
// button here), or back to the field's button for a press on nothing focusable.
export const OutsideCloses: Story = {
  name: 'Outside closes',
  render: args => <Row><DatePicker {...args} /><Button>Elsewhere</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement), button = opener(input), body = page(canvasElement)
    const elsewhere = within(canvasElement).getByRole('button', { name: 'Elsewhere' })
    await userEvent.click(button)
    await waitFor(() => expect(dayIn(body.getByRole('dialog'), 'Wednesday, October 14')).toHaveFocus())
    await userEvent.click(elsewhere)
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull())
    await expect(elsewhere).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await userEvent.click(button)
    await waitFor(() => expect(dayIn(body.getByRole('dialog'), 'Wednesday, October 14')).toHaveFocus())
    fireEvent.pointerDown(canvasElement.ownerDocument.body)
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull())
    await expect(button).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Tab past the day closes the calendar and moves on past the field's button;
// Shift+Tab before the month buttons goes back to the input.
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Button>Before</Button><DatePicker {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement), button = opener(input), body = page(canvasElement)
    await userEvent.click(button)
    await waitFor(() => expect(dayIn(body.getByRole('dialog'), 'Wednesday, October 14')).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(within(canvasElement).getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.click(button)
    const popup = body.getByRole('dialog')
    await waitFor(() => expect(dayIn(popup, 'Wednesday, October 14')).toHaveFocus())
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(within(popup).getByRole('button', { name: 'Next month' })).toHaveFocus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(within(popup).getByRole('button', { name: 'Previous month' })).toHaveFocus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(input).toHaveFocus()
  },
}

// Controlled: the field shows `value` and follows it as it changes; what the
// reader types or picks is only a request through onValueChange.
function Controlled(props: DatePickerProps) {
  const [value, setValue] = useState<Date | null>(props.value ?? null)
  return <Stack gap={10}>
    <DatePicker {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
    <Row>
      <Button onClick={() => setValue(new Date(2026, 11, 25))}>Christmas</Button>
      <Button onClick={() => setValue(null)}>Clear</Button>
    </Row>
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled value',
  render: args => <Stack gap={16}>
    <Controlled {...args} value={new Date(2026, 9, 20)} />
    <DatePicker {...args} label="Fixed" value={new Date(2026, 9, 20)} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), input = textbox(canvasElement), fixed = textbox(canvasElement, 'Fixed')
    await expect(input).toHaveValue('10/20/2026')
    await userEvent.click(canvas.getByRole('button', { name: 'Christmas' }))
    await expect(input).toHaveValue('12/25/2026')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }))
    await expect(input).toHaveValue('')
    await userEvent.type(input, '10/30/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 9, 30))
    await expect(input).toHaveValue('10/30/2026')
    // The parent keeps the fixed field's date, so the text goes back to it.
    await userEvent.type(fixed, '{Backspace}7{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2027, 9, 20))
    await expect(fixed).toHaveValue('10/20/2026')
  },
}

// A controlled `open`: rendered open, it stays as `open` says and reports Escape through onOpenChange.
export const ControlledOpen: Story = {
  name: 'Controlled open',
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await waitFor(() => expect(dayIn(body.getByRole('dialog'), 'Wednesday, October 14')).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(body.getByRole('dialog', { name: 'Due date' })).toBeInTheDocument()
    await expect(opener(textbox(canvasElement))).toHaveAttribute('aria-expanded', 'true')
  },
}

// Uncontrolled from defaultValue and defaultOpen: it starts open on that date,
// and keeps what the reader picks itself.
export const Uncontrolled: Story = {
  args: { defaultValue: new Date(2026, 11, 24), defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement), body = page(canvasElement)
    await expect(input).toHaveValue('12/24/2026')
    const popup = body.getByRole('dialog', { name: 'Due date' })
    await waitFor(() => expect(dayIn(popup, 'Thursday, December 24')).toHaveFocus())
    await userEvent.click(dayIn(popup, 'Thursday, December 31'))
    await expect(input).toHaveValue('12/31/2026')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 11, 31))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// The ref and other attributes reach the text input; className and style the group.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <DatePicker {...args} ref={inputRef} className="due-picker" data-testid="due" />,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'due')
    await expect(input).not.toHaveClass('due-picker')
    await expect(groupOf(input)).toHaveClass('due-picker')
    await expect(groupOf(input).style.maxWidth).toBe('320px')
  },
}

// In a Field: the label names the input and the calendar, the description,
// the error and the format hint describe it, and invalid, disabled and
// readOnly reach it (the calendar button is disabled for the last two).
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <Stack gap={14}>
    <Field invalid>
      <Field.Label>Review date</Field.Label>
      <DatePicker {...args} label={undefined} defaultValue={new Date(2026, 9, 17)} />
      <Field.Description>A weekday, not before today.</Field.Description>
      <Field.Error>The 17th is a Saturday.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Archived on</Field.Label>
      <DatePicker {...args} label={undefined} />
    </Field>
    <Field readOnly>
      <Field.Label>Created on</Field.Label>
      <DatePicker {...args} label={undefined} defaultValue={new Date(2026, 8, 1)} />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const review = textbox(canvasElement, 'Review date')
    await expect(review).not.toHaveAttribute('aria-label')
    await expect(canvas.getByText('Review date').closest('label')).toHaveAttribute('for', review.id)
    await expect(review).toHaveAttribute('aria-invalid', 'true')
    await expect(review).toHaveAccessibleDescription('A weekday, not before today. The 17th is a Saturday. Format: 10/14/2026')
    await userEvent.click(opener(review))
    const popup = page(canvasElement).getByRole('dialog', { name: 'Review date' })
    await expect(popup).toHaveAttribute('aria-labelledby', canvas.getByText('Review date').closest('label')?.id)
    await userEvent.keyboard('{Escape}')
    const archived = textbox(canvasElement, 'Archived on')
    await expect(archived).toBeDisabled()
    await expect(opener(archived)).toBeDisabled()
    const created = textbox(canvasElement, 'Created on')
    await expect(created).toHaveAttribute('readonly')
    await expect(created).toHaveValue('09/01/2026')
    await expect(opener(created)).toBeDisabled()
  },
}

// `name` submits the date as ISO through a hidden input (empty while there is
// none); the text input has no name. Enter commits before the form submits,
// and text that isn't a date doesn't submit.
const submitted = fn()
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form data-testid="form" onSubmit={event => { event.preventDefault(); submitted(new FormData(event.currentTarget).get('due')) }}>
    <Stack gap={12}>
      <DatePicker {...args} name="due" defaultValue={new Date(2026, 9, 20)} />
      <DatePicker label="Follow-up" name="followup" locale="en-US" today={today} />
      <Row><Button type="submit">Save</Button></Row>
    </Stack>
  </form>,
  play: async ({ canvasElement }) => {
    submitted.mockClear()
    const form = within(canvasElement).getByTestId('form') as HTMLFormElement
    const data = () => new FormData(form)
    await expect([...data().keys()]).toEqual(['due', 'followup'])
    await expect(data().get('due')).toBe('2026-10-20')
    await expect(data().get('followup')).toBe('')
    const due = textbox(canvasElement)
    await userEvent.clear(due)
    await userEvent.type(due, '11/3/2026')
    await press('{Enter}')
    await waitFor(() => expect(submitted).toHaveBeenLastCalledWith('2026-11-03'))
    await userEvent.clear(due)
    await userEvent.type(due, 'soon')
    await press('{Enter}')
    await expect(due).toHaveAttribute('aria-invalid', 'true')
    await expect(submitted).toHaveBeenCalledTimes(1)
    await expect(data().get('due')).toBe('2026-11-03')
    const followup = textbox(canvasElement, 'Follow-up')
    await userEvent.click(opener(followup))
    await userEvent.click(dayIn(page(canvasElement).getByRole('dialog'), 'Friday, October 16'))
    await expect(data().get('followup')).toBe('2026-10-16')
  },
}

// Inside a Dialog the calendar renders inside the <dialog>, in the top layer,
// so a real click on a day reaches it though the page outside is inert.
// Escape closes the calendar first, then the dialog.
export const InsideDialog: Story = {
  name: 'Inside a Dialog',
  render: args => <Dialog label="Schedule review" defaultOpen>
    <Dialog.Body><DatePicker {...args} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Schedule review' }) as HTMLDialogElement
    const input = within(dialog).getByRole('textbox', { name: 'Due date' }), button = opener(input)
    await realClick(button)
    const popup = body.getByRole('dialog', { name: 'Due date' })
    await expect(dialog).toContainElement(popup)
    await waitFor(() => expect(dayIn(popup, 'Wednesday, October 14')).toHaveFocus())
    await press('{Escape}')
    await expect(body.queryByRole('dialog', { name: 'Due date' })).toBeNull()
    await expect(dialog.open).toBe(true)
    await expect(button).toHaveFocus()
    await realClick(button)
    const day = dayIn(body.getByRole('dialog', { name: 'Due date' }), 'Friday, October 16')
    const rect = day.getBoundingClientRect()
    await expect(day.contains(canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))).toBe(true)
    await realClick(day)
    await expect(body.queryByRole('dialog', { name: 'Due date' })).toBeNull()
    await expect(input).toHaveValue('10/16/2026')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 9, 16))
    await expect(dialog.open).toBe(true)
    await expect(button).toHaveFocus()
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// At the bottom of the viewport the calendar has no room below, so it opens
// above the field. Fixed to the viewport's edge, so it stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24, width: 320 }}><DatePicker {...args} /></div>,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    await userEvent.click(opener(input))
    const popup = page(canvasElement).getByRole('dialog', { name: 'Due date' })
    await expect(popup).toHaveAttribute('data-side', 'top')
    await settled(popup)
    await expect(near(popup.getBoundingClientRect().bottom, groupOf(input).getBoundingClientRect().top - 6)).toBe(true)
    await expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  },
}

// Right to left, the button sits at the inline end (the left), the calendar
// lines up with the field's left edge, and Left moves to the next day.
export const RightToLeft: Story = {
  name: 'Right to left',
  decorators: [Story => <Slant dir="rtl"><Story /></Slant>],
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement), button = opener(input), body = page(canvasElement)
    await expect(button.getBoundingClientRect().left).toBeLessThan(input.getBoundingClientRect().left)
    await userEvent.click(button)
    const popup = body.getByRole('dialog', { name: 'Due date' })
    await expect(popup.closest('.sl-portal')).toHaveAttribute('dir', 'rtl')
    await expect(near(popup.getBoundingClientRect().left, groupOf(input).getBoundingClientRect().left)).toBe(true)
    await waitFor(() => expect(dayIn(popup, 'Wednesday, October 14')).toHaveFocus())
    await userEvent.keyboard('{ArrowLeft}')
    await waitFor(() => expect(dayIn(popup, 'Thursday, October 15')).toHaveFocus())
  },
}

// The button, the hint, the error and the calendar's name (with nothing else
// to name it: a plain <label> names only the input) come from the root's messages.
export const Messages: Story = {
  args: { label: undefined, id: 'renamed-due' },
  render: args => <Slant messages={{ chooseDate: 'Pick a day', dateFormat: example => `Like ${example}`, invalidDate: example => `Try ${example}` }}>
    <Stack gap={8}>
      <label htmlFor="renamed-due">Due date</label>
      <DatePicker {...args} />
    </Stack>
  </Slant>,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    await expect(input).toHaveAccessibleDescription('Like 10/14/2026')
    await userEvent.type(input, 'tomorrow{Enter}')
    await waitFor(() => expect(announced(canvasElement)).toBe('Try 10/14/2026'))
    await userEvent.click(within(groupOf(input)).getByRole('button', { name: 'Pick a day' }))
    await expect(page(canvasElement).getByRole('dialog', { name: 'Pick a day' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
  },
}

// Each size is a step on the control-height scale, with the calendar button inside it.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <DatePicker key={size} {...args} size={size} label={`Due date ${size}`} />)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const group = groupOf(textbox(canvasElement, `Due date ${size}`))
      const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
      await expect(group.getBoundingClientRect().height).toBe(height)
    }
  },
}

export const DocsDemo = docsDemo('date-picker')
