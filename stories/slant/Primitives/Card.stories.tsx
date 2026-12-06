import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Button, Card, Row, Text } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Card',
  component: Card,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Checkpoint', padding: true, elevation: 0, children: <Text>Saved 4 minutes ago on TASK-24.</Text> },
} satisfies Meta<typeof Card>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Flush: Story = { args: { padding: false, title: undefined } }

// The header row holds the title and the header slot; the footer sits under
// the body; hairlines separate the three regions.
export const Slots: Story = {
  args: {
    title: <>Checkpoint <span aria-hidden="true">·</span> TASK-24</>,
    header: <><Badge tone="success">Saved</Badge><Button size="sm" variant="ghost">History</Button></>,
    footer: <><Button size="sm">Discard</Button><Button size="sm" variant="primary">Restore</Button></>,
    elevation: 1,
  },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('.sl-card')
    if (!card) throw new Error('No card rendered')
    const regions = Array.from(card.children).map(child => child.className)
    await expect(regions).toEqual(['sl-card-header', 'sl-card-body', 'sl-card-footer'])
    const [header, body, footer] = Array.from(card.children) as HTMLElement[]
    await expect(header.querySelector('.sl-card-title')).toHaveTextContent('Checkpoint · TASK-24')
    await expect(within(header).getByText('Saved')).toHaveClass('sl-badge')
    await expect(within(header).getByRole('button', { name: 'History' })).toBeVisible()
    await expect(body).toHaveTextContent('Saved 4 minutes ago on TASK-24.')
    await expect(within(footer).getAllByRole('button').map(button => button.textContent)).toEqual(['Discard', 'Restore'])
    await expect(card).toHaveAttribute('data-elevation', '1')
  },
}

// Without a title or header there is no header row, and without a footer no footer.
export const BodyOnly: Story = {
  name: 'Body only',
  args: { title: undefined },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>('.sl-card')
    await expect(Array.from(card?.children ?? []).map(child => child.className)).toEqual(['sl-card-body'])
    await expect(card).not.toHaveAttribute('data-elevation')
  },
}

export const Elevations: Story = {
  render: args => <Row align="stretch" gap={16}>
    {([0, 1, 2, 3] as const).map(elevation => <Card key={elevation} {...args} elevation={elevation} title={`Elevation ${elevation}`} style={{ flex: 1 }}>
      <Text muted>{elevation ? `--sl-shadow-${['sm', 'md', 'lg'][elevation - 1]}` : 'Flat, as by default.'}</Text>
    </Card>)}
  </Row>,
}
