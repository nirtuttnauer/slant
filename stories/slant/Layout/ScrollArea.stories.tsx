import type { Meta, StoryObj } from '@storybook/react-vite'
import { Chip, List, ListItem, ScrollArea, Slant, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const rows = Array.from({ length: 16 }, (_, index) => `Checkpoint ${index + 1}`)
const tags = ['design', 'research', 'handoff', 'review', 'release', 'docs', 'infra', 'tests', 'billing', 'search', 'sync', 'agents']

const Rows = () => <List>{rows.map(row => <ListItem key={row} size="sm"><Text>{row}</Text></ListItem>)}</List>
const Tags = () => <div style={{ display: 'flex', gap: 8, width: 'max-content', paddingBlock: 4 }}>
  {tags.map(tag => <Chip key={tag}>{tag}</Chip>)}
</div>

// Which of the four edges are marked as hiding content.
const edges = (area: HTMLElement) => (['top', 'bottom', 'start', 'end'] as const).filter(edge => area.hasAttribute(`data-overflow-${edge}`))
const scroll = (area: HTMLElement, to: ScrollToOptions) => {
  area.scrollTo({ ...to, behavior: 'instant' })
  area.dispatchEvent(new Event('scroll'))
}

const meta = {
  title: 'Slant/Layout/ScrollArea',
  component: ScrollArea,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Checkpoints', style: { maxHeight: 160 } },
  render: args => <ScrollArea {...args}><Rows /></ScrollArea>,
} satisfies Meta<typeof ScrollArea>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// Vertical: at the top only the bottom fades; in the middle both; at the end
// only the top. The marks follow the scroll position.
export const Vertical: Story = {
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByRole('region', { name: 'Checkpoints' })
    await expect(area).toHaveAttribute('data-orientation', 'vertical')
    await waitFor(() => expect(edges(area)).toEqual(['bottom']))
    scroll(area, { top: 60 })
    await waitFor(() => expect(edges(area)).toEqual(['top', 'bottom']))
    scroll(area, { top: area.scrollHeight })
    await waitFor(() => expect(edges(area)).toEqual(['top']))
    scroll(area, { top: 0 })
    await waitFor(() => expect(edges(area)).toEqual(['bottom']))
    // Content wider than the area is clipped, not scrolled, in a vertical one.
    await expect(getComputedStyle(area).overflowX).toBe('hidden')
  },
}

// Horizontal: start and end, from scrollLeft.
export const Horizontal: Story = {
  args: { orientation: 'horizontal', label: 'Tags', style: { maxWidth: 280 } },
  render: args => <ScrollArea {...args}><Tags /></ScrollArea>,
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByRole('region', { name: 'Tags' })
    await waitFor(() => expect(edges(area)).toEqual(['end']))
    scroll(area, { left: 80 })
    await waitFor(() => expect(edges(area)).toEqual(['start', 'end']))
    scroll(area, { left: area.scrollWidth })
    await waitFor(() => expect(edges(area)).toEqual(['start']))
    await expect(getComputedStyle(area).overflowY).toBe('hidden')
  },
}

// Right to left: scrollLeft runs from 0 at the start (the right) to negative
// values toward the end, and start and end still mean start and end. The
// inline fade's gradient runs right to left.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { orientation: 'horizontal', label: 'Tags', style: { maxWidth: 280 } },
  render: args => <Slant dir="rtl"><ScrollArea {...args}><Tags /></ScrollArea></Slant>,
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByRole('region', { name: 'Tags' })
    await waitFor(() => expect(edges(area)).toEqual(['end']))
    await expect(getComputedStyle(area).getPropertyValue('--sl-scroll-inline').trim()).toBe('to left')
    scroll(area, { left: -80 })
    await expect(area.scrollLeft).toBeLessThan(0)
    await waitFor(() => expect(edges(area)).toEqual(['start', 'end']))
    scroll(area, { left: -area.scrollWidth })
    await waitFor(() => expect(edges(area)).toEqual(['start']))
    scroll(area, { left: 0 })
    await waitFor(() => expect(edges(area)).toEqual(['end']))
  },
}

// Both axes: all four edges, each from its own axis.
export const Both: Story = {
  args: { orientation: 'both', label: 'Grid', style: { maxWidth: 240, maxHeight: 120 } },
  render: args => <ScrollArea {...args}>
    <div style={{ width: 600 }}><Rows /></div>
  </ScrollArea>,
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByRole('region', { name: 'Grid' })
    await waitFor(() => expect(edges(area)).toEqual(['bottom', 'end']))
    scroll(area, { top: 40, left: 40 })
    await waitFor(() => expect(edges(area)).toEqual(['top', 'bottom', 'start', 'end']))
    scroll(area, { top: area.scrollHeight, left: area.scrollWidth })
    await waitFor(() => expect(edges(area)).toEqual(['top', 'start']))
  },
}

// Focus: in the tab order only while the content overflows. Content that
// grows later (seen by the size observer) makes it focusable; content that
// fits takes it out again.
export const Focusable: Story = {
  args: { label: undefined, style: { height: 120 } },
  render: args => <>
    <button type="button">Before</button>
    <ScrollArea {...args} data-testid="area"><div data-testid="content" style={{ height: 60 }}>Short</div></ScrollArea>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const area = canvas.getByTestId('area'), content = canvas.getByTestId('content')
    await expect(area).not.toHaveAttribute('tabindex')
    await expect(edges(area)).toEqual([])
    content.style.height = '400px'
    await waitFor(() => expect(edges(area)).toEqual(['bottom']))
    await expect(area).toHaveAttribute('tabindex', '0')
    canvas.getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(area).toHaveFocus()
    content.style.height = '60px'
    await waitFor(() => expect(area).not.toHaveAttribute('tabindex'))
    await expect(edges(area)).toEqual([])
  },
}

// A label makes it a named region; without one it's a plain div. A caller's
// own tabIndex wins over the automatic one, even when nothing overflows.
export const Label: Story = {
  render: args => <>
    <ScrollArea {...args}><Rows /></ScrollArea>
    <ScrollArea tabIndex={-1} data-testid="unnamed"><Text>Fits without scrolling.</Text></ScrollArea>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const regions = canvas.getAllByRole('region')
    await expect(regions).toHaveLength(1)
    await expect(regions[0]).toHaveAccessibleName('Checkpoints')
    await expect(regions[0]).toHaveAttribute('aria-label', 'Checkpoints')
    const unnamed = canvas.getByTestId('unnamed')
    await expect(unnamed).not.toHaveAttribute('role')
    await expect(unnamed).toHaveAttribute('tabindex', '-1')
  },
}

// The fade is a mask that comes and goes with data-fade; fadeSize sets its
// reach. fade={false} drops the mask but still marks the edges.
export const Fade: Story = {
  render: args => <>
    <ScrollArea {...args} fadeSize={40} data-testid="faded"><Rows /></ScrollArea>
    <ScrollArea {...args} label="Unfaded" fade={false} data-testid="plain"><Rows /></ScrollArea>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const faded = canvas.getByTestId('faded'), plain = canvas.getByTestId('plain')
    const mask = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      return style.maskImage || style.getPropertyValue('-webkit-mask-image')
    }
    await expect(faded).toHaveAttribute('data-fade')
    await expect(faded.style.getPropertyValue('--sl-scroll-fade')).toBe('40px')
    await expect(mask(faded)).toContain('linear-gradient')
    await expect(plain).not.toHaveAttribute('data-fade')
    await expect(mask(plain)).toBe('none')
    await waitFor(() => expect(edges(plain)).toEqual(['bottom']))
  },
}

// The ref is the scrolling element itself; className and style merge.
const ref = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <ScrollArea {...args} ref={ref} className="activity"><Rows /></ScrollArea>,
  play: async ({ canvasElement }) => {
    const area = within(canvasElement).getByRole('region', { name: 'Checkpoints' })
    await expect(ref.current).toBe(area)
    await expect(area).toHaveClass('sl-scroll-area', 'activity')
    await expect(area).toHaveStyle({ maxHeight: '160px' })
    await expect(area.style.getPropertyValue('--sl-scroll-fade')).toBe('24px')
    await expect(area.scrollHeight).toBeGreaterThan(area.clientHeight)
  },
}

export const DocsDemo = docsDemo('scroll-area')
