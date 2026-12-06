# PieChart

A donut chart on the chart core. The plot is one tab stop: Left and Right walk the slices clockwise from 12 o'clock, Home and End jump to the first and the last, and each step is announced. The shown slice (hovered, or the cursor while the plot has focus) lifts and the others fade, and the centre reads its value, name and share in place of the total. The drawing is physical, not logical: SVG never mirrors, so under dir="rtl" the slices still run clockwise from the top and the arrow keys follow them. The legend beside it is HTML and follows the reading direction.

```tsx
import { PieChart } from '@tutn/slant'
```

- Group: charts. Since 0.10.0, stable.
- Docs: [Pie chart](https://tutn.io/lab/slant/docs/pie-chart)
- Source: [react/src/charts/PieChart.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/charts/PieChart.tsx)

## Usage

```tsx
import { PieChart } from '@tutn/slant'

const data = [{ label: 'Opus', value: 4820 }, { label: 'Sonnet', value: 3150 }, /* … */]

<PieChart data={data} label="Tokens by model, this week" unit="K tokens"
  format={value => value.toLocaleString('en')} />

// A bigger ring, with your own centre while no slice is shown.
<PieChart data={data} label="Tokens by model" size={200} thickness={32}
  center={<Text variant="mono">4 models</Text>} />

// The cursor keeps its own state; pass active and onActiveChange to control it.
<PieChart data={data} label="Tokens by model" active={slice} onActiveChange={setSlice} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `PieChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `PieChartDatum[]` | **required** | The slices, clockwise from 12 o'clock. Past five entries, the first four keep their slices and the rest fold into one "Other". |
| `label` | `string` | **required** | The chart's accessible name. |
| `unit` | `string` | — | Read after each value, e.g. "tokens", and shown under the total in the centre. |
| `format` | `(value: number) => string` | `value => String(value)` | Formats each value and the total, in the centre, the table and announcements. |
| `size` | `number` | `160` | The donut's diameter in pixels, including the 3px a shown slice lifts by. |
| `thickness` | `number` | `24` | The ring's width in pixels. It leaves a hole of at least 16px. |
| `center` | `ReactNode` | — | Shown in the hole while no slice is shown, in place of the total. Visual only: screen readers read the summary instead. |
| `table` | `boolean` | `false` | Shows the data table under the chart. It is always there for screen readers. |
| `active` | `number` | — | The slice the keyboard cursor sits on, for a controlled chart. With more than five entries, "Other" is index 4. |
| `defaultActive` | `number` | `0` | The slice the keyboard cursor starts on. |
| `onActiveChange` | `(index: number) => void` | — | Called with the slice index when the keyboard moves the cursor. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root. |

## Notes

The slices run clockwise from 12 o'clock in data order, separated by a 2px gap, and take the chart colours 1 to 5 in turn (or the slot an entry names with `color`). Colour never repeats: past five entries the first four keep their slices and the rest fold into one "Other", drawn in the muted colour. Sort the data first if the largest should lead. With two or more slices a legend names each one with its share, so identity never rests on colour alone.

The centre shows the total and the unit. While a slice is shown, by hovering it, its legend entry, or with the keyboard, that slice lifts, the rest fade, and the centre reads its value, name and share instead. `center` replaces the total with your own content. The centre is visual only.

The chart is one tab stop, named by `label` and described by a summary: the total, then each slice's name, value and share. Left and Right step through the slices without wrapping, Home and End jump to the first and the last, and each step is announced, for example "Sonnet, 3,150 K tokens, 32%". Escape hides the readout until the next step. A data table, with every entry including those folded into "Other", is always there for screen readers; `table` shows it.

The drawing is physical: SVG never mirrors, so under `dir="rtl"` the slices still run clockwise from the top and Right still steps clockwise. The legend beside the donut follows the reading direction.

## Styles

Classes: `sl-chart`, `sl-chart-frame`, `sl-chart-hit`, `sl-chart-key`, `sl-pie`, `sl-pie-body`, `sl-pie-center`, `sl-pie-center-label`, `sl-pie-center-share`, `sl-pie-center-value`, `sl-pie-frame`, `sl-pie-legend`, `sl-pie-legend-item`, `sl-pie-legend-label`, `sl-pie-legend-share`, `sl-pie-plot`, `sl-pie-slice`, `sl-pie-sweep`, `sl-pie-track`.

Tokens its styles read: `--sl-accent`, `--sl-chart-key`, `--sl-chart-mark`, `--sl-duration-fast`, `--sl-duration-slower`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xl`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-pie-hole`, `--sl-pie-lift`, `--sl-radius-full`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
