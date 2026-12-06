import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Receipt, Slant } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Media/Receipt',
  component: Receipt,
  tags: ['slant'],
  ...slantStory,
  args: {
    title: 'Field Supply',
    caption: 'Order 0042',
    items: [
      { id: 'notes', label: 'Field notes', value: '3 × $8' },
      { id: 'pencil', label: 'Graphite pencil', value: '$4' },
      { id: 'pickup', label: 'Studio pickup', value: 'Included' },
    ],
    total: '$28.00',
  },
  render: args => <Receipt {...args} style={{ maxWidth: 400 }} />,
} satisfies Meta<typeof Receipt>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const receipt = within(canvasElement).getByRole('article', { name: 'Field Supply' })
    await expect(within(receipt).getAllByRole('listitem')).toHaveLength(3)
    await expect(within(receipt).getByText('$28.00')).toBeVisible()
    const mask = getComputedStyle(receipt, '::before').maskImage
    const embedded = /url\("([^"]+)"\)/.exec(mask)?.[1]
    await expect(embedded).toBeTruthy()
    const image = new Image()
    image.src = embedded ?? ''
    await image.decode()
    await expect(image.naturalHeight).toBeGreaterThan(0)
  },
}

export const Paper: Story = {
  render: args => <Slant theme="paper" style={{ maxWidth: 400 }}><Receipt {...args} /></Slant>,
}

export const WithoutSummary: Story = {
  args: { total: undefined, items: [{ id: 'note', label: 'Collected at the studio' }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText('Total')).toBeNull()
    await expect(within(canvasElement).getByText('Collected at the studio')).toBeVisible()
  },
}

const save = fn()
export const FooterAction: Story = {
  args: { footer: <Button onClick={save}>Save receipt</Button> },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Save receipt' })
    button.focus()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(save).toHaveBeenCalledOnce()
  },
}

const receiptRef = createRef<HTMLElement>()
export const RefAndAttributes: Story = {
  render: args => <Receipt {...args} ref={receiptRef} className="order" data-testid="receipt" style={{ maxWidth: 360 }} />,
  play: async ({ canvasElement }) => {
    const receipt = within(canvasElement).getByTestId('receipt')
    await expect(receiptRef.current).toBe(receipt)
    await expect(receipt).toHaveClass('sl-receipt', 'order')
    await expect(receipt.style.maxWidth).toBe('360px')
  },
}

export const NarrowAndLongContent: Story = {
  render: args => <div style={{ width: 260, maxWidth: '100%' }} data-testid="container">
    <Receipt {...args} title="A studio order with a longer reference" total="€123,456,789.00" items={[
      { id: 'long', label: 'A handmade notebook with a personalized cover and additional pages', value: 'Special order' },
      { id: 'reference', label: 'Reference', value: 'STUDIOORDER20261031000000042' },
      { id: 'multilingual', label: 'دفتر ملاحظات', value: 'Included' },
    ]} />
  </div>,
  play: async ({ canvasElement }) => {
    const container = within(canvasElement).getByTestId('container')
    await expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth)
    for (const item of within(container).getAllByRole('listitem')) await expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth)
  },
}

export const RightToLeft: Story = {
  render: args => <Slant dir="rtl" style={{ maxWidth: 360 }}><Receipt {...args} title="طلب الاستوديو" totalLabel="المجموع" /></Slant>,
}

export const DocsDemo = docsDemo('receipt')
