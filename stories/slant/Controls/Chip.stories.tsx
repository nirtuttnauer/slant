import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Chip, Row, Slant } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { slantStory } from '../../support/slant'

const indicators = ['none', 'dots', 'pixel', 'pulse', 'check'] as const

const meta = {
  title: 'Slant/Controls/Chip',
  component: Chip,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Indexing', tone: 'accent', indicator: 'pulse' },
} satisfies Meta<typeof Chip>
export default meta
type Story = StoryObj<typeof meta>

// Without onClick the chip is a plain span carrying its tone.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).toBeNull()
    const chip = within(canvasElement).getByText('Indexing')
    await expect(chip.tagName).toBe('SPAN')
    await expect(chip).toHaveAttribute('data-tone', 'accent')
    await expect(chip).not.toHaveAttribute('aria-pressed')
  },
}

export const Indicators: Story = {
  render: args => <Row>{indicators.map(indicator => <Chip key={indicator} {...args} indicator={indicator}>{indicator}</Chip>)}</Row>,
}

// With onClick the chip is a button, and the ref reaches it.
export const Pressable: Story = {
  args: { onClick: fn(), indicator: 'check', tone: 'success', children: 'Tests passed' },
  // The ref marks the element it receives, so the test can see where it landed.
  render: args => <Chip {...args} ref={element => element?.setAttribute('data-ref', '')} />,
  play: async ({ args, canvasElement }) => {
    const chip = within(canvasElement).getByRole('button', { name: 'Tests passed' })
    await expect(chip).toHaveAttribute('data-ref')
    await expect(chip).not.toHaveAttribute('aria-pressed')
    await userEvent.click(chip)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

// Selectable: a toggle button with aria-pressed. Selected, it shows the check
// (unless an indicator is set) and data-selected; a click, Space or Enter
// flips it, and onClick still runs first.
export const Selectable: Story = {
  args: { tone: 'neutral', children: 'Design', onSelectedChange: fn(), onClick: fn() },
  render: function Render(args) {
    const [selected, setSelected] = useState(false)
    return <Row>
      <Chip {...args} indicator={undefined} selected={selected} onSelectedChange={next => { setSelected(next); args.onSelectedChange?.(next) }} />
      <Chip defaultSelected indicator="pixel">Web</Chip>
    </Row>
  },
  play: async ({ args, canvasElement }) => {
    const chip = within(canvasElement).getByRole('button', { name: 'Design' })
    await expect(chip).toHaveAttribute('aria-pressed', 'false')
    await expect(chip).not.toHaveAttribute('data-selected')
    await expect(chip.querySelector('svg')).toBeNull()
    await userEvent.click(chip)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith(true)
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
    await expect(chip).toHaveAttribute('data-selected', '')
    await expect(chip.querySelector('svg')).not.toBeNull()
    await userEvent.keyboard(' ')
    await expect(chip).toHaveAttribute('aria-pressed', 'false')
    await userEvent.keyboard('{Enter}')
    await expect(chip).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onSelectedChange).toHaveBeenCalledTimes(3)
    // Uncontrolled, from defaultSelected; its own indicator replaces the check.
    const web = within(canvasElement).getByRole('button', { name: 'Web' })
    await expect(web).toHaveAttribute('aria-pressed', 'true')
    await expect(web.querySelector('.sl-pixel')).not.toBeNull()
    await userEvent.click(web)
    await expect(web).toHaveAttribute('aria-pressed', 'false')
  },
}

// Removable: a span with the text and a × button named "Remove Design". A
// click on it, or Backspace or Delete while it has focus, calls onRemove.
export const Removable: Story = {
  args: { indicator: 'none', tone: 'neutral', children: 'Design', onRemove: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const remove = canvas.getByRole('button', { name: 'Remove Design' })
    await expect(canvas.getAllByRole('button')).toEqual([remove])
    const chip = remove.closest('.sl-chip') as HTMLElement
    await expect(chip.tagName).toBe('SPAN')
    await expect(chip).toHaveAttribute('data-removable')
    await expect(remove).toHaveClass('sl-chip-remove')
    await userEvent.click(remove)
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    remove.focus()
    await userEvent.keyboard('{Backspace}')
    await expect(args.onRemove).toHaveBeenCalledTimes(2)
    await userEvent.keyboard('{Delete}')
    await expect(args.onRemove).toHaveBeenCalledTimes(3)
    await userEvent.keyboard('a')
    await expect(args.onRemove).toHaveBeenCalledTimes(3)
  },
}

// A chip that removes itself from a list, with `removeLabel` translating the
// button's name; the root's messages.remove does the same for every chip.
export const RemoveFromList: Story = {
  name: 'Remove from a list',
  render: function Render() {
    const [tags, setTags] = useState(['urgent', 'web'])
    return <Row>
      {tags.map(tag => <Chip key={tag} removeLabel="Retirer" onRemove={() => setTags(tags.filter(item => item !== tag))}>{tag}</Chip>)}
      <Slant messages={{ remove: 'Quitar' }}><Chip onRemove={() => undefined}>ios</Chip></Slant>
    </Row>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Retirer urgent' }))
    await expect(canvas.queryByText('urgent')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Retirer web' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Quitar ios' })).toBeVisible()
  },
}

// Selectable and removable: a span holding two sibling buttons, never one in
// the other. Backspace or Delete on the chip's own button removes it too, and
// the ref still reaches the outer span.
const bothRef = createRef<HTMLElement>()
export const SelectableAndRemovable: Story = {
  name: 'Selectable and removable',
  args: { tone: 'neutral', children: 'Design', defaultSelected: true, onSelectedChange: fn(), onRemove: fn() },
  render: args => <Chip {...args} indicator={undefined} ref={bothRef} className="filter" data-testid="design" />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const main = canvas.getByRole('button', { name: 'Design' })
    const remove = canvas.getByRole('button', { name: 'Remove Design' })
    const chip = canvas.getByTestId('design')
    await expect(bothRef.current).toBe(chip)
    await expect(chip.tagName).toBe('SPAN')
    await expect(chip).toHaveClass('sl-chip', 'filter')
    await expect(chip).toHaveAttribute('data-selected')
    await expect(main).toHaveClass('sl-chip-main')
    await expect(main.parentElement).toBe(chip)
    await expect(remove.parentElement).toBe(chip)
    await expect(chip.querySelectorAll('button button')).toHaveLength(0)
    await expect(main).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(main)
    await expect(main).toHaveAttribute('aria-pressed', 'false')
    await expect(chip).not.toHaveAttribute('data-selected')
    await expect(args.onSelectedChange).toHaveBeenLastCalledWith(false)
    await expect(args.onRemove).not.toHaveBeenCalled()
    main.focus()
    await userEvent.keyboard('{Delete}')
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    await userEvent.tab()
    await expect(remove).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onRemove).toHaveBeenCalledTimes(2)
    await expect(main).toHaveAttribute('aria-pressed', 'false')
  },
}

// Clickable and removable: the same two-button shape, with onClick on the chip's own button.
export const ClickableAndRemovable: Story = {
  name: 'Clickable and removable',
  args: { indicator: 'pixel', tone: 'accent', children: 'Running', onClick: fn(), onRemove: fn() },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const main = canvas.getByRole('button', { name: 'Running' })
    await expect(main).not.toHaveAttribute('aria-pressed')
    await userEvent.click(main)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Backspace}')
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Running' }))
    await expect(args.onRemove).toHaveBeenCalledTimes(2)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

// Disabled: neither button responds, and the chip dims.
export const Disabled: Story = {
  args: { indicator: 'none', tone: 'neutral', children: 'Design', selected: false, onSelectedChange: fn(), onRemove: fn(), disabled: true },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'Design' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Remove Design' })).toBeDisabled()
    await userEvent.click(canvas.getByRole('button', { name: 'Design' }))
    await expect(args.onSelectedChange).not.toHaveBeenCalled()
    await expect(canvas.getByRole('button', { name: 'Design' }).closest('.sl-chip')).toHaveAttribute('data-disabled')
  },
}
