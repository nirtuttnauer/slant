# Shimmer

Text with a light band sweeping across it, for work in progress such as "Thinking…". The text is drawn in --sl-muted, which holds 4.5:1 in every theme, and the band brightens it to --sl-text through background-clip. The sweep runs from the inline start; with motion off, or in forced colours, it rests as plain muted text.

```tsx
import { Shimmer } from '@tutn/slant'
```

- Group: feedback. Since 0.10.0, stable.
- Docs: [Shimmer](https://tutn.io/lab/slant/docs/shimmer)
- Source: [react/src/feedback/Shimmer.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/Shimmer.tsx)

## Usage

```tsx
import { Shimmer } from '@tutn/slant'

<Shimmer>Thinking…</Shimmer>

// Stop the sweep when the work is done: the children become plain text, in
// the colour around them.
<p role="status">
  <Shimmer active={thinking}>{thinking ? 'Thinking…' : 'Thought for 4 seconds'}</Shimmer>
</p>

// A faster or slower sweep, in milliseconds.
<Shimmer duration={1200}>Generating a summary</Shimmer>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Shimmer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The text. It stays real text: selectable, read by screen readers, found by search. |
| `active` | `boolean` | `true` | While true, the text is muted and a light band sweeps across it. False renders the children as plain text, in the colour around them. |
| `duration` | `number` | `2000` | Milliseconds per sweep. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLSpanElement>` | — | className, style and other attributes go on the span, which also takes the ref. |

## Notes

### Accessibility

The text stays real text: a screen reader reads it, it can be selected and copied, and find-in-page finds it. While active it is drawn in `--sl-muted`, which holds 4.5:1 against the backgrounds in every theme, and the sweeping band only brightens it towards `--sl-text`, so the contrast never drops below the muted colour's. Shimmer announces nothing itself; if the words change as the work moves on, put them in a `role="status"` element, as the demo does.

### Keyboard

None: Shimmer is a span of text and takes no focus.

### Motion and colour

The band is painted with `background-clip: text`, one sweep per `duration`, with a pause while it is off the text. Under `prefers-reduced-motion` it rests off the text, so the line reads as plain muted text, and in forced-colours mode the effect is dropped for the system text colour. `active={false}` removes every style, leaving the text in the colour around it.

### Direction

The sweep runs from the inline start: left to right, and right to left under `dir="rtl"`.

## Styles

Classes: `sl-shimmer`.

Tokens its styles read: `--sl-muted`, `--sl-shimmer-duration`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
