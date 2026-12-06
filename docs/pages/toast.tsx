import { Button, Row, Stack, Text, Toast, Toaster, ToastProvider, useToast } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Queue() {
  const { push, clear, toasts } = useToast()
  return <Stack gap={14}>
    <Row>
      <Button onClick={() => push({ tone: 'success', title: 'Checkpoint saved', body: 'TASK-24 is ready to hand off.' })}>Success</Button>
      <Button onClick={() => push({ tone: 'accent', title: 'Agent picked up the task', body: 'Review bot started on PR #218.' })}>Info</Button>
      <Button onClick={() => push({ tone: 'danger', title: 'Upload failed', body: 'model-weights.safetensors. Try again.', lifetime: 8000 })}>Error</Button>
      <Button onClick={() => push({
        title: 'Branch deleted', body: 'fix/toast-timer',
        action: { label: 'Undo', altText: 'Undo deleting the branch', onAction: () => push({ tone: 'success', title: 'Branch restored' }) },
      })}>With action</Button>
      <Button variant="ghost" onClick={clear} disabled={!toasts.length}>Clear</Button>
    </Row>
    <Toaster empty={<Text muted>Push a toast to see it here. Three at most; each one leaves after four seconds (eight with an action), and waits while you point at the stack or tab into it.</Text>} />
    <Text variant="hint">A standalone Toast, for a notice you manage yourself:</Text>
    <Toast tone="warning" title="Checkpoint is 3 days old" body="Save progress before handing off." />
  </Stack>
}

function Demo() {
  return <ToastProvider><Queue /></ToastProvider>
}

// Toast: a queue with a provider, a hook and a stack.
const page: DocPage = {
  Demo,
  piece: pieceById('toasts'),
  usage: `import { Slant, Toast, ToastProvider, Toaster, useToast } from '@tutn/slant'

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
resume()`,
  components: ['ToastProvider', 'Toaster', 'Toast'],
  props: [
    { name: 'useToast()', type: '{ toasts, push, dismiss, clear, pause, resume, paused }', description: 'The queue, newest first. push returns the new toast’s id; dismiss and clear remove toasts; pause holds every timer and resume lets it go.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the Toaster’s region and on each Toast’s element.' },
  ],
  notes: <>
    <h3>The queue</h3>
    <p>The queue is the provider’s own state: push to it and dismiss from it, and the Toaster renders whatever it holds. A toast leaves after its lifetime, after <code>max</code> newer ones push it off the end, or when its dismiss button (named after the toast, from <code>messages.dismissNamed</code>) is pressed.</p>
    <h3>Timers</h3>
    <p>While the pointer is over the Toaster or focus is inside it, every timer holds, and the timer bars with them; once both have gone, each toast runs on with the time it had left, so nobody loses a toast they are reading or reaching for. <code>pause()</code> and <code>resume()</code> hold the timers from your own code, one <code>resume()</code> for each <code>pause()</code>.</p>
    <h3>Announcements</h3>
    <p>Each pushed toast is announced once through the persistent live regions of the nearest <code>&lt;Slant&gt;</code> root: a danger toast assertively, every other tone politely. Toasts carry no live role themselves, which would read them twice. A standalone Toast you show yourself is not announced; give it <code>role="status"</code> or <code>role="alert"</code> if it should be.</p>
    <h3>Actions</h3>
    <p>A toast can carry one <code>action</code>, <code>{'{ label, onAction, altText? }'}</code>: a small button after the body, before the dismiss button. Pressing it (a click, or Enter or Space once Tab reaches it) calls <code>onAction</code> and dismisses the toast. A toast with an action stays twice the provider’s <code>lifetime</code> unless it sets its own, and like the rest of the toast its timer holds while the pointer is on it or focus is in it.</p>
    <p>The announcement ends with the action, so a screen reader hears “Message deleted. Undo”. Pass <code>altText</code> when the label alone wouldn’t make sense read after the toast, or to name another way to do it; the button itself stays named by <code>label</code>. A toast can leave before the reader reaches it, and a touch or screen reader user may never get there, so the action must never be the only way to do the thing: keep Undo in the app (a menu item, ⌘Z) as well.</p>
    <h3>Placement</h3>
    <p>A fixed Toaster sits at <code>--sl-z-toast</code>, in the corner <code>placement</code> names. The corner is logical: <code>bottom-end</code> is the bottom right of a left-to-right page and the bottom left of a right-to-left one.</p>
  </>,
  keyboard: [
    { keys: 'Tab', does: 'Moves through each toast’s action and dismiss button, newest toast first. While focus is inside the Toaster, every timer holds.' },
    { keys: 'Enter / Space', does: 'On the action: runs it and dismisses the toast. On the dismiss button: dismisses the toast.' },
  ],
  a11y: [
    'Each pushed toast is announced once through the root’s live regions: its title, its body, then its action’s `altText` or `label`. Danger toasts are assertive, the rest polite.',
    'The action is a plain button named by its `label`; the dismiss button is named after the toast (`messages.dismissNamed`).',
    'Timers hold while the pointer is over the Toaster or focus is inside it (WCAG 2.2.1), and a toast with an action waits twice as long. Still, never make the action the only way to do something.',
  ],
}

export default page
