# JsonTree

JSON as Slant's Tree: a row per value, keyed by its path from the root (`$`, `$.user.tags[2]`), its children rendered only while it is open, and long containers shown a page at a time. Every row has a menu of copies. The tree owns the keys, focus and typeahead; Enter, Space and a click open or close a row, or show the next page from a "show more" row. JSON reads left to right, so the tree is `dir="ltr"` on any page; the menu follows the page. The ref and other attributes go on the `role="tree"` list.

```tsx
import { JsonTree } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [JSON tree](https://tutn.io/lab/slant/docs/json-tree)
- Source: [react/src/content/JsonTree.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/JsonTree.tsx)

## Usage

```tsx
import { JsonTree } from '@tutn/slant'

// Uncontrolled: open to a depth (1, the default, shows the root's children).
<JsonTree label="Response body" data={payload} defaultExpandDepth={2} />

// Or start from chosen paths.
<JsonTree label="Response body" data={payload} defaultExpanded={['$', '$.user', '$.items[0]']} />

// Controlled: you hold the open paths. onCopy hears every copy from the row menu.
const [open, setOpen] = useState(['$'])
<JsonTree label="Config" data={config} expanded={open} onExpandedChange={setOpen}
  onCopy={(kind, text) => track(kind)} />

// Long arrays and objects show 100 children at a time; pageSize changes it.
// copyable={false} drops the row menu.
<JsonTree label="Samples" data={samples} pageSize={50} copyable={false} size="md" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `JsonTree`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `unknown` | **required** | The value to show: parsed JSON, or anything JSON.stringify could write. A `toJSON` method is used as JSON.stringify uses it, so a Date shows as its ISO string. |
| `label` | `string` | — | The tree's accessible name. Required, unless `aria-labelledby` names the tree instead. |
| `defaultExpandDepth` | `number` | `1` | How many levels start open, when uncontrolled and without `defaultExpanded`: 0 shows the root row alone, 1 the root's children, 2 their children too. Only the first page of each opens. |
| `expanded` | `string[]` | — | The paths of the open objects and arrays (`$`, `$.user`, `$.items[2]`). Pass it with onExpandedChange to control them. |
| `defaultExpanded` | `string[]` | — | The paths open at first, when uncontrolled. Given, it replaces `defaultExpandDepth`. |
| `onExpandedChange` | `(paths: string[]) => void` | — | Called with the path of every open object and array whenever one opens or closes. |
| `pageSize` | `number` | `100` | How many children an object or array shows at a time. A last row after them shows the next page. |
| `copyable` | `boolean` | `true` | A menu on every row, from its ⋯ button, Shift+F10, the menu key or a right-click: Copy value, Copy path and Copy JSON. |
| `onCopy` | `(kind: 'value' \| 'path' \| 'json', text: string) => void` | — | Called after a copy from the row menu succeeds, with which copy it was and the text written. |
| `size` | `'sm' \| 'md'` | `'sm'` | The row height, on the control scale, with the type to match. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLUListElement>` | — | className, style, the ref and other attributes reach the role="tree" list (Tree's), which is dir="ltr" unless you pass a dir. |

## Notes

### Paths

Every row’s id is its path from the root, JSONPath-like: `$` for the root, `.name` for a key that is an identifier, `["first name"]` for any other key, `[2]` for an index, so `$.user.tags[2]`. `expanded`, `defaultExpanded` and `onExpandedChange` carry these paths, and Copy path writes one.

### Values

Strings show with their quotes and escapes, so a string stays on one line; numbers, and `true`, `false` and `null` as keywords. A long key or value ends in an ellipsis. An object or array shows `{…}` or `[…]` and its size; an empty one can’t open. Anything JSON.stringify could write works: a `toJSON` method is used (a Date shows as its ISO string), a bigint shows with its `n`, `undefined` as a keyword. Copy value writes a string without its quotes and anything else as compact JSON; Copy JSON writes `JSON.stringify(value, null, 2)`.

### Opening

Enter, Space and a click on a row open or close it; the chevron does too. Children are only built while their parent is open, and `defaultExpandDepth` opens the first page of each level only.

### Paging

An object or array with more than `pageSize` children (100) shows the first page, then a last row reading “Show 100 more of 250”. Enter, Space or a click on it shows the next page and moves focus to the first row it added.

### Direction

JSON reads left to right in every language, so the tree is `dir="ltr"` under `dir="rtl"` too: children indent to the right and Right opens. The counts and the “show more” row take their own direction from their words, and the menu follows the page.

## Styles

Classes: `sl-code-token`, `sl-json-actions`, `sl-json-brackets`, `sl-json-colon`, `sl-json-count`, `sl-json-item`, `sl-json-key`, `sl-json-more`, `sl-json-more-label`, `sl-json-row`, `sl-json-tree`, `sl-json-value`, `sl-tree-row`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-control-md`, `--sl-control-sm`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-focus-ring`, `--sl-focus-ring-width`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`, `--sl-surface-2`, `--sl-text`, `--sl-tree-indent`, `--sl-tree-level`, `--sl-warning`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
