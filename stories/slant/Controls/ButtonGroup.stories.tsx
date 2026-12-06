import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ButtonGroup, ChevronDownIcon, Input } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Controls/ButtonGroup',
  component: ButtonGroup,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Draft actions' },
  render: args => <ButtonGroup {...args}>
    <Button>Discard</Button>
    <Button>Save draft</Button>
    <Button variant="primary">Publish</Button>
  </ButtonGroup>,
} satisfies Meta<typeof ButtonGroup>
export default meta
type Story = StoryObj<typeof meta>

// Spaced by default: a role="group" named by `label`, its buttons apart and
// not attached.
export const Spaced: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Draft actions' })
    await expect(group).toHaveClass('sl-btn-group')
    await expect(group).toHaveAttribute('data-orientation', 'horizontal')
    await expect(group).not.toHaveAttribute('data-attached')
    for (const button of within(group).getAllByRole('button')) await expect(button).not.toHaveAttribute('data-attached')
    await expect(getComputedStyle(group).columnGap).not.toBe('0px')
  },
}

// Attached: one bar, every button marked with the group's orientation; only
// the outer corners stay round and the inner borders overlap.
export const Attached: Story = {
  args: { attached: true },
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Draft actions' })
    await expect(group).toHaveAttribute('data-attached')
    await expect(getComputedStyle(group).columnGap).toBe('0px')
    const [first, middle, last] = within(group).getAllByRole('button')
    for (const button of [first, middle, last]) await expect(button).toHaveAttribute('data-attached', 'horizontal')
    await expect(getComputedStyle(first).borderStartEndRadius).toBe('0px')
    await expect(getComputedStyle(first).borderStartStartRadius).not.toBe('0px')
    await expect(getComputedStyle(middle).marginInlineStart).toBe('-1px')
    await expect(getComputedStyle(last).borderEndEndRadius).not.toBe('0px')
  },
}

// A column: attached vertically.
export const Vertical: Story = {
  args: { attached: true, orientation: 'vertical' },
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Draft actions' })
    await expect(group).toHaveAttribute('data-orientation', 'vertical')
    const [first, second] = within(group).getAllByRole('button')
    await expect(first).toHaveAttribute('data-attached', 'vertical')
    await expect(getComputedStyle(second).marginBlockStart).toBe('-1px')
  },
}

// Size and variant reach every button as defaults; a button that sets its
// own keeps it (Publish stays primary).
export const Inheritance: Story = {
  args: { size: 'sm', variant: 'ghost' },
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Draft actions' })
    const button = (name: string) => within(group).getByRole('button', { name })
    for (const name of ['Discard', 'Save draft', 'Publish']) await expect(button(name)).toHaveAttribute('data-size', 'sm')
    await expect(button('Discard')).toHaveAttribute('data-variant', 'ghost')
    await expect(button('Save draft')).toHaveAttribute('data-variant', 'ghost')
    await expect(button('Publish')).toHaveAttribute('data-variant', 'primary')
  },
}

// The parts: a separator across the bar (vertical in a row), a static text
// cell that takes the attached corners and no tab stop, and an Input joining
// the bar between buttons.
export const Parts: Story = {
  render: () => <>
    <ButtonGroup attached variant="primary" label="Merge">
      <Button>Merge</Button>
      <ButtonGroup.Separator data-testid="separator" />
      <Button icon aria-label="More merge options"><ChevronDownIcon size={14} /></Button>
    </ButtonGroup>
    <ButtonGroup attached size="sm" label="Share link">
      <ButtonGroup.Text>https://</ButtonGroup.Text>
      <Input size="sm" readOnly defaultValue="tutn.io/t/24" aria-label="Link" />
      <Button>Copy</Button>
    </ButtonGroup>
    <ButtonGroup attached orientation="vertical" label="Column">
      <Button>Up</Button>
      <ButtonGroup.Separator />
      <Button>Down</Button>
    </ButtonGroup>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const separator = canvas.getByTestId('separator')
    await expect(separator).toHaveAttribute('role', 'separator')
    await expect(separator).toHaveAttribute('aria-orientation', 'vertical')
    await expect(separator).toHaveAttribute('data-attached')
    await expect(separator).toHaveClass('sl-btn-group-separator')
    await expect(separator.getBoundingClientRect().width).toBe(1)
    const share = canvas.getByRole('group', { name: 'Share link' })
    const text = within(share).getByText('https://')
    await expect(text).toHaveClass('sl-btn-group-text')
    await expect(text).toHaveAttribute('data-attached', 'horizontal')
    await expect(text).toHaveAttribute('data-size', 'sm')
    await expect(text.tabIndex).toBe(-1)
    await expect(getComputedStyle(text).borderStartEndRadius).toBe('0px')
    const input = within(share).getByRole('textbox', { name: 'Link' })
    await expect(input).toHaveAttribute('data-attached', 'horizontal')
    await expect(getComputedStyle(input).marginInlineStart).toBe('-1px')
    const column = canvas.getByRole('group', { name: 'Column' })
    await expect(within(column).getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal')
  },
}

// The ref reaches the group element, and className and attributes land on it.
const groupRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <ButtonGroup {...args} ref={groupRef} className="actions" data-testid="actions"><Button>Save</Button></ButtonGroup>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Draft actions' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-btn-group', 'actions')
    await expect(group).toHaveAttribute('data-testid', 'actions')
  },
}

export const DocsDemo = docsDemo('button-group')
