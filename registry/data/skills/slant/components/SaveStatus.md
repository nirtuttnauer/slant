# SaveStatus

Where an editor stands with its saves: a mark, the state's line, when it last saved, and a retry. Nothing in it changes size with the state: the line is one cell holding every state's label stacked (the others hidden), and the time and the retry keep their room in every state. It is not a live region; changes worth hearing go through the root's announcer. The ref, className, style and other attributes go on the root.

```tsx
import { SaveStatus } from '@tutn/slant'
```

- Group: feedback. Since 0.17.0, stable.
- Docs: [Save status](https://tutn.io/lab/slant/docs/save-status)
- Source: [react/src/feedback/SaveStatus.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/SaveStatus.tsx)

## Usage

```tsx
import { Button, SaveStatus } from '@tutn/slant'

// An autosave's state, when it last saved, and a retry for a failed or held save.
<SaveStatus state={autosave.state} savedAt={entry.savedAt} onRetry={autosave.flush} />

// Changed elsewhere: your own action beside the line.
<SaveStatus state="conflict" savedAt={entry.savedAt}
  action={<Button size="sm" variant="ghost" onClick={review}>Review</Button>} />

// Your own line in place of the state's; the mark still follows the state.
<SaveStatus state="unsaved">Draft: incomplete</SaveStatus>

// A dense toolbar, and no announcements (another part of the page speaks).
<SaveStatus state={state} size="sm" announce={false} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `SaveStatus`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `state` | `SaveState` | **required** | Where the saves stand: `saved`, `saving`, `unsaved` (changes not saved yet), `offline` (held until the connection is back), `conflict` (changed elsewhere) or `error` (the last save failed). Rendered as `data-state`. |
| `savedAt` | `Date \| number \| string` | — | When it last saved: a Date, a timestamp in milliseconds, or a string `new Date()` reads. Shown as a RelativeTime after the line in every state, so a change of state never adds or removes it. |
| `onRetry` | `() => void` | — | Adds a small ghost Retry button (`messages.retry`), shown in `error` and `offline`. It keeps its room in the other states, hidden and inert. |
| `action` | `ReactNode` | — | A control of yours after the line, shown in every state: a Review button for a conflict, say. |
| `children` | `ReactNode` | — | Replaces the state's line ("Draft: incomplete"). The mark still follows `state`. |
| `size` | `'sm' \| 'md'` | `'md'` | The text size: `sm` for a dense toolbar. |
| `announce` | `boolean` | `true` | Speaks the line through the root's polite live region when the state changes to `saved` (from `saving` only), `offline`, `conflict` or `error`. Nothing is said on mount, or for `saving` and `unsaved`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root, which carries `data-state`. |

## Notes

### No layout shift

Nothing around the status moves when its state changes. The line is one grid cell holding every state’s label stacked, the shown one visible, so it is always as wide as the longest; with `children`, the cell stacks it too. The mark sits in a fixed square. With `savedAt`, the time follows the line in every state (“Unsaved changes · 2 minutes ago”: when it last saved stays worth knowing), so a change of state never adds or removes it. With `onRetry`, the Retry keeps its room in every state and shows only in `error` and `offline`. Only the time’s own words change its width, as the minutes pass.

### The states

- `saved`: a check in the success tone; the line is muted.
- `saving`: the Spinner; muted.
- `unsaved`: the accent pixel; changes not saved yet.
- `offline`: a warning triangle; saves are held until the connection is back. Retry shows.
- `conflict`: a warning triangle; someone changed it elsewhere. Pass an `action` to review it.
- `error`: a danger icon; the last save failed. Retry shows.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-save-status`, `sl-save-status-action`, `sl-save-status-label`, `sl-save-status-line`, `sl-save-status-mark`, `sl-save-status-retry`, `sl-save-status-separator`, `sl-save-status-time`.

Tokens its styles read: `--sl-control-sm`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-muted`, `--sl-radius-small`, `--sl-save-status-mark`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-xs`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
