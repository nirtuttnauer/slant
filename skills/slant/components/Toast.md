# Toast

One toast: a tone pixel, a title and body, an optional action, a dismiss button and a timer bar. It has no live role: the provider announces what it pushes through the root's announcer, and a role here would say it twice. A toast you show yourself, outside a provider, can take role="status" or role="alert".

```tsx
import { ToastProvider, Toaster, Toast, useToast } from '@tutn/slant'
```

- Group: navigation. Since 0.1.0, stable.
- Docs: [Toast](https://tutn.io/lab/slant/docs/toast)
- Source: [react/src/navigation/Toast.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/Toast.tsx)

## Usage

```tsx
import { Slant, Toast, ToastProvider, Toaster, useToast } from '@tutn/slant'

// Once, above the app and inside its <Slant> root, whose live regions
// announce each toast.
<Slant theme="sage">
  <ToastProvider lifetime={4000} max={3}>
    <App />
    <Toaster position="fixed" placement="bottom-end" />
  </ToastProvider>
</Slant>

// Anywhere below.
const { push, dismiss, pause, resume } = useToast()
const id = push({ tone: 'success', title: 'Checkpoint saved', body: 'TASK-24 is ready to hand off.' })
push({ tone: 'danger', title: 'Upload failed', lifetime: 0 }) // stays until dismissed
dismiss(id)

// An action: pressing it calls onAction and dismisses the toast. The toast
// stays twice the provider's lifetime unless it sets its own, and is announced
// as "Message deleted. Undo" (altText, when given, replaces the label there).
push({ title: 'Message deleted', action: { label: 'Undo', onAction: restore } })

// A standalone Toast takes the same action; pressing it calls onAction, then onDismiss.
<Toast title="Message deleted" action={{ label: 'Undo', onAction: restore }} onDismiss={hide} />

// The Toaster holds the timers while it is hovered or focused; hold them
// yourself while something else needs the reader, one resume() per pause().
pause()
resume()
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ToastProvider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The app, a <Toaster> among it. |
| `lifetime` | `number` | `4000` | Milliseconds before a toast dismisses itself; 0 keeps toasts until dismissed. |
| `max` | `number` | `3` | Older toasts drop off the queue beyond this many. |

### `Toaster`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `'inline' \| 'fixed'` | `'inline'` | `inline` stacks the toasts in place; `fixed` pins them to a corner of the viewport, above everything but tooltips. |
| `placement` | `'top-start' \| 'top-end' \| 'bottom-start' \| 'bottom-end'` | `'bottom-end'` | The corner a fixed Toaster sits in. `start` and `end` follow the text direction: `bottom-end` is the bottom right of a left-to-right page. Ignored inline. |
| `label` | `string` | `messages.notifications ('Notifications')` | The region's accessible name. |
| `empty` | `ReactNode` | — | Shown while the queue is empty. |

### `Toast`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone` | `'neutral'` | The pixel's colour. |
| `title` | `ReactNode` | **required** | The headline. |
| `body` | `ReactNode` | — | A line or two under the title. |
| `onDismiss` | `() => void` | — | Called by the dismiss button, which shows only when this is given. |
| `dismissLabel` | `string` | `messages.dismiss ('Dismiss')` | The dismiss button's accessible name. A Toaster names it after the toast. |
| `lifetime` | `number` | — | Milliseconds the timer bar takes to run out; omitted or 0 hides the bar. |
| `paused` | `boolean` | — | Freezes the timer bar where it is. A Toaster sets it while its provider's timers are paused. |
| `action` | `{ label: string; onAction: () => void; altText?: string }` | — | One thing to do about the news, such as Undo: a small button after the body, named by `label`. Pressing it calls `onAction`, then `onDismiss`. `altText` is what a provider's announcement says for it; a toast you show yourself is not announced. |

### `useToast`

A hook: the usage above shows the call.

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `useToast()` | `{ toasts, push, dismiss, clear, pause, resume, paused }` | — | The queue, newest first. push returns the new toast’s id; dismiss and clear remove toasts; pause holds every timer and resume lets it go. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the Toaster’s region and on each Toast’s element. |

## Notes

### The queue

The queue is the provider’s own state: push to it and dismiss from it, and the Toaster renders whatever it holds. A toast leaves after its lifetime, after `max` newer ones push it off the end, or when its dismiss button (named after the toast, from `messages.dismissNamed`) is pressed.

### Timers

While the pointer is over the Toaster or focus is inside it, every timer holds, and the timer bars with them; once both have gone, each toast runs on with the time it had left, so nobody loses a toast they are reading or reaching for. `pause()` and `resume()` hold the timers from your own code, one `resume()` for each `pause()`.

### Announcements

Each pushed toast is announced once through the persistent live regions of the nearest `<Slant>` root: a danger toast assertively, every other tone politely. Toasts carry no live role themselves, which would read them twice. A standalone Toast you show yourself is not announced; give it `role="status"` or `role="alert"` if it should be.

### Actions

A toast can carry one `action`, `{ label, onAction, altText? }`: a small button after the body, before the dismiss button. Pressing it (a click, or Enter or Space once Tab reaches it) calls `onAction` and dismisses the toast. A toast with an action stays twice the provider’s `lifetime` unless it sets its own, and like the rest of the toast its timer holds while the pointer is on it or focus is in it.

The announcement ends with the action, so a screen reader hears “Message deleted. Undo”. Pass `altText` when the label alone wouldn’t make sense read after the toast, or to name another way to do it; the button itself stays named by `label`. A toast can leave before the reader reaches it, and a touch or screen reader user may never get there, so the action must never be the only way to do the thing: keep Undo in the app (a menu item, ⌘Z) as well.

### Placement

A fixed Toaster sits at `--sl-z-toast`, in the corner `placement` names. The corner is logical: `bottom-end` is the bottom right of a left-to-right page and the bottom left of a right-to-left one.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the trigger and dismiss buttons |
| Enter / Space | activates them |

## Accessibility

- Toasts are announced when they appear and never steal focus.

## Related

- [Slant](Slant.md): The themed root.

## Lab recipes

- [Toasts](https://tutn.io/lab/toasts): Transient notices stacking in a corner, each dismissable. SwiftUI twin: `ToastStack`.

## Styles

Classes: `sl-toast`, `sl-toast-pixel`, `sl-toast-timer`, `sl-toasts`.

Tokens its styles read: `--sl-bg`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-line`, `--sl-line-strong`, `--sl-radius-small`, `--sl-space-lg`, `--sl-toast-life`, `--sl-z-toast`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
