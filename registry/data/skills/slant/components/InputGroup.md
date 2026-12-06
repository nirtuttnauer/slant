# InputGroup

One field drawn around an input and its addons: the group takes the border, background, focus and invalid states, and the Input inside goes bare and takes the group's size. A pointer-down on the group's padding or a text addon focuses the input. The ref, className and other attributes go on the group's div.

```tsx
import { InputGroup } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Input group](https://tutn.io/lab/slant/docs/input-group)
- Source: [react/src/forms/InputGroup.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/InputGroup.tsx)

## Usage

```tsx
import { Button, EyeIcon, Field, Input, InputGroup, MailIcon } from '@tutn/slant'

// Text and icon addons: the group draws one field around them and the input.
<InputGroup leading="https://" trailing=".tutn.io">
  <Input aria-label="Workspace address" placeholder="aftur" />
</InputGroup>
<InputGroup leading={<MailIcon size={15} />}>
  <Input type="email" aria-label="Email" />
</InputGroup>

// A button in an addon: one size down from the group (sm in md), ghost.
<InputGroup trailing={<Button variant="ghost" size="sm" icon aria-label="Show password"
  aria-pressed={shown} onClick={() => setShown(!shown)}><EyeIcon size={15} /></Button>}>
  <Input type={shown ? 'text' : 'password'} aria-label="Password" />
</InputGroup>

// In a Field the input inside takes the label, description and error, and
// the group turns red with it. The Input takes the group's size.
<Field invalid={tooHigh}>
  <Field.Label>Monthly budget</Field.Label>
  <InputGroup size="sm" leading="$" trailing="USD">
    <Input value={budget} onChange={event => setBudget(event.target.value)} />
  </InputGroup>
  <Field.Error>Budgets top out at $10,000.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `InputGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `leading` | `ReactNode` | — | An addon before the control: a muted icon or prefix ("https://"), or a small Button. |
| `trailing` | `ReactNode` | — | An addon after the control: a unit, a key hint, or a small Button. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height on the control scale: 28, 34 or 40px at regular density. The Input inside takes the group's size. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The control: an Input, usually. Inside the group it drops its own border and takes the group's size; NumberInput and SearchField are built this way. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, className, style and other attributes go on the group's div. |

## Notes

The group draws the field: the border, the background, the accent border while anything inside has focus (and the focus ring while the input does), the danger border when the input is `aria-invalid`, and the dimmed look when it is disabled. Addons are muted text or icons at the field's padding; an addon holding a control, such as a small [Button](https://tutn.io/lab/slant/docs/button), hugs the edge instead.

A pointer-down on the group's padding or on a text addon puts focus in the input, so the whole field is one click target. Buttons and links in an addon keep their own clicks, and stay in the tab order after the input.

The group itself has no role or name: label the input, with a [Field](https://tutn.io/lab/slant/docs/field) or `aria-label`. An addon's text isn't part of the input's name, so put a unit that matters ("USD", "kg") in the label or the description too.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Input](Input.md): A single-line text field.

## Styles

Classes: `sl-input-group`, `sl-input-group-addon`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-control-lg`, `--sl-control-md`, `--sl-control-sm`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-size-md`, `--sl-input-group-height`, `--sl-input-group-hug`, `--sl-input-group-pad`, `--sl-line-field`, `--sl-muted`, `--sl-radius-small`, `--sl-space-3xs`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
