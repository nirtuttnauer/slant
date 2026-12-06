# Button

A clickable control in three variants, five tones and three sizes. It defaults to type="button", so it never submits a form by accident.

```tsx
import { Button } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Button](https://tutn.io/lab/slant/docs/button)
- Source: [react/src/primitives/Button.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Button.tsx)

## Usage

```tsx
import { Button } from '@tutn/slant'

<Button variant="primary">Deploy</Button>
<Button>Secondary</Button>
<Button variant="ghost" size="sm">Ghost</Button>
<Button variant="primary" size="lg">Get started</Button>

// tone is the colour: a danger fill is a destructive action.
<Button variant="primary" tone="danger">Delete project</Button>
<Button tone="danger">Discard draft</Button>

// Loading shows a small Spinner and sets aria-busy and aria-disabled. The
// button keeps focus, and clicks are ignored until it finishes.
<Button variant="primary" loading={saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</Button>

// Icon-only buttons are square; give them a label.
<Button icon aria-label="Add"><PlusIcon /></Button>

// asChild renders your link (or a router's Link) with the button's look.
<Button asChild variant="primary"><a href="/docs">Read the docs</a></Button>

<Button fullWidth type="submit">Continue</Button>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Button`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'secondary', or the ButtonGroup's` | Emphasis: a solid fill in the tone's colour, a raised surface, or no background. |
| `tone` | `Tone` | `'accent'` | Semantic colour. `primary` fills with it, so `tone="danger" variant="primary"` is a destructive button; `secondary` and `ghost` take it as their text and border colour. With `accent` and `neutral` they keep their usual look. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md', or the ButtonGroup's` | Height on the control scale: 28, 34 or 40px at regular density. `lg` also sets larger text and padding. |
| `icon` | `boolean` | — | A square button holding only an icon; give it an aria-label. |
| `loading` | `boolean` | — | Shows a small Spinner before the label, in the button's text colour, and sets aria-busy and aria-disabled. The button keeps focus, so a screen reader stays on it, but clicks are ignored until loading ends. |
| `fullWidth` | `boolean` | — | Stretches the button to the width of its container. |
| `asChild` | `boolean` | — | Renders the single child (a link, a router's Link) instead of a button, with the button's class, data attributes and handlers merged onto it. No `type` is added, and `disabled` becomes aria-disabled, which a link understands. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Never submits a form by accident. Not added with asChild. |
| `disabled` | `boolean` | `false` | The native attribute: the button leaves the tab order. With asChild it becomes aria-disabled. |
| `…rest` | `ButtonHTMLAttributes` | — | onClick, aria-* and every other button attribute pass through; a ref reaches the button element, or the child with asChild. |

## Notes

`loading` is not `disabled`: it keeps the button focused, so keyboard and screen reader users don't lose their place, and looks disabled through `aria-disabled`. Use `disabled` for a button that can't be used at all yet. The busy mark is a small, decorative [Spinner](https://tutn.io/lab/slant/docs/spinner) in the button's text colour; the label stays the button's name, so change it ("Saving…") if the wait needs words.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves between buttons |
| Enter / Space | presses the focused button |

## Accessibility

- Pressed counts announce through a live region.
- Icons are hidden from assistive technology; the text carries the meaning.

## Lab recipes

- [Buttons & badges](https://tutn.io/lab/buttons-and-badges): Primary, secondary, and ghost buttons beside status badges, all drawn from the same tokens. SwiftUI twin: `ButtonsAndBadges`.

## Styles

Classes: `sl-btn`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-control-lg`, `--sl-control-md`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-fast`, `--sl-duration-slow`, `--sl-font-sans`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`, `--sl-tone`, `--sl-tone-soft`, `--sl-tone-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
