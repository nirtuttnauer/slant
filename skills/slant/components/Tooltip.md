# Tooltip

A short description of its trigger, shown on hover and on keyboard focus after a delay, and hidden on leave, blur, a press of the trigger or Escape. The tooltip element is always rendered (hidden while closed), so the trigger's aria-describedby always resolves. The ref, className, style and other attributes go on the tooltip element, not the trigger.

```tsx
import { Tooltip } from '@tutn/slant'
```

- Group: overlays. Since 0.6.0, stable.
- Docs: [Tooltip](https://tutn.io/lab/slant/docs/tooltip)
- Source: [react/src/overlays/Tooltip.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/overlays/Tooltip.tsx)

## Usage

```tsx
import { Button, Tooltip } from '@tutn/slant'

// The tooltip describes; the trigger keeps its own name. An icon-only
// trigger needs its own aria-label.
<Tooltip content="Copies the share link">
  <Button icon aria-label="Copy link"><LinkIcon /></Button>
</Tooltip>

// It keeps its own state; pass open and onOpenChange to control it, or
// disabled to keep it from showing.
<Tooltip content="Saved 2 minutes ago" placement="bottom" delay={300} open={open} onOpenChange={setOpen}>
  <Button>Save</Button>
</Tooltip>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Tooltip`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `ReactNode` | **required** | What the tooltip says: a short description of the trigger. It is added to the trigger's description, never used as its name. |
| `children` | `ReactElement` | **required** | The trigger: one element that takes a ref and pointer and focus handlers, such as a Button. It keeps its own accessible name, so an icon-only trigger needs its own aria-label. |
| `placement` | `Placement` | `'top'` | The side of the trigger the tooltip sits on. It flips to the other side when this one lacks room. |
| `delay` | `number` | `500` | How long the pointer or keyboard focus rests on the trigger before the tooltip shows, in milliseconds. Skipped while another tooltip shows or just after one hid. |
| `open` | `boolean` | — | Whether the tooltip shows. Pass it with onOpenChange to control it; leave it out and the tooltip keeps its own state. |
| `defaultOpen` | `boolean` | `false` | Whether the tooltip starts shown, when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the new state whenever the tooltip asks to show or hide. |
| `disabled` | `boolean` | `false` | Never shows the tooltip. The trigger keeps its handlers and its description. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, id, className, style and other attributes go on the tooltip element (role="tooltip"), not the trigger. The trigger is your child element, which takes its own props. |

## Notes

A tooltip only ever describes its trigger. The trigger’s `aria-describedby` gains the tooltip’s id, after any id it already had, and its accessible name stays its own: an icon-only button still needs an `aria-label`, and the tooltip should add something the name doesn’t say. The tooltip element is rendered even while hidden, so the description always resolves. Nothing interactive belongs in a tooltip; use a Popover for that.

It shows after `delay` (500ms) when a mouse or pen rests on the trigger, or when the trigger gets keyboard focus (`:focus-visible`), so a click or a touch never brings it up. While one tooltip shows, or for a moment after it hid, the next shows without the wait and the first hides at once, so a pointer moving along a toolbar meets one at a time. It hides when the pointer leaves, after a short grace in which the pointer can move onto the tooltip and stay there; on blur; on a press of the trigger; and on Escape, which only the topmost layer answers, so Escape on a tooltip inside a popover or dialog hides the tooltip and leaves the rest open. `disabled` keeps it from showing and changes nothing else.

The tooltip renders in a portal above popovers and menus, carrying its root’s theme and direction. It sits on the side `placement` names, flips when that side lacks room, slides to stay in view, and follows the trigger when anything scrolls.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-tooltip`, `sl-tooltip-layer`.

Tokens its styles read: `--sl-duration-fast`, `--sl-ease-out`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-radius-small`, `--sl-shadow-sm`, `--sl-space-2xs`, `--sl-space-sm`, `--sl-surface-2`, `--sl-text`, `--sl-z-tooltip`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
