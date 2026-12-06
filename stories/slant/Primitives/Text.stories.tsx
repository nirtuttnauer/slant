import type { Meta, StoryObj } from '@storybook/react-vite'
import { Stack, Text } from '@tutn/slant'
import { slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Text',
  component: Text,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Checkpoints are saved every five minutes.', variant: 'body' },
} satisfies Meta<typeof Text>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: () => <Stack gap={8}>
    <Text variant="title" as="h2">Title</Text>
    <Text variant="body">Body text for paragraphs.</Text>
    <Text variant="hint">A hint under a control.</Text>
    <Text variant="label">Label</Text>
    <Text variant="mono">TASK-24</Text>
  </Stack>,
}
