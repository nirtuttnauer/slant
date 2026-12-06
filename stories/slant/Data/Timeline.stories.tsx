import type { Meta, StoryObj } from '@storybook/react-vite'
import { Slant, Timeline } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/Timeline',
  component: Timeline,
  tags: ['slant'],
  ...slantStory,
  args: {
    items: [
      { id: 'plan', title: 'Planned', meta: 'Three steps', time: '9:02', done: true },
      { id: 'build', title: 'Built', meta: 'All green', time: '9:14', done: true },
      { id: 'review', title: 'In review', meta: 'Waiting for Ada', time: 'now', live: true },
    ],
  },
} satisfies Meta<typeof Timeline>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const boxes = (canvasElement: HTMLElement, selector: string) =>
  Array.from(canvasElement.querySelectorAll<HTMLElement>(selector), element => element.getBoundingClientRect())
// The connector is the item's ::before, so its size comes from the computed style.
const connector = (item: Element) => {
  const style = getComputedStyle(item, '::before')
  return { width: Number.parseFloat(style.width), height: Number.parseFloat(style.height), content: style.content }
}

// Vertical, the default: one entry per row, the connector running down.
export const Vertical: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list')
    await expect(list).toHaveAttribute('data-orientation', 'vertical')
    const items = within(list).getAllByRole('listitem')
    await expect(items).toHaveLength(3)
    const [first, second] = items.map(item => item.getBoundingClientRect())
    await expect(second.top).toBeGreaterThanOrEqual(first.bottom)
    await expect(connector(items[0]).width).toBe(1)
    await expect(connector(items[0]).height).toBeGreaterThan(1)
    await expect(connector(items[2]).content).toBe('none')
    await expect(items[2]).toHaveAttribute('aria-live', 'polite')
  },
}

// Horizontal: equal columns from the inline start, each node above its text,
// the connector along the inline axis to the next node, and no scrolling.
export const Horizontal: Story = {
  args: { orientation: 'horizontal' },
  render: args => <div style={{ inlineSize: 480 }}><Timeline {...args} /></div>,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list')
    await expect(list).toHaveAttribute('data-orientation', 'horizontal')
    const items = within(list).getAllByRole('listitem')
    const columns = items.map(item => item.getBoundingClientRect())
    // One row of equal columns, left to right, filling the list without overflow.
    await expect(columns[1].top).toBe(columns[0].top)
    await expect(columns[1].left).toBeGreaterThan(columns[0].left)
    await expect(columns[2].left).toBeGreaterThan(columns[1].left)
    await expect(Math.abs(columns[0].width - columns[2].width)).toBeLessThan(1)
    await expect(list.scrollWidth).toBe(list.clientWidth)
    // The node on top, the title under it, both at the column's inline start.
    const nodes = boxes(canvasElement, '.sl-timeline-node')
    const titles = boxes(canvasElement, '.sl-timeline-title')
    await expect(titles[0].top).toBeGreaterThanOrEqual(nodes[0].bottom)
    await expect(Math.abs(titles[0].left - columns[0].left)).toBeLessThan(2)
    // A horizontal hairline between nodes, none after the last.
    const line = connector(items[0])
    await expect(line.height).toBe(1)
    await expect(line.width).toBeGreaterThan(columns[0].width / 2)
    await expect(connector(items[2]).content).toBe('none')
  },
}

// Horizontal under RTL mirrors: the first step is at the right, the text sits
// at each column's right edge, and the connector still runs to the next node.
export const HorizontalRightToLeft: Story = {
  name: 'Horizontal, right to left',
  args: { orientation: 'horizontal' },
  render: args => <Slant dir="rtl"><div style={{ inlineSize: 480 }}><Timeline {...args} /></div></Slant>,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list')
    const columns = within(list).getAllByRole('listitem').map(item => item.getBoundingClientRect())
    await expect(columns[0].left).toBeGreaterThan(columns[1].left)
    await expect(columns[1].left).toBeGreaterThan(columns[2].left)
    await expect(list.scrollWidth).toBe(list.clientWidth)
    const nodes = boxes(canvasElement, '.sl-timeline-node')
    const titles = boxes(canvasElement, '.sl-timeline-title')
    await expect(nodes[0].right).toBeGreaterThan(columns[0].right - 14)
    await expect(Math.abs(titles[0].right - columns[0].right)).toBeLessThan(2)
    // The first connector sits between the first node (right) and the second (left).
    const before = getComputedStyle(within(list).getAllByRole('listitem')[0], '::before')
    await expect(before.height).toBe('1px')
    const lineRight = columns[0].right - Number.parseFloat(before.right)
    await expect(lineRight).toBeLessThan(nodes[0].left)
    await expect(columns[0].left + Number.parseFloat(before.left)).toBeGreaterThan(nodes[1].right)
  },
}

// The ref, className and other attributes reach the <ol>.
const timelineRef = createRef<HTMLOListElement>()
export const Ref: Story = {
  render: args => <Timeline {...args} ref={timelineRef} className="history" data-testid="history" aria-label="History" />,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'History' })
    await expect(timelineRef.current).toBe(list)
    await expect(list).toHaveClass('sl-timeline', 'history')
    await expect(list.tagName).toBe('OL')
  },
}

export const DocsDemo = docsDemo('timeline')
