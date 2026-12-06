# Checkbox

A checkbox: a visually hidden native input inside a <label>, drawn as the slanted square, with its label and description beside it. The ref and every input attribute (name, value, form, required, aria-*) reach the input; className and style go on the label. Inside a Field it takes the field's id, description, error and states; inside a CheckboxGroup, its checked state.

```tsx
import { Checkbox } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Checkbox](https://tutn.io/lab/slant/docs/checkbox)
- Source: [react/src/forms/Checkbox.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Checkbox.tsx)

## Usage

```tsx
import { Checkbox, Field } from '@tutn/slant'

// Controlled: checked and onCheckedChange.
const [autosave, setAutosave] = useState(true)
<Checkbox checked={autosave} onCheckedChange={setAutosave}>Auto-save drafts</Checkbox>

// 'indeterminate' draws the dash, for a parent box over a partly checked list.
// A click on it reports true.
const all = picked.length === files.length ? true : picked.length > 0 ? 'indeterminate' : false
<Checkbox checked={all} onCheckedChange={next => setPicked(next ? files : [])}>Attach all files</Checkbox>

// Uncontrolled: it keeps its own state from defaultChecked. A description sits
// under the label, and the card variant makes the whole row the target.
<Checkbox defaultChecked variant="card" description="Kept for 30 days">Daily snapshots</Checkbox>

// In a form it submits its value ("on" unless you set one) under name while checked.
<Checkbox name="sync" value="yes" defaultChecked>Sync</Checkbox>

// In a Field, the box takes the field's description, error and states; its text still names it.
<Field invalid={!agreed} required>
  <Checkbox checked={agreed} onCheckedChange={setAgreed} name="terms">I agree to the terms</Checkbox>
  <Field.Error>Agree to the terms to continue.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Checkbox`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean \| 'indeterminate'` | — | Whether the box is checked, or `'indeterminate'` for a parent box whose children are partly checked. Pass it to control the box; leave it out to let the box keep its own state. Inside a CheckboxGroup the group's value decides. |
| `defaultChecked` | `boolean \| 'indeterminate'` | `false` | The state an uncontrolled box starts in. |
| `onCheckedChange` | `(checked: boolean) => void` | — | Called with the next state when a click or Space toggles the box. An indeterminate box reports `true`. |
| `children` | `ReactNode` | — | The visible label beside the box, which names it. |
| `description` | `ReactNode` | — | A line of hint text under the label, read as the box's description. |
| `variant` | `'default' \| 'card'` | `'default', or the group's` | `default` is a box and a label; `card` is a bordered row that is one big click target and fills with the accent while checked. |
| `size` | `'sm' \| 'md'` | `'md', or the group's` | `md` is a 16px box with 13px text; `sm` a 14px box with 12px text. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes<HTMLInputElement>` | — | name, value, form, required, aria-* and the other input attributes, and the ref, reach the native checkbox. className and style go on the <label> around it. |

## Notes

A checkbox is a choice the form sends later. For a setting that applies the moment it changes, use a [switch](https://tutn.io/lab/slant/docs/switch); for one choice out of several, a [radio group](https://tutn.io/lab/slant/docs/radio-group); for several boxes with one value, a [checkbox group](https://tutn.io/lab/slant/docs/checkbox-group).

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-checkbox`, `sl-checkbox-body`, `sl-checkbox-box`, `sl-checkbox-check`, `sl-checkbox-dash`, `sl-checkbox-description`, `sl-checkbox-input`, `sl-checkbox-label`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-accent-text`, `--sl-bg`, `--sl-checkbox-box`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-space-3xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
