# Label

A form label in the kit's type. On its own it names a control through `htmlFor`; inside a Field, use Field.Label, which wires itself. With an `action`, the label and the action share a row: the ref, className and other attributes still go on the <label>.

```tsx
import { Label } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Label](https://tutn.io/lab/slant/docs/label)
- Source: [react/src/forms/Label.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Label.tsx)

## Usage

```tsx
import { Field, Input, Label } from '@tutn/slant'

// On its own, a Label names a control through htmlFor and the control's id.
<Label htmlFor="project" required>Project name</Label>
<Input id="project" required />

// A hint is read as part of the name: "Branch Optional".
<Label htmlFor="branch" hint="Optional">Branch</Label>
<Input id="branch" />

// An action sits at the inline end of the label's line, outside the <label>.
<Label htmlFor="password" action={<a href="/reset">Forgot password?</a>}>Password</Label>
<Input id="password" type="password" />

// disabled only dims the label: disable the control too.
<Label htmlFor="billing" disabled>Billing email</Label>
<Input id="billing" disabled />

// Inside a Field, use Field.Label: it takes hint and action, and wires itself.
<Field>
  <Field.Label hint="Optional">Display name</Field.Label>
  <Input />
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Label`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `required` | `boolean` | — | Marks the control as required with a small mark after the text. The mark is visual only: the control itself says it is required. |
| `disabled` | `boolean` | — | Dims the label to match a disabled control. |
| `hint` | `ReactNode` | — | Muted text after the label's own, such as "Optional". It sits inside the label, so it is read as part of the control's name. |
| `action` | `ReactNode` | — | Something to do about the control, such as a "Forgot password?" link, on the label's line at the inline end. It renders beside the label element, not inside it, so a link or button there stays its own control. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `LabelHTMLAttributes<HTMLLabelElement>` | — | htmlFor, id, className, style, other attributes and the ref go on the <label>, also when an action puts it in a row with the action. |

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Input](Input.md): A single-line text field.

## Styles

Classes: `sl-label`, `sl-label-action`, `sl-label-hint`, `sl-label-required`, `sl-label-row`.

Tokens its styles read: `--sl-danger`, `--sl-disabled-opacity`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-md`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
