import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Pixel, Row } from '@tutn/slant'
import { docsDemo, slantStory } from '../../support/slant'

const tones = ['neutral', 'accent', 'success', 'warning', 'danger'] as const

const meta = {
  title: 'Slant/Primitives/Badge',
  component: Badge,
  subcomponents: { Pixel },
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Beta', tone: 'accent' },
} satisfies Meta<typeof Badge>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Tones: Story = {
  render: args => <Row>{tones.map(tone => <Badge key={tone} {...args} tone={tone} pixel>{tone}</Badge>)}</Row>,
}

export const Pixels: Story = {
  render: () => <Row align="center">{tones.map(tone => <Pixel key={tone} tone={tone} size={12} />)}</Row>,
}

export const DocsDemo = docsDemo('badge')
