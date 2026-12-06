# SecretInput

A field for a token, key or password: masked until the reveal toggle shows it, in monospace, with an optional copy button. It is an InputGroup: the ref and other attributes reach the <input>, className and style the group.

```tsx
import { SecretInput } from '@tutn/slant'
```

- Group: forms. Since 0.15.0, stable.
- Docs: [Secret input](https://tutn.io/lab/slant/docs/secret-input)
- Source: [react/src/forms/SecretInput.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/SecretInput.tsx)

## Usage

```tsx
import { Field, SecretInput } from '@tutn/slant'

// In a Field, uncontrolled: masked, with a reveal toggle and a copy button.
<Field>
  <Field.Label>API key</Field.Label>
  <SecretInput name="key" defaultValue={savedKey} copyable />
</Field>

// A stored value shown once: read-only, and reveal and copy still work.
<SecretInput label="Deploy token" readOnly value={token} copyable />

// Controlled reveal, say to hide the value again when the dialog closes.
const [revealed, setRevealed] = useState(false)
<SecretInput label="Webhook secret" value={secret} onChange={event => setSecret(event.target.value)}
  revealed={revealed} onRevealedChange={setRevealed} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `SecretInput`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `revealed` | `boolean` | — | Whether the value shows as text. Pass it with onRevealedChange to control it; leave it out and the field keeps its own. |
| `defaultRevealed` | `boolean` | `false` | Whether an uncontrolled field starts with its value showing. |
| `onRevealedChange` | `(revealed: boolean) => void` | — | Called with the new state when the reveal toggle is pressed. |
| `copyable` | `boolean` | `false` | Adds a copy button after the reveal toggle, which copies the current value, hidden or not. |
| `label` | `string` | — | The accessible name, unless a Field's label or `aria-labelledby` names the field. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height on the control scale: 28, 34 or 40px at regular density. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes<HTMLInputElement>` | — | The ref and every other attribute (name, value, defaultValue, onChange, placeholder, readOnly, aria-*, handlers) reach the <input>; className and style go on the group. |

## Notes

### Masked, in monospace

The value is set in the monospace face, so a token's characters line up and 0, O, l and 1 tell apart once it shows. The input sets `autoComplete="off"` (unless you pass your own), `spellCheck={false}`, and turns off autocapitalise and autocorrect, so the browser neither offers saved passwords nor rewrites a key.

### Copying

`copyable` adds a copy button that copies the input's current value, hidden or not, controlled or not. Browsers never copy out of a password field, so the input is the copy's fallback only while the value shows: then a refused copy selects the text for the reader to copy themselves. While hidden, a refused copy just says it failed.

On a page with no clipboard at all (served without HTTPS), the copy button is `aria-disabled` while the value is hidden, its tooltip saying copying isn't available here. Once the value shows it is pressable again: a press selects the input's text, and the tooltip says so.

### Read-only values

For a value shown once, such as a token just created, pass `readOnly` and the `value`. The field takes the read-only surface, and reveal and copy work as usual.

It is drawn as an [Input group](https://tutn.io/lab/slant/docs/input-group), like [Search field](https://tutn.io/lab/slant/docs/search-field).

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-secret-input`, `sl-secret-input-action`, `sl-secret-input-field`, `sl-secret-input-reveal`.

Tokens its styles read: `--sl-control-sm`, `--sl-input-group-height`, `--sl-muted`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
