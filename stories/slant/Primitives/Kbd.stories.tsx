import type { Meta, StoryObj } from '@storybook/react-vite'
import { Kbd, Text } from '@tutn/slant'
import { slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Kbd',
  component: Kbd,
  tags: ['slant'],
  ...slantStory,
  render: () => <Text>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to open the command bar.</Text>,
} satisfies Meta<typeof Kbd>
export default meta
type Story = StoryObj<typeof meta>

export const InText: Story = { name: 'In text' }
