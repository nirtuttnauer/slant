# NotFound

An error page's heart: the code as a grid of slanted pixels, a heading that reads the code first, a line of help and a way out. With a mouse, pixels near the pointer move out of its way and settle back as it leaves; a soft band of light crosses the code now and then. Both stop off screen, and under reduced motion or on a touch screen the code stands still and whole.

```tsx
import { NotFound } from '@tutn/slant'
```

- Group: media. Since 0.8.0, stable.
- Docs: [Not found](https://tutn.io/lab/slant/docs/not-found)
- Source: [react/src/media/NotFound.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/NotFound.tsx)

## Usage

```tsx
import { Button, NotFound } from '@tutn/slant'

// The defaults: the code 404, "Page not found" (messages.notFound) and a
// link home (messages.goHome).
<NotFound />

// Your own words and destination. Inside a page that already has an h1,
// lower the heading.
<NotFound
  code="500"
  title="Something broke on our side"
  description="It isn’t you. We’ve been told, and this page should be back shortly."
  href="/status"
  actionLabel="See the status page"
  headingLevel={2}
/>

// A router's link, or several actions: replace the default one (null for none).
<NotFound action={<Button asChild variant="primary"><Link to="/">Go home</Link></Button>} />

// Hold the shimmer and the pointer's push. Off screen they stop on their own.
<NotFound running={false} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `NotFound`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | `'404'` | The code drawn in slanted pixels, and read first in the heading. Digits and the letters A–Z draw (lowercase as capitals); any other character leaves a gap. |
| `title` | `ReactNode` | `messages.notFound` | The heading, after the code: screen readers hear "404: Page not found". |
| `description` | `ReactNode` | — | A line under the heading: what happened, or what to try next. |
| `action` | `ReactNode` | — | Replaces the default link: a router's Link inside a Button, or a row of buttons. `null` leaves no action. |
| `href` | `string` | `'/'` | Where the default action, a primary Button rendered as a link, goes. |
| `actionLabel` | `string` | `messages.goHome` | The default action's text. |
| `headingLevel` | `1 \| 2 \| 3` | `1` | The heading's level: 1 for a page of its own, 2 or 3 inside a page that already has a heading above it. |
| `running` | `boolean` | `true` | False holds the shimmer and stops pixels moving from the pointer. Off screen, in a hidden tab and under reduced motion they stop on their own. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, other attributes and the ref go on the section. |

## Notes

### Accessibility

The root is a `section` named by its heading, so it is a region landmark. The heading reads the code first, from visually hidden text: screen readers hear “404: Page not found”. The pixel drawing itself is `aria-hidden`. Pick `headingLevel` to fit the page: 1 when the error is the page, 2 or 3 when it sits under a heading of yours. The default action is a real link, a primary [Button](https://tutn.io/lab/slant/docs/button) rendered with `asChild`.

### The code

The code is set in Slant’s own pixel font, five by seven cells a character: the digits and A to Z, with lowercase drawn as capitals. Any other character leaves a gap. Every cell keeps a faint socket, and the lit ones are slanted pixels in the accent colour. The code always reads left to right, under `dir="rtl"` too. Its pixels shrink to fit the width the code is given, up to 14px; set `--sl-not-found-pixel-size` for another largest size.

### Motion

With a mouse or trackpad, pixels near the pointer move out of its way, further the closer they are, and settle back into their sockets when it leaves. Every few seconds a soft band of light crosses the code. Both stop off screen, in a hidden tab and with `running={false}`. Under reduced motion, and on a touch screen, the code stands still and whole. [Pixel field](https://tutn.io/lab/slant/docs/pixel-field) is the same idea as a whole surface.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-not-found`, `sl-not-found-action`, `sl-not-found-code`, `sl-not-found-description`, `sl-not-found-grid`, `sl-not-found-pixel`, `sl-not-found-title`.

Tokens its styles read: `--sl-accent`, `--sl-duration-slow`, `--sl-duration-slower`, `--sl-ease-in-out`, `--sl-ease-out`, `--sl-font-size-2xl`, `--sl-font-size-lg`, `--sl-muted`, `--sl-not-found-cell`, `--sl-not-found-columns`, `--sl-not-found-pixel-size`, `--sl-push-x`, `--sl-push-y`, `--sl-slant`, `--sl-space-2xl`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-text`, `--sl-wave`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
