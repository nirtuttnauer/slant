import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, List, Stat } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/Stat',
  component: Stat,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Sessions', value: '1,284', badge: <Badge mono tone="success">+12.4%</Badge> },
} satisfies Meta<typeof Stat>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const WithUnit: Story = { name: 'With unit', args: { label: 'Focus', value: '26.5', unit: 'h', badge: undefined, description: 'In sessions over 25 min' } }
export const Medium: Story = { args: { size: 'md' } }

const part = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`.sl-figure-${name}`)

// Every part renders in order: the label (hint style) above, then the figure
// with its unit and badge, then the description.
export const Parts: Story = {
  render: () => <Stat data-testid="focus" label="Focus" value="26.5" unit="h" badge={<Badge mono tone="success">+3.1%</Badge>} description="In sessions over 25 min" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('focus')
    await expect(root).toHaveClass('sl-figure')
    await expect(root).toHaveAttribute('data-size', 'lg')
    await expect(part(root, 'label')).toHaveTextContent('Focus')
    await expect(part(root, 'label')).toHaveAttribute('data-variant', 'hint')
    await expect(part(root, 'value')).toHaveTextContent('26.5')
    await expect(part(root, 'unit')).toHaveTextContent('h')
    await expect(part(root, 'badge')).toHaveTextContent('+3.1%')
    await expect(part(root, 'description')).toHaveTextContent('In sessions over 25 min')
    await expect(root).toHaveTextContent('Focus26.5h+3.1%In sessions over 25 min')
    // The figure is set in monospace, larger than its unit.
    const value = getComputedStyle(part(root, 'value') as HTMLElement)
    await expect(value.fontFamily).toMatch(/mono/i)
    await expect(Number.parseFloat(value.fontSize)).toBeGreaterThan(Number.parseFloat(getComputedStyle(part(root, 'unit') as HTMLElement).fontSize))
  },
}

// The unit and the badge render only when given (0 is still a figure); the
// badge sits on the figure's baseline; `md` sets the figure smaller than `lg`.
export const UnitAndBadge: Story = {
  name: 'Unit and badge',
  render: () => <>
    <Stat data-testid="bare" label="Open tasks" value={0} />
    <Stat data-testid="large" label="Sessions" value="1,284" unit="runs" badge={<Badge mono>New</Badge>} />
    <Stat data-testid="medium" label="Sessions" value="1,284" unit="runs" size="md" />
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bare = canvas.getByTestId('bare'), large = canvas.getByTestId('large'), medium = canvas.getByTestId('medium')
    await expect(part(bare, 'value')).toHaveTextContent('0')
    await expect(part(bare, 'unit')).toBeNull()
    await expect(part(bare, 'badge')).toBeNull()
    await expect(part(bare, 'description')).toBeNull()
    await expect(part(large, 'unit')).toHaveTextContent('runs')
    await expect(within(part(large, 'badge') as HTMLElement).getByText('New')).toHaveClass('sl-badge')
    await expect(getComputedStyle(part(large, 'row') as HTMLElement).alignItems).toBe('baseline')
    await expect(medium).toHaveAttribute('data-size', 'md')
    const size = (root: HTMLElement) => Number.parseFloat(getComputedStyle(part(root, 'value') as HTMLElement).fontSize)
    await expect(size(large)).toBeGreaterThan(size(medium))
    await expect(size(medium)).toBeGreaterThanOrEqual(22)
  },
}

// `as="li"` makes the root a list item, for a List of figures.
export const AsListItem: Story = {
  name: 'As a list item',
  render: () => <List aria-label="This week">
    <Stat as="li" label="Sessions" value="1,284" />
    <Stat as="li" label="Focus" value="26.5" unit="h" />
  </List>,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'This week' })
    const items = within(list).getAllByRole('listitem')
    await expect(items).toHaveLength(2)
    await expect(items[0]).toHaveClass('sl-figure')
    await expect(items[1]).toHaveTextContent('Focus26.5h')
  },
}

// The ref reaches the root, as a div or an li; className and other
// attributes land on it.
const statRef = createRef<HTMLElement>()
const itemRef = createRef<HTMLElement>()
export const Ref: Story = {
  render: args => <>
    <Stat {...args} ref={statRef} className="sessions" data-testid="stat" aria-live="polite" />
    <List><Stat {...args} as="li" ref={itemRef} data-testid="item" /></List>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(statRef.current).toBe(canvas.getByTestId('stat'))
    await expect(statRef.current).toHaveClass('sl-figure', 'sessions')
    await expect(statRef.current).toHaveAttribute('aria-live', 'polite')
    await expect(statRef.current?.tagName).toBe('DIV')
    await expect(itemRef.current).toBe(canvas.getByTestId('item'))
    await expect(itemRef.current?.tagName).toBe('LI')
  },
}

export const DocsDemo = docsDemo('stat')
