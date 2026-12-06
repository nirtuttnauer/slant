# Meter

A read-only level: a 4px bar or a row of slanted pixels lit up to the value, with optional threshold marks that switch the fill's tone once reached.

```tsx
import { Meter } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Meter](https://tutn.io/lab/slant/docs/meter)
- Source: [react/src/data/Meter.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/Meter.tsx)

## Usage

```tsx
import { Meter } from '@tutn/slant'

<Meter value={72} label="Upload" />
<Meter value={18} label="Storage" variant="pixels" />
<Meter value={92} max={100} label="Quota" tone="warning" segments={25} />

// Out-of-range values clamp: this one reads and draws as full.
<Meter value={130} max={100} label="Seats" tone="danger" />

// Thresholds: a mark at each, and once the value reaches one, the fill takes
// the tone of the highest reached (warning unless it says otherwise).
<Meter value={used} label="Storage" thresholds={[
  { value: 80, label: 'Nearly full' },
  { value: 95, label: 'Full', tone: 'danger' },
]} />

// Estimated: drawn hatched, and read as "$365 of $500, estimated".
<Meter value={365} max={500} label="Spend forecast" estimated valueText="$365 of $500" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Meter`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | **required** | The measured value. Outside 0 to `max` it is clamped, for the fill and for `aria-valuenow`. |
| `max` | `number` | `100` | The full scale. |
| `label` | `string` | **required** | The accessible name, e.g. "Storage". |
| `variant` | `'bar' \| 'pixels'` | `'bar'` | `bar` is a thin continuous track; `pixels` lights a row of slanted segments. |
| `segments` | `number` | `20` | Number of pixels in the `pixels` variant. |
| `tone` | `Tone` | `'accent'` | The fill's colour, until the value reaches a threshold. |
| `thresholds` | `readonly MeterThreshold[]` | — | Marks across the track, each at its value. Once the value reaches one, the fill takes the tone of the highest reached. They are read in the meter's description. |
| `estimated` | `boolean` | `false` | Draws the fill hatched, for a value that is a forecast or a guess, and reads it as estimated ("62%, estimated"). |
| `valueText` | `string` | — | The value as read (`aria-valuetext`), e.g. "62 of 100 GB". By default none, so the number is read; with `estimated`, the percent. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `MeterThreshold` | `{ value: number; label?: string; tone?: Tone }` | — | One entry of thresholds: where it sits (0 to max), its name in the description, and the fill’s tone once reached (default warning). |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root, the element with role="meter". Your aria-describedby is kept, ahead of the thresholds’ description. |

## Notes

A meter is read-only: it shows the `value` you pass and holds no state. The tone colours the bar and the lit pixels.

### Thresholds

Each threshold draws a hairline across the bar at its share of `max`, standing a little past the track on both sides; in the pixels variant, the cell that starts at a threshold has its leading edge marked (one at the very end marks the last cell’s far side). Once `value` reaches a threshold, the fill takes that threshold’s tone, and the root’s `data-tone` follows: with several reached, the highest wins. Below them all, the fill keeps `tone`.

### Estimated

`estimated` draws the fill, or each lit pixel, as a repeating diagonal stripe of the tone over its soft tint instead of a flat fill, for a forecast or a guess, and reads the value as estimated. Under `dir="rtl"` the track fills from the right and the thresholds mirror with it.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the adjust buttons |
| Enter / Space | changes the value |

## Accessibility

- Changes announce through a live region; the fill colour shifts near the limit but the number is always shown.

## Lab recipes

- [Meters](https://tutn.io/lab/meters): Usage meters for quotas, with buttons that move the values. SwiftUI twin: `UsageMeters`.

## Styles

Classes: `sl-meter`, `sl-meter-cell`, `sl-meter-fill`, `sl-meter-threshold`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-line-strong`, `--sl-meter-at`, `--sl-slant`, `--sl-surface-2`, `--sl-tone`, `--sl-tone-soft`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
