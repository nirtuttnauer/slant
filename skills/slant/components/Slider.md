# Slider

A range input with its label and value in a head row; the track fills to the value. Given a [low, high] pair it is a range: two thumbs on one track, the fill between them. The ref and every other attribute reach the <input type="range"> (a range's lower thumb); className and style go on the wrapper.

```tsx
import { Slider } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Slider](https://tutn.io/lab/slant/docs/slider)
- Source: [react/src/controls/Slider.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/Slider.tsx)

## Usage

```tsx
import { Slider } from '@tutn/slant'

// Controlled: pass value and onValueChange, which gets a number.
const [speed, setSpeed] = useState(1.4)
<Slider value={speed} onValueChange={setSpeed} min={0.5} max={3} step={0.1}
  label="Agent speed" format={value => `${value.toFixed(1)}×`} />

// Uncontrolled: leave value out; it starts from defaultValue (or min).
// The ref and attributes such as name reach the range input itself.
const ref = useRef<HTMLInputElement>(null)
<Slider ref={ref} name="budget" defaultValue={40} step={5} label="Monthly budget" />

// A range: a [low, high] pair gives two thumbs, and onValueChange gets a pair.
// The thumbs stop minDistance apart; a form gets both under the name.
const [hours, setHours] = useState<readonly [number, number]>([9, 17])
<Slider value={hours} onValueChange={setHours} min={0} max={24} minDistance={1}
  label="Working hours" name="hours" />

// Inset: a tall track with the name and value written inside it.
<Slider variant="inset" defaultValue={60} step={5} label="Review volume"
  format={value => `${value}%`} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Slider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `V` | — | The current value: a number, or a `[low, high]` pair for a range with two thumbs. Pass it to control the slider; leave it out to let the slider keep its own. |
| `defaultValue` | `V` | `min` | The value an uncontrolled slider starts at. A pair makes it a range. |
| `onValueChange` | `(value: V) => void` | — | Called with the new value, in the shape it was given (a number or a pair), while a thumb moves. |
| `min` | `number` | `0` | The lowest value. |
| `max` | `number` | `100` | The highest value. |
| `step` | `number` | `1` | The increment the thumbs and the arrow keys move by. |
| `label` | `string` | **required** | The accessible name. The default variant shows it in the head row (a range names its group with it); the inset variant writes it inside the track. |
| `format` | `(value: number) => string` | — | Formats the readout, and each thumb's default `aria-valuetext`; the raw value otherwise. |
| `id` | `string` | — | The range input's id (a range's lower thumb), so an external label can reach it; generated when omitted. A range's upper thumb takes `<id>-upper`. |
| `disabled` | `boolean` | — | Dims the slider and ignores input. |
| `minDistance` | `number` | `0` | A range's smallest gap between its two thumbs: neither can pass the other, and they stop this far apart. |
| `thumbLabels` | `readonly [string, string]` | `messages.rangeMin(label) and messages.rangeMax(label)` | A range's thumb names, lower then upper. |
| `variant` | `'default' \| 'inset'` | `'default'` | `default` is a thin track under a head row with the name and the value. `inset` is a tall track with the name and the value written inside it, over the fill. A range always draws the default track. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes<HTMLInputElement>` | — | The ref and every other attribute (aria-*, handlers, data-*) reach the <input type="range">, a range’s lower thumb; className and style go on the wrapper. name and form go on both of a range’s thumbs. |

## Notes

Each thumb is a native range input, so the arrow keys move it by `step`, Page Up and Page Down by larger steps, and Home and End to the ends; under `<Slant dir="rtl">` the track and its fill run from the right. With `format`, each input’s `aria-valuetext` is the formatted value as well, so a screen reader hears “$40” rather than “40”. Pass your own `aria-valuetext` to override it.

A range is a group named by `label`, holding two sliders named “*label*, minimum” and “*label*, maximum” (`thumbLabels` renames them; the defaults come from the root’s `messages.rangeMin` and `rangeMax`). Neither thumb passes the other. A form submits both values under one name, low then high, so `FormData.getAll(name)` reads the pair.

The inset variant draws the name and the value inside the track, in `--sl-text` over the empty part and in `--sl-accent-text` over the fill. That text is hidden from assistive technology: the range input carries the same name and value. Inset takes a single thumb; a range always draws the default track.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | moves the selected segment |
| ← / → | nudges the slider when it has focus |

## Accessibility

- The selected segment is the only one in the tab order (roving tabindex).

## Styles

Classes: `sl-slider`, `sl-slider-fill`, `sl-slider-head`, `sl-slider-input`, `sl-slider-inset`, `sl-slider-name`, `sl-slider-range`, `sl-slider-readout`, `sl-slider-text`, `sl-slider-value`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-control-md`, `--sl-disabled-opacity`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-slider-span`, `--sl-slider-to`, `--sl-space-md`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
