# Segmented

A radiogroup of options: a click or the arrow keys choose (selection follows focus, and Left and Right swap under RTL), and Tab reaches only the chosen one.

```tsx
import { Segmented } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Segmented](https://tutn.io/lab/slant/docs/segmented)
- Source: [react/src/controls/Segmented.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/Segmented.tsx)

## Usage

```tsx
import { Segmented } from '@tutn/slant'

const views = [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }] as const

// Controlled: pass value and onValueChange.
const [view, setView] = useState<'list' | 'board'>('board')
<Segmented options={views} value={view} onValueChange={setView} label="Board view" />

// Uncontrolled: leave value out; it starts from defaultValue (or the first option).
// The compact mono variant hugs its options instead of filling the row.
const ranges = [{ value: '7d', label: '7d' }, { value: '1y', label: '1y', disabled: true }] as const
<Segmented size="sm" options={ranges} defaultValue="7d" label="Range" />

// In a form: a name adds a hidden input holding the chosen value.
<Segmented options={views} defaultValue="list" label="Board view" name="view" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Segmented`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly SegmentedOption<T>[]` | **required** | The choices, in order. `T` is inferred from their values. |
| `value` | `T` | — | The chosen value. Pass it to control the group; leave it out to let the group keep its own. |
| `defaultValue` | `T` | `the first enabled option` | The value an uncontrolled group starts with. |
| `onValueChange` | `(value: T) => void` | — | Called with the new value when a click or an arrow key chooses an option. |
| `label` | `string` | **required** | The group's accessible name. |
| `size` | `'sm' \| 'md'` | `'md'` | `md` fills its row; `sm` is the compact mono variant that hugs its options. |
| `disabled` | `boolean` | `false` | Disables every option. A disabled group is not submitted with its form. |
| `name` | `string` | — | Submits the group with a form: a hidden input with this name carries the chosen value. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the group sits outside it. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | Other attributes and the ref reach the radiogroup element. |

## Notes

Under `<Slant dir="rtl">` the Left and Right arrows swap, so Right steps back through the options; Up and Down work the same in either direction.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | moves the selected segment |
| ← / → | nudges the slider when it has focus |

## Accessibility

- The selected segment is the only one in the tab order (roving tabindex).

## Lab recipes

- [Segmented & slider](https://tutn.io/lab/segmented-and-slider): A segmented control over a slider, the two inputs that settle most small choices. SwiftUI twin: `SegmentedAndSlider`.
- [Review checks](https://tutn.io/lab/review-checks): Completion criteria with your verdict on each, a progress meter, and an outcome that waits for every check. SwiftUI twin: `ReviewChecks`.

## Styles

Classes: `sl-segmented`, `sl-segmented-option`.

Tokens its styles read: `--sl-bg`, `--sl-control-md`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
