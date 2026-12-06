# Skeleton

A placeholder for content that is still loading: lines of text, a block or a circle. Always aria-hidden; set aria-busy on the region that is loading, and put the content's own name on it, so a screen reader hears one thing.

```tsx
import { Skeleton } from '@tutn/slant'
```

- Group: feedback. Since 0.10.0, stable.
- Docs: [Skeleton](https://tutn.io/lab/slant/docs/skeleton)
- Source: [react/src/feedback/Skeleton.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/Skeleton.tsx)

## Usage

```tsx
import { Skeleton } from '@tutn/slant'

// Lines of text; the last of several is shorter.
<Skeleton lines={3} />
<Skeleton width="40%" />

// A block for an image or a chart, a circle for an avatar.
<Skeleton variant="block" height={120} />
<Skeleton variant="circle" width={40} />

// Skeletons are aria-hidden: mark the region busy, and name it.
<section aria-label="Profile" aria-busy={loading}>
  {loading ? <Skeleton lines={3} /> : <Profile />}
</section>

// Held still, with no sweep.
<Skeleton lines={2} animate={false} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Skeleton`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'text' \| 'block' \| 'circle'` | `'text'` | The shape: lines of text, a rectangle (an image, a chart, a card), or a circle (an avatar). |
| `lines` | `number` | `1` | For `text`: how many lines. With more than one, the last is shorter, as a paragraph's is. |
| `width` | `number \| string` | — | The width, in px for a number or any CSS length for a string (`'60%'`, `'12ch'`). Text and block fill their container by default; a circle is 32px. |
| `height` | `number \| string` | — | The height, in px or a CSS length. For a block it defaults to 64px; a circle matches its width; for text it sets each line's bar, which sits in a line box of 1.5em, so the lines take the room the text will. |
| `animate` | `boolean` | `true` | A soft light sweeping across the shapes. False holds them still. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLSpanElement>` | — | className, style and other attributes go on the root span, which also takes the ref. aria-hidden is always set. |

## Notes

### Accessibility

A skeleton is always `aria-hidden`: a screen reader has nothing to gain from grey bars. Set `aria-busy` on the region that is loading and give it a name, so it is heard as "Profile, busy" rather than empty, and drop `aria-busy` when the content arrives. If the wait is long or the arrival matters, say so with a `role="status"` line as well.

### Keyboard

None: nothing in a skeleton is focusable. Keep real controls out of the loading region until they work.

### Layout

Every variant is block-level. Text and block fill their container unless given a `width`; a circle is 32px and keeps its width as its height. Each text line is a bar in a 1.5em line box, so a three-line skeleton takes the room of three lines of body text and the layout doesn't jump when the text arrives. In a flex Row, give the text a `flex: 1` wrapper, as the demo does.

### Motion and direction

A soft band sweeps across each shape from the inline start: left to right, and right to left under `dir="rtl"`, where the short last line also sits at the right. Under `prefers-reduced-motion`, or with `animate={false}`, the shapes hold still. In forced-colours mode they are drawn as outlines.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | switches between loading, empty and loaded |
| Tab | reaches Refresh and the action in the empty state |
| Enter / Space | refreshes, or shows all tasks |

## Accessibility

- The queue is `aria-busy` while it loads and its skeletons are hidden from assistive technology; a polite live region says when it is loading, empty or loaded.
- The loading button keeps focus and says it is busy, and the shimmering text stays real text.

## Lab recipes

- [Loading and empty states](https://tutn.io/lab/loading-and-empty-states): A review queue in its three states: skeleton rows under a shimmering "Thinking…" line while it loads, an empty state with a way out, and the tasks once they arrive. SwiftUI twin: `LoadingStates`.

## Styles

Classes: `sl-skeleton`, `sl-skeleton-line`.

Tokens its styles read: `--sl-ease-in-out`, `--sl-line`, `--sl-radius`, `--sl-radius-small`, `--sl-skeleton-bar`, `--sl-skeleton-height`, `--sl-skeleton-width`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
