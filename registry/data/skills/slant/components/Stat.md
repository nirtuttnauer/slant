# Stat

One figure, large: its label above, a unit and a badge after it, a line of description under it. Only the number: no trend line or target (StatCard draws those). Static, so it renders the same on the server; give it aria-live="polite" when the figure changes as someone works nearby.

```tsx
import { Stat } from '@tutn/slant'
```

- Group: data. Since 0.8.0, stable.
- Docs: [Stat](https://tutn.io/lab/slant/docs/stat)
- Source: [react/src/data/Stat.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/Stat.tsx)

## Usage

```tsx
import { Badge, List, RollingNumber, Stat } from '@tutn/slant'

<Stat label="Sessions" value="1,284" badge={<Badge mono tone="success">+12.4%</Badge>} />

// A unit after the figure, a line under it, the smaller size.
<Stat label="Focus" value="26.5" unit="h" description="In sessions over 25 min" size="md" />

// A RollingNumber rolls each digit to the new value; aria-live reads it out.
<Stat label="Sessions" value={<RollingNumber value={sessions} />} aria-live="polite" />

// Several in a List, each as an li.
<List>{figures.map(figure => <Stat key={figure.id} as="li" {...figure} />)}</List>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Stat`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` | **required** | What the figure measures, written above it in the hint style. |
| `value` | `ReactNode` | **required** | The figure, set large in monospace. A RollingNumber here rolls from one value to the next. |
| `unit` | `ReactNode` | — | Written smaller just after the figure: "h", "ms", "%". |
| `badge` | `ReactNode` | — | Sits after the figure, on its baseline: usually a Badge, such as a delta. |
| `description` | `ReactNode` | — | A short line under the figure that says what it covers. |
| `size` | `'md' \| 'lg'` | `'lg'` | `lg` is the headline size; `md` matches a StatCard's figure. |
| `as` | `'div' \| 'li'` | `'div'` | The root element; use `li` inside a List. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, aria-live, other attributes and the ref go on the root (div or li). |

## Notes

A stat is one figure written large: the label above it in the hint style, the figure in monospace with tabular numbers, a smaller unit beside it and a badge on its baseline, and an optional line of description under it. It draws only the number. For a figure with a delta, a sparkline or progress toward a target, use a [StatCard](https://tutn.io/lab/slant/docs/stat-card); for a reading on a scale, a [RangeMeter](https://tutn.io/lab/slant/docs/range-meter).

It holds no state and handles no events, so it renders the same on the server. The label, figure, unit, badge and description are read in that order. When the figure changes while someone works nearby (a period switch, a chart they are exploring), put `aria-live="polite"` on the Stat or on the list that holds it, so the new figure is read out without interrupting. A [RollingNumber](https://tutn.io/lab/slant/docs/rolling-number) as the value rolls each digit to the new one, and shows it at once under `prefers-reduced-motion`.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.
- [List](List.md): A plain vertical list of rows: no bullets, no padding.
- [RollingNumber](RollingNumber.md): A number whose digits roll to their new value, like an odometer: each digit is a column holding a strip of digits, moved to the one it shows.

## Styles

Classes: `sl-figure`, `sl-figure-badge`, `sl-figure-row`, `sl-figure-unit`, `sl-figure-value`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-2xl`, `--sl-font-size-lg`, `--sl-font-size-sm`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
