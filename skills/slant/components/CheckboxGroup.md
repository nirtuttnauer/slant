# CheckboxGroup

A group of checkboxes whose value is the list of checked values. Pass `options`, or `<Checkbox value="…">` children, which take their checked state, name, look and disabled state from the group. A group control: inside a Field the field's label names it (aria-labelledby) and its description and error describe it, while the boxes inside leave the field alone.

```tsx
import { CheckboxGroup } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Checkbox group](https://tutn.io/lab/slant/docs/checkbox-group)
- Source: [react/src/forms/Checkbox.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Checkbox.tsx)

## Usage

```tsx
import { Checkbox, CheckboxGroup, Field } from '@tutn/slant'

const channelOptions = [
  { value: 'email', label: 'Email', description: 'A digest every morning' },
  { value: 'push', label: 'Push' },
  { value: 'sms', label: 'SMS', description: 'On the Team plan', disabled: true },
]

// Controlled: the value is the list of checked values, in the boxes' order.
const [channels, setChannels] = useState<string[]>(['email'])
<CheckboxGroup label="Notify me by" options={channelOptions} value={channels} onValueChange={setChannels} />

// Uncontrolled and composed: the boxes take their state, name, variant, size
// and disabled state from the group, and a form gets FormData.getAll('labels').
<CheckboxGroup label="Labels" name="labels" defaultValue={['web']} orientation="horizontal">
  <Checkbox value="design">Design</Checkbox>
  <Checkbox value="web">Web</Checkbox>
</CheckboxGroup>

// Cards in a row share it in equal columns.
<CheckboxGroup label="Backups" variant="card" orientation="horizontal" options={backups} defaultValue={['daily']} />

// In a Field, the field's label names the group, and its description and error describe it.
<Field invalid={channels.length === 0} required>
  <Field.Label>Notify me by</Field.Label>
  <CheckboxGroup options={channelOptions} value={channels} onValueChange={setChannels} name="channels" />
  <Field.Error>Choose a channel.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `CheckboxGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` | — | The checked values. Pass it to control the group; leave it out to let the group keep its own. |
| `defaultValue` | `string[]` | `[]` | The values an uncontrolled group starts with. |
| `onValueChange` | `(value: string[]) => void` | — | Called with the new list when a box is toggled. It keeps the boxes' order on the page (the options' order), not the order they were clicked in. |
| `options` | `readonly CheckboxOption[]` | — | The boxes, for uniform content. Leave it out and pass `<Checkbox value="…">` children instead. |
| `label` | `string` | — | The group's accessible name. Inside a Field, the field's label names it instead. |
| `name` | `string` | — | The name every box submits its value under, so `FormData.getAll(name)` lists the checked ones. |
| `form` | `string` | — | The id of the form the boxes belong to, when the group sits outside it. |
| `variant` | `'default' \| 'card'` | `'default'` | The boxes' look: see Checkbox's `variant`. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | A column of boxes, or a row that wraps (cards share the row in equal columns). |
| `size` | `'sm' \| 'md'` | `'md'` | The boxes' size: see Checkbox's `size`. |
| `disabled` | `boolean` | — | Disables every box. |
| `required` | `boolean` | — | Marks the group required (`data-required`, and the Field label's mark). No single box becomes required: checking at least one is your validation. |
| `invalid` | `boolean` | — | Marks the group (`data-invalid`) and its boxes invalid. Inside a Field, the field's `invalid` does this. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `CheckboxOption` | `{ value, label, description?, disabled? }` | — | One entry of `options`: the value it adds to the list and submits, its label, a hint under it, and whether it is disabled. |
| `Checkbox (child)` | `CheckboxProps with value` | — | The composed form. A Checkbox with a `value` is checked while the group's value holds it, takes the group's name, form, variant and size unless it sets its own, and is disabled while the group is. Its own onCheckedChange still fires. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the group's root, which has role="group". |

## Notes

A horizontal group of plain boxes is a row that wraps. A horizontal group of cards shares its row in equal columns that wrap below `--sl-checkbox-card-min` (10rem).

## Related

- [Checkbox](Checkbox.md): A checkbox: a visually hidden native input inside a <label>, drawn as the slanted square, with its label and description beside it.
- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-checkbox-group`, `sl-checkbox-input`.

Tokens its styles read: `--sl-checkbox-card-min`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-space-lg`, `--sl-space-sm`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
