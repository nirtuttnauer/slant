import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Compare, type CompareProps, Slant, Stack, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import BeforeAfter from '../../../recipes/kit/more/BeforeAfter'
import { inVitest, press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Two named pictures that fill the frame: a striped draft and a coloured render.
const side = (name: string, background: string) => <div role="img" aria-label={name} style={{ background }} />
const draft = side('Draft', 'repeating-linear-gradient(135deg, var(--sl-surface) 0 12px, var(--sl-surface-2) 12px 24px)')
const render = side('Render', 'linear-gradient(90deg, var(--sl-chart-1), var(--sl-chart-3))')

const meta = {
  title: 'Slant/Media/Compare',
  component: Compare,
  tags: ['slant'],
  ...slantStory,
  args: { before: draft, after: render, aspectRatio: '16 / 9', onValueChange: fn(), style: { maxWidth: 420 } },
} satisfies Meta<typeof Compare>
export default meta
type Story = StoryObj<typeof meta>

const gripIn = (element: HTMLElement) => within(element).getByRole('slider')
const frameIn = (element: HTMLElement) => element.querySelector('.sl-compare') as HTMLElement
const valueNow = (grip: HTMLElement) => Number(grip.getAttribute('aria-valuenow'))
// A point at a share of the frame along its axis (0 is the left edge, or the
// top), across it at 80% (or 20%), clear of the grip in the middle.
const pointAt = (frame: HTMLElement, share: number, axis: 'x' | 'y' = 'x') => {
  const box = frame.getBoundingClientRect()
  return axis === 'x'
    ? { clientX: box.left + box.width * share, clientY: box.top + box.height * 0.8 }
    : { clientX: box.left + box.width * 0.2, clientY: box.top + box.height * share }
}
// Which side the eye sees there: the clip decides what the pointer hits.
const sideAt = (frame: HTMLElement, share: number, axis: 'x' | 'y' = 'x') => {
  const { clientX, clientY } = pointAt(frame, share, axis)
  return document.elementFromPoint(clientX, clientY)?.closest('.sl-compare-layer')?.getAttribute('data-side')
}
// The side showing at an element's centre (captions let the pointer through).
const sideUnder = (element: Element) => {
  const box = element.getBoundingClientRect()
  return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest('.sl-compare-layer')?.getAttribute('data-side')
}
// A press at one point, a move to another, and a release, with Storybook's
// pointer events and their coordinates.
const drag = (target: HTMLElement, from: { clientX: number; clientY: number }, to: { clientX: number; clientY: number }) => userEvent.pointer([
  { keys: '[MouseLeft>]', target, coords: from },
  { target, coords: to },
  { keys: '[/MouseLeft]', target },
])
// A trusted click at a point inside the element, from the browser itself in the vitest run.
async function clickAt(element: HTMLElement, x: number, y: number) {
  if (!inVitest()) {
    const box = element.getBoundingClientRect()
    return userEvent.pointer([{ keys: '[MouseLeft]', target: element, coords: { clientX: box.left + x, clientY: box.top + y } }])
  }
  const { userEvent: browser } = await import('vitest/browser')
  await browser.click(element, { position: { x, y } })
}

export const Playground: Story = {}

// The grip is a slider valued 0–100. The arrows move the seam a step the way
// they point, Up and Down grow and shrink the before side, Page Up and Page
// Down move ten steps, and Home and End go to the edges, where it stops.
export const Keyboard: Story = {
  name: 'Keyboard, all keys',
  play: async ({ canvasElement, args }) => {
    const frame = frameIn(canvasElement)
    const grip = gripIn(canvasElement)
    await expect(grip).toHaveAccessibleName('Before and after')
    await expect(grip).toHaveAttribute('tabindex', '0')
    await expect(grip).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(grip).toHaveAttribute('aria-valuemin', '0')
    await expect(grip).toHaveAttribute('aria-valuemax', '100')
    await expect(grip).toHaveAttribute('aria-valuenow', '50')
    await expect(grip).toHaveAttribute('aria-valuetext', '50% before, 50% after')
    await expect(frame.style.getPropertyValue('--sl-compare-value')).toBe('50%')
    await expect(sideAt(frame, 0.25)).toBe('before')
    await expect(sideAt(frame, 0.75)).toBe('after')
    grip.focus()
    await press('{ArrowRight}')
    await expect(grip).toHaveAttribute('aria-valuenow', '51')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(51)
    await press('{ArrowLeft}{ArrowLeft}')
    await expect(grip).toHaveAttribute('aria-valuenow', '49')
    await press('{ArrowUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '50')
    await press('{ArrowDown}')
    await expect(grip).toHaveAttribute('aria-valuenow', '49')
    await press('{PageUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '59')
    await press('{PageDown}{PageDown}')
    await expect(grip).toHaveAttribute('aria-valuenow', '39')
    await expect(sideAt(frame, 0.35)).toBe('before')
    await expect(sideAt(frame, 0.43)).toBe('after')
    await press('{End}')
    await expect(grip).toHaveAttribute('aria-valuenow', '100')
    await expect(grip).toHaveAttribute('aria-valuetext', '100% before, 0% after')
    await expect(sideAt(frame, 0.95)).toBe('before')
    await press('{ArrowRight}{ArrowUp}{PageUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '100')
    await press('{Home}')
    await expect(grip).toHaveAttribute('aria-valuenow', '0')
    await expect(sideAt(frame, 0.05)).toBe('after')
    await press('{ArrowLeft}{ArrowDown}{PageDown}')
    await expect(grip).toHaveAttribute('aria-valuenow', '0')
    const calls = [51, 50, 49, 50, 49, 59, 49, 39, 100, 0]
    await expect(args.onValueChange).toHaveBeenCalledTimes(calls.length)
    for (const [n, value] of calls.entries()) await expect(args.onValueChange).toHaveBeenNthCalledWith(n + 1, value)
    await expect(grip).toHaveFocus()
  },
}

// A press anywhere on the frame moves the seam there and puts focus on the
// grip; a drag carries it and stops at the edges. A press on the grip drags it
// from where it is, without a jump to the pointer.
export const PointerDrag: Story = {
  name: 'Drag with the pointer',
  play: async ({ canvasElement, args }) => {
    const frame = frameIn(canvasElement)
    const grip = gripIn(canvasElement)
    const box = frame.getBoundingClientRect()
    // A real click, low in the frame at a fifth of its width.
    await clickAt(frame, box.width * 0.2, box.height * 0.8)
    await waitFor(() => expect(valueNow(grip)).toBeCloseTo(20, 0))
    await expect(grip).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(valueNow(grip))
    // Press at 30%, drag to 70%, let go. One user-event session keeps the
    // button held between the steps.
    const user = userEvent.setup()
    await user.pointer({ keys: '[MouseLeft>]', target: frame, coords: pointAt(frame, 0.3) })
    await expect(valueNow(grip)).toBeCloseTo(30, 0)
    await expect(frame).toHaveAttribute('data-dragging')
    await user.pointer({ target: frame, coords: pointAt(frame, 0.7) })
    await expect(valueNow(grip)).toBeCloseTo(70, 0)
    await user.pointer({ keys: '[/MouseLeft]', target: frame })
    await expect(frame).not.toHaveAttribute('data-dragging')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(valueNow(grip))
    await expect(sideAt(frame, 0.65)).toBe('before')
    await expect(sideAt(frame, 0.75)).toBe('after')
    // From the grip, 8px right of the seam: the seam keeps that offset under the pointer.
    const handle = grip.getBoundingClientRect()
    const calls = (args.onValueChange as ReturnType<typeof fn>).mock.calls.length
    const onGrip = { clientX: handle.left + handle.width / 2 + 8, clientY: handle.top + handle.height / 2 }
    await user.pointer({ keys: '[MouseLeft>]', target: grip, coords: onGrip })
    await expect(args.onValueChange).toHaveBeenCalledTimes(calls)
    await user.pointer({ target: frame, coords: { clientX: onGrip.clientX - box.width * 0.4, clientY: onGrip.clientY } })
    await user.pointer({ keys: '[/MouseLeft]', target: frame })
    await expect(valueNow(grip)).toBeCloseTo(30, 0)
    // Past either edge the seam stops there.
    await drag(frame, pointAt(frame, 0.5), { clientX: box.right + 40, clientY: box.top + 10 })
    await expect(grip).toHaveAttribute('aria-valuenow', '100')
    await drag(frame, pointAt(frame, 0.5), { clientX: box.left - 40, clientY: box.top + 10 })
    await expect(grip).toHaveAttribute('aria-valuenow', '0')
    // Moving the pointer without a press does nothing.
    await userEvent.pointer({ target: frame, coords: pointAt(frame, 0.6) })
    await expect(grip).toHaveAttribute('aria-valuenow', '0')
  },
}

// Under RTL the before side keeps the inline start, now the right: the clip
// mirrors, Left grows before (the seam moves left), Right shrinks it, Up still
// grows it, and a drag measures from the right edge.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Compare {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const frame = frameIn(canvasElement)
    const grip = gripIn(canvasElement)
    await expect(sideAt(frame, 0.75)).toBe('before')
    await expect(sideAt(frame, 0.25)).toBe('after')
    const [beforeCaption, afterCaption] = Array.from(frame.querySelectorAll('.sl-compare-caption'))
    await expect(beforeCaption.getBoundingClientRect().left).toBeGreaterThan(afterCaption.getBoundingClientRect().left)
    grip.focus()
    await press('{ArrowLeft}')
    await expect(grip).toHaveAttribute('aria-valuenow', '51')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(51)
    await press('{ArrowRight}{ArrowRight}')
    await expect(grip).toHaveAttribute('aria-valuenow', '49')
    await press('{ArrowUp}{PageUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '60')
    // The seam sits 60% in from the right: 40% from the left.
    await expect(sideAt(frame, 0.35)).toBe('after')
    await expect(sideAt(frame, 0.45)).toBe('before')
    const box = frame.getBoundingClientRect(), handle = grip.getBoundingClientRect()
    await expect(handle.left + handle.width / 2).toBeCloseTo(box.left + box.width * 0.4, -1)
    await drag(frame, pointAt(frame, 0.25), pointAt(frame, 0.25))
    await expect(valueNow(grip)).toBeCloseTo(75, 0)
    await expect(sideAt(frame, 0.3)).toBe('before')
    await expect(sideAt(frame, 0.2)).toBe('after')
  },
}

// Vertical: before on top, the seam a horizontal line moved with Up and Down
// (and Page Up and Page Down, ten steps); Left and Right do nothing. The after
// caption sits at the bottom.
export const Vertical: Story = {
  args: { orientation: 'vertical', step: 5, aspectRatio: '4 / 3' },
  play: async ({ canvasElement, args }) => {
    const frame = frameIn(canvasElement)
    const grip = gripIn(canvasElement)
    await expect(grip).toHaveAttribute('aria-orientation', 'vertical')
    await expect(sideAt(frame, 0.25, 'y')).toBe('before')
    await expect(sideAt(frame, 0.75, 'y')).toBe('after')
    const box = frame.getBoundingClientRect()
    const afterCaption = frame.querySelector('.sl-compare-caption[data-side="after"]') as HTMLElement
    await expect(afterCaption.getBoundingClientRect().top).toBeGreaterThan(box.top + box.height / 2)
    grip.focus()
    await press('{ArrowDown}')
    await expect(grip).toHaveAttribute('aria-valuenow', '55')
    await press('{ArrowUp}{ArrowUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '45')
    await press('{ArrowLeft}{ArrowRight}')
    await expect(grip).toHaveAttribute('aria-valuenow', '45')
    await press('{PageDown}')
    await expect(grip).toHaveAttribute('aria-valuenow', '95')
    await press('{PageUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '45')
    await expect(sideAt(frame, 0.4, 'y')).toBe('before')
    await expect(sideAt(frame, 0.5, 'y')).toBe('after')
    const calls = [55, 50, 45, 95, 45]
    await expect(args.onValueChange).toHaveBeenCalledTimes(calls.length)
    for (const [n, value] of calls.entries()) await expect(args.onValueChange).toHaveBeenNthCalledWith(n + 1, value)
    await drag(frame, pointAt(frame, 0.75, 'y'), pointAt(frame, 0.75, 'y'))
    await expect(valueNow(grip)).toBeCloseTo(75, 0)
    await expect(sideAt(frame, 0.7, 'y')).toBe('before')
  },
}

// Disabled, the grip leaves the tab order with aria-disabled, and neither the
// keys nor the pointer move it.
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 30 },
  render: args => <Stack gap={12}><Button size="sm">Before the frame</Button><Compare {...args} /></Stack>,
  play: async ({ canvasElement, args }) => {
    const frame = frameIn(canvasElement)
    const grip = gripIn(canvasElement)
    await expect(frame).toHaveAttribute('data-disabled')
    await expect(grip).toHaveAttribute('tabindex', '-1')
    await expect(grip).toHaveAttribute('aria-disabled', 'true')
    await expect(grip).toHaveAttribute('aria-valuenow', '30')
    within(canvasElement).getByRole('button').focus()
    await userEvent.tab()
    await expect(grip).not.toHaveFocus()
    grip.focus()
    await press('{ArrowRight}{End}{Home}{PageUp}')
    await expect(grip).toHaveAttribute('aria-valuenow', '30')
    await drag(frame, pointAt(frame, 0.8), pointAt(frame, 0.9))
    await expect(grip).toHaveAttribute('aria-valuenow', '30')
    await expect(frame).not.toHaveAttribute('data-dragging')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// A parent that holds the value: the keys and the pointer ask for a new one,
// and the seam follows what the parent sets. One that refuses keeps the seam
// still, and a value out of range is clamped to 0–100.
function HeldCompare(args: CompareProps) {
  const [value, setValue] = useState(25)
  return <Stack gap={12}>
    <Compare {...args} data-testid="held" value={value} onValueChange={next => { args.onValueChange?.(next); setValue(next) }} />
    <Text data-testid="readout">Seam at {value}%</Text>
    <Button size="sm" onClick={() => setValue(80)}>Show more of the draft</Button>
    <Compare {...args} data-testid="refused" label="Refused" value={40} />
    <Compare {...args} data-testid="clamped" label="Clamped" value={150} />
  </Stack>
}
export const Controlled: Story = {
  args: { style: { maxWidth: 280 } },
  render: args => <HeldCompare {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const held = gripIn(canvas.getByTestId('held'))
    await expect(held).toHaveAttribute('aria-valuenow', '25')
    held.focus()
    await press('{ArrowRight}')
    await expect(held).toHaveAttribute('aria-valuenow', '26')
    await expect(canvas.getByTestId('readout')).toHaveTextContent('Seam at 26%')
    await userEvent.click(canvas.getByRole('button', { name: 'Show more of the draft' }))
    await expect(held).toHaveAttribute('aria-valuenow', '80')
    await expect(canvas.getByTestId('held').style.getPropertyValue('--sl-compare-value')).toBe('80%')
    // The refusing parent hears the same request each time, and the seam stays.
    const refused = canvas.getByRole('slider', { name: 'Refused' })
    refused.focus()
    await press('{ArrowRight}{ArrowRight}')
    await expect(refused).toHaveAttribute('aria-valuenow', '40')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(41)
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    const clamped = canvas.getByRole('slider', { name: 'Clamped' })
    await expect(clamped).toHaveAttribute('aria-valuenow', '100')
    await expect(canvas.getByTestId('clamped').style.getPropertyValue('--sl-compare-value')).toBe('100%')
  },
}

// The captions name each side in its top corner, hidden from assistive
// technology (the value text names both). Each lives in its own side, so the
// seam covers it as it covers the side. captions={false} leaves them out.
export const Captions: Story = {
  name: 'Captions hide',
  args: { beforeLabel: 'Sketch', afterLabel: 'Final' },
  render: args => <Stack gap={16}>
    <Compare {...args} data-testid="with" />
    <Compare {...args} data-testid="without" label="No captions" captions={false} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const frame = canvas.getByTestId('with')
    const grip = gripIn(frame)
    const [beforeCaption, afterCaption] = Array.from(frame.querySelectorAll('.sl-compare-caption'))
    await expect(beforeCaption).toHaveTextContent('Sketch')
    await expect(afterCaption).toHaveTextContent('Final')
    await expect(beforeCaption).toHaveAttribute('aria-hidden', 'true')
    await expect(afterCaption).toHaveAttribute('aria-hidden', 'true')
    await expect(beforeCaption.closest('.sl-compare-layer')).toHaveAttribute('data-side', 'before')
    await expect(afterCaption.closest('.sl-compare-layer')).toHaveAttribute('data-side', 'after')
    await expect(grip).toHaveAttribute('aria-valuetext', '50% Sketch, 50% Final')
    // At the middle both show; at 0 the before side, its caption with it, is gone; at 100 the after's is covered.
    await expect(sideUnder(beforeCaption)).toBe('before')
    await expect(sideUnder(afterCaption)).toBe('after')
    grip.focus()
    await press('{Home}')
    await expect(sideUnder(beforeCaption)).toBe('after')
    await expect(sideUnder(afterCaption)).toBe('after')
    await press('{End}')
    await expect(sideUnder(beforeCaption)).toBe('before')
    await expect(sideUnder(afterCaption)).toBe('before')
    await expect(grip).toHaveAttribute('aria-valuetext', '100% Sketch, 0% Final')
    await expect(canvas.getByTestId('without').querySelector('.sl-compare-caption')).toBeNull()
  },
}

// The ref reaches the frame's root div, with className, style, other
// attributes and your own pointer handlers; the frame sets its aspect ratio
// and the seam's position in its style.
const frameRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  args: { onPointerDown: fn() },
  render: args => <Compare {...args} ref={frameRef} id="hero-compare" className="hero" data-testid="frame" style={{ maxWidth: 360, marginInline: 'auto' }} />,
  play: async ({ canvasElement, args }) => {
    const frame = within(canvasElement).getByTestId('frame')
    await expect(frameRef.current).toBe(frame)
    await expect(frame).toHaveClass('sl-compare', 'hero')
    await expect(frame).toHaveAttribute('id', 'hero-compare')
    await expect(frame).toHaveAttribute('data-orientation', 'horizontal')
    await expect(frame.style.aspectRatio).toBe('16 / 9')
    await expect(frame.style.maxWidth).toBe('360px')
    await expect(frame.style.getPropertyValue('--sl-compare-value')).toBe('50%')
    await drag(frame, pointAt(frame, 0.6), pointAt(frame, 0.6))
    await expect(args.onPointerDown).toHaveBeenCalledTimes(1)
    await expect(valueNow(gripIn(canvasElement))).toBeCloseTo(60, 0)
  },
}

// The server's first frame is the browser's: the seam's position and the
// aspect ratio are inline, and the grip carries its value.
export const ServerRender: Story = {
  name: 'Server render',
  play: async () => {
    const html = renderToString(<Slant><Compare before={draft} after={render} aspectRatio="3 / 2" defaultValue={35} /></Slant>)
    await expect(html).toContain('aspect-ratio:3 / 2')
    await expect(html).toContain('--sl-compare-value:35%')
    await expect(html).toContain('aria-valuenow="35"')
    await expect(html).toContain('aria-valuetext="35% before, 65% after"')
  },
}

// The "Before / after" piece the docs page shows: the grip carries the
// captions' names, the readout follows the seam, and Reset puts it back in
// the middle and says so.
export const Recipe: Story = {
  name: 'Before / after piece',
  render: () => <BeforeAfter />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const grip = canvas.getByRole('slider', { name: 'Draft and render' })
    const reset = canvas.getByRole('button', { name: 'Reset' })
    await expect(canvas.getByRole('img', { name: /^The draft/ })).toBeInTheDocument()
    await expect(canvas.getByRole('img', { name: /^The render/ })).toBeInTheDocument()
    await expect(grip).toHaveAttribute('aria-valuetext', '50% Draft, 50% Render')
    await expect(reset).toHaveAttribute('aria-disabled', 'true')
    grip.focus()
    await press('{PageUp}{ArrowRight}')
    await expect(grip).toHaveAttribute('aria-valuetext', '61% Draft, 39% Render')
    await expect(canvas.getByText('Draft 61% · Render 39%')).toBeInTheDocument()
    await expect(reset).toHaveAttribute('aria-disabled', 'false')
    await userEvent.click(reset)
    await expect(grip).toHaveAttribute('aria-valuenow', '50')
    await expect(canvas.getByText('Seam back in the middle.')).toBeInTheDocument()
    await expect(reset).toHaveFocus()
  },
}

export const DocsDemo = docsDemo('compare')
