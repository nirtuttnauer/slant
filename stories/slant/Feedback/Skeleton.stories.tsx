import type { Meta, StoryObj } from '@storybook/react-vite'
import { Row, Skeleton, Slant, Stack } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Feedback/Skeleton',
  component: Skeleton,
  tags: ['slant'],
  ...slantStory,
  args: { variant: 'text', lines: 3 },
} satisfies Meta<typeof Skeleton>
export default meta
type Story = StoryObj<typeof meta>

const lineRects = (root: Element) => Array.from(root.querySelectorAll('.sl-skeleton-line'), line => line.getBoundingClientRect())
const band = (element: Element) => getComputedStyle(element, '::after')

export const Playground: Story = {}

// Text: one bar per line, each centred in a 1.5em line box, so three lines
// take the room of three lines of text; the last of several is shorter.
export const Lines: Story = {
  render: args => <div style={{ width: 300, fontSize: 16 }}><Skeleton {...args} data-testid="skeleton" /></div>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('skeleton')
    await expect(root).toHaveAttribute('aria-hidden', 'true')
    await expect(root).toHaveAttribute('data-variant', 'text')
    const lines = lineRects(root)
    await expect(lines.map(line => line.width)).toEqual([300, 300, 180])
    await expect(lines[0].height).toBeCloseTo(12.8, 0)
    await expect(lines[1].top - lines[0].top).toBeCloseTo(24, 0)
    await expect(root.getBoundingClientRect().height).toBeCloseTo(72, 0)
  },
}

// One line runs the full width, and a count below one still draws one line.
// A height sets each bar, still centred in its line box.
export const OneLine: Story = {
  name: 'One line',
  render: () => <div style={{ width: 240, fontSize: 16 }}>
    <Stack gap={0}>
      <Skeleton data-testid="one" />
      <Skeleton lines={0} data-testid="none" />
      <Skeleton height={8} width="50%" data-testid="thin" />
    </Stack>
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(lineRects(canvas.getByTestId('one')).map(line => line.width)).toEqual([240])
    await expect(lineRects(canvas.getByTestId('none'))).toHaveLength(1)
    const thin = canvas.getByTestId('thin')
    const [bar] = lineRects(thin)
    await expect([bar.width, bar.height]).toEqual([120, 8])
    await expect(thin.getBoundingClientRect().height).toBeCloseTo(24, 0)
  },
}

// A block fills its container, 64px tall by default; a circle is 32px, keeps
// its width as its height, and is round.
export const Shapes: Story = {
  render: () => <div style={{ width: 240 }}>
    <Stack gap={12}>
      <Skeleton variant="block" data-testid="block" />
      <Skeleton variant="block" width="50%" height={80} data-testid="half" />
      <Row gap={12}>
        <Skeleton variant="circle" data-testid="circle" />
        <Skeleton variant="circle" width={48} data-testid="avatar" />
      </Row>
    </Stack>
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = (id: string) => {
      const rect = canvas.getByTestId(id).getBoundingClientRect()
      return [rect.width, rect.height]
    }
    await expect(box('block')).toEqual([240, 64])
    await expect(box('half')).toEqual([120, 80])
    await expect(box('circle')).toEqual([32, 32])
    await expect(box('avatar')).toEqual([48, 48])
    await expect(getComputedStyle(canvas.getByTestId('avatar')).borderRadius).toBe('50%')
    await expect(canvas.getByTestId('block').querySelector('.sl-skeleton-line')).toBeNull()
  },
}

// Always hidden from assistive technology, even when told otherwise; the
// region that is loading carries the name and aria-busy.
export const BusyRegion: Story = {
  name: 'Busy region',
  render: args => <section aria-label="Profile" aria-busy="true">
    <Row align="start" gap={12} wrap={false}>
      <Skeleton variant="circle" width={40} />
      <div style={{ flex: 1 }}><Skeleton {...args} aria-hidden={false} /></div>
    </Row>
  </section>,
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('region', { name: 'Profile' })
    await expect(region).toHaveAttribute('aria-busy', 'true')
    const skeletons = Array.from(region.querySelectorAll('.sl-skeleton'), skeleton => skeleton.getAttribute('aria-hidden'))
    await expect(skeletons).toEqual(['true', 'true'])
    await expect(region.textContent).toBe('')
  },
}

// Animated by default: a band sweeps across each shape from the inline start.
// With animate={false} the shapes carry no band at all.
export const Sweep: Story = {
  render: () => <Stack gap={12}>
    <Skeleton lines={2} data-testid="moving" />
    <Skeleton lines={2} animate={false} data-testid="still" />
    <Skeleton variant="block" data-testid="block" />
    <Skeleton variant="circle" animate={false} data-testid="circle" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const moving = canvas.getByTestId('moving')
    await expect(moving).toHaveAttribute('data-animate', '')
    for (const line of moving.querySelectorAll('.sl-skeleton-line')) {
      await expect(band(line).animationName).toBe('sl-skeleton-sweep')
      await expect(band(line).animationDirection).toBe('normal')
    }
    await expect(band(canvas.getByTestId('block')).animationName).toBe('sl-skeleton-sweep')
    const still = canvas.getByTestId('still')
    await expect(still).not.toHaveAttribute('data-animate')
    for (const line of still.querySelectorAll('.sl-skeleton-line')) await expect(band(line).content).toBe('none')
    await expect(band(canvas.getByTestId('circle')).content).toBe('none')
  },
}

// Under RTL the band sweeps from the right, and the short last line sits at
// the inline start, on the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><div style={{ width: 300 }}><Skeleton {...args} data-testid="skeleton" /></div></Slant>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('skeleton')
    const lines = lineRects(root)
    const last = lines[lines.length - 1]
    await expect(last.right).toBeCloseTo(lines[0].right)
    await expect(last.left).toBeGreaterThan(lines[0].left)
    for (const line of root.querySelectorAll('.sl-skeleton-line')) await expect(band(line).animationDirection).toBe('reverse')
  },
}

// The ref reaches the root span, and className, style and other attributes land on it.
const skeletonRef = createRef<HTMLSpanElement>()
export const Ref: Story = {
  render: args => <Skeleton {...args} ref={skeletonRef} className="profile-skeleton" data-testid="skeleton" style={{ width: 200 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('skeleton')
    await expect(skeletonRef.current).toBe(root)
    await expect(root.tagName).toBe('SPAN')
    await expect(root).toHaveClass('sl-skeleton', 'profile-skeleton')
    await expect(root.getBoundingClientRect().width).toBe(200)
  },
}

export const DocsDemo = docsDemo('skeleton')
