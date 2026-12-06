# Alert

An inline notice: a pixel in the tone's colour, a title and body, and an optional action, progress bar, or dismiss button.

```tsx
import { Alert } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Alert](https://tutn.io/lab/slant/docs/alert)
- Source: [react/src/controls/Alert.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/Alert.tsx)

## Usage

```tsx
import { Alert, Button } from '@tutn/slant'

<Alert title="Update available" action={<Button variant="primary" size="sm" onClick={install}>Update</Button>}>
  A newer version is ready to install.
</Alert>

<Alert title="Installing…" progress={progress}>{progress}% done</Alert>

<Alert tone="warning" title="Checkpoint is 3 days old" onDismiss={dismiss}>
  Save progress before handing off.
</Alert>

// Speaks the title (and a string body) through the root's announcer when it
// appears and whenever the title changes; assertive for warning and danger.
<Alert announce tone="danger" title="Sync failed">Check your connection.</Alert>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Alert`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone` | `'accent'` | Colours the leading pixel and the progress bar; warning and danger also make the alert urgent. |
| `title` | `ReactNode` | **required** | The first line. |
| `children` | `ReactNode` | — | The body copy under the title, in muted text. |
| `action` | `ReactNode` | — | A trailing control, e.g. a `<Button size="sm">`; takes the place of the dismiss button. |
| `progress` | `number` | — | Shows a thin progress bar under the body (0–100). |
| `onDismiss` | `() => void` | — | Adds a trailing dismiss button. |
| `dismissLabel` | `string` | `` 'Dismiss' (the root's `messages.dismiss`) `` | The dismiss button's accessible name. |
| `announce` | `boolean` | `false` | Speaks the title, followed by the body when it is a string, through the root's announcer on mount and whenever the title changes: assertively for the warning and danger tones, politely otherwise. The alert then carries no live role, so it is not announced twice. |
| `role` | `'status' \| 'alert'` | — | The live role when `announce` is off: `alert` for the warning and danger tones, `status` otherwise. Ignored with `announce`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style and other attributes go on the alert element, which also takes the ref. |

## Notes

An alert that is on the page from the start is a `status` (or an `alert` for warning and danger) region, which screen readers announce when its content changes. One that appears in response to something, like an upload finishing, should pass `announce`: live regions added to the page are often not read, so the alert speaks through the persistent regions of the nearest `<Slant>` root instead, and drops its own role so it is not read twice.

Size an `action` with the Button’s own props; `size="sm"` matches the dismiss button.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the action and dismiss buttons |
| Enter / Space | activates them |

## Accessibility

- Dismiss buttons are labelled; the notice text does not rely on colour.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Lab recipes

- [Alerts](https://tutn.io/lab/alerts): Inline notices for information, success, and errors, each with an action and a dismiss button. SwiftUI twin: `UpdateAlerts`.

## Styles

Classes: `sl-alert`, `sl-alert-body`, `sl-alert-pixel`, `sl-alert-progress`.

Tokens its styles read: `--sl-bg`, `--sl-duration-slow`, `--sl-line`, `--sl-radius-small`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
