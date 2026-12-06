import { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Drawer, Input, Row, Slant, Text, type DrawerProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// View options: a drawer opened by its trigger, with a field and two Close parts.
function Options(props: DrawerProps) {
  const field = useId()
  return <Drawer trigger={<Button>View options…</Button>} {...props}>
    <Drawer.Title>View options</Drawer.Title>
    <Drawer.Body>
      <div style={{ display: 'grid', gap: 6 }}><label htmlFor={field}>Filter</label><Input id={field} defaultValue="assignee:me" /></div>
    </Drawer.Body>
    <Drawer.Footer>
      <Drawer.Close>Reset</Drawer.Close>
      <Drawer.Close variant="primary">Done</Drawer.Close>
    </Drawer.Footer>
  </Drawer>
}

const meta = {
  title: 'Slant/Overlays/Drawer',
  component: Drawer,
  tags: ['slant'],
  ...slantStory,
  args: { onOpenChange: fn() },
  render: args => <Options {...args} />,
} satisfies Meta<typeof Drawer>
export default meta
type Story = StoryObj<typeof meta>

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const px = (element: Element, name: string) => Number.parseFloat(getComputedStyle(element).getPropertyValue(name))
// Measured once the slide-in has finished, which moves the box while it runs.
const settled = (element: Element) => Promise.all(element.getAnimations().map(animation => animation.finished))
const viewport = (element: Element) => element.ownerDocument.documentElement

// One finger: a pointer event of the touch kind at a point, dispatched on the target.
const touch = (target: Element, type: string, clientX: number, clientY: number) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX, clientY, bubbles: true, cancelable: true }))
// A drag through the given offsets from a start point, a frame apart, then a
// rest of `hold` ms before lifting (a finger that stopped), or none (a flick).
async function drag(target: Element, from: { x: number; y: number }, steps: { x?: number; y?: number }[], hold: number) {
  touch(target, 'pointerdown', from.x, from.y)
  for (const step of steps) {
    await pause(16)
    touch(target, 'pointermove', from.x + (step.x ?? 0), from.y + (step.y ?? 0))
  }
  const last = steps[steps.length - 1] ?? {}
  if (hold) await pause(hold)
  touch(target, 'pointerup', from.x + (last.x ?? 0), from.y + (last.y ?? 0))
}
const centre = (element: Element) => {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

export const Playground: Story = {}

// The trigger opens a full-height panel on the inline end, focus on its
// field and the page locked behind it; Escape closes it and focus goes back.
// Its parts are Dialog's own.
export const Opens: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), root = viewport(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'View options…' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(Drawer.Title).toBe(Dialog.Title)
    await expect(Drawer.Close).toBe(Dialog.Close)
    await userEvent.click(trigger)
    const drawer = canvas.getByRole('dialog', { name: 'View options' })
    await expect(drawer).toHaveClass('sl-drawer')
    await expect(drawer).toHaveAttribute('data-side', 'end')
    await expect(drawer.matches(':modal')).toBe(true)
    await expect(getComputedStyle(drawer).animationName).toBe('sl-drawer-from-end')
    await waitFor(() => expect(within(drawer).getByRole('textbox', { name: 'Filter' })).toHaveFocus())
    await waitFor(() => expect(getComputedStyle(root).overflow).toBe('hidden'))
    await settled(drawer)
    const rect = drawer.getBoundingClientRect()
    await expect(rect.right).toBeCloseTo(root.clientWidth, 0)
    await expect(rect.top).toBeCloseTo(0, 0)
    await expect(rect.bottom).toBeCloseTo(root.clientHeight, 0)
    await expect(rect.width).toBeCloseTo(Math.min(360, root.clientWidth - px(drawer, '--sl-space-2xl')), 0)
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await waitFor(() => expect(getComputedStyle(root).overflow).not.toBe('hidden'))
  },
}

// Tab and Shift+Tab cycle inside.
export const FocusTrap: Story = {
  name: 'Focus trap',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'View options…' }))
    const drawer = canvas.getByRole('dialog', { name: 'View options' })
    const field = within(drawer).getByRole('textbox', { name: 'Filter' })
    await waitFor(() => expect(field).toHaveFocus())
    await press('{Tab}')
    await expect(within(drawer).getByRole('button', { name: 'Reset' })).toHaveFocus()
    await press('{Tab}')
    await expect(within(drawer).getByRole('button', { name: 'Done' })).toHaveFocus()
    await press('{Tab}')
    await expect(field).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(within(drawer).getByRole('button', { name: 'Done' })).toHaveFocus()
  },
}

// A press on the backdrop beside it closes it and returns focus; so does a Close part.
export const Dismissal: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'View options…' })
    await userEvent.click(trigger)
    const drawer = canvas.getByRole('dialog', { name: 'View options' })
    await userEvent.pointer({ keys: '[MouseLeft]', target: drawer, coords: { clientX: 10, clientY: 10 } })
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await userEvent.click(within(drawer).getByRole('button', { name: 'Done' }))
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

// Controlled by a parent that turns the close down: Escape reports it, twice, and it stays.
export const Controlled: Story = {
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const drawer = within(canvasElement).getByRole('dialog', { name: 'View options' }) as HTMLDialogElement
    await waitFor(() => expect(within(drawer).getByRole('textbox', { name: 'Filter' })).toHaveFocus())
    await press('{Escape}')
    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await pause(100)
    await expect(drawer.matches(':modal')).toBe(true)
  },
}

// side="start" sits on the inline start; side="bottom" is a bottom sheet:
// full width, top corners rounded, a grab bar, sliding up.
export const Sides: Story = {
  render: args => <Row>
    <Options {...args} side="start" trigger={<Button>Start…</Button>} />
    <Options {...args} side="bottom" trigger={<Button>Bottom…</Button>} />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), root = viewport(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Start…' }))
    const start = canvas.getByRole('dialog', { name: 'View options' })
    await expect(getComputedStyle(start).animationName).toBe('sl-drawer-from-start')
    await settled(start)
    await expect(start.getBoundingClientRect().left).toBeCloseTo(0, 0)
    await expect(start.getBoundingClientRect().height).toBeCloseTo(root.clientHeight, 0)
    await press('{Escape}')
    await userEvent.click(canvas.getByRole('button', { name: 'Bottom…' }))
    const bottom = canvas.getByRole('dialog', { name: 'View options' })
    await expect(bottom).not.toBe(start)
    await expect(getComputedStyle(bottom).animationName).toBe('sl-drawer-from-bottom')
    await settled(bottom)
    const rect = bottom.getBoundingClientRect(), style = getComputedStyle(bottom)
    await expect(rect.bottom).toBeCloseTo(root.clientHeight, 0)
    await expect(rect.left).toBeCloseTo(0, 0)
    await expect(rect.width).toBeCloseTo(root.clientWidth, 0)
    await expect(style.borderTopLeftRadius).toBe(style.getPropertyValue('--sl-radius-large').trim())
    await expect(style.borderBottomLeftRadius).toBe('0px')
    await expect(getComputedStyle(bottom, '::before').content).toBe('""')
  },
}

// Right to left, the inline edges swap: end is the left edge and slides in
// from the left, start the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Row>
    <Options {...args} />
    <Options {...args} side="start" trigger={<Button>Start…</Button>} />
  </Row></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), root = viewport(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'View options…' }))
    const end = canvas.getByRole('dialog', { name: 'View options' })
    await expect(getComputedStyle(end).animationName).toBe('sl-drawer-from-end')
    await settled(end)
    await expect(end.getBoundingClientRect().left).toBeCloseTo(0, 0)
    await press('{Escape}')
    await userEvent.click(canvas.getByRole('button', { name: 'Start…' }))
    const start = canvas.getByRole('dialog', { name: 'View options' })
    await expect(getComputedStyle(start).animationName).toBe('sl-drawer-from-start')
    await settled(start)
    await expect(start.getBoundingClientRect().right).toBeCloseTo(root.clientWidth, 0)
  },
}

// variant="floating" stands clear of its edge by --sl-drawer-inset on every
// side, rounded all round, with a close button in its top inline-end corner,
// clear of the title, that closes it and returns focus.
export const Floating: Story = {
  args: { variant: 'floating', dismissLabel: 'Close options' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), root = viewport(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'View options…' })
    await userEvent.click(trigger)
    const sheet = canvas.getByRole('dialog', { name: 'View options' })
    await expect(sheet).toHaveAttribute('data-variant', 'floating')
    await settled(sheet)
    const inset = px(sheet, '--sl-drawer-inset'), rect = sheet.getBoundingClientRect(), style = getComputedStyle(sheet)
    await expect(inset).toBeGreaterThan(0)
    await expect(root.clientWidth - rect.right).toBeCloseTo(inset, 0)
    await expect(rect.top).toBeCloseTo(inset, 0)
    await expect(root.clientHeight - rect.bottom).toBeCloseTo(inset, 0)
    for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'] as const) {
      await expect(style[corner]).toBe(style.getPropertyValue('--sl-radius-large').trim())
    }
    const dismiss = within(sheet).getByRole('button', { name: 'Close options' })
    const corner = dismiss.getBoundingClientRect()
    await expect(rect.right - corner.right).toBeLessThan(16)
    await expect(corner.top - rect.top).toBeLessThan(16)
    const title = within(sheet).getByRole('heading', { name: 'View options' })
    await expect(title.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(title).paddingRight)).toBeLessThanOrEqual(corner.left)
    await userEvent.click(dismiss)
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

// A floating bottom sheet with a Body long enough to scroll.
function Actions(props: DrawerProps) {
  return <Drawer side="bottom" variant="floating" trigger={<Button>Quick actions…</Button>} {...props}>
    <Drawer.Title>Quick actions</Drawer.Title>
    <Drawer.Body data-testid="body" style={{ maxHeight: 96 }}>
      {['Duplicate the ticket', 'Assign it to yourself', 'Move it to In review', 'Copy its link', 'Archive it'].map(line => <Text key={line}>{line}</Text>)}
    </Drawer.Body>
    <Drawer.Footer><Drawer.Close variant="primary">Done</Drawer.Close></Drawer.Footer>
  </Drawer>
}

// A touch drag on the title carries the sheet down with the finger (never
// up past where it sits); let go past a third of its height, it closes as
// Escape would and focus goes back to the trigger.
export const SwipeDismisses: Story = {
  name: 'Swipe dismisses',
  render: args => <Actions {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Quick actions…' })
    await userEvent.click(trigger)
    const sheet = canvas.getByRole('dialog', { name: 'Quick actions' })
    await settled(sheet)
    const title = within(sheet).getByRole('heading', { name: 'Quick actions' })
    const from = centre(title), height = sheet.getBoundingClientRect().height
    touch(title, 'pointerdown', from.x, from.y)
    touch(title, 'pointermove', from.x, from.y - 40)
    await expect(sheet.style.transform).toBe('translateY(0px)')
    touch(title, 'pointermove', from.x, from.y + 30)
    await expect(sheet.style.transform).toBe('translateY(30px)')
    await expect(sheet).toHaveAttribute('data-dragging')
    touch(title, 'pointermove', from.x, from.y + height * 0.6)
    await pause(150)
    touch(title, 'pointerup', from.x, from.y + height * 0.6)
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await expect(sheet.style.transform).toBe('')
  },
}

// A short drag springs back: let go a little way down, the sheet stays open
// and returns to its place through the transition.
export const SwipeSpringsBack: Story = {
  name: 'Short swipe springs back',
  render: args => <Actions {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Quick actions…' }))
    const sheet = canvas.getByRole('dialog', { name: 'Quick actions' })
    await settled(sheet)
    const title = within(sheet).getByRole('heading', { name: 'Quick actions' })
    await drag(title, centre(title), [{ y: 12 }, { y: 24 }], 150)
    await expect(sheet.style.transform).toBe('')
    await expect(sheet).not.toHaveAttribute('data-dragging')
    await expect(getComputedStyle(sheet).transitionProperty).toContain('transform')
    await pause(100)
    await expect(sheet.matches(':modal')).toBe(true)
    await expect(args.onOpenChange).not.toHaveBeenLastCalledWith(false)
  },
}

// A short, fast flick down closes it too.
export const SwipeFlick: Story = {
  name: 'Flick dismisses',
  render: args => <Actions {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Quick actions…' }))
    const sheet = canvas.getByRole('dialog', { name: 'Quick actions' })
    await settled(sheet)
    const title = within(sheet).getByRole('heading', { name: 'Quick actions' })
    await expect(30).toBeLessThan(sheet.getBoundingClientRect().height * 0.3)
    await drag(title, centre(title), [{ y: 10 }, { y: 30 }], 0)
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// A drag that starts in the scrolling Body belongs to the Body: the sheet
// doesn't move, however far it goes.
export const SwipeInBody: Story = {
  name: 'Swipe in the body scrolls',
  render: args => <Actions {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Quick actions…' }))
    const sheet = canvas.getByRole('dialog', { name: 'Quick actions' })
    await settled(sheet)
    const body = canvas.getByTestId('body')
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    const line = within(body).getByText('Assign it to yourself')
    const from = centre(line)
    touch(line, 'pointerdown', from.x, from.y)
    touch(line, 'pointermove', from.x, from.y + 60)
    await expect(sheet.style.transform).toBe('')
    touch(line, 'pointermove', from.x, from.y + 200)
    touch(line, 'pointerup', from.x, from.y + 200)
    await expect(sheet.style.transform).toBe('')
    await pause(100)
    await expect(sheet.matches(':modal')).toBe(true)
    await expect(args.onOpenChange).not.toHaveBeenLastCalledWith(false)
  },
}

// Right to left, a floating sheet on the end sits on the left, so it is
// dragged leftwards to dismiss; a drag to the right doesn't move it.
export const SwipeRightToLeft: Story = {
  name: 'Swipe, right to left',
  args: { variant: 'floating' },
  render: args => <Slant dir="rtl"><Options {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'View options…' }))
    const sheet = canvas.getByRole('dialog', { name: 'View options' })
    await settled(sheet)
    await expect(sheet.getBoundingClientRect().left).toBeCloseTo(px(sheet, '--sl-drawer-inset'), 0)
    const title = within(sheet).getByRole('heading', { name: 'View options' })
    const from = centre(title), width = sheet.getBoundingClientRect().width
    touch(title, 'pointerdown', from.x, from.y)
    touch(title, 'pointermove', from.x + 40, from.y)
    await expect(sheet.style.transform).toBe('translateX(0px)')
    touch(title, 'pointermove', from.x - 30, from.y)
    await expect(sheet.style.transform).toBe('translateX(-30px)')
    touch(title, 'pointermove', from.x - width * 0.5, from.y)
    await pause(150)
    touch(title, 'pointerup', from.x - width * 0.5, from.y)
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  },
}

export const DocsDemo = docsDemo('drawer')
