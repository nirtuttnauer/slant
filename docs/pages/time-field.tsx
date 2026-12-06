import { useState } from 'react'
import { Field, Stack, Text, TimeField } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [start, setStart] = useState<string | null>('14:30')
  return <Stack gap={16} style={{ maxWidth: 320 }}>
    <Field>
      <Field.Label>Start</Field.Label>
      <TimeField value={start} onValueChange={setStart} name="start" />
      <Field.Description>The clock follows the page's language. Type, or step with the arrow keys.</Field.Description>
    </Field>
    <Text variant="hint" role="status">{start ? `Value: "${start}"` : 'Value: null, until every segment is filled'}</Text>
    <Field>
      <Field.Label>Reminder</Field.Label>
      <TimeField locale="en-GB" defaultValue="09:00" minuteStep={15} size="sm" />
      <Field.Description>24-hour (en-GB), uncontrolled; the arrows step the minutes by 15.</Field.Description>
    </Field>
  </Stack>
}

// Time field: hours and minutes as spinbutton segments, 12- or 24-hour by locale.
const page: DocPage = {
  Demo,
  usage: `import { Field, TimeField } from '@tutn/slant'

// Uncontrolled, in a Field: the label names the group, and a name submits "HH:mm".
<Field>
  <Field.Label>Start</Field.Label>
  <TimeField defaultValue="14:30" name="start" />
</Field>

// Controlled: the value is a 24-hour "HH:mm" string, or null until the hour,
// the minute and (on a 12-hour clock) the day period are all filled.
const [start, setStart] = useState<string | null>(null)
<TimeField value={start} onValueChange={setStart} label="Start" />

// The clock and the segments' order come from the locale; hourCycle overrides the clock.
<TimeField locale="en-GB" minuteStep={15} label="Reminder" />
<TimeField locale="en-US" hourCycle={24} label="Departure" />

// Limits: a time outside them is still reported, and marks the field invalid.
const late = start !== null && (start < '09:00' || start > '17:00')
<Field invalid={late}>
  <Field.Label>Delivery</Field.Label>
  <TimeField value={start} onValueChange={setStart} min="09:00" max="17:00" />
  <Field.Error>Pick a time between 9 AM and 5 PM.</Field.Error>
</Field>`,
  components: ['TimeField'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the root: the role="group" element drawn as the field.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>Each segment is a tab stop, so Tab and Shift+Tab move through them; Left and Right move between them too, in the order they sit on screen, and stop at the ends. Digits type into the focused segment and move on once no further digit could fit: on a 12-hour clock "1" waits for a second digit (10 to 12) and "3" moves on at once, on a 24-hour clock "2" waits and "3" moves on, and a minute takes two digits, or one from 6 up. A pair too big for the segment starts again from the last digit, and on a 12-hour clock 0 reads as 12. Up and Down step the segment and wrap (minutes by <code>minuteStep</code>, snapping to its multiples); in a blank segment the first step takes the current time's. Home and End set the lowest and highest. On the day period, the first letter of either name (A or P in English) sets it and Up or Down switches it. Backspace and Delete clear the segment, and Backspace in a blank segment steps back to the one before. A press on the field around the segments focuses the nearest one.</p>
    <h3>Accessibility</h3>
    <p>The field is a <code>role="group"</code> named by a <a href="/lab/slant/docs/field">Field</a>'s label through aria-labelledby, else by <code>label</code> (<code>messages.time</code> by default), and described by the field's description and error. Each segment is a spinbutton named from <code>messages.hour</code>, <code>messages.minute</code> and <code>messages.dayPeriod</code>, with its range, its number as <code>aria-valuenow</code>, and <code>aria-valuetext</code> as shown ("02", "PM"), or <code>messages.blank</code> while it is empty. Invalid, required, read-only and disabled reach every segment as ARIA. The separators are hidden from assistive technology.</p>
    <h3>Locale and direction</h3>
    <p>The segments' order, their separators and the day-period names come from <code>Intl.DateTimeFormat</code> in <code>locale</code> (the document's <code>lang</code> by default): en-US reads "02:30 PM", en-GB "14:30", and ko-KR puts the day period first. The digits are always Latin. Under <code>&lt;Slant dir="rtl"&gt;</code> the field sits at the inline start, but the time keeps its own left-to-right order, and Left and Right still follow the screen.</p>
    <h3>Value and forms</h3>
    <p>The value changes only when every segment is filled, as a 24-hour <code>"HH:mm"</code> string; clearing any segment reports null, and the other segments keep what was typed. A controlled value updates the segments, and null clears them. With <code>min</code> and <code>max</code>, a time outside them is still reported but marks the field invalid (<code>data-invalid</code>, aria-invalid on the segments); a <code>max</code> before the <code>min</code> is a range across midnight. With a <code>name</code>, a hidden input carries the time, or <code>''</code> while it is incomplete; a disabled field submits nothing. Read-only, the segments stay focusable and readable but no key changes them.</p>
  </>,
}

export default page
