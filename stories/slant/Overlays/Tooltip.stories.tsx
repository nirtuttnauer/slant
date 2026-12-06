import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ExternalLinkIcon, Input, LinkIcon, Popover, Row, Slant, Text, Tooltip } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Overlays/Tooltip',
  component: Tooltip,
  tags: ['slant'],
  ...slantStory,
  args: {
    content: 'Copies the share link',
    children: <Button icon aria-label="Copy link"><LinkIcon size={16} /></Button>,
    onOpenChange: fn(),
  },
  // Room above the trigger, so the default top placement has no reason to flip.
  render: args => <div style={{ paddingBlockStart: 48 }}><Tooltip {...args} /></div>,
} satisfies Meta<typeof Tooltip>
export default meta
type Story = StoryObj<typeof meta>

// The tooltip is portaled to the end of the body; the trigger stays in the canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const copyButton = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: 'Copy link' })
// The element the trigger's aria-describedby ends with: the tooltip, shown or not.
function tooltipOf(trigger: HTMLElement) {
  const ids = trigger.getAttribute('aria-describedby')?.split(' ') ?? []
  const tooltip = trigger.ownerDocument.getElementById(ids[ids.length - 1] ?? '')
  if (!tooltip) throw new Error('The trigger’s aria-describedby does not resolve.')
  return tooltip
}
const shown = (tooltip: HTMLElement) => expect(tooltip).not.toHaveAttribute('hidden')
const hidden = (tooltip: HTMLElement) => expect(tooltip).toHaveAttribute('hidden')
// Longer than the window in which a tooltip that just hid lets the next one
// skip its delay, so a story starts cold whatever the one before it did.
const cool = () => pause(350)
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// The tooltip rises 3px into place as it shows; measure where it rests.
const settled = (element: HTMLElement) => Promise.all(element.getAnimations().map(animation => animation.finished))

export const Playground: Story = {}

// Hovering shows it only after the delay, above the trigger; leaving hides it
// after a short grace, not at once.
export const ShowsAfterDelay: Story = {
  name: 'Shows after the delay',
  play: async ({ canvasElement, args }) => {
    await cool()
    const trigger = copyButton(canvasElement)
    const tooltip = tooltipOf(trigger)
    await expect(tooltip).toHaveAttribute('role', 'tooltip')
    await hidden(tooltip)
    await userEvent.hover(trigger)
    await pause(300)
    await hidden(tooltip)
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await waitFor(() => shown(tooltip))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(tooltip).toHaveTextContent('Copies the share link')
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await settled(tooltip)
    await expect(near(tooltip.getBoundingClientRect().bottom, trigger.getBoundingClientRect().top - 6)).toBe(true)
    await userEvent.unhover(trigger)
    await shown(tooltip)
    await waitFor(() => hidden(tooltip))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Keyboard focus shows it after the delay too (the trigger matches
// :focus-visible); Tab away hides it at once.
export const KeyboardFocus: Story = {
  name: 'Keyboard focus',
  render: args => <Row style={{ paddingBlockStart: 48 }}><Button>Before</Button><Tooltip {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement }) => {
    await cool()
    const canvas = within(canvasElement), trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await userEvent.keyboard('{Tab}')
    await expect(trigger).toHaveFocus()
    await expect(trigger.matches(':focus-visible')).toBe(true)
    await hidden(tooltip)
    await waitFor(() => shown(tooltip))
    await userEvent.keyboard('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await hidden(tooltip)
  },
}

// The pointer can cross from the trigger onto the tooltip, which stays while
// hovered (WCAG 1.4.13), and leaving the tooltip hides it after the grace.
// One user-event session, so each move leaves where the last one ended.
export const HoverableTooltip: Story = {
  name: 'Hoverable',
  play: async ({ canvasElement }) => {
    const user = userEvent.setup()
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    await user.hover(trigger)
    await waitFor(() => shown(tooltip))
    await user.hover(tooltip)
    await pause(300)
    await shown(tooltip)
    await user.hover(trigger)
    await pause(300)
    await shown(tooltip)
    await user.hover(tooltip)
    await user.unhover(tooltip)
    await shown(tooltip)
    await waitFor(() => hidden(tooltip))
  },
}

// A press of the trigger hides it, and nothing brings it back while the
// pointer rests there.
export const PressHides: Story = {
  name: 'Press hides',
  play: async ({ canvasElement }) => {
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    await userEvent.hover(trigger)
    await waitFor(() => shown(tooltip))
    await userEvent.click(trigger)
    await hidden(tooltip)
    await pause(700)
    await hidden(tooltip)
  },
}

// A touch has no hover: a touch pointer entering the trigger never shows the
// tooltip, while a mouse entering it does.
export const TouchDoesNotShow: Story = {
  name: 'Touch does not show',
  play: async ({ canvasElement, args }) => {
    await cool()
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    fireEvent.pointerOver(trigger, { pointerType: 'touch' })
    await pause(700)
    await hidden(tooltip)
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    fireEvent.pointerOut(trigger, { pointerType: 'touch' })
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' })
    await waitFor(() => shown(tooltip))
  },
}

// The tooltip only ever describes. Its element is rendered while closed, so
// aria-describedby always resolves; it is appended to a description the
// trigger already has; and the trigger's accessible name stays its own,
// shown or not.
export const DescribesNeverNames: Story = {
  name: 'Describes, never names',
  render: args => <Row style={{ paddingBlockStart: 48 }}>
    <Tooltip {...args} />
    <Tooltip content="Saves a checkpoint you can return to"><Button>Save</Button></Tooltip>
    <Tooltip content="Shares the task with your team"><Button aria-describedby="tooltip-story-shortcut">Share</Button></Tooltip>
    <Text as="span" variant="hint" id="tooltip-story-shortcut">Ctrl+Shift+S</Text>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const copy = copyButton(canvasElement)
    await hidden(tooltipOf(copy))
    await expect(copy).toHaveAccessibleName('Copy link')
    await expect(copy).toHaveAccessibleDescription('Copies the share link')
    const save = canvas.getByRole('button', { name: 'Save' })
    await expect(save).toHaveAccessibleName('Save')
    await expect(save).toHaveAccessibleDescription('Saves a checkpoint you can return to')
    const share = canvas.getByRole('button', { name: 'Share' })
    await expect(share.getAttribute('aria-describedby')?.split(' ')).toEqual(['tooltip-story-shortcut', tooltipOf(share).id])
    await expect(share).toHaveAccessibleDescription('Ctrl+Shift+S Shares the task with your team')
    await userEvent.hover(copy)
    await waitFor(() => shown(tooltipOf(copy)))
    await expect(page(canvasElement).getByRole('tooltip')).toBe(tooltipOf(copy))
    await expect(copy).toHaveAccessibleName('Copy link')
    await expect(copy).toHaveAccessibleDescription('Copies the share link')
    await userEvent.unhover(copy)
    await waitFor(() => hidden(tooltipOf(copy)))
  },
}

// Escape answers the topmost layer only. A tooltip inside an open popover
// hides on the first Escape and the popover stays; the second closes the
// popover. The tooltip's host sits above the popover's, so the panel opened
// after it never covers it.
export const EscapeTopmost: Story = {
  name: 'Escape closes the topmost layer',
  render: args => <Popover>
    <Popover.Trigger>Share</Popover.Trigger>
    <Popover.Content label="Share">
      <Row><Tooltip {...args} /><Input aria-label="Link" defaultValue="https://tutn.io/t/24" readOnly /></Row>
    </Popover.Content>
  </Popover>,
  play: async ({ canvasElement, args }) => {
    const share = within(canvasElement).getByRole('button', { name: 'Share' }), body = page(canvasElement)
    await userEvent.click(share)
    const dialog = body.getByRole('dialog', { name: 'Share' })
    const trigger = within(dialog).getByRole('button', { name: 'Copy link' }), tooltip = tooltipOf(trigger)
    await userEvent.hover(trigger)
    await waitFor(() => shown(tooltip))
    const layer = (element: HTMLElement) => Number(getComputedStyle(element.closest('.sl-portal') as Element).zIndex)
    await expect(layer(tooltip)).toBeGreaterThan(layer(dialog))
    await settled(tooltip)
    const rect = tooltip.getBoundingClientRect()
    await expect(rect.bottom).toBeGreaterThan(dialog.getBoundingClientRect().top)
    const hit = canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 2)
    await expect(tooltip.contains(hit)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await hidden(tooltip)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(body.getByRole('dialog', { name: 'Share' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(share).toHaveFocus()
  },
}

// Moving from one trigger to the next shows the next at once and hides the
// first at once; a tooltip that just hid lets the next skip its delay too.
// Once everything has been hidden a while, the delay is back.
export const NoSecondWait: Story = {
  name: 'No second wait',
  render: args => <Row style={{ paddingBlockStart: 48 }}>
    <Tooltip {...args} />
    <Tooltip content="Opens the task in a new tab"><Button icon aria-label="Open in new tab"><ExternalLinkIcon size={16} /></Button></Tooltip>
  </Row>,
  play: async ({ canvasElement }) => {
    await cool()
    const user = userEvent.setup()
    const copy = copyButton(canvasElement), open = within(canvasElement).getByRole('button', { name: 'Open in new tab' })
    await user.hover(copy)
    await waitFor(() => shown(tooltipOf(copy)))
    await user.hover(open)
    await shown(tooltipOf(open))
    await hidden(tooltipOf(copy))
    await user.unhover(open)
    await waitFor(() => hidden(tooltipOf(open)))
    await user.hover(copy)
    await shown(tooltipOf(copy))
    await user.unhover(copy)
    await waitFor(() => hidden(tooltipOf(copy)))
    await cool()
    await user.hover(open)
    await pause(200)
    await hidden(tooltipOf(open))
    await waitFor(() => shown(tooltipOf(open)))
  },
}

const onCopy = fn()

// Disabled, it never shows, and drops nothing else: the trigger keeps its
// description and its own handlers.
export const Disabled: Story = {
  args: { disabled: true, children: <Button icon aria-label="Copy link" onClick={onCopy}><LinkIcon size={16} /></Button> },
  play: async ({ canvasElement, args }) => {
    await cool()
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    await expect(trigger).toHaveAccessibleDescription('Copies the share link')
    await userEvent.hover(trigger)
    await pause(700)
    await hidden(tooltip)
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await userEvent.click(trigger)
    await expect(onCopy).toHaveBeenCalledTimes(1)
    trigger.blur()
    trigger.focus()
    await expect(trigger.matches(':focus-visible')).toBe(true)
    await pause(700)
    await hidden(tooltip)
  },
}

// Controlled: rendered open, it shows as `open` says and reports Escape
// through onOpenChange without hiding.
export const Controlled: Story = {
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const tooltip = tooltipOf(copyButton(canvasElement))
    await shown(tooltip)
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await shown(tooltip)
  },
}

// Uncontrolled from defaultOpen: it starts shown, and Escape hides it.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const tooltip = tooltipOf(copyButton(canvasElement))
    await shown(tooltip)
    await userEvent.keyboard('{Escape}')
    await hidden(tooltip)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// At the top of the viewport there is no room above, so it flips below the
// trigger. Fixed to the viewport's edge, so it stays off the docs page.
export const FlipsBelow: Story = {
  name: 'Flips below',
  tags: ['!autodocs'],
  args: { defaultOpen: true },
  render: args => <div style={{ position: 'fixed', insetBlockStart: 4, insetInlineStart: 24 }}><Tooltip {...args} /></div>,
  play: async ({ canvasElement }) => {
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    await expect(tooltip).toHaveAttribute('data-side', 'bottom')
    await expect(tooltip.getBoundingClientRect().top).toBeGreaterThanOrEqual(trigger.getBoundingClientRect().bottom)
  },
}

// The trigger sits in a short scrolling box with a transform, which makes the
// box the container of fixed descendants too; only the portal gets the
// tooltip out. It pokes out above the box, still on top there, and follows
// the trigger when the box scrolls.
export const InScrollingBox: Story = {
  name: 'Inside a scrolling box',
  args: { defaultOpen: true },
  render: args => <div style={{ paddingBlockStart: 56 }}>
    <div data-testid="box" style={{ overflow: 'auto', transform: 'translateZ(0)', height: 56, padding: 8, border: '1px dashed var(--sl-line-strong)', borderRadius: 8 }}>
      <div style={{ height: 200 }}><Tooltip {...args} /></div>
    </div>
  </div>,
  play: async ({ canvasElement }) => {
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    const box = within(canvasElement).getByTestId('box')
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await settled(tooltip)
    const rect = tooltip.getBoundingClientRect()
    const y = rect.top + rect.height / 2
    await expect(y).toBeLessThan(box.getBoundingClientRect().top)
    await expect(tooltip.contains(canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, y))).toBe(true)
    box.scrollTop = 8
    await waitFor(() => expect(near(tooltip.getBoundingClientRect().top, rect.top - 8)).toBe(true))
    await expect(near(tooltip.getBoundingClientRect().bottom, trigger.getBoundingClientRect().top - 6)).toBe(true)
  },
}

// Right to left, top-start lines the tooltip up with the trigger's right
// edge, and the tooltip's host carries the direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { defaultOpen: true, placement: 'top-start' },
  render: args => <Slant dir="rtl"><div style={{ paddingBlockStart: 48 }}><Tooltip {...args} /></div></Slant>,
  play: async ({ canvasElement }) => {
    const trigger = copyButton(canvasElement), tooltip = tooltipOf(trigger)
    await expect(tooltip.closest('.sl-portal')).toHaveAttribute('dir', 'rtl')
    await expect(tooltip).toHaveAttribute('data-side', 'top')
    await expect(near(tooltip.getBoundingClientRect().right, trigger.getBoundingClientRect().right)).toBe(true)
  },
}

const tooltipRef = createRef<HTMLDivElement>()

// The ref, id, className, style and other attributes go on the tooltip
// element, not the trigger.
export const RefAndAttributes: Story = {
  name: 'Ref and attributes',
  render: args => <div style={{ paddingBlockStart: 48 }}>
    <Tooltip {...args} ref={tooltipRef} id="tooltip-story-tip" className="story-tip" style={{ maxWidth: 200 }} data-testid="tip" />
  </div>,
  play: async ({ canvasElement }) => {
    const trigger = copyButton(canvasElement), tooltip = page(canvasElement).getByTestId('tip')
    await expect(tooltipRef.current).toBe(tooltip)
    await expect(tooltip).toHaveClass('sl-tooltip', 'story-tip')
    await expect(tooltip.style.maxWidth).toBe('200px')
    await expect(trigger).toHaveAttribute('aria-describedby', 'tooltip-story-tip')
    await expect(trigger).not.toHaveAttribute('data-testid')
  },
}

export const DocsDemo = docsDemo('tooltip')
