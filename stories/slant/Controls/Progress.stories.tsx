import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Progress, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Controls/Progress',
  component: Progress,
  tags: ['slant'],
  ...slantStory,
  args: { value: 64, max: 100, label: 'Upload', tone: 'accent' },
} satisfies Meta<typeof Progress>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Tones: Story = {
  render: args => <Stack gap={10}>
    {(['accent', 'success', 'warning', 'danger'] as const).map(tone => <Progress key={tone} {...args} tone={tone} label={`${tone} progress`} />)}
  </Stack>,
}

// A value past either end is clamped: the bar and aria-valuenow both stop at 0 and max.
export const Clamped: Story = {
  render: args => <Stack gap={10}>
    <Progress {...args} value={140} label="Overshoot" />
    <Progress {...args} value={-20} label="Undershoot" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const fill = (bar: HTMLElement) => bar.querySelector<HTMLElement>('.sl-progress-fill')?.style.width
    const over = canvas.getByRole('progressbar', { name: 'Overshoot' })
    await expect(over).toHaveAttribute('aria-valuenow', '100')
    await expect(over).toHaveAttribute('aria-valuemax', '100')
    await expect(fill(over)).toBe('100%')
    const under = canvas.getByRole('progressbar', { name: 'Undershoot' })
    await expect(under).toHaveAttribute('aria-valuenow', '0')
    await expect(fill(under)).toBe('0%')
  },
}

// The indeterminate block and where it sits, read from the sweep animation:
// paused at a point of its cycle, or cancelled to its rest frame (the frame
// reduced motion shows, since base.css removes the animation).
const blockOf = (bar: HTMLElement) => {
  const fill = bar.querySelector<HTMLElement>('.sl-progress-fill')
  if (!fill) throw new Error('No fill in the progress bar.')
  const sweep = fill.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'sl-progress-sweep')
  if (!sweep) throw new Error('The indeterminate block has no sweep animation.')
  const centreAt = (point: number) => {
    sweep.pause()
    sweep.currentTime = Number(sweep.effect?.getComputedTiming().duration) * point
    const box = fill.getBoundingClientRect()
    return box.left + box.width / 2
  }
  const rest = () => {
    sweep.cancel()
    return fill.getBoundingClientRect()
  }
  return { fill, centreAt, rest }
}

// No value: indeterminate. No value attributes at all (so it reads as busy,
// not as 0%), data-indeterminate, and four slanted pixels that sweep from the
// inline start to the end. At rest they sit at the start as a partial fill.
export const Indeterminate: Story = {
  render: args => <Progress {...args} value={undefined} label="Connecting" />,
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('progressbar', { name: 'Connecting' })
    await expect(bar).toHaveAttribute('data-indeterminate', '')
    await expect(bar).not.toHaveAttribute('aria-valuenow')
    await expect(bar).not.toHaveAttribute('aria-valuemin')
    await expect(bar).not.toHaveAttribute('aria-valuemax')
    const { fill, centreAt, rest } = blockOf(bar)
    await expect(fill.querySelectorAll('.sl-progress-cell')).toHaveLength(4)
    await expect(fill.style.width).toBe('')
    const track = bar.getBoundingClientRect()
    const early = centreAt(.25), late = centreAt(.75)
    await expect(early).toBeLessThan(late)
    await expect(early).toBeLessThan(track.left + track.width / 2)
    await expect(late).toBeGreaterThan(track.left + track.width / 2)
    const still = rest()
    await expect(Math.abs(still.left - track.left)).toBeLessThan(1)
    await expect(still.width).toBeGreaterThan(track.width / 5)
    await expect(still.width).toBeLessThan(track.width / 2)
  },
}

// Passing a value ends the indeterminate state: the value attributes come back
// and the pixels give way to the plain fill.
export const Settles: Story = {
  render: function Settles(args) {
    const [value, setValue] = useState<number>()
    return <Stack gap={10}>
      <Progress {...args} value={value} label="Connecting" />
      <div><Button size="sm" onClick={() => setValue(100)}>Connected</Button></div>
    </Stack>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bar = canvas.getByRole('progressbar', { name: 'Connecting' })
    await expect(bar).toHaveAttribute('data-indeterminate')
    await userEvent.click(canvas.getByRole('button', { name: 'Connected' }))
    await expect(bar).not.toHaveAttribute('data-indeterminate')
    await expect(bar).toHaveAttribute('aria-valuenow', '100')
    await expect(bar.querySelectorAll('.sl-progress-cell')).toHaveLength(0)
    await expect(bar.querySelector<HTMLElement>('.sl-progress-fill')?.style.width).toBe('100%')
  },
}

// Under RTL both run from the right: the fill grows from the right edge, and
// the indeterminate block rests at the right and sweeps leftward.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Stack gap={10}>
    <Progress {...args} value={40} label="Upload" />
    <Progress {...args} value={undefined} label="Connecting" />
  </Stack></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const upload = canvas.getByRole('progressbar', { name: 'Upload' })
    const fill = upload.querySelector<HTMLElement>('.sl-progress-fill')?.getBoundingClientRect()
    const uploadTrack = upload.getBoundingClientRect()
    await expect(Math.abs((fill?.right ?? 0) - uploadTrack.right)).toBeLessThan(1)
    await expect(fill?.left).toBeGreaterThan(uploadTrack.left + uploadTrack.width / 2)

    const bar = canvas.getByRole('progressbar', { name: 'Connecting' })
    const track = bar.getBoundingClientRect()
    const { centreAt, rest } = blockOf(bar)
    const early = centreAt(.25), late = centreAt(.75)
    await expect(early).toBeGreaterThan(late)
    await expect(early).toBeGreaterThan(track.left + track.width / 2)
    await expect(late).toBeLessThan(track.left + track.width / 2)
    const still = rest()
    await expect(Math.abs(still.right - track.right)).toBeLessThan(1)
  },
}

// The ref, className and other attributes reach the progressbar element, indeterminate too.
const progressRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Progress {...args} value={undefined} label="Connecting" ref={progressRef} className="sync-bar" data-testid="sync" />,
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByTestId('sync')
    await expect(progressRef.current).toBe(bar)
    await expect(bar).toHaveClass('sl-progress', 'sync-bar')
    await expect(bar).toHaveAttribute('role', 'progressbar')
  },
}

export const DocsDemo = docsDemo('progress')
