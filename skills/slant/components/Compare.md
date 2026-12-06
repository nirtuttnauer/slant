# Compare

One picture over another, with a seam between them. The after side fills the frame; the before side lies over it, clipped at the seam (mirrored under RTL, so before keeps the inline start). The seam's grip is a slider: the arrow keys move it the way they point, Page Up and Page Down ten steps, Home and End to either edge. A press anywhere on the frame moves the seam there and drags it; a press on the grip drags it from where it is. The position is a CSS variable set inline, so the server's first frame is the same.

```tsx
import { Compare } from '@tutn/slant'
```

- Group: media. Since 0.13.0, stable.
- Docs: [Compare](https://tutn.io/lab/slant/docs/compare)
- Source: [react/src/media/Compare.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/Compare.tsx)

## Usage

```tsx
import { Compare } from '@tutn/slant'

// Uncontrolled: the seam starts at defaultValue (50 when left out). Each side
// fills the frame; size your images to it.
<Compare aspectRatio="3 / 2"
  before={<img src="/draft.png" alt="The draft, in flat greys" className="shot" />}
  after={<img src="/render.png" alt="The render, in colour" className="shot" />} />
// .shot { display: block; width: 100%; height: 100%; object-fit: cover; }

// Controlled, with captions of your own: they name the corner chips and the
// seam's value text ("60% Draft, 40% Render").
const [seam, setSeam] = useState(60)
<Compare value={seam} onValueChange={setSeam} beforeLabel="Draft" afterLabel="Render"
  label="Draft and render" aspectRatio="16 / 9" before={draft} after={render} />

// Stacked: before on top, the seam moved with Up and Down. No captions, and a
// bigger step for the arrows (Page Up and Page Down move ten of them).
<Compare orientation="vertical" captions={false} step={5} before={draft} after={render} />

// Frozen: the seam stays put and leaves the tab order.
<Compare disabled defaultValue={30} before={draft} after={render} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Compare`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `before` | `ReactNode` | **required** | The before side: an image, or any element that fills the frame. |
| `after` | `ReactNode` | **required** | The after side, drawn under the before side and revealed past the seam. |
| `beforeLabel` | `string` | `messages.before` | The before side's caption, also read in the seam's value text. |
| `afterLabel` | `string` | `messages.after` | The after side's caption, also read in the seam's value text. |
| `value` | `number` | — | How much of the frame shows the before side, 0–100, from the inline start (or the top when vertical). Pass it with onValueChange to control the seam. |
| `defaultValue` | `number` | `50` | Where the seam starts, when uncontrolled. |
| `onValueChange` | `(value: number) => void` | — | Called with the new position as the seam is dragged or moved with the keys. |
| `label` | `string` | `messages.compare` | The seam's accessible name. |
| `step` | `number` | `1` | How far one arrow key moves the seam, in percent. Page Up and Page Down move ten steps. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Horizontal puts before at the inline start and moves the seam across; vertical puts before on top. |
| `captions` | `boolean` | `true` | Shows the before and after captions in the corners. |
| `aspectRatio` | `string` | — | The frame's aspect ratio, as CSS `aspect-ratio` ("16 / 9"). Leave it out and the after side sets the height. |
| `disabled` | `boolean` | `false` | Freezes the seam: it leaves the tab order and ignores the pointer. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the frame's root div, which sets --sl-compare-value (the seam's position, in percent) and aspect-ratio in its style. Your own pointer and mouse handlers run first; one that calls preventDefault on pointerdown keeps the seam from moving. |

## Notes

The after side fills the frame and, without `aspectRatio`, sets its height; the before side lies over it, clipped at the seam with `clip-path`. Horizontally the before side keeps the inline start, so under `<Slant dir="rtl">` it sits on the right and the seam measures from there; the pictures themselves never mirror. Each caption lives in its own side, so the seam covers it as it covers the side. Both sides are clipped to the frame's radius, but the frame clips nothing else, so the grip and its focus ring can overhang an edge.

The position is a CSS variable set inline, so the server's first frame matches the browser's, and nothing animates: the seam follows the pointer and the keys directly. On a touch screen a vertical swipe still scrolls the page (`touch-action: pan-y`, `pan-x` when vertical), and a sideways one moves the seam.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → | move the seam a step the way the arrow points |
| ↑ / ↓ | grow or shrink the draft a step |
| Page Up / Page Down | move it ten steps |
| Home / End | show all of the render, or all of the draft |
| Tab | moves from the seam to Reset |

## Accessibility

- The seam's grip is a `slider` named "Draft and render", whose value text says how much of each side shows ("60% Draft, 40% Render").
- Both pictures are `img`s with their own names; the corner captions are hidden from assistive technology, since the value text names both sides. Reset says what it did through a polite live region.

## Lab recipes

- [Before / after](https://tutn.io/lab/before-after): A draft and its render of one pixel hillside, one over the other, with a seam to drag, press to, or move with the keys, and a reset. SwiftUI twin: `BeforeAfter`.

## Styles

Classes: `sl-compare`, `sl-compare-caption`, `sl-compare-grip`, `sl-compare-layer`, `sl-compare-seam`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-bg`, `--sl-compare-grip`, `--sl-compare-value`, `--sl-control-sm`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-xs`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-shadow-md`, `--sl-slant`, `--sl-space-3xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
