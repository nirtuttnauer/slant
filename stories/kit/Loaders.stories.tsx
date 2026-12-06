import type { Meta, StoryObj } from '@storybook/react-vite'
import { KitPiece, kitDocs } from '../support/kit'

const meta = {
  title: 'TUTN Kit/Loaders',
  parameters: {
    docs: { description: { component: 'One `<Loader variant>`, nine pure CSS 3D figures built from the slanted pixel: no WebGL, no images. They animate only while on screen, in a visible tab, and unless paused or reduced motion is on. Each stage below follows the **Kit theme**; pair a loader with a text status, since the loaders themselves are decorative.' } },
  },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

// The wall's Loader piece: a variant switch over one stage, and pause.
export const Loader: Story = { render: () => <KitPiece id="loader" />, parameters: kitDocs('loader') }
