# Chip

A small chip for status, filters and tags. It renders a plain span; with onClick, a button; selectable, a toggle button (aria-pressed). Removable, it adds a × button, and when it is also pressable the span holds two sibling buttons, the chip's own and the remove one, never one inside the other. The ref goes to the outermost element in every shape.

```tsx
import { Chip } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Chip](https://tutn.io/lab/slant/docs/chip)
- Source: [react/src/controls/Chip.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/Chip.tsx)

## Usage

```tsx
import { Chip } from '@tutn/slant'

// A status: a span with a leading indicator in the chip's tone.
<Chip tone="accent" indicator="dots">Working</Chip>
<Chip tone="warning" indicator="pulse">Waiting on you</Chip>
<Chip tone="danger" indicator="pixel">Stalled</Chip>
<Chip tone="success" indicator="check">Done</Chip>
<Chip>Queued</Chip>                  // neutral, no indicator

// With onClick it renders a <button type="button">.
<Chip tone={look.tone} indicator={look.indicator} onClick={advance}
  aria-label={`${label}. Change state`}>{label}</Chip>

// Selectable: a toggle button (aria-pressed) with a check while selected.
<Chip selected={design} onSelectedChange={setDesign}>Design</Chip>
<Chip defaultSelected>Web</Chip>     // uncontrolled

// Removable: a × button named "Remove urgent". Backspace and Delete remove too.
<Chip onRemove={() => setTags(tags.filter(tag => tag !== 'urgent'))}>urgent</Chip>
<Chip removeLabel="Retirer" onRemove={drop}>web</Chip>   // "Retirer web"

// Both: two sibling buttons in one span, the chip's own and the ×.
<Chip selected={ios} onSelectedChange={setIos} onRemove={removeIos}>iOS</Chip>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Chip`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone` | `'neutral'` | The chip's colour: its text and indicator read the tone. |
| `indicator` | `'none' \| 'dots' \| 'pixel' \| 'pulse' \| 'check'` | `'none', or 'check' while a selectable chip is selected` | A leading mark in the chip's colour: typing dots, a pixel, a pulsing pixel, or a check. |
| `selected` | `boolean` | — | Whether a selectable chip is selected. Passing this, `defaultSelected` or `onSelectedChange` makes the chip a toggle button (aria-pressed); leave `selected` out to let the chip keep its own state. |
| `defaultSelected` | `boolean` | — | The state an uncontrolled selectable chip starts in. |
| `onSelectedChange` | `(selected: boolean) => void` | — | Called with the next state when a click, Space or Enter toggles a selectable chip. |
| `onRemove` | `() => void` | — | Makes the chip removable: a small × button after its text, which calls this, as do Backspace and Delete on the chip's buttons. |
| `removeLabel` | `string` | `messages.remove` | The remove button's name, read before the chip's text ("Remove Design"). |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onClick` | `MouseEventHandler` | — | Makes the chip a <button type="button">. On a selectable chip it runs before the toggle; call preventDefault to keep the state. |
| `…rest` | `ButtonHTMLAttributes` | — | className, style, aria-* and every other attribute go on the root, and so does the ref. The root is a <span>; with onClick or selectable, a <button>; removable, the <span> that holds the buttons, so there they don't reach the chip's own button. |

## Notes

### Shapes

The props pick the element. With no handler a chip is a `span`, and `onClick` makes it a `button`. Any of `selected`, `defaultSelected` or `onSelectedChange` makes it a toggle button: selected, it takes the accent's soft fill and border and shows a check, unless you set an `indicator`. `onRemove` adds a × button after the text. A removable chip that is also clickable or selectable is a `span` holding two sibling buttons, the chip's own and the ×, so no button sits inside another. The ref always reaches the outermost element.

For a set of filters with one tab stop and arrow keys, use a [ToggleGroup](https://tutn.io/lab/slant/docs/toggle-group). For a static label, use a [Badge](https://tutn.io/lab/slant/docs/badge).

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the action button |
| Enter / Space | advances the demo state |

## Accessibility

- The state is written out in the chip, not conveyed by colour alone.

## Lab recipes

- [Agent status](https://tutn.io/lab/agent-status): A list of coding agents with a chip for each state: thinking, waiting, done, or blocked. SwiftUI twin: `AgentStatusList`.

## Styles

Classes: `sl-chip`, `sl-chip-label`, `sl-chip-main`, `sl-chip-pulse`, `sl-chip-remove`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-fast`, `--sl-duration-slow`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-space-3xs`, `--sl-surface-2`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
