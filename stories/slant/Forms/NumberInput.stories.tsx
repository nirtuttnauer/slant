import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, NumberInput, type NumberInputProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Most stories hold the value themselves, as a controlled caller would.
function Controlled(props: NumberInputProps) {
  const [value, setValue] = useState(props.value)
  return <NumberInput {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const meta = {
  title: 'Slant/Forms/NumberInput',
  component: NumberInput,
  tags: ['slant'],
  ...slantStory,
  args: { value: 4, onValueChange: fn(), min: 0, max: 10, 'aria-label': 'Agents', style: { maxWidth: 200 } },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof NumberInput>
export default meta
type Story = StoryObj<typeof meta>

const spinbutton = (canvasElement: HTMLElement, name = 'Agents') =>
  within(canvasElement).getByRole<HTMLInputElement>('spinbutton', { name })

export const Playground: Story = {}

// The input is a text field with the spinbutton role and the value, limits
// and a decimal keypad on it.
export const Semantics: Story = {
  play: async ({ canvasElement }) => {
    const input = spinbutton(canvasElement)
    await expect(input).toHaveAttribute('type', 'text')
    await expect(input).toHaveAttribute('inputmode', 'decimal')
    await expect(input).toHaveAttribute('aria-valuenow', '4')
    await expect(input).toHaveAttribute('aria-valuemin', '0')
    await expect(input).toHaveAttribute('aria-valuemax', '10')
    await expect(input).not.toHaveAttribute('aria-valuetext')
    await expect(input).not.toHaveAttribute('name')
    await expect(input).toHaveValue('4')
    await expect(input.closest('.sl-input-group')).toHaveClass('sl-number-input')
  },
}

// ArrowUp and ArrowDown step by `step`, Page Up and Down by ten steps, Home
// and End jump to the limits, and every step clamps to them.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    input.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(5)
    await expect(input).toHaveValue('5')
    await expect(input).toHaveAttribute('aria-valuenow', '5')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    await userEvent.keyboard('{PageUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await userEvent.keyboard('{ArrowUp}')
    await expect(input).toHaveValue('10')
    await userEvent.keyboard('{PageDown}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await userEvent.keyboard('{End}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await userEvent.keyboard('{Home}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await expect(input).toHaveAttribute('aria-valuenow', '0')
    // ArrowUp at 10 and ArrowDown at 0 changed nothing, so no extra calls.
    await expect(args.onValueChange).toHaveBeenCalledTimes(7)
  },
}

// With no limits, Home and End are the caret's again, and `largeStep` sets
// what the page keys move by.
export const LargeStep: Story = {
  name: 'Large step and no limits',
  args: { min: undefined, max: undefined, step: 2, largeStep: 5, value: 10 },
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    await expect(input).not.toHaveAttribute('aria-valuemin')
    input.focus()
    await userEvent.keyboard('{PageUp}')
    // 10 + 5 snaps to the step of 2: 15 is halfway, and rounds up to 16.
    await expect(args.onValueChange).toHaveBeenLastCalledWith(16)
    await userEvent.keyboard('{ArrowDown}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(14)
    await userEvent.keyboard('{Home}{End}')
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    await expect(input).toHaveValue('14')
  },
}

// Typing is a draft: nothing is reported until Enter or blur commits it,
// clamped and snapped. An empty draft commits null; one that isn't a number
// puts the last value back.
export const Typing: Story = {
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    await userEvent.clear(input)
    await userEvent.type(input, '7.6')
    await expect(input).toHaveValue('7.6')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(8)
    await expect(input).toHaveValue('8')
    await expect(input).toHaveFocus()

    // Over the top: clamped to max on blur.
    await userEvent.clear(input)
    await userEvent.type(input, '42')
    await userEvent.tab()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await expect(input).toHaveValue('10')

    // Not a number: the last value comes back, and nothing is reported.
    await userEvent.clear(input)
    await userEvent.type(input, 'lots{Enter}')
    await expect(input).toHaveValue('10')
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)

    // Arrow keys step from what was typed.
    await userEvent.clear(input)
    await userEvent.type(input, '3{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)

    // Empty: null, and the value attributes go.
    await userEvent.clear(input)
    await userEvent.tab()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(input).toHaveValue('')
    await expect(input).not.toHaveAttribute('aria-valuenow')
  },
}

// Commits snap to the step counted from `min`, and steps round away float noise.
export const Snapping: Story = {
  args: { value: 0.1, min: undefined, max: 1, step: 0.1 },
  render: args => <>
    <Controlled {...args} />
    <Controlled {...args} aria-label="Hours" value={1} min={1} max={undefined} step={0.5} />
  </>,
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    input.focus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0.3)
    await expect(input).toHaveValue('0.3')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)

    // From min = 1 in halves: 2.2 is nearest 2, 2.3 nearest 2.5.
    const hours = spinbutton(canvasElement, 'Hours')
    await userEvent.clear(hours)
    await userEvent.type(hours, '2.2{Enter}')
    await expect(hours).toHaveValue('2')
    await userEvent.clear(hours)
    await userEvent.type(hours, '2.3{Enter}')
    await expect(hours).toHaveValue('2.5')
    await userEvent.clear(hours)
    await userEvent.type(hours, '-4{Enter}')
    await expect(hours).toHaveValue('1')
  },
}

// Each size is a step on the control-height scale; the stepper pair fits
// inside it rather than stretching it.
export const Sizes: Story = {
  render: args => <>
    {(['sm', 'md', 'lg'] as const).map(size => <Controlled key={size} {...args} size={size} aria-label={`Size ${size}`} />)}
  </>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const group = spinbutton(canvasElement, `Size ${size}`).closest('.sl-input-group') as HTMLElement
      const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
      await expect(group).toHaveAttribute('data-size', size)
      await expect(group.getBoundingClientRect().height).toBe(height)
    }
  },
}

// From an empty field the first step lands on 0, or on the nearest limit.
export const FromEmpty: Story = {
  name: 'From empty',
  args: { value: null, min: 2 },
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    await expect(input).toHaveValue('')
    await expect(input).not.toHaveAttribute('aria-valuenow')
    input.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
  },
}

// The stepper buttons: named from messages, out of the tab order, they leave
// focus where it was, and each disables at its limit.
export const Steppers: Story = {
  args: { value: 9 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = spinbutton(canvasElement)
    const increase = canvas.getByRole('button', { name: 'Increase' })
    const decrease = canvas.getByRole('button', { name: 'Decrease' })
    await expect(increase).toHaveAttribute('tabindex', '-1')
    await expect(decrease).toHaveAttribute('tabindex', '-1')
    await expect(increase).toBeEnabled()
    await userEvent.click(increase)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await expect(increase).toBeDisabled()
    await expect(increase).not.toHaveFocus()
    await expect(input).toHaveValue('10')
    // With the input focused, a click keeps focus there.
    input.focus()
    await userEvent.click(decrease)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(9)
    await expect(input).toHaveFocus()
    await expect(increase).toBeEnabled()
    await userEvent.keyboard('{Home}')
    await expect(decrease).toBeDisabled()
  },
}

// Custom stepper names, and a top limit off the step: the last step that
// fits is the top, so Increase disables there.
export const StepperLabels: Story = {
  name: 'Stepper labels and an off-step limit',
  args: { value: 10, step: 5, max: 13, incrementLabel: 'More agents', decrementLabel: 'Fewer agents' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'More agents' })).toBeDisabled()
    await userEvent.click(canvas.getByRole('button', { name: 'Fewer agents' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(5)
    const input = spinbutton(canvasElement)
    input.focus()
    await userEvent.keyboard('{End}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
  },
}

// Read-only: the keys and the steppers change nothing.
export const ReadOnly: Story = {
  name: 'Read-only',
  args: { readOnly: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = spinbutton(canvasElement)
    await expect(input).toHaveAttribute('readonly')
    await expect(canvas.getByRole('button', { name: 'Increase' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Decrease' })).toBeDisabled()
    input.focus()
    await userEvent.keyboard('{ArrowUp}{PageDown}{End}')
    await expect(input).toHaveValue('4')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Formatted while blurred (and read as aria-valuetext), plain while focused.
export const Formatted: Story = {
  args: { value: 1200, min: 0, max: undefined, step: 50, locale: 'en-US', formatOptions: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, 'aria-label': 'Budget' },
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement, 'Budget')
    await expect(input).toHaveValue('$1,200')
    await expect(input).toHaveAttribute('aria-valuetext', '$1,200')
    await expect(input).toHaveAttribute('aria-valuenow', '1200')
    await userEvent.click(input)
    await expect(input).toHaveValue('1200')
    await userEvent.keyboard('{ArrowUp}')
    await expect(input).toHaveValue('1250')
    await expect(input).toHaveAttribute('aria-valuetext', '$1,250')
    // Typed with a group separator, read in the locale.
    await userEvent.clear(input)
    await userEvent.type(input, '2,010')
    await userEvent.tab()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2000)
    await expect(input).toHaveValue('$2,000')
  },
}

// A `name` submits the committed number through a hidden input (empty while
// null); the visible input has none. A disabled field submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form>
    <Controlled {...args} name="agents" />
    <Controlled {...args} aria-label="Reviewers" name="reviewers" value={null} />
    <Controlled {...args} aria-label="Seats" name="seats" disabled />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(new FormData(form).get('agents')).toBe('4')
    await expect(new FormData(form).get('reviewers')).toBe('')
    await expect(new FormData(form).has('seats')).toBe(false)
    const input = spinbutton(canvasElement)
    input.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(new FormData(form).get('agents')).toBe('5')
    await userEvent.clear(input)
    await userEvent.type(input, '8{Enter}')
    await expect(new FormData(form).get('agents')).toBe('8')
    await expect(spinbutton(canvasElement, 'Seats')).toBeDisabled()
    await expect(within(canvasElement).getAllByRole('button', { name: 'Increase' })[2]).toBeDisabled()
  },
}

// In a Field: the label names it, the description and error describe it, and
// the field's invalid, required and disabled states reach the input and the steppers.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <>
    <Field invalid required>
      <Field.Label>Parallel agents</Field.Label>
      <Controlled {...args} aria-label={undefined} />
      <Field.Description>Up to ten at once.</Field.Description>
      <Field.Error>Pick at least one.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Seats</Field.Label>
      <Controlled {...args} aria-label={undefined} />
    </Field>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = spinbutton(canvasElement, 'Parallel agents')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toBeRequired()
    await expect(input).toHaveAccessibleDescription('Up to ten at once. Pick at least one.')
    await expect(canvas.getByText('Parallel agents').closest('label')).toHaveAttribute('for', input.id)
    const seats = spinbutton(canvasElement, 'Seats')
    await expect(seats).toBeDisabled()
    const [, increase] = canvas.getAllByRole('button', { name: 'Increase' })
    await expect(increase).toBeDisabled()
  },
}

// Uncontrolled: no `value`, so the field keeps its own, from `defaultValue`.
export const Uncontrolled: Story = {
  render: args => <NumberInput {...args} value={undefined} defaultValue={3} />,
  play: async ({ canvasElement, args }) => {
    const input = spinbutton(canvasElement)
    await expect(input).toHaveValue('3')
    input.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(input).toHaveValue('4')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Decrease' }))
    await expect(input).toHaveValue('3')
  },
}

// The ref and other attributes reach the visible input; className and style the group.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <NumberInput {...args} ref={inputRef} className="agents" data-testid="agents" />,
  play: async ({ canvasElement }) => {
    const input = spinbutton(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'agents')
    await expect(input).not.toHaveClass('agents')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-number-input', 'agents')
    await expect(group.style.maxWidth).toBe('200px')
  },
}

export const DocsDemo = docsDemo('number-input')
