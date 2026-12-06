# FieldDiff

Two versions of a record, field by field: a table with a row header per field, its before and after values and a Badge saying what changed. Unchanged rows can be hidden, from a Switch above the table or by the caller; in a narrow container each row stacks into a block. The ref, className, style and other attributes go on the root div; aria-label, aria-labelledby and aria-describedby go on the table they describe.

```tsx
import { FieldDiff } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [Field diff](https://tutn.io/lab/slant/docs/field-diff)
- Source: [react/src/content/FieldDiff.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/FieldDiff.tsx)

## Usage

```tsx
import { FieldDiff, type FieldDiffField } from '@tutn/slant'

// Strings, numbers and booleans are compared for you: a missing before is
// added, a missing after removed. Pass change for values that are elements.
const fields: FieldDiffField[] = [
  { id: 'title', label: 'Title', before: 'Spring sale', after: 'Spring sale, 20% off' },
  { id: 'slug', label: 'Slug', before: 'spring', after: 'spring' },
  { id: 'hero', label: 'Hero image', after: <img src={hero} alt="Hero" />, change: 'added' },
]

// Uncontrolled: a Switch above the table hides the unchanged rows.
<FieldDiff label="Changes to Spring sale" fields={fields} defaultHideUnchanged toggle />

// Controlled: you hold the state, say to keep it in the URL or drive it from
// your own control. Name the columns after the versions.
const [hide, setHide] = useState(true)
<FieldDiff label="Revision 12 against 14" fields={fields}
  hideUnchanged={hide} onHideUnchangedChange={setHide} toggle
  beforeLabel="Revision 12" afterLabel="Revision 14" />

// A heading you show names the table instead of the hidden caption.
<h3 id="changes">Changes to Spring sale</h3>
<FieldDiff aria-labelledby="changes" fields={fields} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `FieldDiff`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` | `readonly FieldDiffField[]` | **required** | The fields, in order: `{ id, label, before?, after?, change? }`. |
| `label` | `string` | — | The table's caption, which names it for screen readers and is visually hidden. Required unless `aria-labelledby` points at a heading you show. |
| `hideUnchanged` | `boolean` | — | Whether unchanged fields are hidden. Pass it to control them; leave it out to let the component keep its own. |
| `defaultHideUnchanged` | `boolean` | `false` | Whether unchanged fields start hidden when uncontrolled. |
| `onHideUnchangedChange` | `(hide: boolean) => void` | — | Called with the next state when the Switch flips it. |
| `toggle` | `boolean` | `false` | Shows a "Hide unchanged" Switch (`messages.diffHideUnchanged`) above the table. |
| `beforeLabel` | `string` | `messages.before` | The old version's column header, and its label on a stacked row. |
| `afterLabel` | `string` | `messages.after` | The new version's column header, and its label on a stacked row. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root <div>; aria-label, aria-labelledby and aria-describedby go on the <table>. |

## Notes

### What counts as a change

Without `change`, a field whose `before` is missing (`undefined` or `null`) was added, one whose `after` is missing was removed, and two strings, numbers or booleans compare with `Object.is`, so `NaN` equals itself and `0` and `-0` differ. Anything else, an element above all, counts as changed: pass `change` when you know better. An empty string is a value for the comparison but shows as missing. A boolean shows as `true` or `false`; pass your own text for anything friendlier.

### Hiding unchanged rows

`hideUnchanged`, `defaultHideUnchanged` and `onHideUnchangedChange` hold the state, and `toggle` adds the Switch that flips it. Without the Switch you can still drive it from your own control. With every row hidden or no fields at all, the table shows one row reading `messages.diffNoChanges`.

### Layout

The root is a named size container: under 30rem each row stacks into a block, its field as the heading with the Badge beside it, then the before and after values under their labels. Values wrap anywhere, so a long slug or URL never widens the table; size images and other rich values yourself.

## Styles

Classes: `sl-field-diff`, `sl-field-diff-bar`, `sl-field-diff-cell`, `sl-field-diff-change`, `sl-field-diff-empty`, `sl-field-diff-field`, `sl-field-diff-head`, `sl-field-diff-header`, `sl-field-diff-hidden`, `sl-field-diff-none`, `sl-field-diff-row`, `sl-field-diff-side`, `sl-field-diff-table`, `sl-field-diff-toggle`, `sl-field-diff-value`.

Tokens its styles read: `--sl-danger-soft`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success-soft`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
