# SegmentBar

One bar split into toned segments, in proportion, from the inline start: a run's tokens by kind, a budget's spend. The bar is drawn for the eye only; the legend (or, without it, a hidden list) holds every value and share, so nothing rests on colour or hover. Hovering a segment or its legend row lights both. It is HTML, so under dir="rtl" it fills from the right.

```tsx
import { SegmentBar } from '@tutn/slant'
```

- Group: data. Since 0.19.0, stable.
- Docs: [Segment bar](https://tutn.io/lab/slant/docs/segment-bar)
- Source: [react/src/data/SegmentBar.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/SegmentBar.tsx)

## Usage

```tsx
import { SegmentBar } from '@tutn/slant'

// Parts of a whole: each segment's share of the bar is its share of the sum.
<SegmentBar label="Tokens this run" unit="tokens" segments={[
  { id: 'input', label: 'Input', value: 1240 },
  { id: 'cached', label: 'Cached', value: 3120 },
  { id: 'output', label: 'Output', value: 410 },
]} />

// Against a larger whole: the rest of the bar stays empty, the header reads
// "310 of 500 USD", and the legend lists what remains.
<SegmentBar label="Budget" unit="USD" total={500} format={value => value.toLocaleString('en')}
  segments={[{ id: 'spent', label: 'Spent', value: 310, tone: 'warning' }]} />

// Thin, with the values in a hidden list instead of the legend.
<SegmentBar label="Disk" unit="GB" size="sm" legend={false} segments={disk} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `SegmentBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `segments` | `readonly SegmentBarSegment[]` | **required** | The segments, in order from the inline start. |
| `label` | `string` | **required** | The bar's accessible name and visible caption: "Tokens by kind". |
| `unit` | `string` | — | Read after each value and the total, e.g. "tokens". |
| `format` | `(value: number) => string` | `value => String(value)` | Formats each value and the total. |
| `total` | `number` | — | The whole the segments are part of, when it is more than their sum (a budget, a quota): the rest of the bar stays empty and the legend lists what remains. |
| `legend` | `boolean` | `true` | Lists each segment with its value and share under the bar. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | The bar's thickness. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `SegmentBarSegment` | `{ id: string; label: string; value: number; color?: 1 \| 2 \| 3 \| 4 \| 5; tone?: Tone }` | — | One entry of segments. tone wins over color; by default a segment takes the colour slot of its position. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root <div>, the group. |

## Notes

The segments share the bar in proportion to their values, in order from the inline start, separated by a 2px gap of the surface behind, with the track’s ends rounded. A zero value is listed in the legend at 0% but takes no room; a negative or non-finite one is left out of the bar, the total and the legend.

With `total` above the sum, the shares are of the total and what remains is the empty track. A sum above `total` fills the bar (the shares are then of the sum), the header still reads “600 of 500 USD”, and nothing remains.

Hovering a segment or its legend row lights both and fades the others. It is visual only: the legend already says every value. The bar is HTML, not a physical chart, so under `dir="rtl"` it fills from the right and the legend follows. `size` sets the bar’s thickness: 6, 10 or 16px.

## Styles

Classes: `sl-segment`, `sl-segment-bar`, `sl-segment-caption`, `sl-segment-head`, `sl-segment-item`, `sl-segment-key`, `sl-segment-legend`, `sl-segment-rest`, `sl-segment-share`, `sl-segment-total`, `sl-segment-total-value`, `sl-segment-track`, `sl-segment-value`, `sl-sr`.

Tokens its styles read: `--sl-duration-fast`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-segment-color`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
