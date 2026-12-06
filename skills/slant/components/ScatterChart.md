# ScatterChart

Points on two numeric axes, for one series or several, drawn on the chart core: slanted-pixel squares in the series' colour (the accent for one), over a grid both ways with nice ticks and the axis titles. The plot is one tab stop that walks every shown point in order of x (then y): Left and Right step, Home and End jump, Up and Down move to the nearest point by x in the next or previous series, and each step is announced. Hovering shows the point nearest the pointer within 16px, without speaking. With two or more series the legend's buttons show and hide them. Physical, like every chart: under dir="rtl" the smallest x stays on the left and Right still moves to the next point.

```tsx
import { ScatterChart } from '@tutn/slant'
```

- Group: charts. Since 0.19.0, stable.
- Docs: [Scatter chart](https://tutn.io/lab/slant/docs/scatter-chart)
- Source: [react/src/charts/ScatterChart.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/charts/ScatterChart.tsx)

## Usage

```tsx
import { ScatterChart } from '@tutn/slant'

// One series: x and y pairs, each with an optional label.
const points = [{ x: 0.42, y: 0.81, label: 'Refund policy' }, { x: 0.55, y: 0.74, label: 'Rate limits' }, /* … */]
<ScatterChart data={points} label="Retrieval quality" xLabel="Recall" yLabel="Precision"
  formatX={v => v.toFixed(2)} formatY={v => v.toFixed(2)} />

// Several series: a legend names them, and its buttons show and hide each one.
<ScatterChart label="Retrieval quality" xLabel="Recall" yLabel="Precision"
  series={[{ id: 'bm25', label: 'BM25', points: bm25 }, { id: 'dense', label: 'Dense', points: dense }]} />

// Fixed domains instead of fitting the data; the table shown under the chart.
<ScatterChart data={points} label="Retrieval quality" xDomain={[0, 1]} yDomain={[0, 1]} table />

// Uncontrolled, the legend starts from defaultHidden and the cursor from
// defaultActive; pass hidden/onHiddenChange and active/onActiveChange to drive them.
<ScatterChart series={series} label="Retrieval quality" hidden={hidden} onHiddenChange={setHidden}
  active={point} onActiveChange={setPoint} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ScatterChart`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `readonly ScatterDatum[]` | — | One series: a point per entry. |
| `series` | `readonly ScatterSeries[]` | — | Several series, each `{ id, label, points }`. Takes over from `data`. |
| `label` | `string` | **required** | The chart's accessible name. |
| `xLabel` | `string` | — | The x-axis title, under the axis, and the x value's name in announcements: "Recall". |
| `yLabel` | `string` | — | The y-axis title, over the value axis, and the y value's name in announcements: "Precision". |
| `formatX` | `(value: number) => string` | `value => String(value)` | Formats an x value on the axis, in the tooltip, the table and announcements. Without it, values read as plain digits and the axis ticks as short numbers (1.2K). |
| `formatY` | `(value: number) => string` | `value => String(value)` | Formats a y value the same way. |
| `xDomain` | `readonly [number, number]` | — | A fixed x domain, `[min, max]`. By default it fits the data, rounded out to nice ticks. Points outside a fixed domain aren't drawn or walked; the table keeps them. |
| `yDomain` | `readonly [number, number]` | — | A fixed y domain, `[min, max]`. |
| `height` | `number` | `220` | The height of the plot in pixels; the axis labels and titles add their own rows. The width follows the container. |
| `hidden` | `readonly string[]` | — | The ids of the series left out, for a controlled legend. |
| `defaultHidden` | `readonly string[]` | `[]` | The ids of the series left out at first, when uncontrolled. |
| `onHiddenChange` | `(hidden: string[]) => void` | — | Called with the new list of hidden ids, in series order, when a legend button is pressed. |
| `table` | `boolean` | `false` | Shows the data table under the chart. It is always there for screen readers. |
| `active` | `number` | — | The point the keyboard cursor sits on, as its index in the walk (every shown point, by x), for a controlled chart. |
| `defaultActive` | `number` | `0` | The point the keyboard cursor starts on. |
| `onActiveChange` | `(index: number) => void` | — | Called with the walk index when the keyboard moves the cursor. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root. The HTML `hidden` attribute is not among them: `hidden` is the legend's list of hidden series. |
| `ScatterDatum` | `{ x: number; y: number; label?: string }` | — | One point. `label` names it in the tooltip, the table and announcements. |
| `ScatterSeries` | `{ id: string; label: string; points: ScatterDatum[]; color?: 1 \| 2 \| 3 \| 4 \| 5 }` | — | One series. Its colour is the slot of its place in `series` unless `color` says. |

## Notes

Both axes fit the data, rounded out to nice ticks, with no forced zero; `xDomain` and `yDomain` fix them instead, with the nice ticks inside. A point outside a fixed domain isn't drawn or walked. `formatX` and `formatY` write the ticks as well as the values; without them the ticks are short numbers (1.2K) and the values plain digits.

Each point is a slanted pixel in its series' colour, or the accent for one series, ringed in the surface so overlapping points stay apart. A hidden series leaves the drawing, the scales, the walk and the summary, so the shown points spread out to fill the plot. The walk's order is every shown point by x, so `active` is an index into that order, and it changes when a series is shown or hidden.

The axis titles are drawn level, in rows of their own: `xLabel` centred under the tick labels, `yLabel` over the value ticks at the top-left, so neither crowds a tick label however narrow the chart. The drawing is physical: under `dir="rtl"` the smallest x stays on the left and Right still moves to the next point; the legend and the table follow the page's direction.

## Styles

Classes: `sl-chart`, `sl-chart-frame`, `sl-chart-table`, `sl-chart-table-caption`, `sl-chart-table-cell`, `sl-chart-table-head`, `sl-scatter-empty`, `sl-scatter-point`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-chart-mark`, `--sl-chart-surface`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
