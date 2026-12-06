import type { Meta, StoryObj } from '@storybook/react-vite'
import { BrandField, Button, Stack } from '@tutn/slant'
import { createRef, useState, type CSSProperties } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Media/BrandField',
  component: BrandField,
  tags: ['slant'],
  ...slantStory,
  args: { guides: true },
} satisfies Meta<typeof BrandField>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Charcoal: Story = {
  args: { style: { '--sl-bg': '#111113', '--sl-text': '#f1f1f3' } as CSSProperties },
}

export const Decorative: Story = {
  render: args => <BrandField {...args} data-testid="field" />,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByTestId('field')
    await expect(field).toHaveAttribute('aria-hidden', 'true')
    await expect(within(canvasElement).queryByRole('img')).toBeNull()
    await expect(field.querySelector('a, button, input, [tabindex]')).toBeNull()
    await expect(field.getAnimations({ subtree: true })).toHaveLength(0)
  },
}

export const Labelled: Story = {
  args: { label: 'An embossed Slant pixel' },
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('img', { name: 'An embossed Slant pixel' })
    await expect(field).not.toHaveAttribute('aria-hidden')
  },
}

function ToggleDemo() {
  const [guides, setGuides] = useState(true)
  return <Stack gap={12}>
    <BrandField guides={guides} data-testid="field" />
    <Button onClick={() => setGuides(value => !value)}>Toggle guides</Button>
  </Stack>
}

export const ToggleGuides: Story = {
  render: () => <ToggleDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByTestId('field')
    const mark = field.querySelector('.sl-brand-field-mark')
    await expect(field.querySelector('svg')).not.toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle guides' }))
    await expect(field.querySelector('svg')).toBeNull()
    await expect(field.querySelector('.sl-brand-field-mark')).toBe(mark)
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle guides' }))
    await expect(field.querySelector('svg')).not.toBeNull()
  },
}

const fieldRef = createRef<HTMLDivElement>()
export const RefAndSizing: Story = {
  name: 'Ref and sizing',
  render: args => <BrandField {...args} ref={fieldRef} className="footer-art" data-testid="field"
    style={{ '--sl-brand-field-height': '280px', '--sl-brand-field-mark-size': '80px' } as CSSProperties} />,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByTestId('field')
    await expect(fieldRef.current).toBe(field)
    await expect(field).toHaveClass('sl-brand-field', 'footer-art')
    await expect(field.getBoundingClientRect().height).toBe(280)
    await expect(getComputedStyle(field.querySelector('.sl-brand-field-mark') as Element).width).toBe('80px')
  },
}

export const Narrow: Story = {
  render: args => <div data-testid="container" style={{ width: 320, maxWidth: '100%' }}>
    <BrandField {...args} data-testid="field" />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const container = canvas.getByTestId('container')
    const field = canvas.getByTestId('field')
    const mark = field.querySelector('.sl-brand-field-mark') as HTMLElement
    await expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth)
    await expect(getComputedStyle(mark).width).toBe('72px')
    await expect(mark.getBoundingClientRect().left).toBeGreaterThanOrEqual(field.getBoundingClientRect().left)
    await expect(mark.getBoundingClientRect().right).toBeLessThanOrEqual(field.getBoundingClientRect().right)
  },
}

export const DocsDemo = docsDemo('brand-field')
