# ToggleGroup

A set of ToggleButtons with one tab stop: the arrows move focus between them (they don't press), Home and End jump, Space and Enter press. `single` acts like a radio group that can be emptied, `multiple` like checkboxes. The value is always an array, in the items' document order.

```tsx
import { ToggleGroup } from '@tutn/slant'
```

- Group: controls. Since 0.5.0, stable.
- Docs: [Toggle group](https://tutn.io/lab/slant/docs/toggle-group)
- Source: [react/src/controls/ToggleButton.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/ToggleButton.tsx)

## Usage

```tsx
import { ToggleButton, ToggleGroup } from '@tutn/slant'

// The value is always an array, in the items' order.
const marks = [{ value: 'bold', label: 'Bold' }, { value: 'italic', label: 'Italic' }] as const
const [style, setStyle] = useState<string[]>(['bold'])
<ToggleGroup type="multiple" items={marks} value={style} onValueChange={setStyle} label="Text style" />

// Single (the default) keeps at most one pressed; pressing it again empties the value.
// Children instead of items, here for icons; uncontrolled from defaultValue.
<ToggleGroup defaultValue={['list']} label="Layout">
  <ToggleButton value="list" icon aria-label="List"><ListIcon /></ToggleButton>
  <ToggleButton value="grid" icon aria-label="Grid"><GridIcon /></ToggleButton>
</ToggleGroup>

// Spaced instead of one bar, or a column, where Up and Down move.
<ToggleGroup items={views} label="View" variant="ghost" attached={false} />
<ToggleGroup items={marks} label="Text style" orientation="vertical" />

// In a form: one hidden input per pressed value. In a Field, the label names the group.
<Field>
  <Field.Label>Labels</Field.Label>
  <ToggleGroup type="multiple" items={labels} name="labels" attached={false} />
</Field>
// new FormData(form).getAll('labels') → ['bug', 'docs']
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ToggleGroup`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'single' \| 'multiple'` | `'single'` | `single` keeps at most one item pressed (pressing another replaces it); `multiple` toggles each on its own. |
| `value` | `string[]` | — | The pressed items' values, in document order. Pass it to control the group; leave it out to let the group keep its own. |
| `defaultValue` | `string[]` | `[]` | The values an uncontrolled group starts with. |
| `onValueChange` | `(value: string[]) => void` | — | Called with the pressed values, in the items' document order, whenever an item is pressed or released. |
| `items` | `readonly ToggleGroupItem[]` | — | The items, for uniform content. Leave it out and pass `<ToggleButton value="…">` children instead. |
| `label` | `string` | — | The group's accessible name. A Field's label names it instead, through aria-labelledby. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | A row (left and right arrows, swapped under RTL) or a column (up and down). |
| `size` | `'sm' \| 'md' \| 'lg'` | — | The size every item takes, unless it sets its own. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'secondary' (Button's)` | The variant every item takes, unless it sets its own. |
| `attached` | `boolean` | `true` | Joins the items into one bar with shared borders, as an attached ButtonGroup does. |
| `disabled` | `boolean` | — | Disables every item and leaves no tab stop. A disabled group is not submitted with its form. |
| `name` | `string` | — | Submits the group with a form: one hidden input with this name per pressed value. |
| `form` | `string` | — | The id of the form the hidden inputs belong to, when the group sits outside it. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items[]` | `{ value, label, aria-label?, disabled? }` | — | One ToggleButton per entry. `label` is the visible content; give `aria-label` when it is only an icon. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, aria-* and handlers go on the role="group" div, and so does the ref. Your onKeyDown runs first: call preventDefault in it to keep the arrows from moving focus. |

## Notes

### Single or multiple

The value is the pressed items' values, in the items' document order rather than the order they were pressed in. `type="single"`, the default, keeps at most one: pressing another replaces it, and pressing the pressed one empties the array. `type="multiple"` toggles each item on its own. For a choice that must always have exactly one answer, use [Segmented](https://tutn.io/lab/slant/docs/segmented).

### Look

The items join into one bar with shared borders, as in an attached [ButtonGroup](https://tutn.io/lab/slant/docs/button-group), unless `attached={false}`: then they sit apart and wrap. They take the group's `size` and `variant` (secondary unless you set one), and any item can set its own. A pressed item shows Segmented's raised surface and inset hairline, or fills with its tone in a primary group.

### Forms

With a `name`, the group renders one hidden input per pressed value, so `FormData.getAll(name)` returns the array; `form` ties them to a form elsewhere on the page. Inside a [Field](https://tutn.io/lab/slant/docs/field), the field's label names the group, and its description and error describe it.

## Related

- [ToggleButton](ToggleButton.md): A button that stays pressed: aria-pressed and data-pressed carry the state.

## Styles

Classes: `sl-toggle-group`.

Tokens its styles read: `--sl-space-2xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
