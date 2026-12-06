import type { Meta, StoryObj } from '@storybook/react-vite'
import { GoalProgress } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/GoalProgress',
  component: GoalProgress,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Launch', value: 49, elapsed: 64, summary: 'Review on Friday', breakdown: [{ id: 'done', label: 'Done', value: 18, tone: 'success' }, { id: 'review', label: 'In review', value: 19, tone: 'warning' }] },
} satisfies Meta<typeof GoalProgress>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {}
export const Bounds: Story = {
  args: { value: Infinity, elapsed: -20, breakdown: [{ id: 'empty', label: 'No work yet', value: NaN }, { id: 'large', label: 'Queued', value: Number.MAX_VALUE }] },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    await expect(c.getByRole('meter', { name: 'Launch: Work done' })).toHaveAttribute('aria-valuenow', '0')
    await expect(c.getByRole('meter', { name: 'Launch: Time elapsed' })).toHaveAttribute('aria-valuenow', '0')
    await expect(canvasElement.textContent).not.toContain('NaN')
    await expect(canvasElement.querySelector('.sl-goal-progress-strip')?.lastElementChild).toHaveStyle({ flexGrow: '1' })
  },
}
export const Complete: Story = { args: { value: 150, elapsed: 120, breakdown: [] } }
export const Narrow: Story = {
  render: args => <div style={{ width: 260 }}><GoalProgress {...args} label="A long workspace launch milestone"
    breakdown={[{ id: 'done', label: 'Completed work', value: 1234567890123456 }, { id: 'queued', label: 'Queued work', value: 9876543210987654 }]} /></div>,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('.sl-goal-progress') as HTMLElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
  },
}
export const DocsDemo = docsDemo('goal-progress')
