# ErrorSummary

A form's errors at its top, each a link to its field (the GOV.UK pattern): a danger-bordered panel with a heading and a list of links, inside an alert so it is read when it appears. It takes focus when it appears and after each submit. The ref, className, style and other attributes go on the root.

```tsx
import { ErrorSummary } from '@tutn/slant'
```

- Group: feedback. Since 0.17.0, stable.
- Docs: [Error summary](https://tutn.io/lab/slant/docs/error-summary)
- Source: [react/src/feedback/ErrorSummary.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/ErrorSummary.tsx)

## Usage

```tsx
import { ErrorSummary, Field, Input } from '@tutn/slant'

// After a submit: the errors, each pointing at its field by id. submitCount
// moves focus back to the summary after every failed submit.
<form noValidate onSubmit={publish}>
  <ErrorSummary submitCount={submits} errors={[
    { field: 'title', message: 'Enter a title' },
    { field: 'slug', message: 'This slug is taken' },
  ]} />
  <Field invalid={!!titleError}>
    <Field.Label>Title</Field.Label>
    <Input id="title" value={title} onChange={…} />
    <Field.Error>{titleError}</Field.Error>
  </Field>
  …
</form>

// A field can be a control's name in the same form instead of an id: the link
// then goes to the control carrying it (for a Select or a Switch, the visible
// control next to its hidden input).
<ErrorSummary errors={[{ field: 'duration', message: 'Choose a duration' }]} />

// Your own heading and a line under it, at the level the page needs.
<ErrorSummary errors={errors} headingLevel={3}
  title="The post wasn’t published" description="Fix these and publish again." />

// Errors that arrive without the reader's doing (a server's, on load) leave
// focus where it is; the next failed submit still moves it to the summary.
<ErrorSummary errors={serverErrors} autoFocus={false} submitCount={submits} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ErrorSummary`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `errors` | `readonly ErrorSummaryItem[]` | **required** | The form's errors, in the order of the fields. While the list is empty the summary renders nothing. |
| `title` | `ReactNode` | `messages.errorSummaryTitle(count): "There is a problem", "There are 2 problems"` | The heading over the list, which also names the summary. |
| `description` | `ReactNode` | — | A line under the heading, before the list: what happened, or what the reader can do. |
| `headingLevel` | `2 \| 3 \| 4` | `2` | The heading's level, to fit the page's outline. |
| `submitCount` | `number` | — | The number of times the form was submitted. Each change moves focus to the summary again while it has errors, so a second failed submit lands the reader on the list again. |
| `autoFocus` | `boolean` | `true` | Moves focus to the summary when it appears with errors (on mount with errors, or when the list stops being empty). Turn it off for errors that arrive without the reader's doing, such as a server's on load; a change of `submitCount` still moves focus. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ErrorSummaryItem` | `{ field: string; message: ReactNode }` | — | One error: `field` is an element id, else the name of a control in the same form (then in the document); `message` is the link’s text. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root, the element that takes focus. |

## Notes

### When it shows

The summary renders nothing while `errors` is empty, so it can sit at the top of the form from the start. Fill it on submit, not as the reader types: a list that rewrites itself under each keystroke would be read out again and again. Clear an error from the list on the next submit, and from its Field as soon as it is fixed, if you like.

### Following a link

A click or Enter on a link keeps the browser from jumping to the hash and does the move itself. It looks the target up by id, then by `name` inside the summary’s closest `<form>`, then by name anywhere in the document. A name that only a hidden input carries points at that input’s parent, so focus goes to the visible control beside it. A link whose target is gone does nothing.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Input](Input.md): A single-line text field.

## Styles

Classes: `sl-error-summary`, `sl-error-summary-description`, `sl-error-summary-head`, `sl-error-summary-link`, `sl-error-summary-list`, `sl-error-summary-title`, `sl-field`.

Tokens its styles read: `--sl-danger`, `--sl-danger-soft`, `--sl-error-summary-indent`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
