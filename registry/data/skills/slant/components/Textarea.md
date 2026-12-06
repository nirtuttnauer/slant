# Textarea

A multi-line text field, styled like Input. With `autosize` it grows with its content from `rows` to `maxRows` lines, then scrolls; without, it has a vertical resize handle. Inside a Field it takes the field's id, description, error, disabled and required states. The ref and every attribute reach the <textarea>.

```tsx
import { Textarea } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Textarea](https://tutn.io/lab/slant/docs/textarea)
- Source: [react/src/forms/Textarea.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Textarea.tsx)

## Usage

```tsx
import { Field, Textarea } from '@tutn/slant'

// Controlled: value and onChange, as a native textarea.
const [notes, setNotes] = useState('')
<Textarea value={notes} onChange={event => setNotes(event.target.value)} aria-label="Notes" />

// Uncontrolled: a defaultValue, read from the form or a ref.
<Textarea name="notes" defaultValue="First draft" rows={5} ref={notesRef} aria-label="Notes" />

// Autosize: from rows lines up to maxRows, then it scrolls.
<Textarea autosize rows={2} maxRows={8} aria-label="Message" />

// In a Field: the label, description and error are wired for you.
<Field invalid={tooLong}>
  <Field.Label>Hand-off notes</Field.Label>
  <Textarea autosize maxRows={6} value={notes} onChange={event => setNotes(event.target.value)} />
  <Field.Description>Up to 280 characters.</Field.Description>
  <Field.Error>Trim it to 280 characters.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Textarea`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `number` | `3` | The visible lines of text: the height, or with `autosize` the smallest height. |
| `autosize` | `boolean` | `false` | Grows the textarea with its content, from `rows` lines up to `maxRows`, and drops the resize handle. |
| `maxRows` | `number` | `no limit` | With `autosize`, the most lines it grows to before it scrolls. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this and points the textarea at its error. |
| `mono` | `boolean` | — | Monospace text, for code, logs and keys. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `TextareaHTMLAttributes` | — | value, defaultValue, onChange, name, placeholder, maxLength and every other textarea attribute pass through; the ref reaches the <textarea>, which is the root. |

## Notes

It is a native `<textarea>`, so typing, selection, undo and form submission are the browser's. Without `autosize` it is `rows` lines tall (three by default) with a vertical resize handle. With it, the height follows the text, including lines that wrap, from `rows` to `maxRows`; past that it scrolls. It re-measures when the value changes, controlled or typed, and when its width changes. Autosize sets the textarea's inline `height`, so don't set one yourself.

Name it with a [Field](https://tutn.io/lab/slant/docs/field) label, or with `aria-label` when there is no visible one. For a single line use [Input](https://tutn.io/lab/slant/docs/input).

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves from the text to the checkbox, Cancel and Send |
| ⌘ / Ctrl + Enter | sends from the text, where Enter is a new line |
| Space | toggles Include a screenshot |
| Escape | closes the sheet and discards the draft |

## Accessibility

- The sheet is named by its title, and the text takes focus when it opens; focus returns to Send feedback… when it closes.
- The count is read as the text’s description, and announced politely only in the last 50 characters, once typing pauses.
- The outcome lands in a status region.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Lab recipes

- [Feedback](https://tutn.io/lab/feedback): A feedback sheet on Slant’s Dialog: a recessed Textarea well that grows as you write, a character count, a screenshot option, and Send. SwiftUI twin: `FeedbackSheet`.

## Styles

Classes: `sl-textarea`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-lg`, `--sl-line-field`, `--sl-muted`, `--sl-radius-small`, `--sl-space-md`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
