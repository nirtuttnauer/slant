# SpanTimeline

Nested spans as offset bars on a time axis: a trace's waterfall, or a read-only Gantt view, on the chart core. The plot is one tab stop: Up and Down move between the rows shown, Right and Left open and fold a span (or step to its first child and its parent), Home and End jump to the ends, Enter selects, and + and - zoom around the cursor's span; each step is announced. Dragging across the bars zooms into that range. The drawing is physical, like every chart: under dir="rtl" the label column stays on the left, time runs from left to right, and Right still opens.

```tsx
import { SpanTimeline } from '@tutn/slant'
```

- Group: charts. Since 0.19.0, stable.
- Docs: [Span timeline](https://tutn.io/lab/slant/docs/span-timeline)
- Source: [react/src/charts/SpanTimeline.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/charts/SpanTimeline.tsx)

## Usage

```tsx
import { SpanTimeline } from '@tutn/slant'

// A trace: times in milliseconds from its start. Children fold under their span.
const time = (ms: number) => ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`
<SpanTimeline label="Run trace" format={time} onSpanSelect={id => open(id)} spans={[
  { id: 'run', label: 'Run', start: 0, end: 4200, children: [
    { id: 'plan', label: 'Plan', start: 0, end: 600, color: 2 },
    { id: 'test', label: 'Bash · npm test', start: 650, end: 3900, tone: 'danger', detail: 'exit 1' },
  ] },
]} />

// A read-only Gantt view: timestamps on the axis, durations in days,
// a tick each Monday and a line at now.
<SpanTimeline label="Release plan" spans={tasks} format={day} formatDuration={days}
  ticks={mondays} markers={[{ value: now, label: 'Today' }]} table />

// Uncontrolled, every span with children starts open and the whole range
// shows. Pass expanded, range and active (with their handlers) to drive them.
<SpanTimeline label="Run trace" spans={spans} format={time}
  expanded={expanded} onExpandedChange={setExpanded}
  range={range} onRangeChange={setRange}
  active={active} onActiveChange={setActive} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `SpanTimeline`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `spans` | `readonly TimelineSpan[]` | **required** | The top-level spans; each may hold children. |
| `label` | `string` | **required** | The chart's accessible name. |
| `unit` | `string` | — | Read after each time in announcements and the table, e.g. "ms". |
| `format` | `(value: number) => string` | `value => String(value)` | Formats a time on the axis, in the tooltip, the table and announcements. Durations use it too, unless `formatDuration` is given. |
| `formatDuration` | `(value: number) => string` | `format` | Formats a duration (a span's end minus its start) in the tooltip, the table, announcements and the label after each bar. Give it when `format` reads a timestamp, such as a date, which a duration is not. |
| `ticks` | `readonly number[]` | — | Times to draw the axis ticks and gridlines at, in place of round values: each Monday of a Gantt view. With them the axis spans the spans and markers exactly, instead of rounding out to the next round value. Those outside the window shown are left out. |
| `expanded` | `readonly string[]` | — | The ids of the spans whose children show, for a controlled tree. |
| `defaultExpanded` | `readonly string[]` | `every span with children` | The ids of the spans whose children show at first, when uncontrolled. |
| `onExpandedChange` | `(expanded: string[]) => void` | — | Called with the new list of expanded ids when a span opens or folds. |
| `range` | `readonly [number, number] \| null` | — | The time window shown, `[start, end]`, for a controlled zoom; `null` shows everything. |
| `defaultRange` | `readonly [number, number] \| null` | `null` | The window shown at first, when uncontrolled. |
| `onRangeChange` | `(range: [number, number] \| null) => void` | — | Called with the new window when a drag, a key or Show all zooms; `null` when it shows everything again. |
| `active` | `string` | — | The id of the span the keyboard cursor sits on, for a controlled chart. |
| `defaultActive` | `string` | — | The span the keyboard cursor starts on. By default the first. |
| `onActiveChange` | `(id: string) => void` | — | Called with a span's id when the keyboard, or a click on its bar or label, moves the cursor to it. |
| `onSpanSelect` | `(id: string) => void` | — | Called with a span's id when it is clicked, or Enter is pressed on it. |
| `markers` | `readonly { value: number; label: string }[]` | — | Vertical lines across the plot at these times, each with a short label: "now", "deadline". |
| `rowHeight` | `number` | `24` | The height of one row in pixels. |
| `table` | `boolean` | `false` | Shows the data table under the chart. It is always there for screen readers. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `TimelineSpan` | `{ id: string; label: string; start: number; end: number; detail?: string; color?: 1 \| 2 \| 3 \| 4 \| 5; tone?: Tone; children?: TimelineSpan[] }` | — | One entry of spans: its name, its start and end on the time axis, an optional muted detail, its colour slot or tone, and the spans inside it. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root <div class="sl-chart sl-span-timeline">, which carries data-kind="span" and data-zoomed while a window is shown. |

## Notes

### Times and formats

A span’s `start` and `end` are numbers on one axis: milliseconds from the start of a trace, or timestamps. `format` writes a time on the axis, in the tooltip, the table and announcements, and `unit` is read after it. Durations use `format` too, which suits a trace; for timestamps pass `formatDuration` as well, since a duration is not a date. The axis ticks fall on round values, or on the times in `ticks`, such as each Monday of a plan.

### Zoom

Drag across the bars to zoom into that range (a press that moves less than 3px is a click), double-click to show everything, or use + and − from the keyboard. The window stays inside the spans and markers, and while it is narrowed a Show all button appears above the plot. Pass `range` and `onRangeChange` to hold the window yourself; `null` shows everything.

### Rows

The label column sizes itself to the longest label at any depth, up to 40% of the width, so opening a span never moves the bars; longer labels end in an ellipsis, and the tooltip shows them whole. A muted duration follows each bar where it fits. Uncontrolled, every span with children starts open, unless `defaultExpanded` says.

### Right to left

The drawing is physical, like every chart: under `dir="rtl"` the label column stays on the left, time runs from left to right, and Right still opens a span. The zoom row and the table around the plot follow the page’s direction.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the update time, whose full date shows in a tooltip, then moves from chart to chart, each one tab stop, and through the loss chart's legend buttons |
| ← / → | walks the steps of the loss chart; in the trace, opens and folds a span, or steps into it and back out |
| ↑ / ↓ | switches series in the loss chart, or moves between the rows of the trace |
| Home / End | jumps to the first or last step or row |
| + / − / 0 | zooms the trace in around the cursor's span, out again, or back to everything |
| Enter / Space | on a legend name, shows or hides that line |
| Escape | hides the tooltip |

## Accessibility

- Each chart is a named group with a text summary and a data table screen readers can browse, and every step of its walk is spoken through a polite live region.
- Nothing rests on colour: the bar's legend holds every phase's minutes and share, the meter reads "$342 of $400, estimated" and names its thresholds, and the failed span says "Out of memory, exit 137" as well as turning red.
- The legend's names are toggle buttons with `aria-pressed`; the last line showing can't be hidden.

## Lab recipes

- [Run detail](https://tutn.io/lab/run-detail): One training run in detail: its status and last report, time by phase, the spend forecast against the budget, loss by step, and the trace, with a failed eval. SwiftUI twin: `RunDetail`.

## Styles

Classes: `sl-chart`, `sl-chart-frame`, `sl-chart-gridline`, `sl-chart-table`, `sl-chart-table-caption`, `sl-chart-table-cell`, `sl-chart-table-head`, `sl-chart-tick`, `sl-span-bar`, `sl-span-brush`, `sl-span-chevron`, `sl-span-duration`, `sl-span-hit`, `sl-span-label`, `sl-span-label-cell`, `sl-span-mark`, `sl-span-marker`, `sl-span-marker-group`, `sl-span-marker-label`, `sl-span-plot`, `sl-span-row`, `sl-span-row-fill`, `sl-span-table-detail`, `sl-span-table-name`, `sl-span-toggle`, `sl-span-zoom`, `sl-span-zoom-range`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-chart-1`, `--sl-duration-slower`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-span-color`, `--sl-span-level`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
