# Pixel

The slanted pixel, the kit's signature shape: a 9° backslant matching the TUTN logo. Decorative unless you pass aria attributes of your own.

```tsx
import { Pixel } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Pixel](https://tutn.io/lab/slant/docs/pixel)
- Source: [react/src/primitives/Pixel.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Pixel.tsx)

## Usage

```tsx
import { Pixel, Row, Text } from '@tutn/slant'

<Pixel />                          // accent, 8px
<Pixel tone="danger" size={12} />

// It's decorative: say what it means in text beside it.
<Row gap={8}><Pixel tone="success" /><Text>Ada K. is online</Text></Row>

// current paints it in the surrounding text colour.
<Button variant="primary"><Pixel tone="current" />Deploy</Button>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Pixel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone \| 'current'` | `'accent'` | The colour; `current` paints it in the surrounding text colour. |
| `size` | `number` | `8` | Width and height, in pixels. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style and every other attribute go on the <span>, and a ref reaches it. A width or height in style wins over size. |

## Notes

The shape is an 8px square with 2px corners, skewed 9° by `--sl-slant`: the backslant of the TUTN logo. The skew is a transform, so the pixel keeps its square layout box and lines up in a row like any inline block. Badge's `pixel` and Chip's `pixel` and `pulse` indicators are this component; Switch's knob, Slider's thumb and the typing dots share its slant.

## Related

- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-pixel`.

Tokens its styles read: `--sl-accent`, `--sl-slant`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
