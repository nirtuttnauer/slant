# Funnel

Counts are visible text in an ordered list. The bars add a comparison, never another keyboard stop or a second copy of the data to announce.

```tsx
import { Funnel } from '@tutn/slant'
```

- Group: charts. Since 0.14.0, stable.
- Docs: [Funnel](https://tutn.io/lab/slant/docs/funnel)
- Source: [react/src/charts/Funnel.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/charts/Funnel.tsx)

## Usage

```tsx
import { Funnel } from '@tutn/slant'

const steps = [
  { label: 'Visited', value: 8400 },
  { label: 'Started', value: 4200 },
  { label: 'Reviewed', value: 1950 },
  { label: 'Completed', value: 760 },
]

<Funnel data={steps} label="Completion funnel"
  format={value => value.toLocaleString('en')} />

// Change the highlight and the height of the bars.
<Funnel data={steps} label="Completion funnel" tone="warning"
  className="completion-funnel" />

.completion-funnel { --sl-funnel-height: 12rem; }
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Funnel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `readonly FunnelDatum[]` | **required** | The journey's steps, in order. Counts may increase as well as decrease. |
| `label` | `string` | **required** | The ordered list's accessible name. |
| `format` | `(value: number) => string` | `String` | Formats each count; percentages are calculated from the underlying numbers. |
| `tone` | `Tone` | `'accent'` | Highlights the largest percentage drop from the preceding step. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLDivElement>, 'children'>` | — | className, style, other attributes and the ref reach the outer div. |

## Notes

### Counts and changes

Pass steps in journey order. Bars scale to the largest count, while each percentage compares with the immediately preceding step. A smaller count shows a negative change and a larger count shows a positive change. The largest percentage drop receives the chosen `tone`, a slanted pixel and a text label; ties highlight the first drop. A journey with no decreases has no highlighted step.

Negative and non-finite counts read as zero. A step following zero has no meaningful percentage baseline, so its change is an em dash. An increase too large to represent as a finite percentage also uses the dash. Zero stays zero in the artwork; it is never given a decorative minimum bar. An empty array shows the kit's empty-chart message.

### Layout and accessibility

The data is an ordered list with visible labels, counts and changes. Screen readers receive a change relative to the previous named step, and the largest drop is identified in words as well as colour. There are no hidden values behind tooltips and no chart-specific keyboard controls. Steps follow the reading direction, including RTL.

Columns share the available width, with a 60px minimum each. Long journeys scroll inside their container; an overflowing scroll area takes keyboard focus. Set `--sl-funnel-height` to change the bars' height from `10rem`. Use [BarChart](https://tutn.io/lab/slant/docs/bar-chart) for unrelated categories or multiple series.

## Styles

Classes: `sl-funnel`, `sl-funnel-change`, `sl-funnel-drop`, `sl-funnel-empty`, `sl-funnel-fill`, `sl-funnel-label`, `sl-funnel-step`, `sl-funnel-steps`, `sl-funnel-track`, `sl-funnel-value`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-funnel-columns`, `--sl-funnel-fill`, `--sl-funnel-height`, `--sl-muted`, `--sl-radius-small`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`, `--sl-tone`, `--sl-tone-soft`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
