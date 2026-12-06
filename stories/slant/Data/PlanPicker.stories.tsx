import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PlanPicker, type PlanPickerProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function Controlled(props: PlanPickerProps) {
  const [value, setValue] = useState(props.value)
  return <PlanPicker {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const meta = {
  title: 'Slant/Data/PlanPicker',
  component: PlanPicker,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Plan',
    onValueChange: fn(),
    plans: [
      { id: 'solo', name: 'Solo', note: 'One seat', price: '$0' },
      { id: 'team', name: 'Team', note: 'Up to ten seats', price: '$12', period: '/ seat' },
    ],
  },
} satisfies Meta<typeof PlanPicker>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  args: { value: 'team' },
  render: args => <Controlled {...args} />,
}

// Uncontrolled: defaultValue picks the starting plan and the picker keeps the
// choice itself; the radios submit it under `name`, and the arrow keys move it.
export const Uncontrolled: Story = {
  args: { defaultValue: 'team', name: 'plan' },
  render: args => <form data-testid="form"><PlanPicker {...args} /></form>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const solo = canvas.getByRole('radio', { name: 'Solo' })
    const team = canvas.getByRole('radio', { name: 'Team' })
    // The card is what a reader clicks; the radio inside it is visually hidden.
    const card = (radio: HTMLElement) => radio.closest('.sl-radio') as HTMLElement
    const submitted = () => new FormData(canvas.getByTestId('form') as HTMLFormElement).get('plan')
    await expect(canvas.getByRole('radiogroup', { name: 'Plan' })).toBeInTheDocument()
    await expect(team).toBeChecked()
    await expect(card(team)).toHaveAttribute('data-checked')
    await expect(card(team)).toHaveAttribute('data-variant', 'card')
    await expect(submitted()).toBe('team')
    await userEvent.click(card(solo))
    await expect(solo).toBeChecked()
    await expect(card(solo)).toHaveAttribute('data-checked')
    await expect(card(team)).not.toHaveAttribute('data-checked')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('solo')
    await expect(submitted()).toBe('solo')
    await userEvent.keyboard('{ArrowDown}')
    await expect(team).toBeChecked()
    await expect(team).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('team')
  },
}

// The plan's name labels its radio; the note and the price describe it, and
// the price keeps its own classes.
export const Description: Story = {
  args: { value: 'team' },
  render: args => <Controlled {...args} />,
  play: async ({ canvasElement }) => {
    const team = within(canvasElement).getByRole('radio', { name: 'Team' })
    await expect(team).toHaveAccessibleName('Team')
    await expect(team).toHaveAccessibleDescription('Up to ten seats $12/ seat')
    const card = team.closest('.sl-radio') as HTMLElement
    await expect(card.querySelector('.sl-plan-price')).toHaveTextContent('$12/ seat')
    await expect(card.querySelector('.sl-plan-period')).toHaveTextContent('/ seat')
    await expect(card.querySelector('.sl-radio-check')).not.toBeNull()
  },
}

// Since 0.5.0 the ref reaches the radiogroup <div>; className goes on it too.
const pickerRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <PlanPicker {...args} ref={pickerRef} className="checkout-plans" defaultValue="solo" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Plan' })
    await expect(pickerRef.current).toBe(group)
    await expect(group.tagName).toBe('DIV')
    await expect(group).toHaveClass('sl-radio-group', 'sl-plan-picker', 'checkout-plans')
  },
}

export const DocsDemo = docsDemo('plan-picker')
