import { createRef, useRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button, Row, Slant, Stack, Text, Toast, Toaster, ToastProvider, useToast,
  type SlantProps, type ToasterProps, type ToastProps, type ToastProviderProps,
} from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Navigation/Toast',
  component: Toast,
  subcomponents: { ToastProvider, Toaster },
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Checkpoint saved', body: 'TASK-24 · 4 files', tone: 'success', onDismiss: fn() },
} satisfies Meta<typeof Toast>
export default meta
type Story = StoryObj<typeof meta>

// A single toast, outside a queue.
export const Playground: Story = {}

// Toasts carry no live role (a ToastProvider announces what it pushes through
// the root's live regions instead; see Push and dismiss). The dismiss button
// calls onDismiss.
export const Tones: Story = {
  render: args => <Stack gap={10}>
    <Toast {...args} tone="neutral" title="Copied link" body={undefined} />
    <Toast {...args} tone="success" />
    <Toast {...args} tone="danger" title="Upload failed" body="report.pdf is over 25 MB." />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toasts = toastsIn(canvasElement)
    await expectToasts(toasts, ['Copied link', 'Checkpoint saved', 'Upload failed'])
    await expect(canvas.queryAllByRole('status')).toHaveLength(0)
    await expect(canvas.queryAllByRole('alert')).toHaveLength(0)
    await userEvent.click(within(toasts[2]).getByRole('button', { name: 'Dismiss' }))
    await expect(args.onDismiss).toHaveBeenCalledTimes(1)
  },
}

// The toasts in a container, in document order.
const toastsIn = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('.sl-toast'))

// Exactly these toasts, in this order.
async function expectToasts(toasts: HTMLElement[], titles: string[]) {
  await expect(toasts).toHaveLength(titles.length)
  for (const [index, title] of titles.entries()) await expect(toasts[index]).toHaveTextContent(title)
}

// The outermost <Slant> root's live region for one politeness.
const announcer = (canvasElement: HTMLElement, politeness: 'polite' | 'assertive') =>
  canvasElement.querySelector<HTMLElement>(`[data-sl-announcer="${politeness}"]`)

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// A queue to push into: one button per kind of toast, and the Toaster.
function Pusher() {
  const { push } = useToast()
  const notes = useRef(0)
  return <Row>
    <Button onClick={() => push({ tone: 'success', title: 'Checkpoint saved', body: 'TASK-24 · 4 files' })}>Save</Button>
    <Button onClick={() => push({ tone: 'danger', title: 'Upload failed' })}>Fail</Button>
    <Button onClick={() => push({ title: `Note ${++notes.current}` })}>Note</Button>
  </Row>
}
function Queue({ position, placement, ...props }: ToastProviderProps & Pick<ToasterProps, 'position' | 'placement'>) {
  return <ToastProvider {...props}>
    <Stack gap={14}>
      <Pusher />
      <Toaster position={position} placement={placement} empty={<Text muted>No notifications</Text>} />
    </Stack>
  </ToastProvider>
}

// Pushing shows a toast in the Notifications region, newest first, and
// announces it through the root's live regions: a danger toast assertively,
// the rest politely. Its dismiss button removes it, and the empty content
// comes back.
export const PushAndDismiss: Story = {
  name: 'Push and dismiss',
  render: () => <Queue lifetime={0} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    const queued = () => toastsIn(region)
    await expect(region).toHaveTextContent('No notifications')
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expectToasts(queued(), ['Checkpoint saved'])
    await waitFor(() => expect(announcer(canvasElement, 'polite')).toHaveTextContent('Checkpoint saved. TASK-24 · 4 files'))
    await expect(announcer(canvasElement, 'assertive')).toBeEmptyDOMElement()
    await expect(region).not.toHaveTextContent('No notifications')
    await userEvent.click(canvas.getByRole('button', { name: 'Fail' }))
    await waitFor(() => expect(announcer(canvasElement, 'assertive')).toHaveTextContent('Upload failed'))
    await expectToasts(queued(), ['Upload failed', 'Checkpoint saved'])
    await userEvent.click(within(region).getByRole('button', { name: 'Dismiss: Upload failed' }))
    await expectToasts(queued(), ['Checkpoint saved'])
    await userEvent.click(within(region).getByRole('button', { name: 'Dismiss: Checkpoint saved' }))
    await expect(queued()).toHaveLength(0)
    await expect(region).toHaveTextContent('No notifications')
  },
}

// A toast leaves by itself once its lifetime runs out.
export const AutoDismiss: Story = {
  name: 'Auto-dismiss',
  render: () => <Queue lifetime={300} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expectToasts(toastsIn(region), ['Checkpoint saved'])
    await waitFor(() => expect(toastsIn(region)).toHaveLength(0), { timeout: 2000 })
    await expect(region).toHaveTextContent('No notifications')
  },
}

// While the pointer is over the Toaster, every timer and timer bar holds, past
// the toast's lifetime; once it leaves they run on with the time they had left
// (WCAG 2.2.1).
export const PauseOnHover: Story = {
  name: 'Pause on hover',
  render: () => <Queue lifetime={300} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await userEvent.hover(region)
    const [toast] = toastsIn(region)
    await waitFor(() => expect(toast).toHaveAttribute('data-paused'))
    await expect(getComputedStyle(toast.querySelector('.sl-toast-timer') as HTMLElement).animationPlayState).toBe('paused')
    await sleep(600)
    await expectToasts(toastsIn(region), ['Checkpoint saved'])
    await userEvent.unhover(region)
    await waitFor(() => expect(toast).not.toHaveAttribute('data-paused'))
    await waitFor(() => expect(toastsIn(region)).toHaveLength(0), { timeout: 2000 })
  },
}

// Focus inside the Toaster holds the timers too, until it moves out.
export const PauseOnFocus: Story = {
  name: 'Pause on focus',
  render: () => <Queue lifetime={300} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    // Save, Fail, Note, then the toast's dismiss button.
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(within(region).getByRole('button', { name: 'Dismiss: Checkpoint saved' })).toHaveFocus()
    await waitFor(() => expect(toastsIn(region)[0]).toHaveAttribute('data-paused'))
    await sleep(600)
    await expectToasts(toastsIn(region), ['Checkpoint saved'])
    await userEvent.tab({ shift: true })
    await expect(canvas.getByRole('button', { name: 'Note' })).toHaveFocus()
    await waitFor(() => expect(toastsIn(region)).toHaveLength(0), { timeout: 2000 })
  },
}

const renamed: SlantProps['messages'] = { notifications: 'Alerts', dismissNamed: title => `Close ${title}` }

// The root's messages name the region and its dismiss buttons.
export const Messages: Story = {
  render: () => <Slant messages={renamed}><Queue lifetime={0} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Alerts' })
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(within(region).getByRole('button', { name: 'Close Checkpoint saved' })).toBeInTheDocument()
  },
}

// A fixed Toaster sits in the corner its placement names, at --sl-z-toast.
// The corner is logical: bottom-end is the bottom left of a right-to-left
// root, where the timer bar drains towards the right.
export const Placement: Story = {
  render: () => <Slant dir="rtl"><Queue lifetime={60_000} position="fixed" placement="bottom-end" /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await expectToasts(toastsIn(region), ['Checkpoint saved'])
    const style = getComputedStyle(region)
    await expect(style.position).toBe('fixed')
    await expect(style.zIndex).toBe(style.getPropertyValue('--sl-z-toast').trim())
    const box = region.getBoundingClientRect()
    await expect(box.left).toBeCloseTo(16, 0)
    await expect(canvasElement.ownerDocument.documentElement.clientHeight - box.bottom).toBeCloseTo(16, 0)
    const timer = region.querySelector('.sl-toast-timer') as HTMLElement
    await expect(getComputedStyle(timer).transformOrigin.split(' ')[0]).toBe(`${timer.offsetWidth}px`)
  },
}

// Beyond `max`, the oldest toast drops off the queue.
export const Max: Story = {
  render: () => <Queue lifetime={0} max={2} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    const note = canvas.getByRole('button', { name: 'Note' })
    await userEvent.click(note)
    await userEvent.click(note)
    await expectToasts(toastsIn(region), ['Note 2', 'Note 1'])
    await userEvent.click(note)
    await expectToasts(toastsIn(region), ['Note 3', 'Note 2'])
  },
}

// A toast with an action: a small button after the body and before the
// dismiss button, named by its label. Pressing it calls onAction, then
// onDismiss.
export const Action: Story = {
  args: { title: 'Message deleted', body: undefined, tone: 'neutral', action: { label: 'Undo', onAction: fn() } },
  play: async ({ canvasElement, args }) => {
    const [toast] = toastsIn(canvasElement)
    await expect(toast).toHaveAttribute('data-action')
    const buttons = within(toast).getAllByRole('button')
    await expect(buttons.map(button => button.textContent || button.getAttribute('aria-label'))).toEqual(['Undo', 'Dismiss'])
    const [undo, close] = buttons
    await expect(undo).toHaveClass('sl-toast-action')
    await expect(undo).toHaveAccessibleName('Undo')
    // In a row: the body, then the action, then the dismiss button.
    const body = toast.querySelector('.sl-toast-body') as HTMLElement
    await expect(undo.getBoundingClientRect().left).toBeGreaterThanOrEqual(body.getBoundingClientRect().right)
    await expect(close.getBoundingClientRect().left).toBeGreaterThanOrEqual(undo.getBoundingClientRect().right)
    await expect(Math.abs(undo.getBoundingClientRect().top - close.getBoundingClientRect().top)).toBeLessThanOrEqual(1)
    await userEvent.click(undo)
    const onAction = args.action?.onAction as ReturnType<typeof fn>
    await expect(onAction).toHaveBeenCalledTimes(1)
    await expect(args.onDismiss).toHaveBeenCalledTimes(1)
    await expect(onAction.mock.invocationCallOrder[0]).toBeLessThan((args.onDismiss as ReturnType<typeof fn>).mock.invocationCallOrder[0])
  },
}

// Without onDismiss there is no dismiss button: the action ends the row, and
// pressing it only calls onAction. A toast without an action has no
// data-action and no extra button.
export const ActionWithoutDismiss: Story = {
  name: 'Action without dismiss',
  args: { onDismiss: undefined, action: { label: 'Open', onAction: fn() } },
  render: args => <Stack gap={10}>
    <Toast {...args} />
    <Toast title="Copied link" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const [withAction, plain] = toastsIn(canvasElement)
    const open = within(withAction).getByRole('button', { name: 'Open' })
    await expect(within(withAction).getAllByRole('button')).toEqual([open])
    const box = withAction.getBoundingClientRect()
    // The action ends the row, inside the toast's padding.
    await expect(box.right - open.getBoundingClientRect().right).toBeLessThan(16)
    await userEvent.click(open)
    await expect(args.action?.onAction).toHaveBeenCalledTimes(1)
    await expect(plain).not.toHaveAttribute('data-action')
    await expect(within(plain).queryAllByRole('button')).toHaveLength(0)
  },
}

// Pushes toasts with an action: one with a title only, one with a body and an
// altText for the announcement, and a plain one and one with its own lifetime
// to compare lifetimes against.
function ActionPusher({ action }: { action?: ToastProps['action'] }) {
  const { push } = useToast()
  const undo = action ?? { label: 'Undo', onAction: () => {} }
  return <Row>
    <Button onClick={() => push({ title: 'Message deleted', action: undo })}>Delete</Button>
    <Button onClick={() => push({ title: 'Moved to Archive', body: '3 conversations', action: { ...undo, altText: 'Undo moving to Archive' } })}>Archive</Button>
  </Row>
}
function ActionQueue({ action, ...props }: ToastProviderProps & { action?: ToastProps['action'] }) {
  return <ToastProvider {...props}>
    <Stack gap={14}>
      <ActionPusher action={action} />
      <Toaster empty={<Text muted>No notifications</Text>} />
    </Stack>
  </ToastProvider>
}

// In a queue, pressing the action calls onAction and dismisses the toast. The
// announcement reads the title, the body, then the action's altText, else its
// label; the button itself is still named by the label.
export const ActionInQueue: Story = {
  name: 'Action in a queue',
  args: { action: { label: 'Undo', onAction: fn() } },
  render: args => <ActionQueue lifetime={0} action={args.action} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    await expectToasts(toastsIn(region), ['Message deleted'])
    await waitFor(() => expect(announcer(canvasElement, 'polite')).toHaveTextContent(/^Message deleted\. Undo$/))
    await userEvent.click(within(region).getByRole('button', { name: 'Undo' }))
    await expect(args.action?.onAction).toHaveBeenCalledTimes(1)
    await expect(toastsIn(region)).toHaveLength(0)
    await expect(region).toHaveTextContent('No notifications')

    await userEvent.click(canvas.getByRole('button', { name: 'Archive' }))
    await waitFor(() => expect(announcer(canvasElement, 'polite')).toHaveTextContent(/^Moved to Archive\. 3 conversations\. Undo moving to Archive$/))
    const [toast] = toastsIn(region)
    await expect(within(toast).getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    await expect(within(toast).getByRole('button', { name: 'Dismiss: Moved to Archive' })).toBeInTheDocument()
    // The dismiss button removes it without the action.
    await userEvent.click(within(toast).getByRole('button', { name: 'Dismiss: Moved to Archive' }))
    await expect(toastsIn(region)).toHaveLength(0)
    await expect(args.action?.onAction).toHaveBeenCalledTimes(1)
  },
}

// A toast with an action stays twice the provider's lifetime, unless it sets
// its own; a toast without one keeps the provider's.
export const ActionLifetime: Story = {
  name: 'Action lifetime',
  render: () => <ToastProvider lifetime={60_000} max={4}>
    <Stack gap={14}>
      <ActionPusher />
      <LifetimePusher />
      <Toaster />
    </Stack>
  </ToastProvider>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    const life = (toast: HTMLElement) => toast.style.getPropertyValue('--sl-toast-life')
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Plain' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Quick' }))
    const [quick, plain, deleted] = toastsIn(region)
    await expectToasts([quick, plain, deleted], ['Saved draft', 'Note', 'Message deleted'])
    await expect(life(deleted)).toBe('120000ms')
    await expect(life(plain)).toBe('60000ms')
    await expect(life(quick)).toBe('5000ms')
  },
}
function LifetimePusher() {
  const { push } = useToast()
  return <Row>
    <Button onClick={() => push({ title: 'Note' })}>Plain</Button>
    <Button onClick={() => push({ title: 'Saved draft', lifetime: 5000, action: { label: 'Open', onAction: () => {} } })}>Quick</Button>
  </Row>
}

// While the action has focus or the pointer is on it, the toast's timer holds,
// past its lifetime (600 ms here, twice the provider's 300); once both have
// gone it runs on and the toast leaves.
export const ActionHoldsTimer: Story = {
  name: 'Action holds the timer',
  render: () => <ActionQueue lifetime={300} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Notifications' })
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    const [toast] = toastsIn(region)
    await expect(toast.style.getPropertyValue('--sl-toast-life')).toBe('600ms')
    // Delete, Archive, then the toast's action.
    await userEvent.tab()
    await userEvent.tab()
    const undo = within(region).getByRole('button', { name: 'Undo' })
    await expect(undo).toHaveFocus()
    await waitFor(() => expect(toast).toHaveAttribute('data-paused'))
    await sleep(900)
    await expectToasts(toastsIn(region), ['Message deleted'])
    // The pointer on the action holds it after focus has left.
    await userEvent.hover(undo)
    await userEvent.tab({ shift: true })
    await expect(canvas.getByRole('button', { name: 'Archive' })).toHaveFocus()
    await sleep(900)
    await expect(toast).toHaveAttribute('data-paused')
    await expectToasts(toastsIn(region), ['Message deleted'])
    await userEvent.unhover(undo)
    await waitFor(() => expect(toast).not.toHaveAttribute('data-paused'))
    await waitFor(() => expect(toastsIn(region)).toHaveLength(0), { timeout: 2000 })
  },
}

// The ref, className and other attributes reach the toast's element, with an
// action as without.
const toastRef = createRef<HTMLDivElement>()
export const ActionRef: Story = {
  name: 'Action ref',
  args: { action: { label: 'Undo', onAction: fn() } },
  render: args => <Toast {...args} ref={toastRef} className="undo-toast" data-testid="undo" />,
  play: async ({ canvasElement }) => {
    const [toast] = toastsIn(canvasElement)
    await expect(toastRef.current).toBe(toast)
    await expect(toast).toHaveClass('sl-toast', 'undo-toast')
    await expect(toast).toHaveAttribute('data-testid', 'undo')
    await expect(toast).toHaveAttribute('data-action')
  },
}

// The queue: push from anywhere inside the provider, render it with <Toaster>.
export const DocsDemo = docsDemo('toast')
