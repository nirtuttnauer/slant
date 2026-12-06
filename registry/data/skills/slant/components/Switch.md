# Switch

An on/off switch with a slanted pixel knob. Name it with aria-label or aria-labelledby. Given a `name`, it submits like a checkbox: only while on.

```tsx
import { Switch } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Switch](https://tutn.io/lab/slant/docs/switch)
- Source: [react/src/controls/Switch.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/Switch.tsx)

## Usage

```tsx
import { Switch } from '@tutn/slant'

// Controlled: pass checked and onCheckedChange.
const [sync, setSync] = useState(true)
<Switch checked={sync} onCheckedChange={setSync} aria-label="Sync checkpoints" />

// Uncontrolled: leave checked out; it keeps its own state from defaultChecked.
<Switch defaultChecked onCheckedChange={save} aria-labelledby="notify-label" />

// In a form: with a name it submits like a checkbox, its value only while on.
<form>
  <Switch name="autosave" value="yes" size="sm" aria-label="Auto-save" />
</form>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Switch`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` | — | Whether the switch is on. Pass it to control the switch; leave it out to let the switch keep its own state. |
| `defaultChecked` | `boolean` | `false` | The state an uncontrolled switch starts in. |
| `onCheckedChange` | `(checked: boolean) => void` | — | Called with the next state when a click, Space or Enter flips the switch. |
| `disabled` | `boolean` | — | Dims the switch and ignores input. A disabled switch is not submitted with its form. |
| `size` | `'sm' \| 'md'` | `'md'` | `md` is 40×22px; `sm` is a 32×18px switch for dense rows. |
| `name` | `string` | — | Submits the switch with a form: while it is on, a hidden input with this name carries `value`. |
| `value` | `string` | `'on'` | The value submitted under `name` while the switch is on. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the switch sits outside it. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label / aria-labelledby` | `string` | — | One of them is required: the switch has no text of its own. |
| `…rest` | `ButtonHTMLAttributes` | — | Other button attributes and the ref reach the button, which has role="switch". |

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves between switches |
| Space / Enter | toggles the focused switch |

## Accessibility

- The state is exposed as `aria-checked`, and the knob position repeats it visually.

## Lab recipes

- [Switches](https://tutn.io/lab/switches): Settings rows with a switch each, labelled by the row title. SwiftUI twin: `SettingsSwitches`.

## Styles

Classes: `sl-switch`, `sl-switch-knob`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-surface-2`, `--sl-switch-height`, `--sl-switch-knob`, `--sl-switch-width`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
