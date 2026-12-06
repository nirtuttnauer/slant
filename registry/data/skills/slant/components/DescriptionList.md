# DescriptionList

Facts as terms and values: a dl of term-and-value pairs in one or two columns, the term beside its value or above it. Items can nest a group, copy their value, and say when a value is missing. Pass `items` for uniform facts, or compose DescriptionList.Item children. The ref, className, style and other attributes go on the dl.

```tsx
import { DescriptionList } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [Description list](https://tutn.io/lab/slant/docs/description-list)
- Source: [react/src/content/DescriptionList.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/DescriptionList.tsx)

## Usage

```tsx
import { DescriptionList, RelativeTime } from '@tutn/slant'

// Uniform facts: an items array. A missing value reads "Not set"; a nested
// group's term heads its own list.
<DescriptionList columns={2} items={[
  { term: 'Run', value: 'run_8f2c91', copyable: true, mono: true },
  { term: 'Started', value: <RelativeTime date={start} /> },
  { term: 'Owner' },
  { term: 'Limits', items: [{ term: 'CPU', value: '4 cores' }, { term: 'Memory', value: '16 GB' }] },
]} />

// Copy something other than what shows, and name the button yourself.
<DescriptionList items={[
  { term: 'Token', value: 'sk-…3f9a', copyable: fullToken, copyLabel: 'Copy the full token', mono: true },
]} />

// Terms above their values, smaller, with your own word for a missing value.
<DescriptionList layout="stacked" size="sm" emptyText="None" items={facts} />

// Rich items: the compound form.
<DescriptionList>
  <DescriptionList.Item term="Model" value="opus" copyable />
  <DescriptionList.Item term="Status" value={<Badge tone="success">Running</Badge>} />
</DescriptionList>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DescriptionList`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly DescriptionItem[]` | — | The items, in order: `{ term, value?, copyable?, copyLabel?, mono?, description?, items?, id? }`. |
| `children` | `ReactNode` | — | `DescriptionList.Item` parts, when there are no `items`. |
| `columns` | `1 \| 2` | `1` | One column, or two that drop to one in a narrow container (under about 500px). |
| `layout` | `'inline' \| 'stacked'` | `'inline'` | The term beside its value, or above it. |
| `size` | `'sm' \| 'md'` | `'md'` | The type scale: `sm` for side panels and dense cards. |
| `emptyText` | `ReactNode` | `messages.noValue` | What a missing value shows, muted. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `DescriptionList.Item term` | `ReactNode` | **required** | The term: what the value is. |
| `DescriptionList.Item value` | `ReactNode` | — | The value. A missing one (undefined, null or '') shows the list's emptyText. |
| `DescriptionList.Item copyable` | `boolean \| string` | — | Adds a copy button after the value. true copies a string or number value (anything else as the text it shows); a string is the text to copy instead. |
| `DescriptionList.Item copyLabel` | `string` | `messages.copyTerm(term)` | The copy button's accessible name; messages.copy when the term isn't a string. |
| `DescriptionList.Item mono` | `boolean` | — | Sets the value in the monospace font. |
| `DescriptionList.Item description` | `ReactNode` | — | A hint under the value. |
| `DescriptionList.Item items` | `readonly DescriptionItem[]` | — | Makes the item a nested group, headed by its term. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on the <dl>, and on each DescriptionList.Item's <div>. |

## Notes

### Layout

`layout="inline"` puts each term beside its value, the term taking a third of the item; `"stacked"` puts it above. `columns={2}` lays the items out in two columns while each can be 15rem wide and drops to one below that, with no container query, so the list sizes to its content wherever it sits. A nested group always has one column and takes the list's layout, size and `emptyText`.

### Copying

`copyable` copies a string or number value as it is. For any other value it copies the text it shows, so pass a string to copy something else: the full token behind a masked one, an id behind its link. An item with no value has no copy button.

## Related

- [RelativeTime](RelativeTime.md): A time read relative to now ("12 seconds ago", "in 3 days") in a <time> carrying the ISO date, kept current by the page's shared clock (useNow): it re-renders every second while the time is under a minute away, then every minute, then every hour, and not at all while the page is hidden.

## Styles

Classes: `sl-description-copy`, `sl-description-copy-icon`, `sl-description-group`, `sl-description-hint`, `sl-description-item`, `sl-description-list`, `sl-description-term`, `sl-description-text`, `sl-description-value`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-success`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
