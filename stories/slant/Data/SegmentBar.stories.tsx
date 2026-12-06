import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentBar, Slant } from '@tutn/slant'
import { createRef } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const tokens = [
  { id: 'input', label: 'Input', value: 1240 },
  { id: 'cached', label: 'Cached', value: 3120 },
  { id: 'output', label: 'Output', value: 410 },
]

const meta = {
  title: 'Slant/Data/SegmentBar',
  component: SegmentBar,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Tokens this run', unit: 'tokens', segments: tokens },
} satisfies Meta<typeof SegmentBar>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const group = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('group', { name })
const segments = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-segment'))
const legendItems = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll('.sl-segment-item'), item => item.textContent)
const width = (element: Element) => element.getBoundingClientRect().width

// Each segment's width is its share of the bar (after the 2px gaps between
// them), and the legend reads every name, value with its unit, and whole
// percent. The header reads the total; the group is named by the caption.
export const Shares: Story = {
  play: async ({ canvasElement }) => {
    const root = group(canvasElement, 'Tokens this run')
    await expect(root).toHaveClass('sl-segment-bar')
    await expect(root).toHaveAttribute('data-size', 'md')
    await expect(within(root).getByText('Tokens this run')).toBeVisible()
    await expect(root.querySelector('.sl-segment-total')).toHaveTextContent('Total 4770 tokens')
    const track = root.querySelector('.sl-segment-track') as HTMLElement
    await expect(track).toHaveAttribute('aria-hidden', 'true')
    await expect(track.getBoundingClientRect().height).toBe(10)
    const parts = segments(canvasElement)
    await expect(parts).toHaveLength(3)
    // Wait out the flex-basis transition before measuring.
    await waitFor(() => expect(parts.reduce((sum, part) => sum + width(part), 0)).toBeCloseTo(width(track) - 4, 0))
    const room = width(track) - 4
    for (const [index, part] of parts.entries()) await expect(width(part) / room).toBeCloseTo(tokens[index].value / 4770, 2)
    // In order from the inline start, a 2px gap between.
    await expect(parts[1].getBoundingClientRect().left - parts[0].getBoundingClientRect().right).toBeCloseTo(2, 0)
    await expect(canvasElement.querySelector('.sl-segment-rest')).toBeNull()
    const legend = within(root).getByRole('list')
    await expect(legend).toHaveClass('sl-segment-legend')
    await expect(within(legend).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Input 1240 tokens 26%', 'Cached 3120 tokens 65%', 'Output 410 tokens 9%'])
    // The keys are the segments' colours, in their position's slots.
    const keys = Array.from(root.querySelectorAll('.sl-segment-key'), key => getComputedStyle(key).backgroundColor)
    await expect(keys).toEqual(parts.map(part => getComputedStyle(part).backgroundColor))
    await expect(new Set(keys).size).toBe(3)
  },
}

// With a total above the sum, the shares are of the total: the rest of the
// track stays empty, the header reads "310 of 500 USD", and the legend lists
// what remains.
export const Total: Story = {
  args: { label: 'Budget', unit: 'USD', total: 500, format: value => value.toLocaleString('en'), segments: [{ id: 'spent', label: 'Spent', value: 310, tone: 'warning' }] },
  play: async ({ canvasElement }) => {
    const root = group(canvasElement, 'Budget')
    await expect(root.querySelector('.sl-segment-total')).toHaveTextContent('310 of 500 USD')
    const track = root.querySelector('.sl-segment-track') as HTMLElement
    const [spent] = segments(canvasElement)
    const rest = root.querySelector('.sl-segment-rest') as HTMLElement
    await expect(rest).not.toBeNull()
    await waitFor(() => expect(width(spent) / width(track)).toBeCloseTo(0.62, 2))
    await expect(width(spent) + 2 + width(rest)).toBeCloseTo(width(track), 0)
    await expect(legendItems(canvasElement)).toEqual(['Spent 310 USD 62%', 'Remaining 190 USD 38%'])
    await expect(root.querySelector('.sl-segment-item[data-remaining] .sl-segment-key')).toHaveAttribute('data-remaining')
  },
}

// Over its total, the bar holds the sum: full, nothing remaining, and the
// header still says how far over it is.
export const OverTotal: Story = {
  name: 'Over the total',
  args: { label: 'Budget', unit: 'USD', total: 500, segments: [{ id: 'agents', label: 'Agents', value: 450 }, { id: 'evals', label: 'Evals', value: 150 }] },
  play: async ({ canvasElement }) => {
    const root = group(canvasElement, 'Budget')
    await expect(root.querySelector('.sl-segment-total')).toHaveTextContent('600 of 500 USD')
    await expect(root.querySelector('.sl-segment-rest')).toBeNull()
    await expect(legendItems(canvasElement)).toEqual(['Agents 450 USD 75%', 'Evals 150 USD 25%', 'Remaining 0 USD 0%'])
  },
}

// A zero value is listed at 0% but takes no room; a negative or non-finite
// one is left out of the bar, the total and the legend.
export const ZeroAndNegative: Story = {
  name: 'Zero and negative values',
  args: {
    label: 'Tool calls', unit: 'calls', segments: [
      { id: 'read', label: 'Read', value: 30 },
      { id: 'edit', label: 'Edit', value: 0 },
      { id: 'refund', label: 'Refunded', value: -12 },
      { id: 'unknown', label: 'Unknown', value: Number.NaN },
      { id: 'bash', label: 'Bash', value: 10 },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(segments(canvasElement)).toHaveLength(2)
    await expect(canvasElement.querySelector('.sl-segment-total')).toHaveTextContent('Total 40 calls')
    await expect(legendItems(canvasElement)).toEqual(['Read 30 calls 75%', 'Edit 0 calls 0%', 'Bash 10 calls 25%'])
  },
}

// Nothing to show: the empty track, the zero total.
export const Empty: Story = {
  args: { label: 'Tokens this run', segments: [] },
  play: async ({ canvasElement }) => {
    await expect(segments(canvasElement)).toHaveLength(0)
    await expect(canvasElement.querySelector('.sl-segment-rest')).not.toBeNull()
    await expect(canvasElement.querySelector('.sl-segment-total')).toHaveTextContent('Total 0')
    await expect(canvasElement.querySelectorAll('.sl-segment-item')).toHaveLength(0)
  },
}

// A tone wins over the colour slot, on the segment and its key alike; a
// color slot picks the categorical colour by number.
export const Tones: Story = {
  args: {
    label: 'Run outcomes', unit: 'runs', segments: [
      { id: 'passed', label: 'Passed', value: 42, tone: 'success' },
      { id: 'retried', label: 'Retried', value: 6, tone: 'warning' },
      { id: 'failed', label: 'Failed', value: 3, tone: 'danger' },
      { id: 'skipped', label: 'Skipped', value: 4, color: 5 },
    ],
  },
  play: async ({ canvasElement }) => {
    const parts = segments(canvasElement)
    await expect(parts.map(part => part.getAttribute('data-tone'))).toEqual(['success', 'warning', 'danger', null])
    const keys = Array.from(canvasElement.querySelectorAll('.sl-segment-key'), key => getComputedStyle(key).backgroundColor)
    await expect(keys).toEqual(parts.map(part => getComputedStyle(part).backgroundColor))
    await expect(new Set(keys).size).toBe(4)
    await expect(parts[3].style.getPropertyValue('--sl-segment-color')).toBe('var(--sl-chart-5)')
  },
}

// sm, md and lg: 6, 10 and 16px tall.
export const Sizes: Story = {
  render: args => <>
    <SegmentBar {...args} label="Small" size="sm" />
    <SegmentBar {...args} label="Medium" />
    <SegmentBar {...args} label="Large" size="lg" />
  </>,
  play: async ({ canvasElement }) => {
    const height = (name: string) => group(canvasElement, name).querySelector('.sl-segment-track')?.getBoundingClientRect().height
    await expect(height('Small')).toBe(6)
    await expect(height('Medium')).toBe(10)
    await expect(height('Large')).toBe(16)
  },
}

// Without the legend, the values go to a visually hidden list, so screen
// readers still get every one.
export const NoLegend: Story = {
  name: 'No legend',
  args: { legend: false },
  play: async ({ canvasElement }) => {
    const root = group(canvasElement, 'Tokens this run')
    await expect(root.querySelector('.sl-segment-legend')).toBeNull()
    await expect(root.querySelectorAll('.sl-segment-key')).toHaveLength(0)
    const list = within(root).getByRole('list')
    await expect(list).toHaveClass('sl-sr')
    await expect(within(list).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Input 1240 tokens 26%', 'Cached 3120 tokens 65%', 'Output 410 tokens 9%'])
  },
}

// Hovering a segment lights it and its legend row and fades the others;
// hovering a legend row lights its segment. Leaving clears both.
export const Hover: Story = {
  args: { total: 6000 },
  play: async ({ canvasElement }) => {
    const root = group(canvasElement, 'Tokens this run')
    const parts = segments(canvasElement)
    const items = Array.from(root.querySelectorAll('.sl-segment-item'))
    await userEvent.hover(parts[1])
    await waitFor(() => expect(parts[1]).toHaveAttribute('data-active'))
    await expect(items[1]).toHaveAttribute('data-active')
    await expect(root).toHaveAttribute('data-showing')
    await expect(parts[0]).not.toHaveAttribute('data-active')
    await waitFor(() => expect(Number(getComputedStyle(parts[0]).opacity)).toBeLessThan(1))
    await userEvent.unhover(parts[1])
    await waitFor(() => expect(root).not.toHaveAttribute('data-showing'))
    await expect(items[1]).not.toHaveAttribute('data-active')
    await userEvent.hover(items[2])
    await waitFor(() => expect(parts[2]).toHaveAttribute('data-active'))
    await userEvent.unhover(items[2])
    await waitFor(() => expect(parts[2]).not.toHaveAttribute('data-active'))
    // The remainder lights with its row too.
    const rest = root.querySelector('.sl-segment-rest') as HTMLElement
    await userEvent.hover(items[3])
    await waitFor(() => expect(rest).toHaveAttribute('data-active'))
    await userEvent.unhover(items[3])
    await waitFor(() => expect(rest).not.toHaveAttribute('data-active'))
  },
}

// The bar is HTML, not a physical chart: under RTL it fills from the right,
// the first segment at the inline start.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { total: 6000 },
  render: args => <Slant dir="rtl"><SegmentBar {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const track = (canvasElement.querySelector('.sl-segment-track') as HTMLElement).getBoundingClientRect()
    const [first, second] = segments(canvasElement).map(part => part.getBoundingClientRect())
    await expect(first.right).toBeCloseTo(track.right, 0)
    await expect(second.right).toBeLessThan(first.left)
    const rest = (canvasElement.querySelector('.sl-segment-rest') as HTMLElement).getBoundingClientRect()
    await expect(rest.left).toBeCloseTo(track.left, 0)
    const [caption, total] = [canvasElement.querySelector('.sl-segment-caption'), canvasElement.querySelector('.sl-segment-total')].map(element => element?.getBoundingClientRect())
    await expect(caption?.right).toBeGreaterThan(total?.right ?? 0)
  },
}

// The ref reaches the root, and className and other attributes land on it.
const barRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <SegmentBar {...args} ref={barRef} className="token-bar" data-testid="tokens" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('tokens')
    await expect(barRef.current).toBe(root)
    await expect(root).toHaveClass('sl-segment-bar', 'token-bar')
    await expect(root).toBe(group(canvasElement, 'Tokens this run'))
  },
}

export const DocsDemo = docsDemo('segment-bar')
