import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, RadioGroup, Slant, type RadioGroupProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function Controlled(props: RadioGroupProps) {
  const [value, setValue] = useState(props.value)
  return <RadioGroup {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

// The label a reader clicks: the native radio inside it is visually hidden.
const labelOf = (input: HTMLElement) => input.closest('label') as HTMLLabelElement

const reviewers = [
  { value: 'anyone', label: 'Anyone on the team' },
  { value: 'owners', label: 'Code owners', description: 'From the CODEOWNERS file' },
  { value: 'two', label: 'Two approvals', description: 'On the Team plan', disabled: true },
  { value: 'lead', label: 'The tech lead' },
]

// A small picture per layout, for the media cards. Decorative.
function Picture({ bars }: { bars: number }) {
  return <svg viewBox="0 0 120 56" width="100%" aria-hidden="true" focusable="false" style={{ display: 'block' }}>
    {[0, 1, 2, 3].slice(0, bars).map(row =>
      <rect key={row} x={16} y={10 + row * 10} width={68 - row * 10} height={5} rx={2} style={{ fill: row === 0 ? 'var(--sl-accent)' : 'var(--sl-line-strong)' }} />)}
  </svg>
}

const layouts = [
  { value: 'list', label: 'List', description: 'One task per row', media: <Picture bars={4} /> },
  { value: 'board', label: 'Board', description: 'Columns by status', media: <Picture bars={3} /> },
  { value: 'timeline', label: 'Timeline', description: 'Bars across weeks', media: <Picture bars={2} /> },
]

const meta = {
  title: 'Slant/Forms/RadioGroup',
  component: RadioGroup,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Reviewers', options: reviewers, value: 'anyone', onValueChange: fn() },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof RadioGroup>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Horizontal: Story = { args: { orientation: 'horizontal', size: 'sm' } }
export const Cards: Story = { args: { variant: 'card' } }

// The arrow keys move the choice and skip the disabled radio; they wrap at the ends.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const anyone = canvas.getByRole('radio', { name: 'Anyone on the team' })
    const owners = canvas.getByRole('radio', { name: 'Code owners' })
    const lead = canvas.getByRole('radio', { name: 'The tech lead' })
    anyone.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(owners).toBeChecked()
    await expect(owners).toHaveFocus()
    await expect(labelOf(owners)).toHaveAttribute('data-checked')
    await expect(labelOf(anyone)).not.toHaveAttribute('data-checked')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('owners')
    await userEvent.keyboard('{ArrowDown}')
    await expect(lead).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('lead')
    await userEvent.keyboard('{ArrowDown}')
    await expect(anyone).toBeChecked()
    await userEvent.keyboard('{ArrowUp}')
    await expect(lead).toBeChecked()
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
  },
}

// Tab enters the group at the chosen radio, not the first, and leaves it in one step.
export const TabStop: Story = {
  name: 'Tab stop',
  args: { value: 'owners' },
  render: args => <>
    <Button variant="secondary">Before</Button>
    <Controlled {...args} />
    <Button variant="secondary">After</Button>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(canvas.getByRole('radio', { name: 'Code owners' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// A click anywhere on an item's label chooses it; a disabled one ignores it.
export const Click: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('radiogroup', { name: 'Reviewers' })).toHaveClass('sl-radio-group')
    const owners = canvas.getByRole('radio', { name: 'Code owners' })
    await userEvent.click(labelOf(owners))
    await expect(owners).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('owners')
    const two = canvas.getByRole('radio', { name: 'Two approvals' })
    await expect(two).toBeDisabled()
    await expect(labelOf(two)).toHaveAttribute('data-disabled')
    await userEvent.click(labelOf(two))
    await expect(owners).toBeChecked()
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// The label alone names each radio; the description and the aside describe it.
export const CardAside: Story = {
  name: 'Card with aside',
  render: args => <Controlled {...args} label="Plan" value="studio" options={undefined} variant="card">
    <RadioGroup.Item value="solo" description="One workspace" aside="Free">Solo</RadioGroup.Item>
    <RadioGroup.Item value="studio" description="Unlimited workspaces" aside="$12/mo">Studio</RadioGroup.Item>
    <RadioGroup.Item value="team" description="Shared libraries" aside="$29/mo">Team</RadioGroup.Item>
  </Controlled>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const studio = canvas.getByRole('radio', { name: 'Studio' })
    await expect(studio).toHaveAccessibleName('Studio')
    await expect(studio).toHaveAccessibleDescription('Unlimited workspaces $12/mo')
    await expect(labelOf(studio)).toHaveAttribute('data-variant', 'card')
    await expect(labelOf(studio).querySelector('.sl-radio-check')).not.toBeNull()
    const team = canvas.getByRole('radio', { name: 'Team' })
    await userEvent.click(labelOf(team).querySelector('.sl-radio-aside') as HTMLElement)
    await expect(team).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('team')
    await expect(labelOf(team).querySelector('.sl-radio-check')).not.toBeNull()
    await expect(labelOf(studio).querySelector('.sl-radio-check')).toBeNull()
  },
}

// Choice cards: a picture on each, the cards in equal columns across the row,
// a check on the chosen one, and the arrow keys still move the choice.
export const MediaCards: Story = {
  name: 'Media cards',
  args: { label: 'Layout', options: layouts, value: 'board', variant: 'card', orientation: 'horizontal' },
  render: args => <div style={{ width: 560 }}><Controlled {...args} /></div>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const board = canvas.getByRole('radio', { name: 'Board' })
    const timeline = canvas.getByRole('radio', { name: 'Timeline' })
    const cards = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-radio'))
    await expect(cards).toHaveLength(3)
    for (const card of cards) {
      await expect(card).toHaveAttribute('data-media')
      await expect(card.querySelector('.sl-radio-media')).not.toBeNull()
    }
    const widths = cards.map(card => Math.round(card.getBoundingClientRect().width))
    await expect(new Set(widths).size).toBe(1)
    await expect(cards[0].getBoundingClientRect().top).toBe(cards[2].getBoundingClientRect().top)
    await expect(board).toHaveAccessibleName('Board')
    await expect(canvasElement.querySelectorAll('.sl-radio-check')).toHaveLength(1)
    await expect(labelOf(board).querySelector('.sl-radio-check')).not.toBeNull()
    // The mark, and its check, sit in the card's top inline-end corner.
    const mark = labelOf(board).querySelector('.sl-radio-mark') as HTMLElement
    const card = labelOf(board).getBoundingClientRect()
    await expect(mark.getBoundingClientRect().right).toBeGreaterThan(card.right - 40)
    await expect(mark.getBoundingClientRect().top).toBeLessThan(card.top + 40)
    board.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(timeline).toBeChecked()
    await expect(timeline).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('timeline')
    await expect(labelOf(timeline).querySelector('.sl-radio-check')).not.toBeNull()
    await expect(labelOf(board).querySelector('.sl-radio-check')).toBeNull()
  },
}

// Under RTL the media card's mark moves to the other corner: its inline end is the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: MediaCards.args,
  render: args => <Slant dir="rtl"><div style={{ width: 560 }}><Controlled {...args} /></div></Slant>,
  play: async ({ canvasElement }) => {
    const board = labelOf(within(canvasElement).getByRole('radio', { name: 'Board' }))
    const mark = board.querySelector('.sl-radio-mark') as HTMLElement
    await expect(mark.getBoundingClientRect().left).toBeLessThan(board.getBoundingClientRect().left + 40)
  },
}

// Required and invalid land on the radiogroup; required reaches the radios too,
// so the form's own validation asks for a choice.
export const RequiredInvalid: Story = {
  name: 'Required and invalid',
  args: { required: true, invalid: true },
  render: args => <form><RadioGroup {...args} value={undefined} /></form>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('radiogroup', { name: 'Reviewers' })
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(group).toHaveAttribute('aria-required', 'true')
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByRole('radio', { name: 'Code owners' })).toBeRequired()
    await expect(form.checkValidity()).toBe(false)
    await userEvent.click(labelOf(canvas.getByRole('radio', { name: 'Code owners' })))
    await expect(form.checkValidity()).toBe(true)
  },
}

// The radios submit the chosen value under `name`, also from outside the form
// with `form`; a disabled group submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  args: { name: 'reviewers' },
  render: args => <>
    <form id="review-form"><RadioGroup {...args} value={undefined} defaultValue="owners" /></form>
    <RadioGroup label="Merge" name="merge" form="review-form" defaultValue="squash" options={[{ value: 'squash', label: 'Squash' }, { value: 'rebase', label: 'Rebase' }]} />
    <form id="locked-form"><RadioGroup label="Locked" name="locked" defaultValue="on" disabled options={[{ value: 'on', label: 'On' }]} /></form>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvasElement.querySelector('#review-form') as HTMLFormElement
    await expect(new FormData(form).get('reviewers')).toBe('owners')
    await expect(new FormData(form).get('merge')).toBe('squash')
    await userEvent.click(labelOf(canvas.getByRole('radio', { name: 'The tech lead' })))
    await expect(new FormData(form).get('reviewers')).toBe('lead')
    await userEvent.click(labelOf(canvas.getByRole('radio', { name: 'Rebase' })))
    await expect(new FormData(form).get('merge')).toBe('rebase')
    await expect(new FormData(canvasElement.querySelector('#locked-form') as HTMLFormElement).get('locked')).toBeNull()
  },
}

// Without a name, each group gets its own, so two groups never share the arrow keys.
export const GeneratedName: Story = {
  name: 'Generated name',
  render: args => <>
    <RadioGroup {...args} value={undefined} defaultValue="anyone" />
    <RadioGroup {...args} value={undefined} label="Backup reviewers" defaultValue="lead" />
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = canvas.getByRole('radiogroup', { name: 'Reviewers' })
    const second = canvas.getByRole('radiogroup', { name: 'Backup reviewers' })
    const nameOf = (group: HTMLElement) => (group.querySelector('input') as HTMLInputElement).name
    await expect(nameOf(first)).not.toBe('')
    await expect(nameOf(first)).not.toBe(nameOf(second))
    await expect(within(first).getByRole('radio', { name: 'Anyone on the team' })).toBeChecked()
    await expect(within(second).getByRole('radio', { name: 'The tech lead' })).toBeChecked()
  },
}

// Uncontrolled: the group keeps its own choice from `defaultValue`.
export const Uncontrolled: Story = {
  args: { defaultValue: 'lead' },
  render: args => <RadioGroup {...args} value={undefined} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('radio', { name: 'The tech lead' })).toBeChecked()
    await userEvent.click(labelOf(canvas.getByRole('radio', { name: 'Anyone on the team' })))
    await expect(canvas.getByRole('radio', { name: 'Anyone on the team' })).toBeChecked()
    await expect(canvas.getByRole('radio', { name: 'The tech lead' })).not.toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('anyone')
  },
}

// In a Field the field's label names the group (the label has no `for`), the
// description and error describe it, and the radios keep their own ids.
export const InAField: Story = {
  name: 'In a Field',
  render: args => <Field invalid required>
    <Field.Label>Reviewers</Field.Label>
    <RadioGroup {...args} label={undefined} value={undefined} />
    <Field.Description>Who must approve before a merge.</Field.Description>
    <Field.Error>Choose who reviews.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('radiogroup', { name: 'Reviewers' })
    const label = canvasElement.querySelector('.sl-field-label') as HTMLLabelElement
    await expect(label).not.toHaveAttribute('for')
    await expect(group).toHaveAttribute('aria-labelledby', label.id)
    await expect(group).not.toHaveAttribute('aria-label')
    await expect(group).toHaveAccessibleDescription('Who must approve before a merge. Choose who reviews.')
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(group).toHaveAttribute('aria-required', 'true')
    const owners = canvas.getByRole('radio', { name: 'Code owners' })
    await expect(owners.id).not.toMatch(/-control$/)
    await expect(owners).toHaveAccessibleDescription('From the CODEOWNERS file')
  },
}

// The group's ref reaches the radiogroup; an item's ref and attributes reach its
// radio, and its className and style the label.
const groupRef = createRef<HTMLDivElement>()
const itemRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <RadioGroup ref={groupRef} label="Merge" defaultValue="squash" onValueChange={args.onValueChange} className="merge" data-testid="merge">
    <RadioGroup.Item ref={itemRef} value="squash" data-testid="squash" className="squash" style={{ maxWidth: 240 }}>Squash</RadioGroup.Item>
    <RadioGroup.Item value="rebase">Rebase</RadioGroup.Item>
  </RadioGroup>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('radiogroup', { name: 'Merge' })
    const squash = canvas.getByRole('radio', { name: 'Squash' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-radio-group', 'merge')
    await expect(group).toHaveAttribute('data-testid', 'merge')
    await expect(itemRef.current).toBe(squash)
    await expect(squash).toHaveAttribute('data-testid', 'squash')
    await expect(labelOf(squash)).toHaveClass('sl-radio', 'squash')
    await expect(labelOf(squash).style.maxWidth).toBe('240px')
  },
}

export const DocsDemo = docsDemo('radio-group')
