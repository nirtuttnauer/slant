import type { Meta, StoryObj } from '@storybook/react-vite'
import { TypingDots } from '@tutn/slant'
import { slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/TypingDots',
  component: TypingDots,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'The assistant is typing' },
} satisfies Meta<typeof TypingDots>
export default meta
type Story = StoryObj<typeof meta>

export const Labelled: Story = {}
export const Decorative: Story = { args: { label: undefined } }
