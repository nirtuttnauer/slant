# Carousel

The APG carousel: a scroll-snap track of slides, previous and next buttons, indicators and, with autoplay, a play/pause button. The index follows the reader's own scrolling, and moving scrolls the track itself, never the page.

```tsx
import { Carousel } from '@tutn/slant'
```

- Group: layout. Since 0.7.0, stable.
- Docs: [Carousel](https://tutn.io/lab/slant/docs/carousel)
- Source: [react/src/layout/Carousel.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/layout/Carousel.tsx)

## Usage

```tsx
import { Carousel } from '@tutn/slant'

// Uncontrolled: starts at defaultValue (0 when omitted), the first slide in view.
<Carousel label="Release highlights">
  <Carousel.Slide><Highlight id="checkpoints" /></Carousel.Slide>
  <Carousel.Slide><Highlight id="review" /></Carousel.Slide>
  <Carousel.Slide><Highlight id="handoff" /></Carousel.Slide>
</Carousel>

// Controlled, two at a time, wrapping at the ends, without indicators.
<Carousel label="Screenshots" value={index} onValueChange={setIndex} perView={2} loop indicators={false}>
  {shots.map(shot => <Carousel.Slide key={shot.id} aria-label={shot.caption}><img src={shot.src} alt="" /></Carousel.Slide>)}
</Carousel>

// Autoplay: on to the next slide every 5 seconds (or every n ms), wrapping at
// the end, with a play/pause button. Uncontrolled it starts playing, unless
// defaultPlaying={false} or the reader prefers reduced motion.
<Carousel label="Customer stories" autoplay>{stories}</Carousel>
<Carousel label="Customer stories" autoplay={8000} playing={playing} onPlayingChange={setPlaying}>{stories}</Carousel>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Carousel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `messages.carousel ("Carousel")` | The carousel's accessible name. |
| `value` | `number` | — | The first slide fully in view (0-based), when controlled. Changing it scrolls the track to that slide. |
| `defaultValue` | `number` | `0` | The first slide in view when uncontrolled (0-based). |
| `onValueChange` | `(index: number) => void` | — | Called with the new index (0-based) when previous, next, an indicator, an arrow key, the reader's own scrolling or autoplay brings another slide to the front. |
| `autoplay` | `boolean \| number` | `false` | Moves on to the next position by itself, wrapping from the last to the first: `true` every 5000 ms, or a number of milliseconds (0 or less is off). It pauses while the pointer is over the carousel, while focus is inside it, and while the page is hidden or the carousel off screen, and adds a play/pause button as the carousel's first control. |
| `playing` | `boolean` | — | Whether autoplay is on, when controlled. A pause for the pointer, focus or a hidden page leaves it as it is. |
| `defaultPlaying` | `boolean` | `true` | Whether autoplay starts on, when uncontrolled. While the reader prefers reduced motion it starts off, until they press play. |
| `onPlayingChange` | `(playing: boolean) => void` | — | Called with the requested state when the play/pause button is pressed. |
| `perView` | `number` | `1` | How many slides are visible at once. A fraction, such as 1.2, lets the next slide peek in. |
| `indicators` | `boolean` | `true` | Shows a row of buttons, one per position, that jump to a slide. |
| `loop` | `boolean` | `false` | Next wraps from the last position to the first, and previous from the first to the last. |
| `children` | `ReactNode` | — | The `Carousel.Slide`s. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Carousel.Slide …rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on the slide's div. Each slide is a group named "2 of 5" (messages.slideOf) unless you give it aria-label or aria-labelledby. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on the root <section>. The root sets --sl-carousel-per-view in its style; set --sl-carousel-gap to change the space between slides. |

## Notes

The APG carousel: a `<section>` with `aria-roledescription="carousel"` and a label, whose slides are groups with `aria-roledescription="slide"`. The value is the first slide fully in view. Previous and next are disabled at the ends unless `loop`; a focused one that disables itself hands focus to the other. The indicators, one per position, mark the current one with `aria-current`.

The track is a scroll-snap container, so touch and trackpads scroll it too, and the value follows that scrolling. With focus on the track (or on a slide that takes focus), Left and Right move to the previous and next slide, swapped under right-to-left text. Moving scrolls only the track, smoothly unless the reader prefers reduced motion.

Slides out of view are `inert`, so Tab, a screen reader's virtual cursor and the track's polite live region only meet the slides on screen; one coming into view is announced.

### Autoplay

`autoplay` moves on to the next position every 5000 ms, or every `autoplay` ms when it's a number, wrapping from the last to the first as with `loop`; each move calls `onValueChange`. Every move, the reader's or its own, starts the wait over, so a slide the reader brings up gets the whole interval. It pauses, without changing `playing`, while the pointer is over the carousel, while focus is inside it, and while the page is hidden or the carousel scrolled off screen, and goes on (from a fresh interval) when that ends. The play/pause button itself is left out of the pointer and focus pauses, so pressing play starts it at once.

The play/pause button is a ghost icon button, first in the DOM so it's the first control Tab reaches, and drawn at the start of the controls row. `playing`, `defaultPlaying` and `onPlayingChange` hold its state. Under `prefers-reduced-motion` an uncontrolled carousel starts stopped (without calling `onPlayingChange`), until the reader presses play; a controlled `playing` is followed as given. No timer runs before mount or after unmount, and the first render (on the server and in hydration) never rotates.

## Styles

Classes: `sl-carousel`, `sl-carousel-chevron`, `sl-carousel-controls`, `sl-carousel-indicator`, `sl-carousel-indicators`, `sl-carousel-rotation`, `sl-carousel-slide`, `sl-carousel-track`.

Tokens its styles read: `--sl-accent`, `--sl-carousel-gap`, `--sl-carousel-per-view`, `--sl-duration-base`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-slant`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
