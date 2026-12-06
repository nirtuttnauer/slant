# ToggleButton

A button that stays pressed: aria-pressed and data-pressed carry the state. Inside a ToggleGroup it takes its pressed state, disabled and tab stop from the group, and needs a `value`.

```tsx
import { ToggleButton } from '@tutn/slant'
```

- Group: controls. Since 0.5.0, stable.
- Docs: [Toggle button](https://tutn.io/lab/slant/docs/toggle-button)
- Source: [react/src/controls/ToggleButton.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/ToggleButton.tsx)

## Usage

```tsx
import { ButtonGroup, ToggleButton } from '@tutn/slant'

// Controlled: pass pressed and onPressedChange.
const [watching, setWatching] = useState(false)
<ToggleButton pressed={watching} onPressedChange={setWatching}><EyeIcon /> Watch</ToggleButton>

// Uncontrolled: leave pressed out; it keeps its own state from defaultPressed.
<ToggleButton defaultPressed icon aria-label="Notify me"><BellIcon /></ToggleButton>

// In a ButtonGroup it takes the group's size and variant, like any Button.
// A primary toggle fills with its tone only while pressed.
<ButtonGroup label="Editor" size="sm">
  <ToggleButton defaultPressed>Wrap</ToggleButton>
  <ToggleButton variant="primary">Preview</ToggleButton>
</ButtonGroup>

// For a set with one tab stop and arrow keys, put them in a ToggleGroup.
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ToggleButton`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressed` | `boolean` | — | Whether the button is pressed. Pass it to control the button; leave it out to let the button keep its own state. Inside a ToggleGroup the group's value decides instead. |
| `defaultPressed` | `boolean` | `false` | The state an uncontrolled button starts in. |
| `onPressedChange` | `(pressed: boolean) => void` | — | Called with the next state when a click, Space or Enter toggles a button outside a ToggleGroup. |
| `value` | `string` | — | Inside a ToggleGroup: what pressing the button puts in the group's value. Required there. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | `'ghost', or the group's inside a ButtonGroup or ToggleGroup` | Emphasis. A primary toggle fills with its tone only while pressed. |
| `tone` | `Tone` | — | Semantic colour. `primary` fills with it, so `tone="danger" variant="primary"` is a destructive button; `secondary` and `ghost` take it as their text and border colour. With `accent` and `neutral` they keep their usual look. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md', or the ButtonGroup's` | Height on the control scale: 28, 34 or 40px at regular density. `lg` also sets larger text and padding. |
| `icon` | `boolean` | — | A square button holding only an icon; give it an aria-label. |
| `fullWidth` | `boolean` | — | Stretches the button to the width of its container. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `ButtonProps` | — | Every Button prop but asChild and loading (tone, size, icon, fullWidth), and every button attribute. They and the ref reach the <button>. |

## Notes

### Pressed, not checked

A toggle button's state is `pressed`, `defaultPressed` and `onPressedChange`, after the `aria-pressed` it sets, rather than the `checked` a [Switch](https://tutn.io/lab/slant/docs/switch) or checkbox uses: a pressed button is still a button. Use a Switch for a setting that takes effect at once, and a toggle for a formatting or view option beside other buttons.

### Look

On its own a toggle is ghost. Inside a [ButtonGroup](https://tutn.io/lab/slant/docs/button-group) or [ToggleGroup](https://tutn.io/lab/slant/docs/toggle-group) it takes the group's variant and size, unless it sets its own. Pressed, it shows the raised surface and inset hairline of Segmented's chosen option; released, an accent or neutral toggle's text is muted. `data-pressed` mirrors `aria-pressed` for your own styles.

## Related

- [ButtonGroup](ButtonGroup.md): Related buttons in one group: spaced apart, or attached into a single bar.

## Styles

Classes: `sl-toggle`.

Tokens its styles read: `--sl-bg`, `--sl-duration-base`, `--sl-duration-fast`, `--sl-duration-slow`, `--sl-line-strong`, `--sl-muted`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
