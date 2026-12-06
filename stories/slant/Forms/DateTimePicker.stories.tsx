import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, DateTimePicker, Field, Row, Slant, Stack, type DateTimePickerProps } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A fixed today, Wednesday, October 14, 2026, so the stories read the same on any date.
const today = new Date(2026, 9, 14)

const meta = {
  title: 'Slant/Forms/DateTimePicker',
  component: DateTimePicker,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Publish on', locale: 'en-US', today, onValueChange: fn(), style: { maxWidth: 420 } },
} satisfies Meta<typeof DateTimePicker>
export default meta
type Story = StoryObj<typeof meta>

// The calendar is portaled to the end of the body; the field stays in the canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const picker = (canvasElement: HTMLElement, name = 'Publish on') => within(canvasElement).getByRole('group', { name })
const dateOf = (root: HTMLElement, name = 'Date') => within(root).getByRole<HTMLInputElement>('textbox', { name })
const timeOf = (root: HTMLElement, name = 'Time') => within(root).getByRole('group', { name })
const segment = (root: HTMLElement, name: string, time = 'Time') => within(timeOf(root, time)).getByRole('spinbutton', { name })
const opener = (root: HTMLElement) => within(root).getByRole('button', { name: 'Choose date' })
const dayIn = (popup: HTMLElement, name: string) => within(popup).getByRole('button', { name })
// What the time shows, with the locale's spaces (a narrow no-break space before "PM") read as one space.
const shown = (root: HTMLElement, time = 'Time') => (timeOf(root, time).querySelector('.sl-time-field-segments')?.textContent ?? '').replace(/\s+/g, ' ')
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent ?? ''
const zoneLine = (root: HTMLElement) => root.querySelector<HTMLElement>('.sl-date-time-picker-zone')
const errorLine = (root: HTMLElement) => root.querySelector<HTMLElement>('.sl-date-time-picker-error')
const describedBy = (root: HTMLElement) => (root.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// The zone the browser running the test is in: the default line names it.
const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const outOfRange = 'Choose a time within the allowed range'
const pad = (number: number) => String(number).padStart(2, '0')
const local = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
// Types over an input's whole text with trusted keys (empty text deletes it).
// storybook/test's clear() loses track of text typed by trusted keys.
async function retype(input: HTMLInputElement, text: string) {
  input.focus()
  input.select()
  await press(text || '{Backspace}')
}

export const Playground: Story = {}

// A group around a DatePicker and a TimeField, named by `label`; the parts
// are named "Date" and "Time" and have no names of their own to submit. The
// zone line is read after mount and describes the group.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const root = picker(canvasElement)
    await expect(root).toHaveClass('sl-date-time-picker')
    await expect(root).toHaveAttribute('aria-label', 'Publish on')
    await expect(root).toHaveAttribute('data-size', 'md')
    const date = dateOf(root)
    await expect(date.closest('.sl-date-picker')).toHaveClass('sl-date-time-picker-date')
    await expect(timeOf(root)).toHaveClass('sl-time-field', 'sl-date-time-picker-time')
    await expect(date).toHaveValue('')
    await expect(shown(root)).toBe('––:–– ––')
    await expect(root.querySelectorAll('input[name]')).toHaveLength(0)
    const zone = zoneLine(root)
    await waitFor(() => expect(zone).toHaveTextContent(`Time zone: ${browserZone}`))
    await expect(describedBy(root)).toEqual([zone?.id])
    await expect(root).toHaveAccessibleDescription(`Time zone: ${browserZone}`)
    await expect(errorLine(root)).toBeNull()
    await expect(root).not.toHaveAttribute('data-invalid')
  },
}

// Tab runs through the date input, the calendar button and the time's
// segments. Enter commits a typed date, but nothing is reported until the
// time is filled too; then the combined Date. The time's keys type, step,
// move and clear, and clearing reports null while the date stays.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const root = picker(canvasElement), date = dateOf(root)
    const hour = segment(root, 'Hour'), minute = segment(root, 'Minute'), period = segment(root, 'AM/PM')
    await realClick(date)
    await press('11/3/2026{Enter}')
    await expect(date).toHaveValue('11/03/2026')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await press('{Tab}')
    await expect(opener(root)).toHaveFocus()
    await press('{Tab}')
    await expect(hour).toHaveFocus()
    await press('9')
    await expect(minute).toHaveFocus()
    await press('30')
    await expect(period).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await press('a')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 9, 30)))
    await press('p')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 21, 30))
    await press('{ArrowLeft}')
    await press('{ArrowLeft}')
    await expect(hour).toHaveFocus()
    await press('{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 22, 30))
    await press('{ArrowDown}')
    await press('{ArrowDown}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 20, 30))
    await press('{End}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 12, 30))
    await press('{Home}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 13, 30))
    await press('{ArrowRight}')
    await expect(minute).toHaveFocus()
    await press('{Backspace}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(shown(root)).toBe('01:–– PM')
    await expect(date).toHaveValue('11/03/2026')
    await press('45')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 13, 45))
    await expect(period).toHaveFocus()
    await press('{ArrowLeft}')
    await press('{Delete}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await press('05')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 13, 5))
    hour.focus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(opener(root)).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(date).toHaveFocus()
  },
}

// Alt+ArrowDown in the date input opens the calendar on the chosen day; the
// arrows and Page Up and Down move, Enter or Space picks and keeps the time,
// and Escape closes without picking. Focus comes back to the calendar button.
export const CalendarKeys: Story = {
  name: 'Calendar keys',
  args: { defaultValue: new Date(2026, 10, 3, 9, 0) },
  play: async ({ canvasElement, args }) => {
    const root = picker(canvasElement), date = dateOf(root), body = page(canvasElement)
    const focused = (name: string) => waitFor(() => expect(dayIn(body.getByRole('dialog', { name: 'Date' }), name)).toHaveFocus())
    await realClick(date)
    await press('{Alt>}{ArrowDown}{/Alt}')
    await focused('Tuesday, November 3')
    await press('{ArrowRight}')
    await focused('Wednesday, November 4')
    await press('{ArrowDown}')
    await focused('Wednesday, November 11')
    await press('{PageUp}')
    await focused('Sunday, October 11')
    await press('{PageDown}')
    await focused('Wednesday, November 11')
    await press('{Enter}')
    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Date' })).toBeNull())
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 11, 9, 0))
    await expect(date).toHaveValue('11/11/2026')
    await expect(shown(root)).toBe('09:00 AM')
    await expect(opener(root)).toHaveFocus()
    await press('{Enter}')
    await focused('Wednesday, November 11')
    await press('{ArrowLeft}')
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Date' })).toBeNull())
    await expect(opener(root)).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await press(' ')
    await focused('Wednesday, November 11')
    await press('{ArrowRight}')
    await press(' ')
    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Date' })).toBeNull())
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 12, 9, 0))
  },
}

// A click on the calendar button opens the calendar; a click on a day picks
// it and keeps the time. A click on a time segment focuses it for typing.
export const Pointer: Story = {
  args: { defaultValue: new Date(2026, 10, 3, 9, 0) },
  play: async ({ canvasElement, args }) => {
    const root = picker(canvasElement), body = page(canvasElement)
    await realClick(opener(root))
    const popup = body.getByRole('dialog', { name: 'Date' })
    await waitFor(() => expect(dayIn(popup, 'Tuesday, November 3')).toHaveFocus())
    await realClick(dayIn(popup, 'Thursday, November 5'))
    await waitFor(() => expect(body.queryByRole('dialog', { name: 'Date' })).toBeNull())
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 5, 9, 0))
    await expect(dateOf(root)).toHaveValue('11/05/2026')
    await expect(shown(root)).toBe('09:00 AM')
    await realClick(segment(root, 'Minute'))
    await expect(segment(root, 'Minute')).toHaveFocus()
    await press('15')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 5, 9, 15))
  },
}

// Controlled: a new value from outside sets both parts and null clears both.
// A half-filled field reports nothing, and survives the parent re-rendering
// with null. A value the parent never updates holds.
function Parent(props: DateTimePickerProps) {
  const [value, setValue] = useState<Date | null>(new Date(2026, 10, 3, 9, 0))
  const [renders, setRenders] = useState(0)
  return <Stack gap={10}>
    <DateTimePicker {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} data-renders={renders} />
    <Row gap={8}>
      <Button size="sm" onClick={() => setValue(new Date(2026, 11, 24, 18, 0))}>Christmas Eve</Button>
      <Button size="sm" onClick={() => setValue(null)}>Clear</Button>
      <Button size="sm" onClick={() => setRenders(count => count + 1)}>Re-render</Button>
    </Row>
    <output aria-label="Value">{value ? local(value) : 'null'}</output>
    <DateTimePicker {...props} label="Fixed" value={new Date(2026, 10, 3, 9, 0)} />
  </Stack>
}
export const Controlled: Story = {
  render: args => <Parent {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), root = picker(canvasElement), date = dateOf(root)
    const output = canvas.getByRole('status', { name: 'Value' })
    await expect(date).toHaveValue('11/03/2026')
    await expect(shown(root)).toBe('09:00 AM')
    await realClick(canvas.getByRole('button', { name: 'Christmas Eve' }))
    await expect(date).toHaveValue('12/24/2026')
    await expect(shown(root)).toBe('06:00 PM')
    await realClick(canvas.getByRole('button', { name: 'Clear' }))
    await expect(date).toHaveValue('')
    await expect(shown(root)).toBe('––:–– ––')
    await realClick(date)
    await press('11/3/2026{Enter}')
    await expect(output).toHaveTextContent('null')
    await realClick(canvas.getByRole('button', { name: 'Re-render' }))
    await expect(root).toHaveAttribute('data-renders', '1')
    await expect(date).toHaveValue('11/03/2026')
    await realClick(segment(root, 'Hour'))
    await press('7')
    await press('15')
    await press('p')
    await expect(output).toHaveTextContent('2026-11-03T19:15')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 19, 15))
    segment(root, 'Hour').focus()
    await press('{Backspace}')
    await expect(output).toHaveTextContent('null')
    await realClick(canvas.getByRole('button', { name: 'Re-render' }))
    await expect(date).toHaveValue('11/03/2026')
    await expect(shown(root)).toBe('––:15 PM')

    // The parent keeps the fixed field's value, so each part goes back to it.
    const fixed = picker(canvasElement, 'Fixed')
    segment(fixed, 'Minute').focus()
    await press('{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 9, 1))
    await expect(shown(fixed)).toBe('09:00 AM')
    await retype(dateOf(fixed), '11/4/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 4, 9, 0))
    await expect(dateOf(fixed)).toHaveValue('11/03/2026')
  },
}

// Uncontrolled from defaultValue; clearing the date reports null and keeps
// the time, so typing a date again completes the value. The ref, className,
// style and other attributes reach the root.
const rootRef = createRef<HTMLDivElement>()
export const Uncontrolled: Story = {
  args: { defaultValue: new Date(2026, 10, 3, 9, 0) },
  render: args => <DateTimePicker {...args} ref={rootRef} className="publish-at" data-testid="publish" />,
  play: async ({ canvasElement, args }) => {
    const root = picker(canvasElement), date = dateOf(root)
    await expect(rootRef.current).toBe(root)
    await expect(root).toHaveClass('sl-date-time-picker', 'publish-at')
    await expect(root).toHaveAttribute('data-testid', 'publish')
    await expect(root.style.maxWidth).toBe('420px')
    await expect(date).toHaveValue('11/03/2026')
    await expect(shown(root)).toBe('09:00 AM')
    segment(root, 'Hour').focus()
    await press('{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 10, 0))
    await expect(shown(root)).toBe('10:00 AM')
    await retype(date, '')
    await press('{Tab}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(shown(root)).toBe('10:00 AM')
    await realClick(date)
    await press('11/4/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 4, 10, 0))
  },
}

// In a Field: the label names the group (and loses its `for`), the field's
// description and error and the zone line describe it, and invalid,
// required, disabled and read-only reach both parts.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <form aria-label="Entry">
    <Stack gap={14}>
      <Field invalid required>
        <Field.Label>Go live</Field.Label>
        <DateTimePicker {...args} label={undefined} defaultValue={new Date(2026, 10, 3, 9, 0)} />
        <Field.Description>When readers first see the post.</Field.Description>
        <Field.Error>Pick a weekday.</Field.Error>
      </Field>
      <Field disabled>
        <Field.Label>Archived at</Field.Label>
        <DateTimePicker {...args} label={undefined} defaultValue={new Date(2026, 9, 1, 8, 0)} name="archived" />
      </Field>
      <Field readOnly>
        <Field.Label>Created at</Field.Label>
        <DateTimePicker {...args} label={undefined} defaultValue={new Date(2026, 8, 1, 14, 30)} />
      </Field>
    </Stack>
  </form>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const live = picker(canvasElement, 'Go live')
    const label = canvas.getByText('Go live').closest('label')
    await expect(live).toHaveAttribute('aria-labelledby', label?.id)
    await expect(live).not.toHaveAttribute('aria-label')
    await expect(label).not.toHaveAttribute('for')
    await expect(describedBy(live)).toEqual([canvas.getByText('When readers first see the post.').id, canvas.getByText('Pick a weekday.').closest('p')?.id, zoneLine(live)?.id])
    await expect(live).toHaveAttribute('data-invalid')
    await expect(dateOf(live)).toHaveAttribute('aria-invalid', 'true')
    await expect(dateOf(live)).toBeRequired()
    for (const item of within(timeOf(live)).getAllByRole('spinbutton')) {
      await expect(item).toHaveAttribute('aria-invalid', 'true')
      await expect(item).toHaveAttribute('aria-required', 'true')
    }
    // Field's own error is the field's: no range error is added.
    await expect(errorLine(live)).toBeNull()

    const archived = picker(canvasElement, 'Archived at')
    await expect(archived).toHaveAttribute('aria-disabled', 'true')
    await expect(archived).toHaveAttribute('data-disabled')
    await expect(dateOf(archived)).toBeDisabled()
    await expect(opener(archived)).toBeDisabled()
    for (const item of within(timeOf(archived)).getAllByRole('spinbutton')) {
      await expect(item).toHaveAttribute('aria-disabled', 'true')
      await expect(item).not.toHaveAttribute('tabindex')
    }
    const form = canvas.getByRole('form', { name: 'Entry' }) as HTMLFormElement
    await expect(new FormData(form).get('archived')).toBeNull()

    const created = picker(canvasElement, 'Created at')
    await expect(created).toHaveAttribute('data-readonly')
    await expect(dateOf(created)).toHaveAttribute('readonly')
    await expect(opener(created)).toBeDisabled()
    const hour = segment(created, 'Hour')
    await expect(hour).toHaveAttribute('aria-readonly', 'true')
    hour.focus()
    await press('{ArrowUp}')
    await expect(shown(created)).toBe('02:30 PM')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// min and max: the calendar refuses days past them, and on min's (or max's)
// day the time is checked against its hours and minutes. A moment outside
// the range is still reported, marks both parts invalid, shows the error
// under the field and announces it once. A value outside it from the start
// shows the error without announcing.
export const Limits: Story = {
  args: { min: new Date(2026, 10, 3, 9, 30), max: new Date(2026, 10, 20, 17, 0), defaultValue: new Date(2026, 10, 3, 10, 0) },
  render: args => <Stack gap={14}>
    <DateTimePicker {...args} />
    <DateTimePicker {...args} label="Too early" defaultValue={new Date(2026, 10, 1, 12, 0)} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const early = picker(canvasElement, 'Too early')
    await expect(early).toHaveAttribute('data-invalid')
    await expect(errorLine(early)).toHaveTextContent(outOfRange)
    await expect(dateOf(early)).toHaveAttribute('aria-invalid', 'true')
    await expect(announced(canvasElement)).toBe('')

    const root = picker(canvasElement), date = dateOf(root)
    await expect(root).not.toHaveAttribute('data-invalid')
    await expect(errorLine(root)).toBeNull()
    segment(root, 'Hour').focus()
    await press('8')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 3, 8, 0))
    await expect(root).toHaveAttribute('data-invalid')
    const error = errorLine(root)
    await expect(error).toHaveTextContent(outOfRange)
    await expect(describedBy(root)).toContain(error?.id)
    await expect(timeOf(root)).toHaveAttribute('data-invalid')
    await expect(date).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(announced(canvasElement)).toBe(outOfRange))

    // The same time on a later day is in range: the time's limit holds on min's day only.
    await retype(date, '11/4/2026{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 4, 8, 0))
    await expect(errorLine(root)).toBeNull()
    await expect(root).not.toHaveAttribute('data-invalid')
    await expect(timeOf(root)).not.toHaveAttribute('data-invalid')
    await expect(date).not.toHaveAttribute('aria-invalid')
    // A day before min's is refused by the date part.
    await retype(date, '11/2/2026{Enter}')
    await expect(date).toHaveAttribute('aria-invalid', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 4, 8, 0))
    // On max's day, a time after its 5 PM is out of range again.
    await retype(date, '11/20/2026{Enter}')
    await expect(date).toHaveValue('11/20/2026')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 20, 8, 0))
    await expect(errorLine(root)).toBeNull()
    segment(root, 'AM/PM').focus()
    await press('p')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(new Date(2026, 10, 20, 20, 0))
    await expect(errorLine(root)).toHaveTextContent(outOfRange)
    await expect(timeOf(root)).toHaveAttribute('data-invalid')
    await press('a')
    await expect(errorLine(root)).toBeNull()
    await expect(root).not.toHaveAttribute('data-invalid')
  },
}

// With a name, a hidden input submits the moment as datetime-local text, or
// '' while a part is missing. Enter in the date input commits before the
// form submits. Values and limits count to the minute.
const submitted = fn()
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form data-testid="form" onSubmit={event => { event.preventDefault(); submitted(new FormData(event.currentTarget).get('publishAt')) }}>
    <Stack gap={12}>
      <DateTimePicker {...args} name="publishAt" />
      <DateTimePicker label="To the minute" locale="en-US" today={today} name="exact"
        defaultValue={new Date(2026, 10, 3, 9, 30, 42)} min={new Date(2026, 10, 3, 9, 30, 50)} />
      <Row><Button type="submit">Save</Button></Row>
    </Stack>
  </form>,
  play: async ({ canvasElement }) => {
    submitted.mockClear()
    const form = within(canvasElement).getByTestId('form') as HTMLFormElement
    const data = () => new FormData(form)
    await expect([...data().keys()]).toEqual(['publishAt', 'exact'])
    await expect(data().get('publishAt')).toBe('')
    await expect(data().get('exact')).toBe('2026-11-03T09:30')
    const exact = picker(canvasElement, 'To the minute')
    await expect(errorLine(exact)).toBeNull()
    await expect(shown(exact)).toBe('09:30 AM')

    const root = picker(canvasElement), date = dateOf(root)
    await realClick(date)
    await press('11/3/2026{Enter}')
    await waitFor(() => expect(submitted).toHaveBeenLastCalledWith(''))
    await realClick(segment(root, 'Hour'))
    await press('9')
    await press('00')
    await press('a')
    await expect(data().get('publishAt')).toBe('2026-11-03T09:00')
    await retype(date, '11/4/2026{Enter}')
    await waitFor(() => expect(submitted).toHaveBeenLastCalledWith('2026-11-04T09:00'))
    segment(root, 'Minute').focus()
    await press('{Backspace}')
    await expect(data().get('publishAt')).toBe('')
  },
}

// The line under the field: the reader's zone by default, any text given,
// or none with `false`. An empty line keeps the height of a full one, so
// the default line doesn't move anything when the zone arrives after mount.
export const TimeZone: Story = {
  name: 'Time zone',
  render: args => <Stack gap={14}>
    <DateTimePicker {...args} label="Default zone" />
    <DateTimePicker {...args} label="Own line" timeZone="Times are in UTC." />
    <DateTimePicker {...args} label="Empty line" timeZone="" />
    <DateTimePicker {...args} label="No line" timeZone={false} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const zoned = picker(canvasElement, 'Default zone')
    await waitFor(() => expect(zoneLine(zoned)).toHaveTextContent(`Time zone: ${browserZone}`))
    await expect(zoneLine(zoned)).toHaveClass('sl-date-time-picker-zone')
    const own = picker(canvasElement, 'Own line')
    await expect(zoneLine(own)).toHaveTextContent('Times are in UTC.')
    await expect(own).toHaveAccessibleDescription('Times are in UTC.')
    const empty = zoneLine(picker(canvasElement, 'Empty line'))
    await expect(empty).toBeEmptyDOMElement()
    await expect(near(empty?.getBoundingClientRect().height ?? 0, zoneLine(zoned)?.getBoundingClientRect().height ?? -9)).toBe(true)
    const none = picker(canvasElement, 'No line')
    await expect(zoneLine(none)).toBeNull()
    await expect(none).not.toHaveAttribute('aria-describedby')
  },
}

// The parts' names, the zone line and the range error come from the root's
// messages; dateLabel and timeLabel rename the parts for one field.
export const Messages: Story = {
  render: () => <Slant messages={{ date: 'Datum', time: 'Uhrzeit', timeZone: zone => `Zeitzone: ${zone}`, dateTimeOutOfRange: 'Außerhalb des Zeitraums' }}>
    <Stack gap={12} style={{ maxWidth: 420 }}>
      <DateTimePicker label="Termin" locale="de-DE" today={today} min={new Date(2026, 10, 3, 12, 0)} defaultValue={new Date(2026, 10, 3, 9, 0)} />
      <DateTimePicker label="Abflug" locale="de-DE" today={today} dateLabel="Abflugtag" timeLabel="Abflugzeit" timeZone={false} />
    </Stack>
  </Slant>,
  play: async ({ canvasElement }) => {
    const termin = picker(canvasElement, 'Termin')
    await expect(dateOf(termin, 'Datum')).toHaveValue('03.11.2026')
    await expect(shown(termin, 'Uhrzeit')).toBe('09:00')
    await waitFor(() => expect(zoneLine(termin)).toHaveTextContent(`Zeitzone: ${browserZone}`))
    await expect(errorLine(termin)).toHaveTextContent('Außerhalb des Zeitraums')
    const abflug = picker(canvasElement, 'Abflug')
    await expect(dateOf(abflug, 'Abflugtag')).toBeInTheDocument()
    await expect(timeOf(abflug, 'Abflugzeit')).toBeInTheDocument()
  },
}

// Right to left, the date sits at the inline start (the right) and the time
// beside it to the left; the time keeps its own left-to-right order, and
// Left and Right still follow the screen.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { defaultValue: new Date(2026, 10, 3, 14, 30) },
  decorators: [Story => <Slant dir="rtl"><Story /></Slant>],
  play: async ({ canvasElement }) => {
    const root = picker(canvasElement)
    await expect(getComputedStyle(root).direction).toBe('rtl')
    const date = dateOf(root).closest('.sl-date-picker') as HTMLElement, time = timeOf(root)
    await expect(date.getBoundingClientRect().left).toBeGreaterThan(time.getBoundingClientRect().left)
    await expect(near(date.getBoundingClientRect().right, root.getBoundingClientRect().right)).toBe(true)
    await expect(near(date.getBoundingClientRect().top, time.getBoundingClientRect().top)).toBe(true)
    const segments = time.querySelector('.sl-time-field-segments') as HTMLElement
    await expect(getComputedStyle(segments).direction).toBe('ltr')
    const [hour, minute, period] = within(time).getAllByRole('spinbutton')
    await expect(hour.getBoundingClientRect().left).toBeLessThan(minute.getBoundingClientRect().left)
    await realClick(minute)
    await press('{ArrowRight}')
    await expect(period).toHaveFocus()
  },
}

// The parts sit side by side when there is room, and the time wraps under
// the date when the group is narrow, both then as wide as the group.
export const Wrapping: Story = {
  args: { defaultValue: new Date(2026, 10, 3, 9, 0), timeZone: false },
  render: args => <Stack gap={14}>
    <DateTimePicker {...args} label="Wide" style={{ width: 420 }} />
    <DateTimePicker {...args} label="Narrow" style={{ width: 220 }} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const box = (root: HTMLElement) => ({
      date: (dateOf(root).closest('.sl-date-picker') as HTMLElement).getBoundingClientRect(),
      time: timeOf(root).getBoundingClientRect(),
      root: root.getBoundingClientRect(),
    })
    const wide = box(picker(canvasElement, 'Wide'))
    await expect(near(wide.date.top, wide.time.top)).toBe(true)
    await expect(wide.time.left).toBeGreaterThan(wide.date.right)
    const narrow = box(picker(canvasElement, 'Narrow'))
    await expect(narrow.time.top).toBeGreaterThanOrEqual(narrow.date.bottom)
    await expect(near(narrow.date.width, narrow.root.width)).toBe(true)
    await expect(near(narrow.time.width, narrow.root.width)).toBe(true)
  },
}

// Each size is a step on the control-height scale, for both parts.
export const Sizes: Story = {
  args: { timeZone: false },
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <DateTimePicker key={size} {...args} size={size} label={`Publish ${size}`} />)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const root = picker(canvasElement, `Publish ${size}`)
      await expect(root).toHaveAttribute('data-size', size)
      const height = Number.parseFloat(getComputedStyle(root).getPropertyValue(`--sl-control-${size}`))
      await expect((dateOf(root).closest('.sl-date-picker') as HTMLElement).getBoundingClientRect().height).toBe(height)
      await expect(timeOf(root).getBoundingClientRect().height).toBe(height)
    }
  },
}

export const DocsDemo = docsDemo('date-time-picker')
