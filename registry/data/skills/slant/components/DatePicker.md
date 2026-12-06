# DatePicker

A date field: type a date in the reader's locale, or pick one from a Calendar that the button opens. Typing is a draft until blur or Enter commits it; text that isn't a date that can be chosen keeps the value, marks the field invalid and says why. It is an InputGroup: the ref and other attributes reach the text input, className and style the group, and a `name` submits the date as ISO through a hidden input.

```tsx
import { DatePicker } from '@tutn/slant'
```

- Group: forms. Since 0.12.0, stable.
- Docs: [Date picker](https://tutn.io/lab/slant/docs/date-picker)
- Source: [react/src/forms/DatePicker.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/DatePicker.tsx)

## Usage

```tsx
import { DatePicker, Field } from '@tutn/slant'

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
  open={open} onOpenChange={setOpen} label="Release day" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DatePicker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Date \| null` | — | The date, as a local midnight, or null when there is none. Pass it to control the field; leave it out to let the field keep its own. |
| `defaultValue` | `Date \| null` | `null` | The date an uncontrolled field starts with. |
| `onValueChange` | `(value: Date \| null) => void` | — | Called with the new date (a local midnight), or null, when a pick in the calendar or a typed date commits a change. Typing alone doesn't call it. |
| `locale` | `string` | `the document's lang, else 'en'` | The locale dates are written and read in (its numeric order and separators), and the calendar's month and weekday names. |
| `min` | `Date` | — | The earliest date that can be chosen. Typed dates before it are refused, and the calendar dims the days before it. |
| `max` | `Date` | — | The latest date that can be chosen. Typed dates after it are refused, and the calendar dims the days after it. |
| `isDateDisabled` | `(date: Date) => boolean` | — | Called with a local midnight; dates it returns true for can't be chosen, typed or picked. |
| `weekStartsOn` | `0 \| 1` | `0 where the locale's week starts on Sunday, else 1` | The calendar's first weekday: 1 for Monday, 0 for Sunday. |
| `today` | `Date` | `now` | The day the calendar marks as today, and the example date in the placeholder and the format hint. |
| `open` | `boolean` | — | Whether the calendar is open. Pass it with onOpenChange to control it; leave it out and the field keeps its own state. |
| `defaultOpen` | `boolean` | `false` | Whether the calendar starts open, when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the new state whenever the calendar opens or closes. |
| `label` | `string` | — | The accessible name of the input and the calendar, unless a Field's label or `aria-labelledby` names them. |
| `name` | `string` | — | Submits the date with a form: a hidden input holding an ISO date, `2026-11-03` (empty while there is none). |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the field sits outside it. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height on the control scale: 28, 34 or 40px at regular density. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. |
| `placement` | `Placement` | `'bottom-end'` | Where the calendar opens against the field. Start and end follow the text direction; it flips to the other side when this one lacks room. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes<HTMLInputElement>` | — | The ref and every other attribute (id, placeholder, autoFocus, aria-*, handlers) reach the text input; className and style go on the group. `name` and `form` go on the hidden input that carries the ISO date. |

## Notes

### Keyboard

- In the input, Enter commits what was typed, and still submits a form around the field when it is a date; text that isn't one doesn't submit. Alt+ArrowDown opens the calendar.
- Enter or Space on the calendar button opens the calendar, and closes it again.
- In the calendar, the arrows move by day and week (Left and Right follow the reading direction), Page Up and Page Down by month, and Enter or Space picks the day. They stop at `min` and `max`, and reach days `isDateDisabled` rules out without picking them.
- Escape closes the calendar without picking, and only the calendar when it sits in a [Dialog](https://tutn.io/lab/slant/docs/dialog). Tab past the last day (Shift+Tab before the month buttons) closes it and moves on as if it sat right after the button.

### Typed dates

The field writes dates in the `locale`'s numeric order and separators, on the Gregorian calendar: `11/03/2026` in en-US, `03/11/2026` in en-GB, `03.11.2026` in de. It reads them back the same way, with any separators between the three numbers, and also takes an ISO date (`2026-11-03`); a two-digit year is in the 2000s. What is typed is a draft until blur or Enter commits it. Empty text commits `null`. Text that isn't a date, or is a date outside `min` and `max` or ruled out by `isDateDisabled`, keeps the value, marks the input invalid until the text changes, and announces `messages.invalidDate`. The placeholder is today written in the format.

### The calendar

The button opens a [Calendar](https://tutn.io/lab/slant/docs/calendar) in a panel under the field, lined up with its end edge; it flips above when there is no room below. Focus goes to the chosen day, else today, else the nearest day that can be picked. A pick sets the value, writes it in the input, closes the calendar and returns focus to the button; a press outside or focus leaving closes it too. The panel renders in a portal that carries the root's theme and direction, and inside a Dialog it renders in the dialog, so it works there as anywhere.

### Accessibility

The input is named by a [Field](https://tutn.io/lab/slant/docs/field)'s label, `aria-labelledby` or `label`, and described by the field's description, its error while invalid, and a format hint (`messages.dateFormat`, "Format: 11/03/2026"). It is a text input with a numeric keypad on phones. The button is named by `messages.chooseDate` and sets `aria-haspopup="dialog"`, `aria-expanded` and, while open, `aria-controls`. The panel has the dialog role, named by the field's label (or `label`), else by `messages.chooseDate`. Read-only and disabled fields disable the button.

### Forms

With a `name`, a hidden input submits the date as ISO, `2026-11-03`, or an empty string while there is none; it is disabled with the field. The text input itself has no name. It is drawn as an [Input group](https://tutn.io/lab/slant/docs/input-group); for a time of day, see [Time field](https://tutn.io/lab/slant/docs/time-field).

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves through the date, its calendar button, the time’s segments, the two selects and Schedule |
| Digits | type a date, or the hour and the minute, which move on by themselves |
| Alt + ↓ | opens the calendar from the date input; the arrows move by day and week, Enter picks |
| ↑ / ↓ | steps the focused time segment (minutes by 15), or opens a select and moves through it |
| A / P | sets AM or PM on the time |
| Enter / Space | opens a select, or chooses its highlighted option |
| Escape | closes the calendar or a list without choosing |

## Accessibility

- Each control is named by its Field label: the date input through `for`, the time’s group and the selects through `aria-labelledby`. An error joins `aria-describedby` only while it shows, and its control is `aria-invalid`.
- A status region counts the fields that need attention, then reads the booking back; focus moves to the first problem, or to Change.
- The selects keep focus on their button and point at the highlighted option with `aria-activedescendant`; the calendar takes focus while it is open and hands it back to its button.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Lab recipes

- [Schedule](https://tutn.io/lab/schedule): A “Schedule a review” form: a DatePicker from today on, a segmented TimeField and two Selects, checked when you submit and read back as one sentence. SwiftUI twin: `ScheduleForm`.

## Styles

Classes: `sl-calendar-day`, `sl-date-picker`, `sl-date-picker-button`, `sl-date-picker-input`, `sl-date-picker-popup`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-accent-text`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-input-group-height`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-shadow-md`, `--sl-space-md`, `--sl-space-sm`, `--sl-surface`, `--sl-surface-2`, `--sl-text`, `--sl-z-dropdown`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
