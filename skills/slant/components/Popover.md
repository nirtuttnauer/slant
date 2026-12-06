# Popover

A non-modal panel anchored to its trigger: filters, a share sheet, a short form. The panel renders in a portal, so no overflow or stacking context clips it, and it flips and slides to stay in view. Opening moves focus in; Escape, a press outside or focus leaving closes it, and Tab out of either end moves on as if the panel sat right after the trigger. The root is a context provider and renders no element.

```tsx
import { Popover } from '@tutn/slant'
```

- Group: overlays. Since 0.6.0, stable.
- Docs: [Popover](https://tutn.io/lab/slant/docs/popover)
- Source: [react/src/overlays/Popover.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/overlays/Popover.tsx)

## Usage

```tsx
import { Popover } from '@tutn/slant'

// The root renders no element: it holds the state and ties the parts together.
<Popover placement="bottom-start">
  <Popover.Trigger>Filters</Popover.Trigger>
  <Popover.Content>
    <FilterFields />
    <Popover.Close variant="primary">Done</Popover.Close>
  </Popover.Content>
</Popover>

// It keeps its own open state, starting from defaultOpen; pass open and
// onOpenChange to control it.
<Popover open={open} onOpenChange={setOpen}>
  <Popover.Trigger asChild><a href="/share">Share</a></Popover.Trigger>
  <Popover.Content label="Share this task" initialFocus={linkField}>…</Popover.Content>
</Popover>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Popover`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Whether the panel is open. Pass it with onOpenChange to control the popover; leave it out and it keeps its own state. |
| `defaultOpen` | `boolean` | `false` | Whether the panel starts open, when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the new state whenever the popover opens or closes. |
| `placement` | `Placement` | `'bottom-start'` | The side of the trigger the panel sits on, and the edge it lines up with. Start and end follow the text direction. The panel flips to the other side when this one lacks room, and slides along it to stay in view. |
| `offset` | `number` | `6` | The gap between the trigger and the panel, in pixels. |
| `children` | `ReactNode` | — | Popover.Trigger and Popover.Content, at any depth. The popover renders no element of its own. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Popover.Trigger` | `ButtonProps` | — | The Slant Button that opens and closes the panel; every Button prop works, asChild too. It carries aria-haspopup="dialog", aria-expanded and, while open, aria-controls. Your onClick runs first and can call preventDefault to stop the toggle. It is the anchor and where focus returns. |
| `Popover.Content` | `{ label?: string; initialFocus?: RefObject<HTMLElement \| null> }` | — | The panel (role="dialog"), rendered in a portal only while open. Named by label, else by the trigger’s text. initialFocus is where focus lands on opening; by default the first tabbable element, else the panel. |
| `Popover.Close` | `ButtonProps` | — | A Slant Button that closes the panel and returns focus to the trigger. Your onClick runs first and can call preventDefault to keep it open. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | Popover itself renders nothing, so it takes no attributes. Each part forwards its ref, className, style and other attributes to its own element: the trigger’s button, the panel’s div, the close button. |

## Notes

Opening moves focus into the panel: to `initialFocus`, else the first tabbable element, else the panel itself. Escape closes it and returns focus to the trigger, as does `Popover.Close`. A press outside closes it and leaves focus where the press put it; focus moving anywhere outside closes it too. Tab moves through the panel as usual, and past its last control closes it and goes on to the control after the trigger (Shift+Tab before the first, to the control before it), so the portal costs nothing in the tab order.

The panel is not modal: the page stays live around it, nothing traps focus, and the scroll is not locked. For a decision the reader must make before going on, use a Dialog. Escape closes only the topmost layer, so a tooltip or menu open inside the panel closes first.

The panel renders in a portal at the end of the body, carrying its root’s theme, direction and density, so an `overflow: hidden` box or a stacking context around the trigger cannot clip it. It hangs from the side `placement` names, `offset` pixels away, flips to the other side when that one lacks room, slides along it to stay in view, and follows the trigger when anything scrolls. Start and end follow the text direction. Without `open` the popover keeps its own state, starting from `defaultOpen`.

## Styles

Classes: `sl-popover`.

Tokens its styles read: `--sl-duration-fast`, `--sl-ease-out`, `--sl-font-size-md`, `--sl-line-strong`, `--sl-radius-small`, `--sl-shadow-md`, `--sl-space-md`, `--sl-space-sm`, `--sl-surface`, `--sl-z-dropdown`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
