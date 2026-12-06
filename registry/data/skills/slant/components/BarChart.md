# BarChart

Bars that grow in, for one series or several, grouped or stacked, upright or lying down, drawn on the chart core. The plot is one tab stop: Left and Right walk the categories (Up and Down when horizontal), the other pair the series within one, Home and End jump to the ends, and each step is announced. Hovering a category shows its tooltip. The plot is physical, not logical: SVG never mirrors, so under dir="rtl" the first bar still sits on the left (a horizontal chart's names stay at the left and its bars grow rightward), the arrow keys follow the drawing, and the axis labels keep their left-to-right order.

```tsx
import { BarChart } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Bar chart](https://tutn.io/lab/slant/docs/bar-chart)
- Source: [react/src/data/BarChart.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/BarChart.tsx)

## Usage

```tsx
import { BarChart } from '@tutn/slant'

// One series: a bar per entry.
const data = [{ label: '00:00', value: 64 }, { label: '02:00', value: 38 }, /* … */]
<BarChart data={data} label="Agent sessions by hour" unit="sessions"
  ticks={['00:00', '06:00', '12:00', '18:00', '23:00']} defaultActive={7} />

// Several series: grouped side by side, or stacked, with a value axis.
const series = [
  { id: 'passed', label: 'Passed', values: [42, 51, 38, 47, 33] },
  { id: 'failed', label: 'Failed', values: [3, 5, 2, 4, 6] },
]
<BarChart categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} series={series}
  variant="stacked" label="Test runs by day" unit="runs" yAxis />

// Horizontal: a 28px row per category, its name at the start, the value axis
// along the bottom, and each value at its bar's end. Up and Down walk the rows.
<BarChart data={models} orientation="horizontal" label="Accuracy by setup" yAxis valueLabels />

// Whiskers: an interval per value, from low to high ("0.82, 0.78 to 0.86").
<BarChart label="Accuracy by model" format={value => value.toFixed(2)} data={[
  { label: 'Model A', value: 0.82, low: 0.78, high: 0.86 },
  { label: 'Model B', value: 0.74, low: 0.69, high: 0.8 },
]} />
// With several series, the intervals ride on each series.
<BarChart categories={days} series={[{ id: 'p50', label: 'p50', values: p50, intervals: [[104, 151], null, …] }, …]} />

// Negative values grow the other way from a stronger zero line.
<BarChart data={[{ label: 'Mon', value: 12 }, { label: 'Tue', value: -8 }]} label="Change in runs" yAxis />

// Values formatted for the tooltip, the table and announcements; the data table shown.
<BarChart data={data} label="Revenue by month" format={value => `$${value}k`} table />

// Uncontrolled, the cursor starts at defaultActive; pass active and
// onActiveChange to drive it from outside.
<BarChart data={data} label="Agent sessions by hour" active={hour} onActiveChange={setHour} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `BarChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `BarChartDatum[]` | — | One series: a bar per entry, in order from the left (from the top when horizontal). |
| `categories` | `string[]` | — | Several series: the category names along the bottom (down the start when horizontal), one per group or stack. |
| `series` | `ChartSeries[]` | — | Several series, each `{ id, label, values }` with one value per category, and optionally `intervals` for whiskers. Takes over from `data`. |
| `variant` | `'grouped' \| 'stacked'` | `'grouped'` | With several series: bars side by side in each category, or stacked into one. A stack piles positive values only; a negative one adds nothing. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | `vertical` bars rise from the bottom; `horizontal` bars grow rightward from the value axis's zero, one row per category with its name at the start, and Up and Down walk the categories. |
| `label` | `string` | **required** | The chart's accessible name. |
| `unit` | `string` | — | Read after each value, e.g. "sessions". |
| `height` | `number` | `110` | The height of the bars' area in pixels; the axis labels add their own row. The width follows the container. Horizontal, it defaults to 28px per category instead. |
| `format` | `(value: number) => string` | `value => String(value)` | Formats each value in the tooltip, the table and announcements. |
| `ticks` | `string[]` | — | Labels spread evenly along the category axis, first to last, in place of the category names (down the rows when horizontal). Pass `[]` for none. |
| `yAxis` | `boolean` | `false` | Draws the value axis: round ticks with hairline gridlines, at the left (vertical) or along the bottom (horizontal). |
| `valueLabels` | `boolean` | `false` | Writes each bar's formatted value at its end (horizontal) or above it (vertical), where it fits. Stacked, each stack's total. |
| `table` | `boolean` | `false` | Shows the data table under the chart. It is always there for screen readers. |
| `active` | `number` | — | The category the keyboard cursor sits on, for a controlled chart. |
| `defaultActive` | `number` | `0` | The category the keyboard cursor starts on. |
| `onActiveChange` | `(index: number) => void` | — | Called with the category index when the keyboard moves the cursor. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ChartSeries` | `{ id: string; label: string; values: (number \| null)[]; color?: 1 \| 2 \| 3 \| 4 \| 5; intervals?: ([low, high] \| null)[] }` | — | One entry of series. intervals draws a whisker per value; null draws none. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root, which carries data-orientation="horizontal" when lying down. |

## Notes

### Horizontal

`orientation="horizontal"` lays the categories down the plot, one row each (28px a row unless `height` says otherwise), with each name at the start of its row, cut with an ellipsis past about 40% of the width. Bars grow rightward from the value axis’s zero, and `yAxis` draws that axis’s ticks along the bottom with vertical gridlines. Since the rows run down, Up and Down walk them and Left and Right walk the series in a row.

### Negative values, whiskers and value labels

The value axis always holds zero, so a negative value grows from it the other way (down, or toward the start when horizontal), rounded at its data end, and a stronger zero line runs under the bars. Stacks pile positive values only: a negative one adds nothing to its stack.

A datum’s `low` and `high` (or a series’ `intervals`) draw a whisker: a hairline from low to high with end caps across the bar’s centre, in the text colour softened so it shows on every bar colour. The scale reaches the interval ends too. Stacked bars draw no whiskers, though the tooltip, table and announcements still read them.

`valueLabels` writes each bar’s formatted value past its end, clear of its whisker: above an upright bar (under a negative one), after a horizontal one. A label that would cross a neighbour, the names or the edge is left out. Stacked, each stack shows its total.

### Direction

The drawing is physical: SVG never mirrors, so under `dir="rtl"` the first bar stays on the left, a horizontal chart’s names stay at the left with its bars growing rightward, the arrow keys follow the drawing, and the axis labels keep their order.

Before 0.10 each bar was its own tab stop in a list; now the chart is one stop and the walk is announced, like every chart on the core.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → | moves to the previous or next hour |
| Home / End | jumps to the first or last hour |

## Accessibility

- The plot is described by a summary of the highest and lowest hours; the full data is a table screen readers can browse.

## Lab recipes

- [Sessions by hour](https://tutn.io/lab/sessions-by-hour): A bar chart you can walk with the keyboard, announcing each hour as you go. SwiftUI twin: `SessionsBarChart`.

## Styles

Classes: `sl-chart`, `sl-chart-bar`, `sl-chart-frame`, `sl-chart-gridline`, `sl-chart-group`, `sl-chart-hit`, `sl-chart-row-label`, `sl-chart-table`, `sl-chart-table-caption`, `sl-chart-table-cell`, `sl-chart-table-head`, `sl-chart-tick`, `sl-chart-value-label`, `sl-chart-value-tick`, `sl-chart-whisker`, `sl-chart-zero`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-chart-mark`, `--sl-duration-fast`, `--sl-duration-slow`, `--sl-duration-slower`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
