import { useState } from 'react'
import { DatePicker, Field, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const long = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6

function Demo() {
  const today = new Date(new Date().setHours(0, 0, 0, 0))
  const [due, setDue] = useState<Date | null>(() => new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7))
  return <Stack gap={16}>
    <Field>
      <Field.Label>Due date</Field.Label>
      <DatePicker value={due} onValueChange={setDue} min={today} locale="en-US" />
      <Field.Description>Controlled, not before today: {due ? `due ${long.format(due)}` : 'no date yet'}.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Release day</Field.Label>
      <DatePicker locale="en-GB" isDateDisabled={weekend} size="sm" name="release" />
      <Field.Description>Uncontrolled, in day/month/year order, weekdays only.</Field.Description>
    </Field>
    <Text variant="hint">Type a date and press Enter, or open the calendar with its button or Alt+ArrowDown.</Text>
  </Stack>
}

// Date picker: a typed date in the reader's locale, or one picked from a calendar.
const page: DocPage = {
  Demo,
  piece: pieceById('schedule'),
  usage: `import { DatePicker, Field } from '@tutn/slant'

// In a Field, uncontrolled, submitted with a form as an ISO date ("2026-11-03").
<Field>
  <Field.Label>Due date</Field.Label>
  <DatePicker defaultValue={new Date(2026, 10, 3)} min={new Date()} name="due" />
</Field>

// Controlled: the value is a local-midnight Date, or null when the field is empty.
const [due, setDue] = useState<Date | null>(null)
<DatePicker value={due} onValueChange={setDue} label="Due date" />

// Another locale's order, weekdays only, and the calendar's open state controlled.
<DatePicker locale="en-GB" isDateDisabled={date => date.getDay() % 6 === 0}
  open={open} onOpenChange={setOpen} label="Release day" />`,
  components: ['DatePicker'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (id, placeholder, autoFocus, aria-*, handlers) reach the text input; className and style go on the group. `name` and `form` go on the hidden input that carries the ISO date.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>In the input, Enter commits what was typed, and still submits a form around the field when it is a date; text that isn't one doesn't submit. Alt+ArrowDown opens the calendar.</li>
      <li>Enter or Space on the calendar button opens the calendar, and closes it again.</li>
      <li>In the calendar, the arrows move by day and week (Left and Right follow the reading direction), Page Up and Page Down by month, and Enter or Space picks the day. They stop at <code>min</code> and <code>max</code>, and reach days <code>isDateDisabled</code> rules out without picking them.</li>
      <li>Escape closes the calendar without picking, and only the calendar when it sits in a <a href="/lab/slant/docs/dialog">Dialog</a>. Tab past the last day (Shift+Tab before the month buttons) closes it and moves on as if it sat right after the button.</li>
    </ul>
    <h3>Typed dates</h3>
    <p>The field writes dates in the <code>locale</code>'s numeric order and separators, on the Gregorian calendar: <code>11/03/2026</code> in en-US, <code>03/11/2026</code> in en-GB, <code>03.11.2026</code> in de. It reads them back the same way, with any separators between the three numbers, and also takes an ISO date (<code>2026-11-03</code>); a two-digit year is in the 2000s. What is typed is a draft until blur or Enter commits it. Empty text commits <code>null</code>. Text that isn't a date, or is a date outside <code>min</code> and <code>max</code> or ruled out by <code>isDateDisabled</code>, keeps the value, marks the input invalid until the text changes, and announces <code>messages.invalidDate</code>. The placeholder is today written in the format.</p>
    <h3>The calendar</h3>
    <p>The button opens a <a href="/lab/slant/docs/calendar">Calendar</a> in a panel under the field, lined up with its end edge; it flips above when there is no room below. Focus goes to the chosen day, else today, else the nearest day that can be picked. A pick sets the value, writes it in the input, closes the calendar and returns focus to the button; a press outside or focus leaving closes it too. The panel renders in a portal that carries the root's theme and direction, and inside a Dialog it renders in the dialog, so it works there as anywhere.</p>
    <h3>Accessibility</h3>
    <p>The input is named by a <a href="/lab/slant/docs/field">Field</a>'s label, <code>aria-labelledby</code> or <code>label</code>, and described by the field's description, its error while invalid, and a format hint (<code>messages.dateFormat</code>, "Format: 11/03/2026"). It is a text input with a numeric keypad on phones. The button is named by <code>messages.chooseDate</code> and sets <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code> and, while open, <code>aria-controls</code>. The panel has the dialog role, named by the field's label (or <code>label</code>), else by <code>messages.chooseDate</code>. Read-only and disabled fields disable the button.</p>
    <h3>Forms</h3>
    <p>With a <code>name</code>, a hidden input submits the date as ISO, <code>2026-11-03</code>, or an empty string while there is none; it is disabled with the field. The text input itself has no name. It is drawn as an <a href="/lab/slant/docs/input-group">Input group</a>; for a time of day, see <a href="/lab/slant/docs/time-field">Time field</a>.</p>
  </>,
}

export default page
