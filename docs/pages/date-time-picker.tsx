import { useState } from 'react'
import { DateTimePicker, Field, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const long = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function Demo() {
  const [now] = useState(() => new Date())
  const [publishAt, setPublishAt] = useState<Date | null>(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 9, 0))
  return <Stack gap={16} style={{ maxWidth: 380 }}>
    <Field>
      <Field.Label>Publish on</Field.Label>
      <DateTimePicker value={publishAt} onValueChange={setPublishAt} min={now} locale="en-US" name="publishAt" />
      <Field.Description>Controlled, from now on.</Field.Description>
    </Field>
    <Text variant="hint" role="status">{publishAt ? `Publishes ${long.format(publishAt)}.` : 'Value: null, until the date and the time are both set.'}</Text>
    <Field>
      <Field.Label>Reminder</Field.Label>
      <DateTimePicker locale="en-GB" minuteStep={15} size="sm" timeZone={false} />
      <Field.Description>Uncontrolled, on a 24-hour clock (en-GB), without the time-zone line.</Field.Description>
    </Field>
  </Stack>
}

// Date and time picker: a DatePicker and a TimeField in one field, with limits and the time zone shown.
const page: DocPage = {
  Demo,
  usage: `import { DateTimePicker, Field } from '@tutn/slant'

// In a Field, uncontrolled: the label names the group, and a name submits
// "2026-11-03T09:00" (the datetime-local format).
<Field>
  <Field.Label>Publish on</Field.Label>
  <DateTimePicker defaultValue={new Date(2026, 10, 3, 9, 0)} min={new Date()} name="publishAt" />
</Field>

// Controlled: the value is a local Date to the minute, or null until the
// date and the time are both set.
const [publishAt, setPublishAt] = useState<Date | null>(null)
<DateTimePicker value={publishAt} onValueChange={setPublishAt} label="Publish on" />

// Limits: the calendar stops at the days of min and max, and on those days
// the time is checked too. A moment outside them is still reported, marks the
// field invalid and says so under it.
<DateTimePicker min={opensAt} max={closesAt} minuteStep={15} label="Interview" />

// The line under the field: the reader's zone by default, your own text, or none.
<DateTimePicker timeZone="Times are in UTC." label="Maintenance window" />
<DateTimePicker timeZone={false} label="Reminder" />`,
  components: ['DateTimePicker'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the root: the role="group" element around both parts and the lines under them.' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'Moves through the date input, the calendar button and each of the time’s segments, in that order.' },
    { keys: 'Enter (date)', does: 'Commits the typed date, and still submits a form around the field when it is one.' },
    { keys: 'Alt+ArrowDown (date)', does: 'Opens the calendar on the chosen day, else today.' },
    { keys: 'Arrows, Page Up / Page Down (calendar)', does: 'Move by day, week and month.' },
    { keys: 'Enter / Space (calendar)', does: 'Picks the focused day, closes the calendar and returns focus to its button.' },
    { keys: 'Escape (calendar)', does: 'Closes the calendar without picking.' },
    { keys: '0–9 (time)', does: 'Types into the focused segment, moving on once no further digit could fit.' },
    { keys: 'ArrowUp / ArrowDown (time)', does: 'Steps the segment (minutes by minuteStep) and wraps.' },
    { keys: 'Home / End (time)', does: 'Sets the segment to its lowest or highest.' },
    { keys: 'ArrowLeft / ArrowRight (time)', does: 'Moves between the segments in the order they sit on screen.' },
    { keys: 'A / P (day period)', does: 'Sets the morning or the afternoon on a 12-hour clock.' },
    { keys: 'Backspace / Delete (time)', does: 'Clears the segment; the value becomes null while the date stays.' },
  ],
  a11y: [
    'The root is a `role="group"` named by a Field’s label through `aria-labelledby`, else by `label`, and described by the field’s description and error, the time-zone line and, while the moment is outside the range, the range error.',
    'The date input is named `dateLabel` (`messages.date`, "Date") and the time’s group `timeLabel` (`messages.time`, "Time"), so a reader hears "Publish on, group, Date".',
    'Invalid, required, read-only and disabled reach both parts, which carry them as their own pages describe; a moment outside `min` and `max` marks both invalid.',
    'When a change takes the moment outside the range, `messages.dateTimeOutOfRange` is announced politely once, and stays as the error line under the field.',
  ],
  notes: <>
    <h3>Value</h3>
    <p>The field is made of a <a href="/lab/slant/docs/date-picker">Date picker</a> and a <a href="/lab/slant/docs/time-field">Time field</a>. The value is a local <code>Date</code> to the minute (seconds zero): <code>onValueChange</code> is called with it once the date and the time are both set, and with null when either is cleared. Each part keeps what was entered while the other is missing, so a parent that re-renders with null leaves a half-filled field as it was. A controlled value sets both parts, and null clears both when it replaces a whole value. A time the day doesn't have (inside a daylight-saving gap) becomes the one the browser gives for it, and the time part shows that.</p>
    <h3>Limits</h3>
    <p><code>min</code> and <code>max</code> are moments. The calendar stops at their days and dims the days beyond, and a typed date past them is refused, as in the Date picker. On the day of <code>min</code> the time is checked against its hours and minutes (to the minute, so <code>min=&#123;new Date()&#125;</code> allows the current one), and likewise on the day of <code>max</code>. A moment outside the range is still reported, but marks the field invalid and shows <code>messages.dateTimeOutOfRange</code> under it. <code>isDateDisabled</code> rules out days, as in the Date picker.</p>
    <h3>Time zone</h3>
    <p>The value is in the reader’s own time zone, so by default the line under the field names it: <code>messages.timeZone</code> with the browser’s IANA zone, "Time zone: Europe/London". It is read after mount, so a server render can’t disagree with the browser, and the line keeps its height until then. Pass <code>timeZone</code> to write your own line, or <code>false</code> to hide it.</p>
    <h3>Forms</h3>
    <p>With a <code>name</code>, a hidden input submits the moment in the <code>datetime-local</code> format, <code>2026-11-03T09:00</code>, or an empty string while the date or the time is missing; a disabled field submits nothing. The parts themselves have no names. Enter in the date input commits the date before a form around the field submits, so the form carries the new moment.</p>
    <h3>Layout</h3>
    <p>The parts sit side by side and wrap under each other when the group is narrow; both take <code>size</code>. Under <code>&lt;Slant dir="rtl"&gt;</code> the date sits at the inline start, on the right, and the time keeps its own left-to-right order.</p>
  </>,
  related: ['date-picker', 'time-field', 'calendar', 'field'],
}

export default page
