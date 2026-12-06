# Field

A form field: a label, a control, a description and an error, wired together. Any Slant control inside it (Input, Textarea, Checkbox, RadioGroup, Switch and the rest) takes the field's id, aria-describedby, aria-invalid, disabled and required, so the parts need no ids from you.

```tsx
import { Field } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Field](https://tutn.io/lab/slant/docs/field)
- Source: [react/src/forms/Field.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Field.tsx)

## Usage

```tsx
import { CheckboxGroup, Field, Input, Switch } from '@tutn/slant'

// The parts need no ids: the field generates them and wires the control inside.
<Field invalid={!valid} required>
  <Field.Label>Workspace</Field.Label>
  <Input value={name} onChange={event => setName(event.target.value)} />
  <Field.Description>Lowercase letters, digits and dashes.</Field.Description>
  <Field.Error>Use three characters or more.</Field.Error>
</Field>

// Field.Label takes Label's hint and action.
<Field>
  <Field.Label hint="Optional">Display name</Field.Label>
  <Input />
</Field>

// Horizontal: the label beside a switch or a short input.
<Field orientation="horizontal">
  <Field.Label>Auto-save</Field.Label>
  <Switch defaultChecked onCheckedChange={save} />
</Field>

// The field's states reach the control. A state on the control itself wins.
<Field disabled>
  <Field.Label>Region</Field.Label>
  <Input defaultValue="eu-west" />
</Field>

// A control's own id is kept, and the label follows it.
<Field><Field.Label>Email</Field.Label><Input id="signup-email" type="email" /></Field>

// A group control is named by the label and described by the description and error.
<Field invalid={channels.length === 0} required>
  <Field.Label>Notify me by</Field.Label>
  <CheckboxGroup options={channelOptions} value={channels} onValueChange={setChannels} />
  <Field.Error>Choose a channel.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Field`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `invalid` | `boolean` | `false` | Marks the control invalid (aria-invalid) and shows `Field.Error`. |
| `disabled` | `boolean` | `false` | Disables the control and dims the label. |
| `required` | `boolean` | `false` | Makes the control required, and marks the label. |
| `readOnly` | `boolean` | `false` | Makes the control read-only. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | The label above the control, or beside it (for a switch or a short input). |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Field.Label` | `LabelProps without htmlFor, required, disabled` | — | The label. It points at the control with `for` (or, for a group control, names the group through aria-labelledby), shows the required mark while the field is required, and dims while the control is disabled. `hint` and `action` work as on Label. |
| `Field.Description` | `HTMLAttributes<HTMLParagraphElement>` | — | Hint text under the control, in its aria-describedby while it is mounted. |
| `Field.Error` | `HTMLAttributes<HTMLParagraphElement>` | — | The error message. It renders only while the field is invalid, and then joins the control's aria-describedby after the description. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on each part's own element: the field's div, the <label>, and the two paragraphs. A part given its own id keeps it, and the control points at that id instead. |

## Notes

### What the control gets

Every Slant form control inside a Field ([Input](https://tutn.io/lab/slant/docs/input), [Textarea](https://tutn.io/lab/slant/docs/textarea), [NumberInput](https://tutn.io/lab/slant/docs/number-input), [SearchField](https://tutn.io/lab/slant/docs/search-field), [Switch](https://tutn.io/lab/slant/docs/switch), [Checkbox](https://tutn.io/lab/slant/docs/checkbox), [FileDrop](https://tutn.io/lab/slant/docs/file-drop) and the group controls) takes the field's id, `aria-describedby` and `aria-invalid`, and its `disabled`, `required` and `readOnly` states where the control has them. A state given to the control itself wins over the field's: `<Input disabled={false} />` stays enabled in a disabled field, and the label dims with the control, not with the field.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves through the fields, the plan, the checkboxes and Create account |
| ← / → / ↑ / ↓ | moves the plan while a plan has focus |
| Space | toggles the focused checkbox or the password toggle |
| Enter | submits the form from a text field |

## Accessibility

- Each error is linked to its control through `aria-describedby` only while it shows, and the control is `aria-invalid`.
- A status region counts the fields that need attention, then confirms the account; focus moves to the first problem, or to Start over.
- Required fields carry `required`; the mark after a label is visual only.

## Related

- [CheckboxGroup](CheckboxGroup.md): A group of checkboxes whose value is the list of checked values.
- [Input](Input.md): A single-line text field.
- [Switch](Switch.md): An on/off switch with a slanted pixel knob.

## Lab recipes

- [Sign-up form](https://tutn.io/lab/sign-up-form): A sign-up form built from Fields: name, email, a password you can reveal, a plan and the terms, each checked when you submit. SwiftUI twin: `SignUpForm`.

## Styles

Classes: `sl-field`, `sl-field-description`, `sl-field-error`, `sl-field-error-mark`, `sl-field-label`.

Tokens its styles read: `--sl-danger`, `--sl-font-size-sm`, `--sl-muted`, `--sl-slant`, `--sl-space-md`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
