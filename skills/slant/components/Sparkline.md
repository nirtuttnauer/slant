# Sparkline

A small trend line that draws itself in; a new series replays the draw. The ref goes to the svg.

```tsx
import { Sparkline } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Sparkline](https://tutn.io/lab/slant/docs/sparkline)
- Source: [react/src/data/StatCard.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/StatCard.tsx)

## Usage

```tsx
import { Row, Sparkline, Text } from '@tutn/slant'

// A label makes it an image for screen readers. Name the trend, not the numbers.
<Sparkline series={[3, 5, 4, 8, 7, 9, 12]} label="Sessions this week, rising" />

// Any size in pixels; the line stretches to fill it.
<Sparkline series={series} width={240} height={48} label="Sessions this week, rising" />

// Without a label it is decorative, for a line beside text that already says it.
<Row gap={12}>
  <Text variant="mono">48 sessions</Text>
  <Sparkline series={series} />
</Row>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Sparkline`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `series` | `number[]` | **required** | The values, oldest first; the line spans their range. |
| `width` | `number` | `96` | The rendered width in pixels; the line stretches to fill it. |
| `height` | `number` | `32` | The rendered height in pixels. |
| `label` | `string` | — | Announced to screen readers as an image; without it the line is decorative. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `SVGAttributes<SVGSVGElement>` | — | className, other attributes and the ref go on the svg. style is merged over the width and height. |

## Notes

The line spans the series' own range: its lowest value sits at the bottom and its highest at the top, so it shows the shape of a trend, not its scale. A flat series draws along the bottom. The stroke is the theme's accent and stays 1.6px wide at any size. A new `series` replays the draw-in.

## Related

- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-spark`, `sl-spark-line`.

Tokens its styles read: `--sl-accent`, `--sl-duration-slower`, `--sl-ease-out`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
