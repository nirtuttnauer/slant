# SearchField

A search box: a search icon, the query, and a clear button while there is one. Escape clears too, Enter calls onSearch, and a `shortcut` key focuses it from anywhere on the page. It is an InputGroup: the ref and other attributes reach the <input type="search">, className and style the group.

```tsx
import { SearchField } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Search field](https://tutn.io/lab/slant/docs/search-field)
- Source: [react/src/forms/SearchField.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/SearchField.tsx)

## Usage

```tsx
import { Field, SearchField } from '@tutn/slant'

// Controlled: filter as the reader types; Enter calls onSearch.
const [query, setQuery] = useState('')
<SearchField value={query} onValueChange={setQuery} onSearch={runSearch}
  shortcut="/" label="Search tasks" placeholder="Search tasks" />

// Uncontrolled, submitted with a form: the input itself carries the name.
<form role="search" action="/search">
  <SearchField name="q" defaultValue="handoff" />
</form>

// In a Field: the label names it instead of `label`.
<Field>
  <Field.Label>Filter checkpoints</Field.Label>
  <SearchField onValueChange={setFilter} />
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `SearchField`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | The query. Pass it to control the field; leave it out to let the field keep its own. |
| `defaultValue` | `string` | `''` | The query an uncontrolled field starts with. |
| `onValueChange` | `(value: string) => void` | — | Called with the new query as the reader types, and with `''` when the clear button or Escape empties it. |
| `onSearch` | `(value: string) => void` | — | Called with the query when the reader presses Enter. |
| `label` | `string` | `'Search'` | The accessible name, unless a Field's label or `aria-labelledby` names the field. From the root's `messages.search`. |
| `clearLabel` | `string` | `'Clear search'` | The clear button's accessible name. From the root's `messages.clearSearch`. |
| `shortcut` | `string` | — | A single character, such as `/`, that focuses the field from anywhere on the page. Shown as a key hint while the field is empty. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Height on the control scale: 28, 34 or 40px at regular density. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `InputHTMLAttributes<HTMLInputElement>` | — | The ref and every other attribute (name, placeholder, autoFocus, aria-*, handlers) reach the <input type="search">; className and style go on the group. |

## Notes

### Keyboard

- Escape clears the query when there is one, and goes no further, so a dialog around the field stays open. With the field empty it does nothing of its own.
- Enter calls `onSearch` with the query, and still submits a form around the field.
- The `shortcut` key (a single character, such as `/`) focuses the field from anywhere on the page, unless the reader is typing in another field or holds Ctrl, Alt or Meta. It is shown as a key hint while the field is empty, and set as `aria-keyshortcuts`.

### Accessibility

The input has the searchbox role. Its name is `label`, or the root's `messages.search` ("Search"), unless a [Field](https://tutn.io/lab/slant/docs/field)'s label or `aria-labelledby` names it. The clear button appears only while there is a query, is named by `messages.clearSearch`, and stays out of the tab order since Escape does the same; after a click it puts focus back in the field.

It is drawn as an [Input group](https://tutn.io/lab/slant/docs/input-group). For a list of commands rather than a query, see [Command bar](https://tutn.io/lab/slant/docs/command-bar).

## Keyboard

| Keys | Does |
| --- | --- |
| / | focuses the search from anywhere on the page |
| Escape | clears the search |
| ← / → | moves between statuses; Space or Enter presses one |
| Space / Enter | toggles the focused label |
| Backspace / Delete | removes the focused active filter |

## Accessibility

- The status buttons and label chips expose their state with `aria-pressed`.
- The count is a status region ("3 of 8 tasks"), so each change is read out.
- Removing a filter moves focus to the next one, or back to the search when none are left.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Lab recipes

- [Filter bar](https://tutn.io/lab/filter-bar): Search, a status toggle and label chips narrowing a task list as you go, with the active filters as chips you can remove. SwiftUI twin: `FilterBar`.

## Styles

Classes: `sl-search-field-clear`, `sl-search-field-icon`, `sl-search-field-input`.

Tokens its styles read: `--sl-control-sm`, `--sl-duration-base`, `--sl-input-group-height`, `--sl-muted`, `--sl-radius-small`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
