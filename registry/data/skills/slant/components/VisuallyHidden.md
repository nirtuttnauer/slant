# VisuallyHidden

Text for screen readers only.

```tsx
import { VisuallyHidden } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Visually hidden](https://tutn.io/lab/slant/docs/visually-hidden)
- Source: [react/src/primitives/VisuallyHidden.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/VisuallyHidden.tsx)

## Usage

```tsx
import { Button, TrashIcon, VisuallyHidden } from '@tutn/slant'

// The hidden text names the button; the icon is aria-hidden.
<Button icon><TrashIcon /><VisuallyHidden>Delete checkpoint</VisuallyHidden></Button>

// Extra words where the visible ones lean on what's around them.
<Button size="sm">Retry<VisuallyHidden> handoff.md</VisuallyHidden></Button>

// as picks the element: a legend for a fieldset, a caption for a table.
<fieldset>
  <VisuallyHidden as="legend">Choose a plan</VisuallyHidden>
  …
</fieldset>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `VisuallyHidden`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `as` | `'span' \| 'p' \| 'legend' \| 'label' \| 'caption' \| 'div'` | `'span'` | The element to render: a legend for a fieldset, a caption for a table, a label for a control. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, id and every other attribute go on the element, and a ref reaches it. With an id, a control can point at it through aria-labelledby or aria-describedby. |

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-sr`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
