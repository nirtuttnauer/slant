import type { Meta, StoryObj } from '@storybook/react-vite'
import { Funnel } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const data = [{ label: 'Visited', value: 8400 }, { label: 'Started', value: 4200 }, { label: 'Reviewed', value: 1950 }, { label: 'Completed', value: 760 }]
const meta = {
  title: 'Slant/Charts/Funnel',
  component: Funnel,
  tags: ['slant'],
  ...slantStory,
  args: { data, label: 'Completion funnel', format: (value: number) => value.toLocaleString('en') },
} satisfies Meta<typeof Funnel>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Completion funnel' })
    await expect(within(list).getAllByRole('listitem')).toHaveLength(4)
    await expect(within(list).getByText('8,400')).toBeVisible()
    await expect(within(list).getByText('50% fewer than Visited')).toBeInTheDocument()
    const drop = list.querySelector('[data-drop]')
    await expect(drop).toHaveTextContent('Completed')
    await expect(drop).toHaveTextContent('61% fewer than Reviewed')
    await expect(drop).toHaveTextContent('Largest drop')
  },
}

export const GrowingSteps: Story = {
  args: { data: [{ label: 'First', value: 100 }, { label: 'Second', value: 150 }, { label: 'Third', value: 120 }] },
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem')
    await expect(items[1]).toHaveTextContent('+50%')
    await expect(items[1]).toHaveTextContent('50% more than First')
    await expect(items[1]).not.toHaveAttribute('data-drop')
    await expect(items[2]).toHaveAttribute('data-drop')
    await expect(items[2]).toHaveTextContent('20% fewer than Second')
  },
}

export const ZeroAndInvalidCounts: Story = {
  args: { data: [{ label: 'Negative', value: -1 }, { label: 'Missing', value: Number.NaN }, { label: 'Infinite', value: Number.POSITIVE_INFINITY }, { label: 'Recovered', value: 10 }, { label: 'Empty', value: 0 }] },
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem')
    for (const item of items.slice(0, 3)) await expect(item.querySelector('.sl-funnel-value')).toHaveTextContent('0')
    await expect(items[3].querySelector('.sl-funnel-change')).toHaveTextContent('—')
    await expect(items[4]).toHaveAttribute('data-drop')
    await expect(items[4]).toHaveTextContent('100% fewer than Recovered')
    for (const fill of canvasElement.querySelectorAll<HTMLElement>('.sl-funnel-fill')) {
      await expect(Number.isFinite(Number(fill.style.getPropertyValue('--sl-funnel-fill')))).toBe(true)
    }
  },
}

export const NoDrop: Story = {
  args: { data: [{ label: 'First', value: 0 }, { label: 'Second', value: 0 }, { label: 'Third', value: 12 }, { label: 'Fourth', value: 12 }] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-drop]')).toBeNull()
    await expect(within(canvasElement).getByText('No change from Third')).toBeInTheDocument()
  },
}

export const SmallChanges: Story = {
  args: { data: [{ label: 'First', value: 10000 }, { label: 'Second', value: 9999 }, { label: 'Third', value: 10000 }] },
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem')
    await expect(items[1]).toHaveAttribute('data-drop')
    await expect(items[1]).toHaveTextContent('0.01% fewer than First')
    await expect(items[2]).toHaveTextContent('0.01% more than Second')
  },
}

export const Empty: Story = { args: { data: [] } }

const ref = createRef<HTMLDivElement>()
export const Narrow: Story = {
  render: args => <div style={{ width: 220 }}><Funnel {...args} ref={ref} className="signup-funnel" data-testid="funnel" /></div>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('funnel')
    await expect(ref.current).toBe(root)
    await expect(root).toHaveClass('sl-funnel', 'signup-funnel')
    await expect(root.getBoundingClientRect().width).toBe(220)
    const scroll = root.querySelector('.sl-funnel-scroll')
    await expect(scroll).toHaveAttribute('tabindex', '0')
    await expect(root.scrollWidth).toBeLessThanOrEqual(220)
  },
}

export const DocsDemo = docsDemo('funnel')
