# Helix

Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.

```tsx
import { Helix } from '@tutn/slant'
```

- Group: loaders. Since 0.1.0, deprecated.
- Docs: [Loaders](https://tutn.io/lab/slant/docs/loaders), shared with [Loader](Loader.md), [PixelCube](PixelCube.md), [WaveGrid](WaveGrid.md), [PixelOrbit](PixelOrbit.md), [StackFlip](StackFlip.md), [PixelRing](PixelRing.md), [StackDrop](StackDrop.md), [ScanGrid](ScanGrid.md) and [SquashBounce](SquashBounce.md)
- Source: [react/src/loaders/deprecated.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/loaders/deprecated.tsx)

## Usage

```tsx
import { Loader, loaderVariants } from '@tutn/slant'

// A loader fills its parent, so give the parent a size.
<div style={{ height: 260 }}>
  <Loader variant="pixel-cube" />
</div>

// loaderVariants lists the nine, from 'pixel-cube' to 'squash-bounce'.
{loaderVariants.map(variant => <Loader key={variant} variant={variant} />)}

// running={false} freezes every animation at its current frame. The ref is
// the stage div, e.g. for an IntersectionObserver that pauses it off screen.
<Loader ref={stage} variant="scan-grid" running={visible && !paused} />

// A label makes it an image for screen readers; without one it is decorative.
<Loader variant="helix" label="Loading your workspace" />

// Without a variant it is a bare stage for a figure of your own.
<Loader><MyFigure /></Loader>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Helix`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `running` | `boolean` | — | False pauses every CSS animation inside at its current frame (the stage then carries `data-paused`). Pass false while the loader is off screen. |
| `label` | `string` | — | Names the loader for screen readers (`role="img"` with this label). Omitted, the loader is decorative and `aria-hidden`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes reach the stage div, which the figure is drawn inside; children render after the figure. |

## Notes

The figures are pure CSS 3D built from rounded, slanted pixels: no canvas, no WebGL, no images. They take their colours from the theme, so they change with it, and cost almost nothing while paused.

The nine figures' own exports (`PixelCube`, `WaveGrid`, `PixelOrbit`, `Helix`, `StackFlip`, `PixelRing`, `StackDrop`, `ScanGrid` and `SquashBounce`) still work and render `<Loader variant>`, but they are deprecated and will go in a later release. Replace `<Helix />` with `<Loader variant="helix" />`.

In SwiftUI, `SlantLoader(variant: .helix)` draws the same figures with Canvas and TimelineView; `SlantLoaderVariant` has the same nine cases.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | moves to the previous or next variant |
| Tab | moves between the variants and the pause button |
| Enter / Space | pauses or plays the loader |

## Accessibility

- Decorative unless given a `label`: hidden from assistive technology, so pair it with a text status.
- It stops off screen, and under reduced motion every figure rests in a composed frame.
- The pause button exposes its state with `aria-pressed`.

## Related

- [Loader](Loader.md): A CSS 3D loader: a centred 3D stage that fills its parent (size the parent), with pointer events off, drawing one of nine figures.
- [PixelCube](PixelCube.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [PixelOrbit](PixelOrbit.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [PixelRing](PixelRing.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [ScanGrid](ScanGrid.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [SquashBounce](SquashBounce.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [StackDrop](StackDrop.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [StackFlip](StackFlip.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.
- [WaveGrid](WaveGrid.md): Nine CSS 3D loaders built from the slanted pixel, with pause and reduced-motion behaviour.

## Lab recipes

- [Loader](https://tutn.io/lab/loader): Nine CSS 3D figures built from the slanted pixel, one component: pick a variant and the stage redraws, in any theme. SwiftUI twin: `SlantLoader`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
