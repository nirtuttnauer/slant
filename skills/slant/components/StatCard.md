# StatCard

A metric with its label, delta badge, and a sparkline of the recent series; with `progress`, a bar toward a target under the figure.

```tsx
import { StatCard } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Stat card](https://tutn.io/lab/slant/docs/stat-card)
- Source: [react/src/data/StatCard.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/StatCard.tsx)

## Usage

```tsx
import { List, StatCard } from '@tutn/slant'

<StatCard label="Checkpoints saved" value="1,284" delta={12.4} series={[140, 162, 155, 190, 176, 214, 247]} />

// Lower is better: a negative delta reads as good.
<StatCard label="Avg. handoff" value="42s" delta={-18} lowerIsBetter series={[58, 55, 51, 49, 47, 44, 42]} />

// format writes the badge. The default is a signed percent: +12.4%, −18%.
<StatCard label="Success rate" value="97.8%" delta={1.2} format={delta => `${delta < 0 ? '−' : '+'}${Math.abs(delta)} pts`} />

// Progress toward a target: a bar under the figure, captioned "66% of 40 h".
<StatCard label="Focus hours" value="26.5 h" progress={{ value: 26.5, target: 40, format: n => `${n} h` }} />

// At or over the target the bar is full, in the success colour; a caption of your own.
<StatCard label="Reviews done" value="52" progress={{ value: 52, target: 50, caption: 'Weekly goal met' }} />

// Just the number: leave out delta, series and progress.
<StatCard label="Open tasks" value="17" />

// Inside a List, render each card as an li.
<List>{stats.map(stat => <StatCard key={stat.label} as="li" {...stat} />)}</List>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `StatCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | **required** | What the number measures. |
| `value` | `ReactNode` | **required** | The headline figure, set in monospace. |
| `delta` | `number` | — | Change since the previous period, in percent, shown as a success or danger badge. Positive is good unless `lowerIsBetter`. |
| `lowerIsBetter` | `boolean` | `false` | Treats a negative delta as good, e.g. for a response time. |
| `series` | `number[]` | — | Values for the decorative sparkline beside the figure. |
| `format` | `(delta: number) => string` | `formatDelta` | Formats the delta badge. The default writes a signed percent: +12.4%, −18%. |
| `progress` | `{ value: number; target: number; caption?: ReactNode; format?: (n: number) => string }` | — | Progress toward a target, drawn as a slim bar under the figure: a meter named by the card's label, full (in the success colour) once `value` reaches `target`. The caption under it defaults to "66% of 40" (the percent rounded, the target written by `format`, which defaults to `toLocaleString()`); pass `caption` to replace it, or `false` for none. |
| `as` | `'li' \| 'div'` | `'div'` | The root element; use `li` inside a List. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, other attributes and the ref go on the root, a div or (with as="li") an li. |

## Notes

StatCard is read-only: it shows what you pass and keeps no state. To switch periods, swap the props; a new `series` replays the sparkline's draw-in, as the Stat cards piece's range toggle does.

### Targets

`progress` takes `{ value, target, format?, caption? }` and draws a slim bar under the figure, full once the value reaches the target. The caption defaults to the root's `messages.ofTarget`, "66% of 40 h": the percent rounded and not capped, so 52 of 50 reads "104% of 50", and the target written by `progress.format` (`toLocaleString()` by default). Pass `progress.caption` to write your own, or `false` for none. A new value eases the bar across; under reduced motion it moves at once.

For a figure on its own, without a card's rule, delta or sparkline, use a [Stat](https://tutn.io/lab/slant/docs/stat); for a reading on a scale, a [RangeMeter](https://tutn.io/lab/slant/docs/range-meter).

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the period buttons |
| Enter / Space | selects a period |

## Accessibility

- Trend arrows are hidden from assistive technology; the percentage is text.

## Related

- [List](List.md): A plain vertical list of rows: no bullets, no padding.

## Lab recipes

- [Stat cards](https://tutn.io/lab/stat-cards): Headline numbers with a trend and a sparkline, switchable between periods. SwiftUI twin: `StatCards`.

## Styles

Classes: `sl-stat`, `sl-stat-target`, `sl-stat-target-bar`, `sl-stat-target-caption`, `sl-stat-target-fill`, `sl-stat-value`.

Tokens its styles read: `--sl-accent`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-2xl`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-radius-full`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
