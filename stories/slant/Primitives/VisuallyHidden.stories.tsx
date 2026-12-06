import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, TrashIcon, VisuallyHidden } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/VisuallyHidden',
  component: VisuallyHidden,
  tags: ['slant'],
  ...slantStory,
  render: () => <Button icon><TrashIcon size={15} /><VisuallyHidden>Delete checkpoint</VisuallyHidden></Button>,
} satisfies Meta<typeof VisuallyHidden>
export default meta
type Story = StoryObj<typeof meta>

// The hidden text names the icon button.
export const NamesAnIconButton: Story = {
  name: 'Names an icon button',
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Delete checkpoint' })).toBeVisible()
  },
}
