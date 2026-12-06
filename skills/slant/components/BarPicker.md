# BarPicker

A row of columns of slanted-pixel lights, each lit from the bottom up to its level, one of them chosen: a radiogroup over a histogram. It works like Segmented: a click or the arrow keys choose (selection follows focus, Left and Right swap under RTL), Home and End jump to the ends, and Tab reaches only the chosen column.

```tsx
import { BarPicker } from '@tutn/slant'
```

- Group: controls. Since 0.8.0, stable.
- Docs: [Bar picker](https://tutn.io/lab/slant/docs/bar-picker)
- Source: [react/src/controls/BarPicker.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/BarPicker.tsx)

## Usage

```tsx
import { BarPicker } from '@tutn/slant'

// Each column's level is its share of the busiest, from 0 to 1.
const days = [
  { value: 'mon', label: 'Mon', level: 9 / 17, 'aria-label': 'Monday, 9 deploys' },
  { value: 'thu', label: 'Thu', level: 1, 'aria-label': 'Thursday, 17 deploys' },
  { value: 'sun', label: 'Sun', level: 1 / 17, 'aria-label': 'Sunday, 1 deploy' },
] as const

// Controlled: pass value and onValueChange, and show the chosen figure beside it.
const [day, setDay] = useState<'mon' | 'thu' | 'sun'>('thu')
<BarPicker options={days} value={day} onValueChange={setDay} label="Deploys by day" />

// Uncontrolled: leave value out; it starts from defaultValue (or the first enabled column).
<BarPicker size="sm" options={hours} defaultValue="11" lights={6} tone="success" label="Builds by hour" />

// In a form: a name adds a hidden input holding the chosen value.
<BarPicker options={days} defaultValue="mon" label="Deploys by day" name="day" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `BarPicker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly BarPickerOption<T>[]` | **required** | The columns, in order from the inline start. `T` is inferred from their values. |
| `value` | `T` | — | The chosen column's value. Pass it to control the picker; leave it out to let the picker keep its own. |
| `defaultValue` | `T` | `the first enabled option` | The value an uncontrolled picker starts with. |
| `onValueChange` | `(value: T) => void` | — | Called with the new value when a click or an arrow key chooses a column. |
| `label` | `string` | **required** | The group's accessible name, e.g. "Deploys by day". |
| `lights` | `number` | `8` | The number of lights in each column. |
| `tone` | `Tone` | `'accent'` | The colour of the chosen column's lights. |
| `size` | `'sm' \| 'md'` | `'md'` | `md` spreads its columns across the row; `sm` is the compact variant with smaller lights that hugs its columns. |
| `disabled` | `boolean` | `false` | Disables every column. A disabled picker is not submitted with its form. |
| `name` | `string` | — | Submits the picker with a form: a hidden input with this name carries the chosen value. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the picker sits outside it. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the radiogroup element. |

## Notes

A bar picker suits a handful of values with one in focus: the days of a week, the hours of a shift. For many values, several series or a precise reading, use a [bar chart](https://tutn.io/lab/slant/docs/bar-chart); for one level on its own, a [meter](https://tutn.io/lab/slant/docs/meter).

### Keyboard

It behaves like [Segmented](https://tutn.io/lab/slant/docs/segmented). Tab reaches only the chosen column (or the first enabled one). The arrow keys move to the next or previous column and choose it, wrapping at the ends, and Home and End jump to the first and last; disabled columns are passed over. Under `<Slant dir="rtl">` the columns run from the right and Left and Right swap.

### Accessibility

The row is a `radiogroup` named by `label`, and each column a `radio`. The lights are drawn only, hidden from assistive technology, so a column's level is not read out: give each option an `aria-label` that carries the figure ("Thursday, 17 deploys"); without one, the radio is named by its visible label. A level is clamped to 0–1 and rounded to the nearest light, and any level above 0 lights at least one, so a quiet column never looks empty.

### Motion

There is no running animation, so nothing to pause off screen. A change of choice or level pours the light up the column in short transitions on the motion tokens; under reduced motion it happens at once.

## Styles

Classes: `sl-bar-picker`, `sl-bar-picker-label`, `sl-bar-picker-light`, `sl-bar-picker-lights`, `sl-bar-picker-option`.

Tokens its styles read: `--sl-bar-picker-gap`, `--sl-bar-picker-light`, `--sl-bar-picker-step`, `--sl-bg`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-surface-2`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
