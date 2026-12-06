import type { Meta, StoryObj } from '@storybook/react-vite'
import { Disclosure, Text } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// The panel the toggle button controls.
const panelOf = (button: HTMLElement) => button.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '')

const meta = {
  title: 'Slant/Controls/Disclosure',
  component: Disclosure,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Where are checkpoints stored?', onOpenChange: fn(), children: <Text>On your machine, and in the cloud when sync is on.</Text> },
} satisfies Meta<typeof Disclosure>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// defaultOpen starts it open, panel shown; a click closes it.
export const OpenByDefault: Story = {
  name: 'Open by default',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Where are checkpoints stored?' })
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(button)).not.toHaveAttribute('hidden')
    await expect(panelOf(button)).toHaveTextContent('On your machine, and in the cloud when sync is on.')
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(button)).toHaveAttribute('hidden')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// The heading's button carries the expanded state and opens the panel.
export const Opens: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Where are checkpoints stored?' })
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
  },
}

// Enter toggles it both ways; the controlled panel's `hidden` follows, and
// the button sits inside an h3 by default.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Where are checkpoints stored?' })
    await expect(button.parentElement?.tagName).toBe('H3')
    await expect(panelOf(button)).toHaveAttribute('hidden')
    button.focus()
    await userEvent.keyboard('{Enter}')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(button)).not.toHaveAttribute('hidden')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard('{Enter}')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(button)).toHaveAttribute('hidden')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
  },
}

// Controlled: `open` alone decides. A click asks to open through onOpenChange,
// and the panel stays shut until the parent passes open={true}.
export const Controlled: Story = {
  args: { open: false },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Where are checkpoints stored?' })
    await userEvent.click(button)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(button)).toHaveAttribute('hidden')
    await expect(button.closest('.sl-disclosure')).not.toHaveAttribute('data-open')
  },
}

// disabled puts `disabled` on the toggle: no clicks, out of the tab order. The
// panel keeps its state, here open, and the root carries data-disabled.
export const Disabled: Story = {
  args: { disabled: true, defaultOpen: true },
  render: args => <>
    <button type="button">Before</button>
    <Disclosure {...args} />
  </>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Where are checkpoints stored?' })
    await expect(button).toBeDisabled()
    await expect(button.closest('.sl-disclosure')).toHaveAttribute('data-disabled')
    await userEvent.click(button)
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(button)).not.toHaveAttribute('hidden')
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    canvas.getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(button).not.toHaveFocus()
  },
}

// toggleProps reach the button. With aria-disabled it stays focusable, but
// neither a click nor Enter changes it; its own onClick still runs first.
export const ToggleProps: Story = {
  name: 'Toggle props',
  args: { toggleProps: { 'aria-disabled': true, id: 'storage-toggle', className: 'storage', onClick: fn() } },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Where are checkpoints stored?' })
    await expect(button).toHaveAttribute('id', 'storage-toggle')
    await expect(button).toHaveClass('sl-disclosure-toggle', 'storage')
    await expect(button).toHaveAttribute('aria-disabled', 'true')
    await expect(button).toBeEnabled()
    await userEvent.click(button)
    await expect(button).toHaveFocus()
    await expect(args.toggleProps?.onClick).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Enter}')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(button)).toHaveAttribute('hidden')
    await expect(args.onOpenChange).not.toHaveBeenCalled()
  },
}

export const DocsDemo = docsDemo('disclosure')
