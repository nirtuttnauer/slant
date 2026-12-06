import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Row, Separator, Slant, Stack, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Layout/Separator',
  component: Separator,
  tags: ['slant'],
  ...slantStory,
  render: args => <Stack><Text>Checkpoints are saved every few minutes.</Text><Separator {...args} /><Text>Handoffs carry the next step.</Text></Stack>,
} satisfies Meta<typeof Separator>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// decorative (the default) is role="none" and never carries aria-orientation;
// decorative={false} is a separator, with aria-orientation only when vertical
// (horizontal is the role's default).
export const Roles: Story = {
  render: () => <Stack>
    <Separator data-testid="plain" />
    <Separator decorative={false} data-testid="announced" />
    <Row style={{ height: 40 }}>
      <Text>Edit</Text>
      <Separator orientation="vertical" data-testid="plain-vertical" />
      <Text>Share</Text>
      <Separator orientation="vertical" decorative={false} data-testid="announced-vertical" />
      <Text>Delete</Text>
    </Row>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const id of ['plain', 'plain-vertical']) {
      await expect(canvas.getByTestId(id)).toHaveAttribute('role', 'none')
      await expect(canvas.getByTestId(id)).not.toHaveAttribute('aria-orientation')
    }
    const separators = canvas.getAllByRole('separator')
    await expect(separators).toEqual([canvas.getByTestId('announced'), canvas.getByTestId('announced-vertical')])
    await expect(canvas.getByTestId('announced')).not.toHaveAttribute('aria-orientation')
    await expect(canvas.getByTestId('announced-vertical')).toHaveAttribute('aria-orientation', 'vertical')
    await expect(canvas.getByTestId('announced')).toHaveAttribute('data-orientation', 'horizontal')
    await expect(canvas.getByTestId('announced-vertical')).toHaveAttribute('data-orientation', 'vertical')
  },
}

// A horizontal rule spans its container one pixel high; a vertical one is one
// pixel wide and stretches to its flex parent's height, even in a row that
// centres its items.
export const Sizes: Story = {
  render: () => <Stack style={{ alignItems: 'center' }} data-testid="column">
    <Separator data-testid="horizontal" />
    <Row align="center" style={{ height: 48 }} data-testid="row">
      <Button size="sm" variant="ghost">Edit</Button>
      <Separator orientation="vertical" data-testid="vertical" />
      <Button size="sm" variant="ghost">Share</Button>
    </Row>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const horizontal = canvas.getByTestId('horizontal').getBoundingClientRect()
    const vertical = canvas.getByTestId('vertical').getBoundingClientRect()
    await expect(horizontal.height).toBe(1)
    await expect(horizontal.width).toBe(canvas.getByTestId('column').getBoundingClientRect().width)
    await expect(vertical.width).toBe(1)
    await expect(vertical.height).toBe(canvas.getByTestId('row').getBoundingClientRect().height)
    await expect(getComputedStyle(canvas.getByTestId('vertical')).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
  },
}

// With a label, the line is drawn on both sides of it and the label sits in
// the middle, read as text while the separator is decorative.
export const Labelled: Story = {
  render: () => <Stack style={{ width: 320 }}>
    <Button variant="secondary">Continue with a passkey</Button>
    <Separator data-testid="or">or</Separator>
    <Button variant="ghost">Use a one-time code</Button>
  </Stack>,
  play: async ({ canvasElement }) => {
    const separator = within(canvasElement).getByTestId('or')
    const label = separator.querySelector('.sl-separator-label') as HTMLElement
    await expect(separator).toHaveAttribute('data-label')
    await expect(label).toHaveTextContent('or')
    const box = separator.getBoundingClientRect(), text = label.getBoundingClientRect()
    await expect(Math.abs((text.left + text.right) / 2 - (box.left + box.right) / 2)).toBeLessThanOrEqual(1)
    for (const side of ['::before', '::after']) {
      const line = getComputedStyle(separator, side)
      await expect(line.height).toBe('1px')
      await expect(Number.parseFloat(line.width)).toBeGreaterThan(100)
    }
    await expect(getComputedStyle(separator).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  },
}

// Right to left, the layout mirrors: in a row the separator still sits between
// its neighbours, which now run from the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl">
    <Row style={{ height: 40 }}>
      <Text>Edit</Text>
      <Separator orientation="vertical" decorative={false} />
      <Text>Delete</Text>
    </Row>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const edit = canvas.getByText('Edit').getBoundingClientRect()
    const rule = canvas.getByRole('separator').getBoundingClientRect()
    const remove = canvas.getByText('Delete').getBoundingClientRect()
    await expect(rule.left).toBeGreaterThanOrEqual(remove.right)
    await expect(edit.left).toBeGreaterThanOrEqual(rule.right)
  },
}

// The ref reaches the root, and className, style and other attributes land on it.
const ref = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <Separator ref={ref} className="rule" style={{ marginBlock: 8 }} id="rule" />,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('#rule')
    await expect(ref.current).toBe(root)
    await expect(root).toHaveClass('sl-separator', 'rule')
    await expect(root).toHaveStyle({ marginTop: '8px' })
  },
}

export const DocsDemo = docsDemo('separator')
