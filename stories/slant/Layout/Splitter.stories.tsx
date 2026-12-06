import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Slant, Splitter, Stack, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Two named, focusable panes, so a pane squeezed until its text overflows can
// still be scrolled from the keyboard (axe's scrollable-region-focusable).
const panes = (first = 'Folders', second = 'Files') => [
  <Splitter.Pane key="first" role="region" aria-label={first} tabIndex={0}><Text>{first}</Text></Splitter.Pane>,
  <Splitter.Pane key="second" role="region" aria-label={second} tabIndex={0}><Text>{second}</Text></Splitter.Pane>,
]

const meta = {
  title: 'Slant/Layout/Splitter',
  component: Splitter,
  subcomponents: { 'Splitter.Pane': Splitter.Pane },
  tags: ['slant'],
  ...slantStory,
  args: { onValueChange: fn(), style: { height: 140 } },
  render: args => <Splitter {...args}>{panes()}</Splitter>,
} satisfies Meta<typeof Splitter>
export default meta
type Story = StoryObj<typeof meta>

const handleIn = (canvasElement: HTMLElement) => within(canvasElement).getByRole('separator')
const valueNow = (handle: HTMLElement) => Number(handle.getAttribute('aria-valuenow'))
const rootIn = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-splitter') as HTMLElement
// The first pane's share of the root, measured.
const measuredShare = (canvasElement: HTMLElement, axis: 'x' | 'y' = 'x') => {
  const root = rootIn(canvasElement).getBoundingClientRect()
  const pane = within(canvasElement).getAllByRole('region')[0].getBoundingClientRect()
  return axis === 'x' ? pane.width / root.width * 100 : pane.height / root.height * 100
}

export const Playground: Story = {}

// The handle is a focusable separator: named, valued 0–100 between min and
// max, controlling the first pane, and turned across the panes' axis.
export const AriaValues: Story = {
  name: 'ARIA values',
  args: { defaultValue: 40, min: 20, max: 75, label: 'Resize folders', format: value => `Folders ${value}%` },
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Resize folders' })
    const first = within(canvasElement).getByRole('region', { name: 'Folders' })
    await expect(handle).toHaveAttribute('tabindex', '0')
    await expect(handle).toHaveAttribute('aria-orientation', 'vertical')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    await expect(handle).toHaveAttribute('aria-valuemin', '20')
    await expect(handle).toHaveAttribute('aria-valuemax', '75')
    await expect(handle).toHaveAttribute('aria-valuetext', 'Folders 40%')
    await expect(first.id).not.toBe('')
    await expect(handle).toHaveAttribute('aria-controls', first.id)
    await expect(within(canvasElement).getByRole('region', { name: 'Files' })).not.toHaveAttribute('id')
    // The handle sits between the panes.
    await expect(first.nextElementSibling).toBe(handle)
    await expect(rootIn(canvasElement).style.getPropertyValue('--sl-split')).toBe('40%')
    await expect(measuredShare(canvasElement)).toBeCloseTo(40, 0)
  },
}

// The messages name the handle when no label is given, and a first pane with
// its own id keeps it.
export const DefaultLabel: Story = {
  name: 'Default label and pane id',
  render: args => <Splitter {...args}>
    <Splitter.Pane id="folder-pane"><Text>Folders</Text></Splitter.Pane>
    <Splitter.Pane><Text>Files</Text></Splitter.Pane>
  </Splitter>,
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Resize panes' })
    await expect(handle).toHaveAttribute('aria-controls', 'folder-pane')
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
    await expect(handle).not.toHaveAttribute('aria-valuetext')
  },
}

// Side by side, Left and Right move the handle by `step`; Up and Down do nothing.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    handle.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '55')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(55)
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(handle).toHaveAttribute('aria-valuenow', '45')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(45)
    await userEvent.keyboard('{ArrowUp}{ArrowDown}')
    await expect(handle).toHaveAttribute('aria-valuenow', '45')
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await expect(measuredShare(canvasElement)).toBeCloseTo(45, 0)
  },
}

// Stacked: the handle is a horizontal line moved with Up and Down, and Left
// and Right do nothing.
export const Vertical: Story = {
  args: { orientation: 'vertical', style: { height: 240 }, step: 10 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const handle = handleIn(canvasElement)
    const [top, bottom] = canvas.getAllByRole('region')
    await expect(handle).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(top.getBoundingClientRect().bottom).toBeLessThanOrEqual(bottom.getBoundingClientRect().top + 1)
    handle.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(handle).toHaveAttribute('aria-valuenow', '60')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(40)
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await expect(measuredShare(canvasElement, 'y')).toBeCloseTo(40, 0)
  },
}

// Home and End jump to min and max, and the arrows stop there.
export const HomeEndAndBounds: Story = {
  name: 'Home, End and bounds',
  args: { min: 20, max: 70, step: 15 },
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    handle.focus()
    await userEvent.keyboard('{End}')
    await expect(handle).toHaveAttribute('aria-valuenow', '70')
    await userEvent.keyboard('{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '70')
    await userEvent.keyboard('{Home}')
    await expect(handle).toHaveAttribute('aria-valuenow', '20')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(handle).toHaveAttribute('aria-valuenow', '20')
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '70')
    const calls = [70, 20, 35, 50, 65, 70]
    await expect(args.onValueChange).toHaveBeenCalledTimes(calls.length)
    for (const [n, value] of calls.entries()) await expect(args.onValueChange).toHaveBeenNthCalledWith(n + 1, value)
  },
}

// A value outside min and max is clamped, in both modes.
export const Clamped: Story = {
  args: { value: 95, min: 10, max: 80 },
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    await expect(handle).toHaveAttribute('aria-valuenow', '80')
    await expect(rootIn(canvasElement).style.getPropertyValue('--sl-split')).toBe('80%')
    handle.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(75)
  },
}

// Enter collapses the first pane to min; Enter again restores where it was.
// Any other move forgets that, and the next Enter collapses from there.
export const CollapseAndRestore: Story = {
  name: 'Enter collapses and restores',
  args: { defaultValue: 40 },
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    handle.focus()
    await userEvent.keyboard('{Enter}')
    await expect(handle).toHaveAttribute('aria-valuenow', '10')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await expect(measuredShare(canvasElement)).toBeCloseTo(10, 0)
    await userEvent.keyboard('{Enter}')
    await expect(handle).toHaveAttribute('aria-valuenow', '40')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(40)
    await userEvent.keyboard('{Enter}{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '15')
    await userEvent.keyboard('{Enter}')
    await expect(handle).toHaveAttribute('aria-valuenow', '10')
    await userEvent.keyboard('{Enter}')
    await expect(handle).toHaveAttribute('aria-valuenow', '15')
  },
}

// Dragging: the pointer's place in the root sets the share, clamped to min
// and max, and a double click goes back to defaultValue. Storybook's
// userEvent.pointer dispatches the pointer events, with their coordinates.
const dragTo = async (handle: HTMLElement, at: { x?: number; y?: number }) => {
  const box = handle.getBoundingClientRect()
  const start = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }
  await userEvent.pointer([
    { keys: '[MouseLeft>]', target: handle, coords: start },
    { target: handle, coords: { clientX: at.x ?? start.clientX, clientY: at.y ?? start.clientY } },
    { keys: '[/MouseLeft]', target: handle },
  ])
}

export const PointerDrag: Story = {
  name: 'Pointer drag',
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    const root = rootIn(canvasElement).getBoundingClientRect()
    await dragTo(handle, { x: root.left + root.width * 0.3 })
    await expect(valueNow(handle)).toBeCloseTo(30, 1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(valueNow(handle))
    await expect(handle).toHaveFocus()
    await expect(rootIn(canvasElement)).not.toHaveAttribute('data-dragging')
    await expect(measuredShare(canvasElement)).toBeCloseTo(30, 0)
    // Past the end, the share stops at max.
    await dragTo(handle, { x: root.right + 40 })
    await expect(handle).toHaveAttribute('aria-valuenow', '90')
    await dragTo(handle, { x: root.left - 40 })
    await expect(handle).toHaveAttribute('aria-valuenow', '10')
    await userEvent.dblClick(handle)
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
    // Moving the pointer without a press does nothing.
    await userEvent.pointer({ target: handle, coords: { clientX: root.left + root.width * 0.8, clientY: root.top + 10 } })
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
  },
}

// Stacked, the pointer's height in the root sets the share.
export const PointerDragVertical: Story = {
  name: 'Pointer drag, stacked',
  args: { orientation: 'vertical', style: { height: 240 } },
  play: async ({ canvasElement }) => {
    const handle = handleIn(canvasElement)
    const root = rootIn(canvasElement).getBoundingClientRect()
    await dragTo(handle, { y: root.top + root.height * 0.75 })
    await expect(valueNow(handle)).toBeCloseTo(75, 1)
    await expect(measuredShare(canvasElement, 'y')).toBeCloseTo(75, 0)
  },
}

// Right to left: the first pane sits on the right, so Right shrinks it and
// Left grows it, and a drag measures from the right edge.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Splitter {...args}>{panes()}</Splitter></Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const handle = handleIn(canvasElement)
    const [first, second] = canvas.getAllByRole('region')
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(second.getBoundingClientRect().left)
    handle.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '45')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(45)
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(handle).toHaveAttribute('aria-valuenow', '55')
    await expect(first.getBoundingClientRect().width).toBeGreaterThan(second.getBoundingClientRect().width)
    const root = rootIn(canvasElement).getBoundingClientRect()
    await dragTo(handle, { x: root.left + root.width * 0.25 })
    await expect(valueNow(handle)).toBeCloseTo(75, 1)
    await expect(measuredShare(canvasElement)).toBeCloseTo(75, 0)
  },
}

// Uncontrolled: the splitter keeps its own share, starting from defaultValue.
export const Uncontrolled: Story = {
  args: { defaultValue: 30 },
  play: async ({ canvasElement, args }) => {
    const handle = handleIn(canvasElement)
    await expect(handle).toHaveAttribute('aria-valuenow', '30')
    handle.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '35')
    await expect(args.onValueChange).toHaveBeenCalledWith(35)
  },
}

// Controlled: the parent holds the share. It can set it from outside, and a
// parent that turns a change down keeps the handle where it was.
const onChange = fn()
function Controlled() {
  const [split, setSplit] = useState(30)
  return <Stack gap={10}>
    <Splitter value={split} onValueChange={next => { setSplit(next); onChange(next) }} label="Resize folders" style={{ height: 120 }}>
      {panes()}
    </Splitter>
    <Button onClick={() => setSplit(60)}>Widen folders</Button>
    <Splitter value={50} onValueChange={onChange} label="Fixed split" style={{ height: 120 }}>{panes('Left', 'Right')}</Splitter>
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    onChange.mockClear()
    const canvas = within(canvasElement)
    const handle = canvas.getByRole('separator', { name: 'Resize folders' })
    handle.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(handle).toHaveAttribute('aria-valuenow', '35')
    await expect(onChange).toHaveBeenLastCalledWith(35)
    await userEvent.click(canvas.getByRole('button', { name: 'Widen folders' }))
    await expect(handle).toHaveAttribute('aria-valuenow', '60')
    await expect(onChange).toHaveBeenCalledTimes(1)
    const fixed = canvas.getByRole('separator', { name: 'Fixed split' })
    fixed.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(onChange).toHaveBeenLastCalledWith(55)
    await expect(fixed).toHaveAttribute('aria-valuenow', '50')
  },
}

// The refs reach the root and each pane, and className and other attributes land on them.
const refs = { root: createRef<HTMLDivElement>(), pane: createRef<HTMLDivElement>() }
export const Ref: Story = {
  render: args => <Splitter {...args} ref={refs.root} className="browser" data-testid="browser">
    <Splitter.Pane ref={refs.pane} className="folders"><Text>Folders</Text></Splitter.Pane>
    <Splitter.Pane><Text>Files</Text></Splitter.Pane>
  </Splitter>,
  play: async ({ canvasElement }) => {
    const root = rootIn(canvasElement)
    await expect(refs.root.current).toBe(root)
    await expect(root).toHaveClass('sl-splitter', 'browser')
    await expect(root).toHaveAttribute('data-testid', 'browser')
    await expect(root.style.height).toBe('140px')
    await expect(refs.pane.current).toHaveClass('sl-splitter-pane', 'folders')
    await expect(handleIn(canvasElement)).toHaveAttribute('aria-controls', refs.pane.current?.id)
  },
}

export const DocsDemo = docsDemo('splitter')
