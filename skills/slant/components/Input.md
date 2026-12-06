# Input

A single-line text field. Pair it with a visible label: inside a Field it takes the field's id, description, error, disabled and required states. Inside an InputGroup it is the bare field between the addons; inside an attached ButtonGroup it joins the bar, sharing borders with the buttons.

```tsx
import { Input } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Input](https://tutn.io/lab/slant/docs/input)
- Source: [react/src/primitives/Input.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Input.tsx)

## Usage

```tsx
import { Button, ButtonGroup, Field, Input } from '@tutn/slant'

// Controlled, in a Field: the label, description and error are wired for you.
<Field invalid={name.length < 3} required>
  <Field.Label>Workspace name</Field.Label>
  <Input value={name} onChange={event => setName(event.target.value)} />
  <Field.Description>Shown in the sidebar and in invites.</Field.Description>
  <Field.Error>Three characters or more.</Field.Error>
</Field>

// Uncontrolled: a defaultValue (or nothing), read from the form or a ref.
<Input name="workspace" defaultValue="aftur-web" ref={inputRef} aria-label="Workspace" />

// Sizes on the control scale; htmlSize is the native width in characters.
<Input size="sm" aria-label="Filter" />
<Input size="lg" htmlSize={12} aria-label="Code" />

// In an attached ButtonGroup, the input joins the bar.
<ButtonGroup attached>
  <Input mono defaultValue="sk_live_7f2a…9c1e" readOnly aria-label="API token" />
  <Button>Copy</Button>
</ButtonGroup>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Input`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this and points the input at its error. |
| `mono` | `boolean` | — | Monospace text, for tokens, ids and codes. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height on the control scale: 28, 34 or 40px at regular density. Inside an InputGroup or a ButtonGroup, the group's size. |
| `htmlSize` | `number` | — | The native `size` attribute: the input's width in characters. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes` | — | value, defaultValue, onChange, placeholder, type, name and every other input attribute pass through; the ref reaches the <input>. |

## Notes

`size` is the height on the control scale (28, 34 or 40px at regular density), as on Button; the native `size` attribute, the width in characters, is `htmlSize`. The input fills its container unless it sits in a bar that sizes it.

Give it a visible label: inside a [Field](https://tutn.io/lab/slant/docs/field) it takes the label, the description, the error (while invalid), and the field's disabled, required and read-only states; on its own, name it with a `Label htmlFor` or `aria-label`. Inside an [InputGroup](https://tutn.io/lab/slant/docs/input-group) it is the bare field between the addons and takes the group's size. In an attached [ButtonGroup](https://tutn.io/lab/slant/docs/button-group) it shares borders with the buttons beside it and takes the group's size. For one-time codes use [Code input](https://tutn.io/lab/slant/docs/code-input); for numbers, [Number input](https://tutn.io/lab/slant/docs/number-input); for search, [Search field](https://tutn.io/lab/slant/docs/search-field); for several lines, [Textarea](https://tutn.io/lab/slant/docs/textarea).

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [ButtonGroup](ButtonGroup.md): Related buttons in one group: spaced apart, or attached into a single bar.
- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-input`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-control-lg`, `--sl-control-md`, `--sl-control-sm`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-line-field`, `--sl-muted`, `--sl-radius-small`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
