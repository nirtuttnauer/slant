import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, Row, Slant, Stack, TimeField, type TimeFieldProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

function Controlled(props: TimeFieldProps) {
  const [value, setValue] = useState(props.value ?? null)
  return <TimeField {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const field = (canvasElement: HTMLElement, name = 'Start') => within(canvasElement).getByRole('group', { name })
const segment = (root: HTMLElement, name: string) => within(root).getByRole('spinbutton', { name })
const names = (root: HTMLElement) => within(root).getAllByRole('spinbutton').map(item => item.getAttribute('aria-label'))
// What the field shows, with the locale's spaces (a narrow no-break space before "PM") read as one space.
const shown = (root: HTMLElement) => (root.querySelector('.sl-time-field-segments')?.textContent ?? '').replace(/\s+/g, ' ')
const left = (element: Element) => element.getBoundingClientRect().left

const meta = {
  title: 'Slant/Forms/TimeField',
  component: TimeField,
  tags: ['slant'],
  ...slantStory,
  args: { value: '14:30', onValueChange: fn(), label: 'Start', locale: 'en-US' },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof TimeField>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Sizes: Story = {
  render: args => <Stack gap={10}>
    <Controlled {...args} size="sm" label="Small" />
    <Controlled {...args} label="Medium" />
    <Controlled {...args} size="lg" label="Large" />
  </Stack>,
}

// en-US reads a 12-hour clock: hour, minute and day period, each a spinbutton
// with its range and its value as text; the colon and the space are hidden.
export const TwelveHour: Story = {
  name: '12-hour (en-US)',
  play: async ({ canvasElement }) => {
    const root = field(canvasElement)
    await expect(root).toHaveClass('sl-time-field')
    await expect(names(root)).toEqual(['Hour', 'Minute', 'AM/PM'])
    await expect(shown(root)).toBe('02:30 PM')
    const hour = segment(root, 'Hour')
    await expect(hour).toHaveAttribute('aria-valuenow', '2')
    await expect(hour).toHaveAttribute('aria-valuetext', '02')
    await expect(hour).toHaveAttribute('aria-valuemin', '1')
    await expect(hour).toHaveAttribute('aria-valuemax', '12')
    const minute = segment(root, 'Minute')
    await expect(minute).toHaveAttribute('aria-valuenow', '30')
    await expect(minute).toHaveAttribute('aria-valuemin', '0')
    await expect(minute).toHaveAttribute('aria-valuemax', '59')
    const period = segment(root, 'AM/PM')
    await expect(period).toHaveAttribute('aria-valuenow', '1')
    await expect(period).toHaveAttribute('aria-valuetext', 'PM')
    for (const item of within(root).getAllByRole('spinbutton')) await expect(item.tabIndex).toBe(0)
    for (const literal of root.querySelectorAll('.sl-time-field-literal')) await expect(literal).toHaveAttribute('aria-hidden', 'true')
  },
}

// en-GB reads a 24-hour clock: hour 0–23 and minute, no day period.
// hourCycle overrides the locale's clock either way.
export const TwentyFourHour: Story = {
  name: '24-hour (en-GB)',
  args: { locale: 'en-GB' },
  render: args => <Stack gap={10}>
    <Controlled {...args} />
    <TimeField locale="en-US" hourCycle={24} defaultValue="09:05" label="Forced 24" />
    <TimeField locale="en-GB" hourCycle={12} defaultValue="21:05" label="Forced 12" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const root = field(canvasElement)
    await expect(names(root)).toEqual(['Hour', 'Minute'])
    await expect(shown(root)).toBe('14:30')
    const hour = segment(root, 'Hour')
    await expect(hour).toHaveAttribute('aria-valuenow', '14')
    await expect(hour).toHaveAttribute('aria-valuetext', '14')
    await expect(hour).toHaveAttribute('aria-valuemin', '0')
    await expect(hour).toHaveAttribute('aria-valuemax', '23')

    await expect(shown(field(canvasElement, 'Forced 24'))).toBe('09:05')
    const twelve = field(canvasElement, 'Forced 12')
    await expect(names(twelve)).toEqual(['Hour', 'Minute', 'AM/PM'])
    // The day period's text is the locale's own (en-GB writes it in lower case).
    const pm = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h12' }).formatToParts(new Date(2000, 0, 1, 21)).find(part => part.type === 'dayPeriod')?.value
    await expect(segment(twelve, 'AM/PM')).toHaveAttribute('aria-valuetext', pm)
    await expect(segment(twelve, 'Hour')).toHaveAttribute('aria-valuetext', '09')
  },
}

// ko-KR writes the day period first: the segments follow the locale's order,
// on screen too, and typing the period moves on to the hour.
export const LocaleOrder: Story = {
  name: 'Locale order (ko-KR)',
  args: { locale: 'ko-KR', value: null },
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    await expect(names(root)).toEqual(['AM/PM', 'Hour', 'Minute'])
    const [period, hour, minute] = within(root).getAllByRole('spinbutton')
    await expect(left(period)).toBeLessThan(left(hour))
    await expect(left(hour)).toBeLessThan(left(minute))
    await realClick(period)
    await press('p')
    await expect(period).toHaveAttribute('aria-valuenow', '1')
    await expect(hour).toHaveFocus()
    await press('3')
    await expect(minute).toHaveFocus()
    await press('15')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('15:15')
  },
}

// Digits type into the segment and move on once no further digit could fit:
// on a 12-hour clock "1" waits for 10–12 while "3" moves on at once, and 0 is
// read as 12; a minute takes two digits, or one from 6 up.
export const Typing: Story = {
  args: { value: null },
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    const hour = segment(root, 'Hour')
    const minute = segment(root, 'Minute')
    const period = segment(root, 'AM/PM')
    await expect(shown(root)).toBe('––:–– ––')
    await realClick(hour)
    await press('1')
    await expect(hour).toHaveAttribute('aria-valuetext', '01')
    await expect(hour).toHaveFocus()
    await press('0')
    await expect(hour).toHaveAttribute('aria-valuetext', '10')
    await expect(minute).toHaveFocus()
    await press('4')
    await expect(minute).toHaveAttribute('aria-valuetext', '04')
    await expect(minute).toHaveFocus()
    await press('5')
    await expect(minute).toHaveAttribute('aria-valuetext', '45')
    await expect(period).toHaveFocus()
    // Nothing is reported until every segment is filled.
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await press('p')
    await expect(period).toHaveAttribute('aria-valuetext', 'PM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('22:45')

    // A digit that leaves no room for another moves on at once.
    await realClick(hour)
    await press('3')
    await expect(hour).toHaveAttribute('aria-valuetext', '03')
    await expect(minute).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('15:45')
    await press('6')
    await expect(minute).toHaveAttribute('aria-valuetext', '06')
    await expect(period).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('15:06')

    // 0 is 12 on a 12-hour clock, and still waits for a second digit.
    await realClick(hour)
    await press('0')
    await expect(hour).toHaveAttribute('aria-valuetext', '12')
    await expect(hour).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('12:06')
    await press('7')
    await expect(hour).toHaveAttribute('aria-valuetext', '07')
    await expect(minute).toHaveFocus()
    // A pair too big for the segment starts again from the last digit.
    await realClick(hour)
    await press('1')
    await press('5')
    await expect(hour).toHaveAttribute('aria-valuetext', '05')
    await expect(minute).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('17:06')
    // Letters don't type into the numbers.
    await press('x')
    await expect(minute).toHaveAttribute('aria-valuetext', '06')
  },
}

// On a 24-hour clock "1" and "2" wait for a second digit and "3" moves on;
// "25" is too big, so it starts again at 5.
export const TypingTwentyFour: Story = {
  name: 'Typing, 24-hour',
  args: { value: null, locale: 'en-GB' },
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    const hour = segment(root, 'Hour')
    const minute = segment(root, 'Minute')
    await realClick(hour)
    await press('2')
    await expect(hour).toHaveFocus()
    await press('3')
    await expect(hour).toHaveAttribute('aria-valuetext', '23')
    await expect(minute).toHaveFocus()
    await press('59')
    await expect(minute).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('23:59')
    await realClick(hour)
    await press('25')
    await expect(hour).toHaveAttribute('aria-valuetext', '05')
    await expect(minute).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('05:59')
    await realClick(hour)
    await press('3')
    await expect(hour).toHaveAttribute('aria-valuetext', '03')
    await expect(minute).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('03:59')
  },
}

// Up and Down step and wrap: the hour runs 1–12 on a 12-hour clock (the day
// period stays), the minute 0–59.
export const Arrows: Story = {
  args: { value: '11:59' },
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    const hour = segment(root, 'Hour')
    const minute = segment(root, 'Minute')
    hour.focus()
    await press('{ArrowUp}')
    await expect(hour).toHaveAttribute('aria-valuetext', '12')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('00:59')
    await press('{ArrowUp}')
    await expect(hour).toHaveAttribute('aria-valuetext', '01')
    await press('{ArrowDown}')
    await press('{ArrowDown}')
    await expect(hour).toHaveAttribute('aria-valuetext', '11')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('11:59')
    minute.focus()
    await press('{ArrowUp}')
    await expect(minute).toHaveAttribute('aria-valuetext', '00')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('11:00')
    await press('{ArrowDown}')
    await expect(minute).toHaveAttribute('aria-valuetext', '59')
    // Up and Down move nothing else: the focus stays.
    await expect(minute).toHaveFocus()
  },
}

// On a 24-hour clock the hour wraps 23 to 0; a blank segment's first step
// takes the current time's.
export const ArrowsTwentyFour: Story = {
  name: 'Arrows, 24-hour and blank',
  args: { value: '23:10', locale: 'en-GB' },
  render: args => <Stack gap={10}>
    <Controlled {...args} />
    <TimeField locale="en-US" label="Blank" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const hour = segment(field(canvasElement), 'Hour')
    hour.focus()
    await press('{ArrowUp}')
    await expect(hour).toHaveAttribute('aria-valuetext', '00')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('00:10')
    await press('{ArrowDown}')
    await expect(hour).toHaveAttribute('aria-valuetext', '23')

    const blank = field(canvasElement, 'Blank')
    const read = async (name: string, key: string, of: (date: Date) => string) => {
      const item = segment(blank, name)
      item.focus()
      const before = new Date()
      await press(key)
      const after = new Date()
      await expect([of(before), of(after)]).toContain(item.getAttribute('aria-valuenow'))
    }
    await read('Hour', '{ArrowUp}', date => String(date.getHours() % 12 || 12))
    await read('Minute', '{ArrowDown}', date => String(date.getMinutes()))
    await read('AM/PM', '{ArrowUp}', date => date.getHours() >= 12 ? '1' : '0')
  },
}

// minuteStep sets the arrows' step; stepping snaps to its multiples and wraps,
// and End is the last multiple in the hour.
export const MinuteStep: Story = {
  name: 'Minute step',
  args: { value: '10:07', minuteStep: 15 },
  play: async ({ canvasElement, args }) => {
    const minute = segment(field(canvasElement), 'Minute')
    minute.focus()
    await press('{ArrowUp}')
    await expect(minute).toHaveAttribute('aria-valuetext', '15')
    await press('{ArrowUp}')
    await press('{ArrowUp}')
    await expect(minute).toHaveAttribute('aria-valuetext', '45')
    await press('{ArrowUp}')
    await expect(minute).toHaveAttribute('aria-valuetext', '00')
    await press('{ArrowDown}')
    await expect(minute).toHaveAttribute('aria-valuetext', '45')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('10:45')
    await press('{Home}')
    await expect(minute).toHaveAttribute('aria-valuetext', '00')
    await press('{End}')
    await expect(minute).toHaveAttribute('aria-valuetext', '45')
  },
}

// Home and End set a segment to its lowest and highest.
export const HomeEnd: Story = {
  name: 'Home and End',
  args: { value: '05:20' },
  render: args => <Stack gap={10}>
    <Controlled {...args} />
    <TimeField locale="en-GB" defaultValue="05:20" label="Day" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    segment(root, 'Hour').focus()
    await press('{End}')
    await expect(segment(root, 'Hour')).toHaveAttribute('aria-valuetext', '12')
    await press('{Home}')
    await expect(segment(root, 'Hour')).toHaveAttribute('aria-valuetext', '01')
    segment(root, 'Minute').focus()
    await press('{End}')
    await expect(segment(root, 'Minute')).toHaveAttribute('aria-valuetext', '59')
    await press('{Home}')
    await expect(segment(root, 'Minute')).toHaveAttribute('aria-valuetext', '00')
    segment(root, 'AM/PM').focus()
    await press('{End}')
    await expect(segment(root, 'AM/PM')).toHaveAttribute('aria-valuetext', 'PM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('13:00')
    await press('{Home}')
    await expect(segment(root, 'AM/PM')).toHaveAttribute('aria-valuetext', 'AM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('01:00')

    const day = field(canvasElement, 'Day')
    segment(day, 'Hour').focus()
    await press('{End}')
    await expect(segment(day, 'Hour')).toHaveAttribute('aria-valuetext', '23')
    await press('{Home}')
    await expect(segment(day, 'Hour')).toHaveAttribute('aria-valuetext', '00')
  },
}

// On the day period, A and P (the first letters of the locale's names) set
// it, and Up and Down switch it; other letters do nothing.
export const DayPeriod: Story = {
  name: 'Day period',
  args: { value: '09:00' },
  play: async ({ canvasElement, args }) => {
    const period = segment(field(canvasElement), 'AM/PM')
    period.focus()
    await press('p')
    await expect(period).toHaveAttribute('aria-valuetext', 'PM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('21:00')
    await press('A')
    await expect(period).toHaveAttribute('aria-valuetext', 'AM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('09:00')
    await press('{ArrowUp}')
    await expect(period).toHaveAttribute('aria-valuetext', 'PM')
    await press('{ArrowDown}')
    await expect(period).toHaveAttribute('aria-valuetext', 'AM')
    await press('x')
    await press('5')
    await expect(period).toHaveAttribute('aria-valuetext', 'AM')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('09:00')
  },
}

// Left and Right move between the segments and stop at the ends; Tab moves
// through them as tab stops.
export const Moving: Story = {
  name: 'Left, Right and Tab',
  play: async ({ canvasElement }) => {
    const root = field(canvasElement)
    const [hour, minute, period] = within(root).getAllByRole('spinbutton')
    await realClick(hour)
    await press('{ArrowRight}')
    await expect(minute).toHaveFocus()
    await press('{ArrowRight}')
    await expect(period).toHaveFocus()
    await press('{ArrowRight}')
    await expect(period).toHaveFocus()
    await press('{ArrowLeft}')
    await press('{ArrowLeft}')
    await expect(hour).toHaveFocus()
    await press('{ArrowLeft}')
    await expect(hour).toHaveFocus()
    await press('{Tab}')
    await expect(minute).toHaveFocus()
    await press('{Tab}')
    await expect(period).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(minute).toHaveFocus()
    // Moving doesn't change the time.
    await expect(shown(root)).toBe('02:30 PM')
  },
}

// A press on the field around the segments focuses the nearest one.
export const PressField: Story = {
  name: 'Press on the field',
  play: async ({ canvasElement }) => {
    const root = field(canvasElement)
    // The middle of the field is empty space, right of the segments.
    await realClick(root)
    await expect(segment(root, 'AM/PM')).toHaveFocus()
  },
}

// Backspace and Delete clear the segment and report null; the segment shows
// a placeholder and reads "Empty". Backspace in a blank segment steps back.
export const Clearing: Story = {
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    const hour = segment(root, 'Hour')
    const minute = segment(root, 'Minute')
    minute.focus()
    await press('{Backspace}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(minute).toHaveAttribute('aria-valuetext', 'Empty')
    await expect(minute).not.toHaveAttribute('aria-valuenow')
    await expect(minute).toHaveAttribute('data-placeholder')
    await expect(shown(root)).toBe('02:–– PM')
    await press('{Backspace}')
    await expect(hour).toHaveFocus()
    await press('{Delete}')
    await expect(hour).toHaveAttribute('aria-valuetext', 'Empty')
    await expect(shown(root)).toBe('––:–– PM')
    // Filling them again reports the time, with the day period kept.
    await press('2')
    await press('15')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('14:15')
    await expect(shown(root)).toBe('02:15 PM')
  },
}

// Read-only: the segments are focusable and move, but no key changes them.
export const ReadOnly: Story = {
  name: 'Read-only',
  args: { readOnly: true },
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    await expect(root).toHaveAttribute('data-readonly')
    const hour = segment(root, 'Hour')
    for (const item of within(root).getAllByRole('spinbutton')) {
      await expect(item).toHaveAttribute('aria-readonly', 'true')
      await expect(item.tabIndex).toBe(0)
    }
    hour.focus()
    await press('{ArrowUp}')
    await press('5')
    await press('{Backspace}')
    await press('{End}')
    await expect(hour).toHaveAttribute('aria-valuetext', '02')
    await press('{ArrowRight}')
    await expect(segment(root, 'Minute')).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Controlled: a new value from outside updates the segments, null clears
// them, and a segment the reader clears keeps the others as typed. A value
// that is never updated holds.
function Parent() {
  const [value, setValue] = useState<string | null>('14:30')
  return <Stack gap={10}>
    <TimeField locale="en-US" label="Start" value={value} onValueChange={setValue} />
    <Row gap={8}>
      <Button size="sm" onClick={() => setValue('09:15')}>Set 9:15 AM</Button>
      <Button size="sm" onClick={() => setValue('18:00')}>Set 6 PM</Button>
      <Button size="sm" onClick={() => setValue(null)}>Clear</Button>
    </Row>
    <output aria-label="Value">{value ?? 'null'}</output>
    <TimeField locale="en-GB" label="Fixed" value="08:00" />
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: () => <Parent />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = field(canvasElement)
    const output = canvas.getByRole('status', { name: 'Value' })
    await realClick(canvas.getByRole('button', { name: 'Set 9:15 AM' }))
    await expect(shown(root)).toBe('09:15 AM')
    await realClick(canvas.getByRole('button', { name: 'Clear' }))
    await expect(shown(root)).toBe('––:–– ––')
    await realClick(canvas.getByRole('button', { name: 'Set 6 PM' }))
    await expect(shown(root)).toBe('06:00 PM')
    segment(root, 'Hour').focus()
    await press('{Backspace}')
    await expect(output).toHaveTextContent('null')
    await expect(shown(root)).toBe('––:00 PM')
    await press('7')
    await expect(output).toHaveTextContent('19:00')

    const fixed = field(canvasElement, 'Fixed')
    segment(fixed, 'Hour').focus()
    await press('{ArrowUp}')
    await expect(shown(fixed)).toBe('08:00')
  },
}

// Uncontrolled from defaultValue; the ref, className and other attributes
// reach the group.
const timeRef = createRef<HTMLDivElement>()
export const Uncontrolled: Story = {
  render: args => <TimeField ref={timeRef} locale="en-GB" defaultValue="07:05" onValueChange={args.onValueChange}
    label="Alarm" className="alarm" data-testid="alarm" />,
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement, 'Alarm')
    await expect(timeRef.current).toBe(root)
    await expect(root).toHaveClass('sl-time-field', 'alarm')
    await expect(root).toHaveAttribute('data-testid', 'alarm')
    await expect(root).toHaveAttribute('data-size', 'md')
    segment(root, 'Minute').focus()
    await press('{ArrowUp}')
    await expect(shown(root)).toBe('07:06')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('07:06')
  },
}

// min and max: a time outside them is still reported, and marks the field
// invalid. A max before the min runs across midnight.
export const Limits: Story = {
  args: { locale: 'en-GB', value: '12:00', min: '09:00', max: '17:00', label: 'Office hours' },
  render: args => <Stack gap={10}>
    <Controlled {...args} />
    <TimeField locale="en-GB" min="22:00" max="06:00" defaultValue="23:30" label="Night shift" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement, 'Office hours')
    const hour = segment(root, 'Hour')
    await expect(root).not.toHaveAttribute('data-invalid')
    await expect(hour).not.toHaveAttribute('aria-invalid')
    hour.focus()
    await press('{End}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('23:00')
    await expect(root).toHaveAttribute('data-invalid')
    for (const item of within(root).getAllByRole('spinbutton')) await expect(item).toHaveAttribute('aria-invalid', 'true')
    await press('9')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('09:00')
    await expect(root).not.toHaveAttribute('data-invalid')

    const night = field(canvasElement, 'Night shift')
    await expect(night).not.toHaveAttribute('data-invalid')
    segment(night, 'Hour').focus()
    await press('12')
    await expect(night).toHaveAttribute('data-invalid')
    await realClick(segment(night, 'Hour'))
    await press('05')
    await expect(night).not.toHaveAttribute('data-invalid')
  },
}

// Under RTL the field sits at the inline start, but the time keeps its own
// left-to-right order, and Left and Right follow the screen.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Controlled {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const root = field(canvasElement)
    const row = root.querySelector('.sl-time-field-segments') as HTMLElement
    await expect(getComputedStyle(root).direction).toBe('rtl')
    await expect(getComputedStyle(row).direction).toBe('ltr')
    const [hour, minute, period] = within(root).getAllByRole('spinbutton')
    await expect(left(hour)).toBeLessThan(left(minute))
    await expect(left(minute)).toBeLessThan(left(period))
    const box = root.getBoundingClientRect()
    await expect(row.getBoundingClientRect().left).toBeGreaterThan(box.left + box.width / 2)
    await expect(shown(root)).toBe('02:30 PM')
    await realClick(minute)
    await press('{ArrowRight}')
    await expect(period).toHaveFocus()
    await press('{ArrowLeft}')
    await press('{ArrowLeft}')
    await expect(hour).toHaveFocus()
  },
}

// Inside a Field: the label names the group through aria-labelledby, the
// description and error describe it, invalid and required reach every
// segment, and no segment takes the field's id.
export const InField: Story = {
  name: 'In a field',
  render: () => <Field required invalid>
    <Field.Label>Start</Field.Label>
    <TimeField locale="en-US" />
    <Field.Description>Your local time.</Field.Description>
    <Field.Error>Pick a start time.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = field(canvasElement)
    const label = canvas.getByText('Start')
    const description = canvas.getByText('Your local time.')
    const error = canvas.getByText('Pick a start time.')
    await expect(root).toHaveAttribute('aria-labelledby', label.id)
    await expect(root).not.toHaveAttribute('aria-label')
    await expect(root).toHaveAttribute('aria-describedby', `${description.id} ${error.closest('p')?.id}`)
    await expect(root).toHaveAttribute('data-invalid')
    await expect(label.closest('label')).not.toHaveAttribute('for')
    for (const item of within(root).getAllByRole('spinbutton')) {
      await expect(item).toHaveAttribute('aria-invalid', 'true')
      await expect(item).toHaveAttribute('aria-required', 'true')
      await expect(item).not.toHaveAttribute('id')
    }
  },
}

// A disabled Field disables the time: the segments leave the tab order,
// read as disabled, ignore keys, and the time isn't submitted.
export const Disabled: Story = {
  render: args => <form aria-label="Booking">
    <Field disabled>
      <Field.Label>Start</Field.Label>
      <TimeField locale="en-US" defaultValue="14:30" name="start" onValueChange={args.onValueChange} />
    </Field>
  </form>,
  play: async ({ canvasElement, args }) => {
    const root = field(canvasElement)
    await expect(root).toHaveAttribute('data-disabled')
    await expect(root).toHaveAttribute('aria-disabled', 'true')
    for (const item of within(root).getAllByRole('spinbutton')) {
      await expect(item).toHaveAttribute('aria-disabled', 'true')
      await expect(item).not.toHaveAttribute('tabindex')
    }
    segment(root, 'Hour').focus()
    await expect(segment(root, 'Hour')).not.toHaveFocus()
    // A trusted click refuses an aria-disabled element, so this one is synthetic:
    // a press on a disabled field focuses no segment.
    await userEvent.click(root)
    await expect(root.contains(root.ownerDocument.activeElement)).toBe(false)
    await press('{ArrowUp}')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    const form = within(canvasElement).getByRole('form', { name: 'Booking' }) as HTMLFormElement
    await expect(new FormData(form).get('start')).toBeNull()
  },
}

// With a name, a hidden input submits "HH:mm", or '' while the time is incomplete.
export const FormValue: Story = {
  name: 'Form value',
  args: { value: null },
  render: args => <form aria-label="Booking">
    <Controlled {...args} name="start" />
    <TimeField locale="en-GB" defaultValue="18:00" name="end" label="End" />
  </form>,
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByRole('form', { name: 'Booking' }) as HTMLFormElement
    const submitted = (name: string) => new FormData(form).get(name)
    await expect(submitted('start')).toBe('')
    await expect(submitted('end')).toBe('18:00')
    const root = field(canvasElement)
    await realClick(segment(root, 'Hour'))
    await press('2')
    await press('30')
    await expect(submitted('start')).toBe('')
    await press('p')
    await expect(submitted('start')).toBe('14:30')
    segment(root, 'Minute').focus()
    await press('{Delete}')
    await expect(submitted('start')).toBe('')
  },
}

// The names come from the root's messages.
export const Messages: Story = {
  render: () => <Slant messages={{ time: 'Uhrzeit', hour: 'Stunde', minute: 'Minute', dayPeriod: 'Tageszeit', blank: 'Leer' }}>
    <TimeField locale="de-DE" />
  </Slant>,
  play: async ({ canvasElement }) => {
    const root = field(canvasElement, 'Uhrzeit')
    await expect(names(root)).toEqual(['Stunde', 'Minute'])
    await expect(segment(root, 'Stunde')).toHaveAttribute('aria-valuetext', 'Leer')
  },
}

export const DocsDemo = docsDemo('time-field')
