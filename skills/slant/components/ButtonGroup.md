# ButtonGroup

Related buttons in one group: spaced apart, or attached into a single bar. The buttons inside take the group's size and variant as their defaults; an Input, a ButtonGroup.Text cell and a ButtonGroup.Separator can sit between them.

```tsx
import { ButtonGroup } from '@tutn/slant'
```

- Group: controls. Since 0.5.0, stable.
- Docs: [Button group](https://tutn.io/lab/slant/docs/button-group)
- Source: [react/src/controls/ButtonGroup.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/ButtonGroup.tsx)

## Usage

```tsx
import { Button, ButtonGroup, Input } from '@tutn/slant'

// Spaced: a set of related actions, named for assistive technology.
<ButtonGroup label="Draft actions">
  <Button>Discard</Button>
  <Button variant="primary">Publish</Button>
</ButtonGroup>

// Attached: one bar with shared borders. Size and variant reach every button,
// unless a button sets its own.
<ButtonGroup attached variant="primary" label="Merge">
  <Button>Merge</Button>
  <ButtonGroup.Separator />
  <Button icon aria-label="More merge options"><ChevronDownIcon /></Button>
</ButtonGroup>

// A text cell and an input join the bar too.
<ButtonGroup attached size="sm" label="Pages">
  <Button icon aria-label="Previous page"><ChevronLeftIcon /></Button>
  <ButtonGroup.Text>2 of 5</ButtonGroup.Text>
  <Button icon aria-label="Next page"><ChevronRightIcon /></Button>
</ButtonGroup>
<ButtonGroup attached label="Share link">
  <Input readOnly defaultValue="tutn.io/t/24" aria-label="Link" />
  <Button>Copy</Button>
</ButtonGroup>

// A column.
<ButtonGroup attached orientation="vertical" size="sm" label="Sort">…</ButtonGroup>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ButtonGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | — | The group's accessible name, for a set of related actions such as "Text alignment". |
| `attached` | `boolean` | `false` | Joins the buttons into one bar with shared borders, instead of spacing them apart. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | A row of buttons, or a column. |
| `size` | `'sm' \| 'md' \| 'lg'` | — | The size every button inside takes, unless it sets its own. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | — | The variant every button inside takes, unless it sets its own. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ButtonGroup.Separator` | `HTMLAttributes<HTMLDivElement>` | — | A hairline between buttons (role="separator", aria-orientation across the group). In an attached bar it sits on the shared border, which matters between solid primary buttons. |
| `ButtonGroup.Text size` | `'sm' \| 'md' \| 'lg'` | `the group's size` | A static, non-focusable cell drawn in a button's box, for a count ("1 of 5") or a unit; it takes the attached corners like a button. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on each part's own element: the role="group" div, the separator div and the text span. |

## Notes

The group is a `role="group"` element named by `label`; give one whenever the buttons belong to a single task ("Text alignment", "Pages"), so a screen reader announces it on the way in. Every button keeps its own tab stop: for a set of options with one tab stop and arrow keys, use a [ToggleGroup](https://tutn.io/lab/slant/docs/toggle-group) instead, which is built on the same context.

Inside a group, a [Button](https://tutn.io/lab/slant/docs/button)'s `size` and `variant` default to the group's, and in an attached group it renders `data-attached` with the group's orientation, which squares its inner corners and overlaps the borders it shares. An [Input](https://tutn.io/lab/slant/docs/input) does the same, so a field can sit between buttons. A hovered or focused member rises above its neighbours so its whole border and focus ring show.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Input](Input.md): A single-line text field.

## Styles

Classes: `sl-btn-group`, `sl-btn-group-separator`, `sl-btn-group-text`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-bg`, `--sl-control-lg`, `--sl-control-md`, `--sl-control-sm`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
