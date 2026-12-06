# Repeater

Rows of fields the reader adds, removes and reorders. The caller renders each row's fields; the list owns their order and limits. Each row is a group named by `itemLabel`, with a drag grip and Move up, Move down and Remove buttons; Add follows the rows. A group control: inside a Field the field's label names it, and the fields inside leave the field alone. The ref, className, style and other attributes reach the root.

```tsx
import { Repeater } from '@tutn/slant'
```

- Group: forms. Since 0.17.0, stable.
- Docs: [Repeater](https://tutn.io/lab/slant/docs/repeater)
- Source: [react/src/forms/Repeater.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Repeater.tsx)

## Usage

```tsx
import { Field, Input, Repeater, Row } from '@tutn/slant'

// Uncontrolled, in a Field: the label names the list. You render each row's
// fields from its item, and row.update writes them back.
<Field>
  <Field.Label>Links</Field.Label>
  <Repeater defaultValue={[{ label: 'Site', url: 'https://tutn.io' }]} newItem={() => ({ label: '', url: '' })}
    itemLabel={(link, index) => link.label || `Link ${index + 1}`} max={5}>
    {(link, row) => <Row gap={8}>
      <Input aria-label="Label" value={link.label} onChange={e => row.update({ ...link, label: e.target.value })} />
      <Input id={`${row.id}-url`} aria-label="URL" value={link.url} onChange={e => row.update({ ...link, url: e.target.value })} />
    </Row>}
  </Repeater>
</Field>

// Controlled, with a stable key from your data, and at least one step.
const [steps, setSteps] = useState<Step[]>(recipe.steps)
<Repeater value={steps} onValueChange={setSteps} getKey={step => step.id} min={1}
  newItem={() => ({ id: crypto.randomUUID(), text: '' })} label="Steps" addLabel="Add step">
  {(step, row) => <Textarea aria-label={`Step ${row.index + 1}`} value={step.text} autosize
    onChange={e => row.update(current => ({ ...current, text: e.target.value }))} />}
</Repeater>

// Disabled or read-only: the list drops or disables its own buttons; pass
// the same state to your fields, which the list can't reach.
<Repeater value={links} newItem={blankLink} readOnly label="Links">
  {(link, row) => <Input readOnly aria-label={`URL ${row.index + 1}`} value={link.url} />}
</Repeater>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Repeater`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `T[]` | — | The items, one row each. Pass it with onValueChange to control the list; leave it out to let the list keep its own. |
| `defaultValue` | `T[]` | `[]` | The items an uncontrolled list starts with. |
| `onValueChange` | `(value: T[]) => void` | — | Called with the new list after every add, remove, move and row update. |
| `newItem` | `() => T` | **required** | Makes the item a press on Add appends. |
| `children` | `(item: T, row: RepeaterRow<T>) => ReactNode` | **required** | Renders a row's fields from its item. `row` carries its index, a stable `id`, its `label`, and `update`, `remove` and `move`. Pass `disabled` and `readOnly` to the fields yourself: the list can't reach them. |
| `getKey` | `(item: T, index: number) => string \| number` | — | A stable key for each item, such as its database id. Without one, the list keeps its own ids beside the items, moved with each move and dropped with each remove; a controlled value changed from outside keeps them by position. |
| `itemLabel` | `(item: T, index: number) => string` | `messages.itemName(index + 1), 'Item 2'` | Names each row: its group's accessible name, and the name in its buttons and announcements ("Remove Site"). |
| `min` | `number` | `0` | The fewest rows: at this count Remove is unavailable, and says why. |
| `max` | `number` | — | The most rows: at this count Add is unavailable, and says why. |
| `addLabel` | `ReactNode` | `'Add'` | The Add button's text. From the root's `messages.addItem`. |
| `reorderable` | `boolean` | `true` | Shows the drag grip and the Move up and Move down buttons, which also answer Alt+Arrow keys. |
| `empty` | `ReactNode` | `'Nothing here yet.'` | What shows while there are no rows. From the root's `messages.noItems`. |
| `label` | `string` | — | The group's accessible name, unless a Field's label or `aria-labelledby` names it. |
| `disabled` | `boolean` | — | Disables the list's own buttons and grip, and marks the group (`aria-disabled`). Inside a Field, the field's `disabled` does this. |
| `readOnly` | `boolean` | — | Leaves out Add, the move and remove buttons and the grip. Inside a Field, the field's `readOnly` does this. |
| `invalid` | `boolean` | — | Marks the group invalid (`data-invalid`, a danger border round the rows). Inside a Field, the field's `invalid` does this. |
| `size` | `'sm' \| 'md'` | `'md'` | The size of the row buttons and Add: 28 or 34px at regular density. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `RepeaterRow` | `{ index; count; id; label; update(next \| item => next); remove(); move(to) }` | — | The second argument of children. `id` stays with the row while it moves: build the ids of the fields inside it from it. `label` is the row's name from itemLabel. `update` writes the row's item; `remove` and `move` do what the row's buttons do, limits, announcements and focus included. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the root, the role="group" element around the rows and Add. |

## Notes

### Rows and keys

The value is your array, and each row renders its item through `children`. Without `getKey`, Repeater keeps its own id beside each item, moved with each move and dropped with each remove, so a row keeps its fields' state and focus as it moves; when a controlled value changes from outside, the ids are kept by position. With `getKey`, your key is React's key, and it must not change while the row lives. `row.id` is stable either way: use it as the prefix of ids inside the row, so an error summary can link to a field in it.

### Limits

At `max` rows Add is unavailable and at `min` Remove is, both saying why in their description; `row.remove()` keeps to `min` too. A controlled value outside the limits is shown as it is.

### Disabled and read-only

`disabled` disables the list's own buttons and grip and marks the group `aria-disabled`; `readOnly` leaves out Add, the move and remove buttons and the grip. Either comes from a Field too. Repeater can't reach the fields you render, so pass the same state to them.

### Dragging

A drag from the grip moves the row live, each time the pointer passes the middle of its neighbour, and the new place is announced when it ends. Escape during the drag puts the row back.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves through the summary’s links, the fields, each link’s label, URL and buttons, Add link, the publish choice and the bar |
| Enter | publishes from a one-line field, or follows the focused summary link to its field |
| Alt + ↑ / ↓ | on a link’s move button, moves the link a place; Alt + Home / End moves it to the top or the bottom |
| ← / → / ↑ / ↓ | chooses Now or Schedule |
| Alt + ↓ | opens the calendar from the date input |
| Space | toggles Work offline, or presses the focused button |

## Accessibility

- The error summary is a group named by its heading, inside an alert, and takes focus after each failed Publish. Each of its links focuses the control to fix: a link row’s URL input, or the schedule’s date input.
- Each error joins its control’s `aria-describedby` only while it shows, and the control is `aria-invalid`; a link’s URL carries its own error, and the summary keeps the list from the last Publish.
- The save status is not a live region: it speaks politely when a save lands and when saves go offline. Publish’s outcome lands in a status region.
- Each link row is a group named by its label (“Link 1” until it has one), and its move and remove buttons say whose they are.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Input](Input.md): A single-line text field.
- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).

## Lab recipes

- [Entry editor](https://tutn.io/lab/entry-editor): An “Edit post” form: a title, a slug, the body, a Repeater of links and a scheduled publish, autosaved as you type, with an ErrorSummary when Publish finds a problem. SwiftUI twin: `EntryEditor`.

## Styles

Classes: `sl-repeater`, `sl-repeater-actions`, `sl-repeater-add`, `sl-repeater-content`, `sl-repeater-empty`, `sl-repeater-handle`, `sl-repeater-item`, `sl-repeater-list`, `sl-repeater-row`.

Tokens its styles read: `--sl-accent`, `--sl-control-md`, `--sl-control-sm`, `--sl-danger`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-font-size-md`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-repeater-control`, `--sl-repeater-pad`, `--sl-shadow-md`, `--sl-slant`, `--sl-space-3xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
