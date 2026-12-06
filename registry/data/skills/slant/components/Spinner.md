# Spinner

A small busy indicator built from the slanted pixel: a 2×2 of pixels lit in turn, about once a second, with a fading trail. Logical, like the rest of the kit: the light starts at the inline start, so RTL turns the other way. With motion off it rests on one frame of that trail.

```tsx
import { Spinner } from '@tutn/slant'
```

- Group: feedback. Since 0.10.0, stable.
- Docs: [Spinner](https://tutn.io/lab/slant/docs/spinner)
- Source: [react/src/feedback/Spinner.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/Spinner.tsx)

## Usage

```tsx
import { Button, Row, Spinner, Text } from '@tutn/slant'

// Decorative by default: put it beside the words that say what is happening.
<Row role="status"><Spinner size="sm" /><Text as="span">Syncing 12 files</Text></Row>

// On its own, name it: it becomes an image with that label.
<Spinner size="lg" label="Loading the preview" />

// It paints in the surrounding text colour; tone picks a semantic one.
<Spinner tone="accent" />

// A loading Button draws a small one before its label.
<Button variant="primary" loading={saving} onClick={save}>Save</Button>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Spinner`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | About 12, 16 or 22px square: `sm` fits a small button or a line of text. |
| `tone` | `Tone` | — | Semantic colour. Omitted, the spinner paints in the surrounding text colour (currentColor), so it suits any button, badge or line of text. |
| `label` | `string` | — | Names the spinner for screen readers (`role="img"` with this label). Omitted, it is decorative and aria-hidden: name the busy region instead. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLSpanElement>` | — | className, style and other attributes go on the root span, which also takes the ref. |

## Notes

### Accessibility

Without a `label` the spinner is `aria-hidden`, which is right beside text that already says what is happening ("Syncing 12 files"), or inside a loading Button, whose label stays its name. With a `label` it is `role="img"` with that name. Either way it announces nothing itself: when a wait starts or ends, set `aria-busy` on the region that is loading, or put the words in a `role="status"` element.

### Keyboard

None: the spinner is never focusable. A loading Button keeps its own focus while it spins.

### Motion and colour

Four slanted pixels light in turn, about once a second, each fading as the light moves on. Under `prefers-reduced-motion` it rests on one frame of that trail, the lit pixel full and the others fading, so it still reads as busy. It paints in `currentColor` unless given a `tone`, so it matches any button or line of text it sits in; in forced-colours mode it keeps the system text colour.

### Direction

The 2×2 grid is logical: under `dir="rtl"` the light starts at the inline start, on the right, and turns the other way.

Button's loading state used to show the typing dots; it now draws `<Spinner size="sm" />`. [TypingDots](https://tutn.io/lab/slant/docs/thread) remain for a chat partner who is typing.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-spinner`, `sl-spinner-pixel`.

Tokens its styles read: `--sl-slant`, `--sl-spinner-delay`, `--sl-spinner-gap`, `--sl-spinner-rest`, `--sl-spinner-size`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
