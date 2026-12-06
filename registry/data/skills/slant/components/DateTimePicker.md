# DateTimePicker

A date and a time of day in one field: a DatePicker and a TimeField side by side, wrapping under each other when narrow. The value is reported once both are set, and is null while either is missing; each part keeps what was entered until the other is filled. The calendar stops at the days of `min` and `max`, and on those days the time is checked against their hours and minutes. Under the field, the reader's time zone. The ref, className, style and other attributes reach the root, a role="group".

```tsx
import { DateTimePicker } from '@tutn/slant'
```

- Group: forms. Since 0.17.0, stable.
- Docs: [Date and time picker](https://tutn.io/lab/slant/docs/date-time-picker)
- Source: [react/src/forms/DateTimePicker.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/DateTimePicker.tsx)

## Usage

```tsx
import { DateTimePicker, Field } from '@tutn/slant'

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
<DateTimePicker timeZone={false} label="Reminder" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DateTimePicker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Date \| null` | — | The date and time, as a local Date with hours and minutes (seconds zero), or null while either part is missing. Pass it to control the field; leave it out to let the field keep its own. |
| `defaultValue` | `Date \| null` | `null` | The date and time an uncontrolled field starts with. |
| `onValueChange` | `(value: Date \| null) => void` | — | Called with the combined Date once the date and the time are both set, and with null when either is cleared. A time outside `min` and `max` is still reported. |
| `min` | `Date` | — | The earliest moment that can be chosen. The calendar stops at its day, and on that day the time is checked against its hours and minutes. |
| `max` | `Date` | — | The latest moment that can be chosen. The calendar stops at its day, and on that day the time is checked against its hours and minutes. |
| `isDateDisabled` | `(date: Date) => boolean` | — | Called with a local midnight; dates it returns true for can't be chosen, typed or picked. |
| `locale` | `string` | `the document's lang, else 'en'` | The locale both parts read and write in: the date's numeric order, the calendar's names, the time's segments and clock. |
| `hourCycle` | `12 \| 24` | `the locale's` | A 12-hour clock (hours 1 to 12 and a day period) or a 24-hour one. |
| `minuteStep` | `number` | — | How many minutes the time's arrow keys step by. |
| `weekStartsOn` | `0 \| 1` | `0 where the locale's week starts on Sunday, else 1` | The calendar's first weekday: 1 for Monday, 0 for Sunday. |
| `today` | `Date` | `now` | The day the calendar marks as today, and the example date in the date's placeholder and format hint. |
| `timeZone` | `ReactNode \| false` | `messages.timeZone(the reader's IANA zone), read after mount: "Time zone: Europe/London"` | The line under the field. `false` hides it. |
| `dateLabel` | `string` | `messages.date` | The date input's accessible name (and its calendar's). |
| `timeLabel` | `string` | `messages.time` | The time's accessible name. |
| `label` | `string` | — | The group's accessible name, unless a Field's label or `aria-labelledby` names it. |
| `name` | `string` | — | Submits the moment with a form: a hidden input holding `2026-11-03T09:00` (the `datetime-local` format), or `''` while the date or the time is missing. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the field sits outside it. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height of both parts on the control scale: 28, 34 or 40px at regular density. |
| `invalid` | `boolean` | — | Marks both parts invalid. Inside a Field, the field's `invalid` does this; a moment outside `min` and `max` does too. |
| `disabled` | `boolean` | — | Disables both parts. A disabled field submits nothing. |
| `readOnly` | `boolean` | — | Keeps both parts focusable and readable, but neither changes. |
| `required` | `boolean` | — | Marks both parts required. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the root: the role="group" element around both parts and the lines under them. |

## Notes

### Value

The field is made of a [Date picker](https://tutn.io/lab/slant/docs/date-picker) and a [Time field](https://tutn.io/lab/slant/docs/time-field). The value is a local `Date` to the minute (seconds zero): `onValueChange` is called with it once the date and the time are both set, and with null when either is cleared. Each part keeps what was entered while the other is missing, so a parent that re-renders with null leaves a half-filled field as it was. A controlled value sets both parts, and null clears both when it replaces a whole value. A time the day doesn't have (inside a daylight-saving gap) becomes the one the browser gives for it, and the time part shows that.

### Limits

`min` and `max` are moments. The calendar stops at their days and dims the days beyond, and a typed date past them is refused, as in the Date picker. On the day of `min` the time is checked against its hours and minutes (to the minute, so `min={new Date()}` allows the current one), and likewise on the day of `max`. A moment outside the range is still reported, but marks the field invalid and shows `messages.dateTimeOutOfRange` under it. `isDateDisabled` rules out days, as in the Date picker.

### Time zone

The value is in the reader’s own time zone, so by default the line under the field names it: `messages.timeZone` with the browser’s IANA zone, "Time zone: Europe/London". It is read after mount, so a server render can’t disagree with the browser, and the line keeps its height until then. Pass `timeZone` to write your own line, or `false` to hide it.

### Forms

With a `name`, a hidden input submits the moment in the `datetime-local` format, `2026-11-03T09:00`, or an empty string while the date or the time is missing; a disabled field submits nothing. The parts themselves have no names. Enter in the date input commits the date before a form around the field submits, so the form carries the new moment.

### Layout

The parts sit side by side and wrap under each other when the group is narrow; both take `size`. Under `<Slant dir="rtl">` the date sits at the inline start, on the right, and the time keeps its own left-to-right order.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-date-time-picker`, `sl-date-time-picker-controls`, `sl-date-time-picker-date`, `sl-date-time-picker-error`, `sl-date-time-picker-error-mark`, `sl-date-time-picker-time`, `sl-date-time-picker-zone`.

Tokens its styles read: `--sl-danger`, `--sl-font-size-sm`, `--sl-muted`, `--sl-slant`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
