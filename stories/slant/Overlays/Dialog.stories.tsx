import { createRef, useId, useRef, useState, type MouseEvent, type SyntheticEvent } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Calendar, Dialog, Drawer, Input, Menu, Row, Slant, Text, type DialogProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Rename: a form dialog opened by its trigger, with a Title, a field and two Close parts.
function Rename(props: DialogProps) {
  const field = useId()
  return <Dialog trigger={<Button>Rename…</Button>} {...props}>
    <Dialog.Title>Rename branch</Dialog.Title>
    <Dialog.Body>
      <div style={{ display: 'grid', gap: 6 }}><label htmlFor={field}>Name</label><Input id={field} defaultValue="feature/overlays" /></div>
    </Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close>Cancel</Dialog.Close>
      <Dialog.Close variant="primary">Rename</Dialog.Close>
    </Dialog.Footer>
  </Dialog>
}

const meta = {
  title: 'Slant/Overlays/Dialog',
  component: Dialog,
  tags: ['slant'],
  ...slantStory,
  args: { onOpenChange: fn() },
  render: args => <Rename {...args} />,
} satisfies Meta<typeof Dialog>
export default meta
type Story = StoryObj<typeof meta>

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
// A pointer press and release at a point, on the element the browser would target there.
const pressAt = (target: Element, clientX: number, clientY: number) => userEvent.pointer({ keys: '[MouseLeft]', target, coords: { clientX, clientY } })

export const Playground: Story = {}

// The trigger announces a dialog and opens it: modal, named by its Title, the
// field focused, the page behind locked. Escape closes it, focus goes back to
// the trigger and the page scrolls again.
export const Opens: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Rename…' })
    const root = canvasElement.ownerDocument.documentElement
    const overflow = getComputedStyle(root).overflow
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await userEvent.click(trigger)
    const dialog = canvas.getByRole('dialog', { name: 'Rename branch' })
    await expect(dialog).toHaveClass('sl-dialog')
    await expect(dialog.matches(':modal')).toBe(true)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Name' })).toHaveFocus())
    await waitFor(() => expect(getComputedStyle(root).overflow).toBe('hidden'))
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await waitFor(() => expect(getComputedStyle(root).overflow).toBe(overflow))
  },
}

// Uncontrolled from defaultOpen: open on mount, closed by Escape, reported.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Rename branch' }) as HTMLDialogElement
    await waitFor(() => expect(within(dialog).getByRole('textbox', { name: 'Name' })).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Controlled, by a parent that turns the close down: Escape reports it and the
// dialog stays open, and again on a second Escape. The browser never sends its
// own `cancel` or `close` (Chrome closes a dialog outright on a second Escape
// once a `cancel` was refused); the component dispatches the cancel request.
export const EscapeRefused: Story = {
  name: 'Controlled: Escape refused',
  args: { open: true, onCancel: fn(), onClose: fn() },
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Rename branch' }) as HTMLDialogElement
    await waitFor(() => expect(within(dialog).getByRole('textbox', { name: 'Name' })).toHaveFocus())
    // In the vitest run, both presses are the browser's own (trusted) input.
    const trusted: boolean[] = []
    const record = (event: KeyboardEvent) => { if (event.key === 'Escape') trusted.push(event.isTrusted) }
    canvasElement.ownerDocument.addEventListener('keydown', record, true)
    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await pause(100)
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
    await pause(100)
    await expect(dialog.open).toBe(true)
    await expect(dialog.matches(':modal')).toBe(true)
    await expect(args.onCancel).toHaveBeenCalledTimes(2)
    await expect(args.onClose).not.toHaveBeenCalled()
    canvasElement.ownerDocument.removeEventListener('keydown', record, true)
    if (inVitest()) await expect(trusted).toEqual([true, true])
  },
}

// Cancelling Escape through onCancel works for uncontrolled Dialog and Drawer,
// including repeated browser Escape presses; a Close button still answers.
export const EscapeCancelPrevented: Story = {
  name: 'Escape cancelled by onCancel',
  args: { onCancel: fn((event: SyntheticEvent) => event.preventDefault()) },
  render: args => <>
    <Rename {...args} />
    <Drawer {...args} trigger={<Button>Open drawer</Button>} label="Protected drawer">
      <Drawer.Body>Unsaved changes</Drawer.Body><Drawer.Close>Keep editing later</Drawer.Close>
    </Drawer>
  </>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    let changes = 0
    for (const [triggerName, dialogName, closeName] of [
      ['Rename…', 'Rename branch', 'Cancel'],
      ['Open drawer', 'Protected drawer', 'Keep editing later'],
    ]) {
      await realClick(canvas.getByRole('button', { name: triggerName }))
      const dialog = canvas.getByRole('dialog', { name: dialogName }) as HTMLDialogElement
      await press('{Escape}')
      await press('{Escape}')
      await pause(100)
      await expect(dialog.matches(':modal')).toBe(true)
      await expect(args.onOpenChange).toHaveBeenCalledTimes(changes + 1)
      await realClick(within(dialog).getByRole('button', { name: closeName }))
      await waitFor(() => expect(dialog.open).toBe(false))
      changes += 2
    }
    await expect(args.onCancel).toHaveBeenCalledTimes(4)
  },
}

// React propagates a nested dialog's cancel event through its ancestors;
// only the dialog addressed by that event should notify or close.
const innerCancelled = fn()
export const NestedCancellation: Story = {
  name: 'Nested cancellation',
  args: { onCancel: fn() },
  render: args => <Dialog {...args} label="Outer dialog" trigger={<Button>Open outer dialog</Button>}>
    <Dialog.Body>
      <Dialog label="Inner dialog" trigger={<Button>Open inner dialog</Button>} onCancel={innerCancelled}>
        <Dialog.Body>Nested changes</Dialog.Body><Dialog.Close>Close inner dialog</Dialog.Close>
      </Dialog>
    </Dialog.Body>
    <Dialog.Close>Close outer dialog</Dialog.Close>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    innerCancelled.mockClear()
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Open outer dialog' }))
    const outer = canvas.getByRole('dialog', { name: 'Outer dialog' }) as HTMLDialogElement
    await realClick(within(outer).getByRole('button', { name: 'Open inner dialog' }))
    const inner = canvas.getByRole('dialog', { name: 'Inner dialog' }) as HTMLDialogElement
    await press('{Escape}')
    await waitFor(() => expect(inner.open).toBe(false))
    await expect(innerCancelled).toHaveBeenCalledTimes(1)
    await expect(args.onCancel).not.toHaveBeenCalled()
    await expect(outer.matches(':modal')).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(outer.open).toBe(false))
    await expect(args.onCancel).toHaveBeenCalledTimes(1)
    await expect(innerCancelled).toHaveBeenCalledTimes(1)
  },
}

// Tab and Shift+Tab cycle through the dialog's controls and never reach the page.
export const FocusTrap: Story = {
  name: 'Focus trap',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Rename…' }))
    const dialog = canvas.getByRole('dialog', { name: 'Rename branch' })
    const field = within(dialog).getByRole('textbox', { name: 'Name' })
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' })
    const rename = within(dialog).getByRole('button', { name: 'Rename' })
    await waitFor(() => expect(field).toHaveFocus())
    await press('{Tab}')
    await expect(cancel).toHaveFocus()
    await press('{Tab}')
    await expect(rename).toHaveFocus()
    await press('{Tab}')
    await expect(field).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(rename).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(cancel).toHaveFocus()
  },
}

// A Calendar as the dialog's last control is one tab stop: its other days
// have tabIndex -1. Tab from the focused day goes round to the first control
// rather than out of the page, and Shift+Tab from there comes back to the day.
export const CalendarInside: Story = {
  name: 'Calendar inside',
  render: args => <Dialog trigger={<Button>Pick a day…</Button>} {...args}>
    <Dialog.Title>Due date</Dialog.Title>
    <Dialog.Body><Calendar locale="en-US" today={new Date(2026, 9, 14)} defaultValue={{ from: new Date(2026, 9, 14) }} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Pick a day…' }))
    const dialog = canvas.getByRole('dialog', { name: 'Due date' })
    const previous = within(dialog).getByRole('button', { name: 'Previous month' })
    const day = within(dialog).getByRole('button', { name: 'Wednesday, October 14' })
    await waitFor(() => expect(previous).toHaveFocus())
    await press('{Tab}')
    await press('{Tab}')
    await expect(day).toHaveFocus()
    await press('{Tab}')
    await expect(previous).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(day).toHaveFocus()
  },
}

// A Close part closes it and focus goes back to the trigger.
export const CloseButton: Story = {
  name: 'Close button',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Rename…' })
    await userEvent.click(trigger)
    await userEvent.click(within(canvas.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

// A press on the backdrop (the dialog element, outside its box) closes it and
// returns focus; a press on the panel's own padding doesn't, nor does one
// that starts inside and ends on the backdrop.
export const Backdrop: Story = {
  name: 'Backdrop closes',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Rename…' })
    await userEvent.click(trigger)
    const dialog = canvas.getByRole('dialog', { name: 'Rename branch' })
    const box = dialog.getBoundingClientRect()
    await pressAt(dialog, box.left + 3, box.top + 3)
    await expect(canvas.getByRole('dialog')).toBe(dialog)
    const title = within(dialog).getByRole('heading', { name: 'Rename branch' })
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: title, coords: { clientX: box.left + 20, clientY: box.top + 20 } },
      { keys: '[/MouseLeft]', target: dialog, coords: { clientX: 4, clientY: 4 } },
    ])
    await expect(canvas.getByRole('dialog')).toBe(dialog)
    await pressAt(dialog, 4, 4)
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

function DeleteBranch(props: DialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  return <Dialog role="alertdialog" initialFocus={cancel} trigger={<Button tone="danger">Delete branch…</Button>} {...props}>
    <Dialog.Title>Delete branch?</Dialog.Title>
    <Dialog.Body>feature/overlays and its 12 commits will be gone.</Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close ref={cancel}>Cancel</Dialog.Close>
      <Dialog.Close tone="danger" variant="primary">Delete</Dialog.Close>
    </Dialog.Footer>
  </Dialog>
}

// An alertdialog: named by its Title, described by its Body, opened on the
// safe answer. The backdrop doesn't dismiss it; Escape does. Its answers share
// one row of equal columns across the panel.
export const AlertDialog: Story = {
  name: 'Alert dialog',
  render: args => <DeleteBranch {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Delete branch…' })
    await userEvent.click(trigger)
    const dialog = canvas.getByRole('alertdialog', { name: 'Delete branch?' })
    await expect(dialog).toHaveAccessibleDescription('feature/overlays and its 12 commits will be gone.')
    const [cancel, remove] = within(dialog).getAllByRole('button')
    await waitFor(() => expect(cancel).toHaveTextContent('Cancel'))
    await expect(cancel).toHaveFocus()
    const box = dialog.getBoundingClientRect()
    await pressAt(dialog, 4, 4)
    await expect(canvas.getByRole('alertdialog')).toBe(dialog)
    await expect(args.onOpenChange).not.toHaveBeenLastCalledWith(false)
    const a = cancel.getBoundingClientRect(), b = remove.getBoundingClientRect()
    await expect(a.top).toBe(b.top)
    await expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1)
    const inline = Number.parseFloat(getComputedStyle(dialog).getPropertyValue('--sl-space-lg'))
    await expect(Math.abs(a.left - (box.left + 1 + inline))).toBeLessThanOrEqual(1)
    await expect(Math.abs(b.right - (box.right - 1 - inline))).toBeLessThanOrEqual(1)
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull())
    await expect(trigger).toHaveFocus()
  },
}

// Controlled with no trigger: the page's own button opens it, it is named by
// `label`, and when the parent closes it, focus goes back to that button.
function EditDetails() {
  const [open, setOpen] = useState(false)
  return <Row>
    <Button onClick={() => setOpen(true)}>Edit details</Button>
    <Dialog open={open} onOpenChange={setOpen} label="Edit details">
      <Dialog.Body>Changes save to the ticket at once.</Dialog.Body>
      <Dialog.Footer><Button variant="primary" onClick={() => setOpen(false)}>Save</Button></Dialog.Footer>
    </Dialog>
  </Row>
}
export const Controlled: Story = {
  render: () => <EditDetails />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const opener = canvas.getByRole('button', { name: 'Edit details' })
    await userEvent.click(opener)
    const dialog = canvas.getByRole('dialog', { name: 'Edit details' })
    await expect(dialog).toHaveAttribute('aria-label', 'Edit details')
    await expect(dialog).not.toHaveAttribute('aria-labelledby')
    await expect(dialog).not.toHaveAttribute('aria-describedby')
    const save = within(dialog).getByRole('button', { name: 'Save' })
    await waitFor(() => expect(save).toHaveFocus())
    await userEvent.click(save)
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(opener).toHaveFocus()
  },
}

// Close requests the browser makes itself (a back gesture, say) arrive as
// `cancel`: the dialog closes through its state, unless the caller's onCancel
// turns it down. A <form method="dialog"> closes it natively, and the state follows.
export const CloseRequests: Story = {
  name: 'Other close requests',
  render: args => <Dialog trigger={<Button>Report…</Button>} {...args}>
    <Dialog.Title>Report a problem</Dialog.Title>
    <form method="dialog">
      <Dialog.Body>The report goes to the workspace owners.</Dialog.Body>
      <Dialog.Footer><Button type="submit" variant="primary">Send</Button></Dialog.Footer>
    </form>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Report…' })
    await userEvent.click(trigger)
    const dialog = canvas.getByRole('dialog', { name: 'Report a problem' }) as HTMLDialogElement
    const cancel = new Event('cancel', { cancelable: true })
    dialog.dispatchEvent(cancel)
    await expect(cancel.defaultPrevented).toBe(true)
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }))
    await expect(dialog.open).toBe(false)
    // The browser's `close` event, which reports it, comes a task later.
    await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false))
    await waitFor(() => expect(trigger).toHaveFocus())
  },
}

// The caller's onCancel refuses a close request; a controlling parent that
// keeps `open` gets the dialog back after a native close.
export const CloseRequestsRefused: Story = {
  name: 'Other close requests, refused',
  args: { open: true, onCancel: fn((event: SyntheticEvent) => event.preventDefault()) },
  render: CloseRequests.render,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Report a problem' }) as HTMLDialogElement
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await expect(args.onCancel).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await expect(dialog.open).toBe(true)
    // The submit closes the dialog, then the controlled `open` reopens it a
    // task later, so wait for the close event rather than sample `open`, which
    // may already be true again by the time the click resolves.
    const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send' }))
    await closed
    await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false))
    await waitFor(() => expect(dialog.matches(':modal')).toBe(true))
  },
}

// A Menu inside an open dialog renders its list inside the <dialog>, in the
// top layer: a real click on an item reaches it, though the page outside is
// inert. Escape closes the menu first, then the dialog.
function BranchSettings(props: DialogProps) {
  const [last, setLast] = useState('none')
  return <Dialog label="Branch settings" {...props}>
    <Dialog.Body>
      <Row>
        <Menu label="Branch actions" trigger="Actions" items={[{ id: 'rename', label: 'Rename' }, { id: 'archive', label: 'Archive' }]} onSelect={setLast} />
        <Text muted>Last action: {last}</Text>
      </Row>
    </Dialog.Body>
  </Dialog>
}
export const MenuInside: Story = {
  name: 'Menu inside',
  args: { defaultOpen: true },
  render: args => <BranchSettings {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = within(canvasElement.ownerDocument.body)
    const dialog = canvas.getByRole('dialog', { name: 'Branch settings' }) as HTMLDialogElement
    const actions = within(dialog).getByRole('button', { name: 'Actions' })
    await realClick(actions)
    const menu = body.getByRole('menu', { name: 'Branch actions' })
    await expect(dialog).toContainElement(menu)
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toHaveFocus())
    await press('{Escape}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(dialog.open).toBe(true)
    await expect(actions).toHaveFocus()
    await realClick(actions)
    const item = within(body.getByRole('menu', { name: 'Branch actions' })).getByRole('menuitem', { name: 'Rename' })
    const rect = item.getBoundingClientRect()
    await expect(item.contains(canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))).toBe(true)
    await realClick(item)
    await expect(within(dialog).getByText('Last action: rename')).toBeInTheDocument()
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// Opened from inside a short box with overflow and a transform, the dialog
// still sits whole in the middle of the viewport: the top layer leaves both behind.
export const InsideScrollingBox: Story = {
  name: 'Inside a scrolling box',
  render: args => <div data-testid="box" style={{ overflow: 'auto', transform: 'translateZ(0)', height: 64, padding: 8, border: '1px dashed var(--sl-line-strong)', borderRadius: 8 }}>
    <div style={{ height: 160 }}><Rename {...args} /></div>
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Rename…' }))
    const dialog = canvas.getByRole('dialog', { name: 'Rename branch' })
    const rect = dialog.getBoundingClientRect(), root = canvasElement.ownerDocument.documentElement
    await expect(Math.abs(rect.left - (root.clientWidth - rect.width) / 2)).toBeLessThanOrEqual(1)
    await expect(rect.top).toBeGreaterThan(0)
    await expect(rect.bottom).toBeLessThan(root.clientHeight)
    const footer = within(dialog).getByRole('button', { name: 'Rename' }).getBoundingClientRect()
    await expect(footer.top).toBeGreaterThan(canvas.getByTestId('box').getBoundingClientRect().bottom)
    const hit = canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    await expect(dialog.contains(hit)).toBe(true)
  },
}

// Right to left, the actions sit at the inline end: the panel's left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Rename {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Rename…' }))
    const dialog = canvas.getByRole('dialog', { name: 'Rename branch' })
    await expect(getComputedStyle(dialog).direction).toBe('rtl')
    const box = dialog.getBoundingClientRect()
    const inline = Number.parseFloat(getComputedStyle(dialog).getPropertyValue('--sl-space-lg'))
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' }).getBoundingClientRect()
    const rename = within(dialog).getByRole('button', { name: 'Rename' }).getBoundingClientRect()
    await expect(rename.right).toBeLessThan(cancel.left)
    await expect(Math.abs(rename.left - (box.left + 1 + inline))).toBeLessThanOrEqual(1)
  },
}

// Acknowledge: a destructive answer that waits for the reader to tick that
// they understand. `removed` stands for the Confirm's onClick.
const ACKNOWLEDGE = 'I understand this deletes 14 files for good'
const removed = fn()
function DeleteFolder(props: DialogProps) {
  return <Dialog role="alertdialog" acknowledge={ACKNOWLEDGE} trigger={<Button tone="danger">Delete folder…</Button>} {...props}>
    <Dialog.Title>Delete “Drafts”?</Dialog.Title>
    <Dialog.Body>The folder and everything in it are removed. This can’t be undone.</Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close>Cancel</Dialog.Close>
      <Dialog.Confirm tone="danger" onClick={() => removed()}>Delete</Dialog.Confirm>
    </Dialog.Footer>
  </Dialog>
}
const parts = (dialog: HTMLElement) => ({
  box: within(dialog).getByRole('checkbox', { name: ACKNOWLEDGE }),
  cancel: within(dialog).getByRole('button', { name: 'Cancel' }),
  confirm: within(dialog).getByRole('button', { name: 'Delete' }),
})

// By pointer: Confirm is aria-disabled, still a button that can take focus,
// and a press on it does nothing. Ticking the box lets it answer: it runs its
// onClick, closes the dialog and focus goes back to the trigger.
export const AcknowledgeWaits: Story = {
  name: 'Acknowledge: Confirm waits for the tick',
  args: { onAcknowledgedChange: fn() },
  render: args => <DeleteFolder {...args} />,
  play: async ({ canvasElement, args }) => {
    removed.mockClear()
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Delete folder…' })
    await realClick(trigger)
    const dialog = canvas.getByRole('alertdialog', { name: 'Delete “Drafts”?' }) as HTMLDialogElement
    const { box, confirm } = parts(dialog)
    await expect(box).not.toBeChecked()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await expect(confirm).toHaveAttribute('data-variant', 'primary')
    await expect(confirm).toBeEnabled()
    // Playwright won't click an aria-disabled button, so this press is synthetic; nothing covers it.
    await userEvent.click(confirm)
    await pause(50)
    await expect(removed).not.toHaveBeenCalled()
    await expect(dialog.open).toBe(true)
    await expect(args.onOpenChange).not.toHaveBeenLastCalledWith(false)
    await realClick(within(dialog).getByText(ACKNOWLEDGE))
    await waitFor(() => expect(box).toBeChecked())
    await expect(args.onAcknowledgedChange).toHaveBeenLastCalledWith(true)
    await expect(confirm).not.toHaveAttribute('aria-disabled')
    await realClick(confirm)
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(removed).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

// By keyboard: focus opens on the box, the first control. Tab reaches Cancel,
// then Confirm, which is a tab stop while it waits; Enter and Space on it do
// nothing. Space on the box ticks it, and then Enter on Confirm answers.
export const AcknowledgeKeyboard: Story = {
  name: 'Acknowledge: keyboard',
  render: args => <DeleteFolder {...args} />,
  play: async ({ canvasElement, args }) => {
    removed.mockClear()
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Delete folder…' })
    trigger.focus()
    await press('{Enter}')
    const dialog = await waitFor(() => canvas.getByRole('alertdialog') as HTMLDialogElement)
    const { box, cancel, confirm } = parts(dialog)
    await waitFor(() => expect(box).toHaveFocus())
    await press('{Tab}')
    await expect(cancel).toHaveFocus()
    await press('{Tab}')
    await expect(confirm).toHaveFocus()
    await press('{Enter}')
    await press(' ')
    await pause(50)
    await expect(removed).not.toHaveBeenCalled()
    await expect(dialog.open).toBe(true)
    await press('{Tab}')
    await expect(box).toHaveFocus()
    await press(' ')
    await waitFor(() => expect(box).toBeChecked())
    await press('{Shift>}{Tab}{/Shift}')
    await expect(confirm).toHaveFocus()
    await expect(confirm).not.toHaveAttribute('aria-disabled')
    await press('{Enter}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(removed).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    // Escape still closes it, ticked or not.
    await press('{Enter}')
    await waitFor(() => expect(dialog.open).toBe(true))
    await waitFor(() => expect(box).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(removed).toHaveBeenCalledTimes(1)
  },
}

// Uncontrolled, each opening asks afresh: ticked, closed and opened again,
// the box is unticked and Confirm waits, and the reset is reported.
export const AcknowledgeResets: Story = {
  name: 'Acknowledge: unticked on reopening',
  args: { onAcknowledgedChange: fn() },
  render: args => <DeleteFolder {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Delete folder…' })
    await realClick(trigger)
    const dialog = canvas.getByRole('alertdialog') as HTMLDialogElement
    const { box, cancel, confirm } = parts(dialog)
    await waitFor(() => expect(box).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(box).toBeChecked())
    await expect(confirm).not.toHaveAttribute('aria-disabled')
    await realClick(cancel)
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(box).toBeChecked()
    await realClick(trigger)
    await waitFor(() => expect(dialog.open).toBe(true))
    await expect(box).not.toBeChecked()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await expect(args.onAcknowledgedChange).toHaveBeenCalledTimes(2)
    await expect(args.onAcknowledgedChange).toHaveBeenLastCalledWith(false)
  },
}

// Controlled by a parent: it starts ticked, so Confirm answers at once;
// unticked, it waits; and reopening keeps the parent's state, with no reset.
function RevokeKey() {
  const [acknowledged, setAcknowledged] = useState(true)
  return <Dialog role="alertdialog" acknowledge="I understand that apps using this key stop working" acknowledged={acknowledged} onAcknowledgedChange={setAcknowledged}
    trigger={<Button tone="danger">Revoke key…</Button>}>
    <Dialog.Title>Revoke key?</Dialog.Title>
    <Dialog.Body>The key ending in 4f2a stops working at once.</Dialog.Body>
    <Dialog.Footer><Dialog.Close>Cancel</Dialog.Close><Dialog.Confirm tone="danger">Revoke</Dialog.Confirm></Dialog.Footer>
  </Dialog>
}
export const AcknowledgeControlled: Story = {
  name: 'Acknowledge: controlled',
  render: () => <RevokeKey />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Revoke key…' }))
    const dialog = canvas.getByRole('alertdialog', { name: 'Revoke key?' }) as HTMLDialogElement
    const box = within(dialog).getByRole('checkbox', { name: 'I understand that apps using this key stop working' })
    const confirm = within(dialog).getByRole('button', { name: 'Revoke' })
    await expect(box).toBeChecked()
    await expect(confirm).not.toHaveAttribute('aria-disabled')
    await waitFor(() => expect(box).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(box).not.toBeChecked())
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await realClick(canvas.getByRole('button', { name: 'Revoke key…' }))
    await waitFor(() => expect(dialog.open).toBe(true))
    await expect(box).not.toBeChecked()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  },
}

// Controlled by a parent that turns the tick down: the change is reported,
// the box stays unticked and Confirm keeps waiting.
export const AcknowledgeRefused: Story = {
  name: 'Acknowledge: controlled, refused',
  args: { defaultOpen: true, acknowledged: false, onAcknowledgedChange: fn() },
  render: args => <DeleteFolder {...args} />,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('alertdialog') as HTMLDialogElement
    const { box, confirm } = parts(dialog)
    await waitFor(() => expect(box).toHaveFocus())
    await press(' ')
    await expect(args.onAcknowledgedChange).toHaveBeenCalledTimes(1)
    await expect(args.onAcknowledgedChange).toHaveBeenLastCalledWith(true)
    await pause(50)
    await expect(box).not.toBeChecked()
    await expect(confirm).toHaveAttribute('aria-disabled', 'true')
  },
}

// The box is named by `acknowledge`; while it is unticked, the same words
// describe Confirm (ahead of any description of its own), so a screen reader says
// why it is unavailable. The alert is still described by its Body.
export const AcknowledgeDescription: Story = {
  name: 'Acknowledge: the description',
  args: { defaultOpen: true },
  render: args => <Dialog role="alertdialog" acknowledge={ACKNOWLEDGE} {...args}>
    <Dialog.Title>Delete “Drafts”?</Dialog.Title>
    <Dialog.Body>The folder and everything in it are removed.</Dialog.Body>
    <Dialog.Footer>
      <Dialog.Close>Cancel</Dialog.Close>
      <Dialog.Confirm tone="danger">Delete</Dialog.Confirm>
      <span id="restore-note" hidden>Kept in the bin for 30 days.</span>
      <Dialog.Confirm aria-describedby="restore-note">Move to the bin</Dialog.Confirm>
    </Dialog.Footer>
  </Dialog>,
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement).getByRole('alertdialog') as HTMLDialogElement
    const { box, confirm } = parts(dialog)
    const bin = within(dialog).getByRole('button', { name: 'Move to the bin' })
    await expect(dialog).toHaveAccessibleDescription('The folder and everything in it are removed.')
    await expect(box).toHaveAccessibleName(ACKNOWLEDGE)
    await expect(confirm).toHaveAccessibleDescription(ACKNOWLEDGE)
    await expect(bin).toHaveAccessibleDescription(`${ACKNOWLEDGE} Kept in the bin for 30 days.`)
    await realClick(within(dialog).getByText(ACKNOWLEDGE))
    await waitFor(() => expect(box).toBeChecked())
    await expect(confirm).not.toHaveAttribute('aria-describedby')
    await expect(bin).toHaveAccessibleDescription('Kept in the bin for 30 days.')
  },
}

// In an alertdialog: a press on the backdrop leaves it open. The box takes its
// own row across the footer, and the answers stay one row of equal columns
// under it, across the panel.
export const AcknowledgeAlertDialog: Story = {
  name: 'Acknowledge: in an alert dialog',
  render: args => <DeleteFolder {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Delete folder…' }))
    const dialog = canvas.getByRole('alertdialog') as HTMLDialogElement
    const { box, cancel, confirm } = parts(dialog)
    await pressAt(dialog, 4, 4)
    await expect(dialog.open).toBe(true)
    await expect(args.onOpenChange).not.toHaveBeenLastCalledWith(false)
    const panel = dialog.getBoundingClientRect()
    const inline = Number.parseFloat(getComputedStyle(dialog).getPropertyValue('--sl-space-lg'))
    const row = (box.closest('.sl-dialog-acknowledge') as HTMLElement).getBoundingClientRect()
    const a = cancel.getBoundingClientRect(), b = confirm.getBoundingClientRect()
    await expect(Math.abs(row.left - (panel.left + 1 + inline))).toBeLessThanOrEqual(1)
    await expect(Math.abs(row.right - (panel.right - 1 - inline))).toBeLessThanOrEqual(1)
    await expect(row.bottom).toBeLessThanOrEqual(a.top)
    await expect(a.top).toBe(b.top)
    await expect(Math.abs(a.width - b.width)).toBeLessThanOrEqual(1)
    await expect(Math.abs(a.left - row.left)).toBeLessThanOrEqual(1)
    await expect(Math.abs(b.right - row.right)).toBeLessThanOrEqual(1)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// A Confirm that submits a form: while the box is unticked a press neither
// submits nor closes; ticked, it submits and closes.
const migrated = fn()
export const AcknowledgeSubmit: Story = {
  name: 'Acknowledge: a submitting Confirm',
  args: { defaultOpen: true },
  render: function Render(args) {
    const form = useId()
    return <Dialog role="alertdialog" acknowledge="I have a backup of this database" {...args}>
      <Dialog.Title>Run the migration?</Dialog.Title>
      <Dialog.Body><form id={form} onSubmit={event => { event.preventDefault(); migrated() }}>2,400 records move to the new schema.</form></Dialog.Body>
      <Dialog.Footer><Dialog.Close>Cancel</Dialog.Close><Dialog.Confirm type="submit" form={form}>Migrate</Dialog.Confirm></Dialog.Footer>
    </Dialog>
  },
  play: async ({ canvasElement }) => {
    migrated.mockClear()
    const dialog = within(canvasElement).getByRole('alertdialog') as HTMLDialogElement
    const migrate = within(dialog).getByRole('button', { name: 'Migrate' })
    await userEvent.click(migrate)
    await pause(50)
    await expect(migrated).not.toHaveBeenCalled()
    await expect(dialog.open).toBe(true)
    await realClick(within(dialog).getByText('I have a backup of this database'))
    await waitFor(() => expect(within(dialog).getByRole('checkbox')).toBeChecked())
    await realClick(migrate)
    await waitFor(() => expect(migrated).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// Without `acknowledge`, Confirm is an answering Close: primary by default,
// never waiting, and its onClick can keep the dialog open with
// preventDefault. Its ref reaches the button.
const confirmRef = createRef<HTMLButtonElement>()
let presses = 0
const checked = fn((event: MouseEvent) => { presses += 1; if (presses === 1) event.preventDefault() })
export const ConfirmPlain: Story = {
  name: 'Confirm without an acknowledgement',
  args: { defaultOpen: true },
  render: args => <Dialog {...args} label="Publish">
    <Dialog.Body>The page goes live for everyone with the link.</Dialog.Body>
    <Dialog.Footer><Dialog.Close>Cancel</Dialog.Close><Dialog.Confirm ref={confirmRef} onClick={checked}>Publish</Dialog.Confirm></Dialog.Footer>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    checked.mockClear()
    presses = 0
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Publish' }) as HTMLDialogElement
    const publish = within(dialog).getByRole('button', { name: 'Publish' })
    await expect(confirmRef.current).toBe(publish)
    await expect(publish).toHaveClass('sl-btn')
    await expect(publish).toHaveAttribute('data-variant', 'primary')
    await expect(publish).not.toHaveAttribute('aria-disabled')
    await expect(publish).not.toHaveAttribute('aria-describedby')
    await expect(within(dialog).queryByRole('checkbox')).toBeNull()
    await expect(dialog.querySelector('.sl-dialog-footer')).not.toHaveAttribute('data-acknowledge')
    await realClick(publish)
    await expect(checked).toHaveBeenCalledTimes(1)
    await pause(50)
    await expect(dialog.open).toBe(true)
    await realClick(publish)
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(checked).toHaveBeenCalledTimes(2)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Drawer takes `acknowledge` and has Drawer.Confirm too.
export const AcknowledgeInADrawer: Story = {
  name: 'Acknowledge: in a Drawer',
  args: { defaultOpen: true },
  render: args => <Drawer {...args} label="Leave the workspace" acknowledge="I understand I lose access to its files">
    <Drawer.Body>You can be invited back by an owner.</Drawer.Body>
    <Drawer.Footer><Drawer.Close>Stay</Drawer.Close><Drawer.Confirm tone="danger">Leave</Drawer.Confirm></Drawer.Footer>
  </Drawer>,
  play: async ({ canvasElement, args }) => {
    const drawer = within(canvasElement).getByRole('dialog', { name: 'Leave the workspace' }) as HTMLDialogElement
    const box = within(drawer).getByRole('checkbox', { name: 'I understand I lose access to its files' })
    const leave = within(drawer).getByRole('button', { name: 'Leave' })
    await expect(drawer).toHaveClass('sl-drawer')
    await expect(leave).toHaveAttribute('aria-disabled', 'true')
    await waitFor(() => expect(box).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(leave).not.toHaveAttribute('aria-disabled'))
    await realClick(leave)
    await waitFor(() => expect(drawer.open).toBe(false))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Right to left, the box starts at the panel's right, ahead of its words.
export const AcknowledgeRightToLeft: Story = {
  name: 'Acknowledge: right to left',
  args: { defaultOpen: true },
  render: args => <Slant dir="rtl"><DeleteFolder {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement).getByRole('alertdialog') as HTMLDialogElement
    const { box } = parts(dialog)
    const panel = dialog.getBoundingClientRect()
    const inline = Number.parseFloat(getComputedStyle(dialog).getPropertyValue('--sl-space-lg'))
    // The checkbox's label, as the slanted square's skew reaches past its own box.
    const checkbox = box.closest('.sl-checkbox') as HTMLElement
    const square = (checkbox.querySelector('.sl-checkbox-box') as HTMLElement).getBoundingClientRect()
    const words = within(dialog).getByText(ACKNOWLEDGE).getBoundingClientRect()
    await expect(Math.abs(checkbox.getBoundingClientRect().right - (panel.right - 1 - inline))).toBeLessThanOrEqual(1)
    await expect(words.right).toBeLessThan(square.left)
  },
}

export const DocsDemo = docsDemo('dialog')
