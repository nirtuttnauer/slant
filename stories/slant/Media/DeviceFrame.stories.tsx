import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, DeviceFrame, Stack, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function LiveContent() {
  const [saved, setSaved] = useState(false)
  return <Stack gap={16} style={{ padding: 20 }}>
    <Text variant="title">A live preview</Text>
    <Button onClick={() => setSaved(true)}>Save note</Button>
    <Text role="status">{saved ? 'Note saved' : 'Ready'}</Text>
  </Stack>
}

const meta = {
  title: 'Slant/Media/DeviceFrame',
  component: DeviceFrame,
  tags: ['slant'],
  ...slantStory,
  args: { variant: 'phone', title: 'Notes' },
  render: args => <DeviceFrame {...args} data-testid="frame"><LiveContent /></DeviceFrame>,
} satisfies Meta<typeof DeviceFrame>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const LiveContentAndChrome: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const frame = canvas.getByTestId('frame')
    const button = canvas.getByRole('button', { name: 'Save note' })
    await expect(frame.querySelector('.sl-device-frame-chrome')).toHaveAttribute('aria-hidden', 'true')
    await expect(frame).not.toHaveAttribute('aria-hidden')
    await expect(canvas.getAllByRole('button')).toHaveLength(1)
    await userEvent.tab()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Note saved')
  },
}

export const Browser: Story = {
  args: { variant: 'browser', title: 'Project preview' },
  play: async ({ canvasElement }) => {
    const frame = within(canvasElement).getByTestId('frame')
    await expect(frame).toHaveAttribute('data-variant', 'browser')
    await expect(frame.querySelectorAll('.sl-device-frame-dots span')).toHaveLength(3)
    await expect(frame.querySelector('.sl-device-frame-title')).toHaveTextContent('Project preview')
    await expect(frame.querySelector('.sl-device-frame-speaker')).toBeNull()
  },
}

const frameRef = createRef<HTMLDivElement>()
export const RefAndAttributes: Story = {
  render: args => <DeviceFrame {...args} ref={frameRef} className="product-preview" role="group" aria-label="Phone preview" data-testid="frame" style={{ maxWidth: 240 }}>
    <LiveContent />
  </DeviceFrame>,
  play: async ({ canvasElement }) => {
    const frame = within(canvasElement).getByRole('group', { name: 'Phone preview' })
    await expect(frameRef.current).toBe(frame)
    await expect(frame).toHaveClass('sl-device-frame', 'product-preview')
    await expect(frame.style.maxWidth).toBe('240px')
    await expect(frame).not.toHaveAttribute('title')
  },
}

export const NarrowFrames: Story = {
  render: () => <div style={{ width: 220, maxWidth: '100%', display: 'grid', gap: 20 }}>
    {(['phone', 'browser'] as const).map(variant => <DeviceFrame key={variant} variant={variant} title="A long preview title that must stay inside a narrow frame" data-testid={variant}>
      <div style={{ padding: 16 }}><Button>Save note</Button><p>{'Long preview content. '.repeat(80)}</p></div>
    </DeviceFrame>)}
  </div>,
  play: async ({ canvasElement }) => {
    for (const variant of ['phone', 'browser']) {
      const frame = within(canvasElement).getByTestId(variant)
      const viewport = frame.querySelector<HTMLElement>('.sl-device-frame-viewport')
      if (!viewport) throw new Error('The frame must render a content viewport')
      await expect(frame.getBoundingClientRect().width).toBeLessThanOrEqual(220)
      await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth)
      await expect(viewport.scrollWidth).toBeLessThanOrEqual(viewport.clientWidth)
      await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
      await expect(getComputedStyle(viewport).overflowY).toBe('auto')
    }
  },
}

export const KeyboardScrolling: Story = {
  render: () => <DeviceFrame title="Reading preview" data-testid="frame">
    <div style={{ padding: 20 }}><Text>{'Long preview content without interactive controls. '.repeat(100)}</Text></div>
  </DeviceFrame>,
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector<HTMLElement>('.sl-device-frame-viewport')
    if (!viewport) throw new Error('The frame must render a content viewport')
    await waitFor(() => expect(viewport).toHaveAttribute('tabindex', '0'))
    await userEvent.tab()
    await expect(viewport).toHaveFocus()
    await expect(getComputedStyle(viewport).overflowY).toBe('auto')
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight)
  },
}

export const DocsDemo = docsDemo('device-frame')
