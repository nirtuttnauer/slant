import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox, CheckboxGroup, Field, type CheckboxProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Most stories hold the box's state themselves, as a controlled caller would.
function Controlled(props: CheckboxProps) {
  const [checked, setChecked] = useState(props.checked)
  return <Checkbox {...props} checked={checked} onCheckedChange={next => { setChecked(next); props.onCheckedChange?.(next) }} />
}

// The label a reader clicks: the native box inside it is visually hidden.
const labelOf = (input: HTMLElement) => input.closest('label') as HTMLLabelElement

const channels = [
  { value: 'email', label: 'Email', description: 'A digest every morning' },
  { value: 'push', label: 'Push', description: 'On your phone, as it happens' },
  { value: 'sms', label: 'SMS', description: 'Only for outages', disabled: true },
  { value: 'slack', label: 'Slack', description: 'In the #reviews channel' },
]

// A required agreement in a Field: invalid until it is checked.
function AgreeField() {
  const [agreed, setAgreed] = useState(false)
  return <Field invalid={!agreed} required>
    <Checkbox checked={agreed} onCheckedChange={setAgreed}>I agree to the terms</Checkbox>
    <Field.Description>You can read them at any time in Settings.</Field.Description>
    <Field.Error>Agree to the terms to continue.</Field.Error>
  </Field>
}

// A controlled group that writes its value onto the root, for the play test to read.
function ChannelsGroup() {
  const [value, setValue] = useState<string[]>([])
  return <CheckboxGroup label="Notify me by" options={channels} value={value} onValueChange={setValue} data-value={value.join(',')} />
}

function LabelsForm() {
  const [value, setValue] = useState<string[]>(['design'])
  return <form>
    <CheckboxGroup label="Labels" name="labels" value={value} onValueChange={setValue} variant="card" orientation="horizontal" data-value={value.join(',')}>
      <Checkbox value="design" description="Figma files and specs">Design</Checkbox>
      <Checkbox value="web" description="The marketing site">Web</Checkbox>
      <Checkbox value="ios" description="The iPhone app">iOS</Checkbox>
      <Checkbox value="infra" description="Builds and hosting" disabled>Infra</Checkbox>
    </CheckboxGroup>
  </form>
}

const meta = {
  title: 'Slant/Forms/Checkbox',
  component: Checkbox,
  subcomponents: { CheckboxGroup },
  tags: ['slant'],
  ...slantStory,
  args: { checked: false, onCheckedChange: fn(), children: 'Auto-save drafts' },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof Checkbox>
export default meta
type Story = StoryObj<typeof meta>
type GroupStory = StoryObj<typeof CheckboxGroup>

export const Playground: Story = {}
export const Small: Story = { args: { size: 'sm', checked: true } }
export const WithDescription: Story = { name: 'With description', args: { description: 'Every five minutes while you type.' } }

// A click on the label and Space on the focused box both toggle it, and report the new state.
export const Toggles: Story = {
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(box).not.toBeChecked()
    await userEvent.click(labelOf(box))
    await expect(box).toBeChecked()
    await expect(labelOf(box)).toHaveAttribute('data-checked')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    await expect(box).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(box).not.toBeChecked()
    await expect(labelOf(box)).not.toHaveAttribute('data-checked')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false)
    await expect(args.onCheckedChange).toHaveBeenCalledTimes(2)
  },
}

// Indeterminate: the input's `indeterminate` property is set, so the browser
// reports aria-checked="mixed"; a click checks it and reports `true`.
export const Indeterminate: Story = {
  args: { checked: 'indeterminate', children: 'Select all' },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole<HTMLInputElement>('checkbox', { name: 'Select all' })
    await expect(box.indeterminate).toBe(true)
    await expect(box).toBePartiallyChecked()
    await expect(labelOf(box)).toHaveAttribute('data-indeterminate')
    await expect(labelOf(box)).not.toHaveAttribute('data-checked')
    await userEvent.click(labelOf(box))
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    await expect(box.indeterminate).toBe(false)
    await expect(box).toBeChecked()
    await expect(labelOf(box)).not.toHaveAttribute('data-indeterminate')
    await expect(labelOf(box)).toHaveAttribute('data-checked')
  },
}

// A controlled caller that keeps the box indeterminate (it ignores the change)
// keeps the mixed state, though the browser cleared the flag on click.
export const IndeterminateHeld: Story = {
  name: 'Indeterminate, held by the caller',
  args: { children: 'Select all' },
  render: args => <Checkbox {...args} checked="indeterminate" />,
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole<HTMLInputElement>('checkbox', { name: 'Select all' })
    await userEvent.click(labelOf(box))
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    await expect(box).toBePartiallyChecked()
    await expect(box).not.toBeChecked()
  },
}

// The children name the box; the description describes it, and isn't part of the name.
export const Description: Story = {
  args: { description: 'Every five minutes while you type.' },
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(box).toHaveAccessibleName('Auto-save drafts')
    await expect(box).toHaveAccessibleDescription('Every five minutes while you type.')
  },
}

// The card variant: one bordered row, all of it the click target.
export const Card: Story = {
  args: { variant: 'card', description: 'Keep a copy of every draft for 30 days.', children: 'Version history' },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Version history' })
    const card = labelOf(box)
    await expect(card).toHaveAttribute('data-variant', 'card')
    await userEvent.click(card.querySelector('.sl-checkbox-description') as HTMLElement)
    await expect(box).toBeChecked()
    await expect(card).toHaveAttribute('data-checked')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
  },
}

// Disabled: the native box is disabled, so a click does nothing.
export const Disabled: Story = {
  args: { disabled: true, checked: true },
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(box).toBeDisabled()
    await expect(labelOf(box)).toHaveAttribute('data-disabled')
    await userEvent.click(labelOf(box))
    await expect(box).toBeChecked()
    await expect(args.onCheckedChange).not.toHaveBeenCalled()
  },
}

// Uncontrolled: no `checked`, so the box keeps its own state from `defaultChecked`,
// which may be indeterminate too.
export const Uncontrolled: Story = {
  render: args => <>
    <Checkbox {...args} checked={undefined} defaultChecked />
    <Checkbox {...args} checked={undefined} defaultChecked="indeterminate">Select all</Checkbox>
  </>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(box).toBeChecked()
    await userEvent.click(labelOf(box))
    await expect(box).not.toBeChecked()
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false)
    const all = canvas.getByRole('checkbox', { name: 'Select all' })
    await expect(all).toBePartiallyChecked()
    await userEvent.click(labelOf(all))
    await expect(all).toBeChecked()
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
  },
}

// With a name it submits like a native checkbox: its value (`on` by default)
// while checked, nothing while unchecked or disabled.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form>
    <Controlled {...args} name="autosave" />
    <Checkbox name="sync" value="yes" defaultChecked>Sync</Checkbox>
    <Checkbox name="managed" defaultChecked disabled>Managed</Checkbox>
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const box = within(canvasElement).getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(new FormData(form).get('autosave')).toBeNull()
    await userEvent.click(labelOf(box))
    await expect(new FormData(form).get('autosave')).toBe('on')
    await expect(new FormData(form).get('sync')).toBe('yes')
    await expect(new FormData(form).get('managed')).toBeNull()
  },
}

// The ref and every other attribute reach the input; className and style go on the label.
const checkboxRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <Checkbox {...args} ref={checkboxRef} data-testid="autosave" className="settings-box" style={{ maxWidth: 320 }} />,
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Auto-save drafts' })
    await expect(checkboxRef.current).toBe(box)
    await expect(box).toHaveAttribute('data-testid', 'autosave')
    await expect(box).toHaveClass('sl-checkbox-input')
    const label = labelOf(box)
    await expect(label).toHaveClass('sl-checkbox', 'settings-box')
    await expect(label.style.maxWidth).toBe('320px')
  },
}

// In a Field, a single box takes the field's id, its description and (while
// invalid) its error, aria-invalid and required; its own text still names it.
export const InAField: Story = {
  name: 'In a Field',
  render: () => <AgreeField />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('checkbox', { name: 'I agree to the terms' })
    const description = canvas.getByText('You can read them at any time in Settings.')
    await expect(box.id).toMatch(/-control$/)
    await expect(box).toBeRequired()
    await expect(box).toHaveAttribute('aria-invalid', 'true')
    await expect(box).toHaveAttribute('aria-describedby', `${description.id} ${canvas.getByText('Agree to the terms to continue.').closest('p')?.id}`)
    await userEvent.click(labelOf(box))
    await expect(box).toBeChecked()
    await expect(box).not.toHaveAttribute('aria-invalid')
    await expect(box).toHaveAttribute('aria-describedby', description.id)
    await expect(canvas.queryByText('Agree to the terms to continue.')).toBeNull()
  },
}

// A group from `options`: the value keeps the options' order, not the click order,
// and the disabled option can't be toggled.
export const Group: Story = {
  render: () => <CheckboxGroup label="Notify me by" options={channels} defaultValue={['email']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Notify me by' })).toHaveClass('sl-checkbox-group')
    await expect(canvas.getByRole('checkbox', { name: 'Email' })).toBeChecked()
    await expect(canvas.getByRole('checkbox', { name: 'Email' })).toHaveAccessibleDescription('A digest every morning')
    await expect(canvas.getByRole('checkbox', { name: 'SMS' })).toBeDisabled()
  },
}

export const GroupValueOrder: Story = {
  name: 'Group value order',
  render: () => <ChannelsGroup />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Notify me by' })
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Slack' })))
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Email' })))
    await expect(group).toHaveAttribute('data-value', 'email,slack')
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Push' })))
    await expect(group).toHaveAttribute('data-value', 'email,push,slack')
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'SMS' })))
    await expect(group).toHaveAttribute('data-value', 'email,push,slack')
    canvas.getByRole('checkbox', { name: 'Email' }).focus()
    await userEvent.keyboard(' ')
    await expect(group).toHaveAttribute('data-value', 'push,slack')
  },
}

// The compound form: <Checkbox value> children take their state, name and look
// from the group. The value follows the boxes' document order, and a form gets
// every checked, enabled box under the group's name.
export const GroupChildren: Story = {
  name: 'Group children and form value',
  render: () => <LabelsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const group = canvas.getByRole('group', { name: 'Labels' })
    const ios = canvas.getByRole('checkbox', { name: 'iOS' })
    await expect(ios).toHaveAttribute('name', 'labels')
    await expect(labelOf(ios)).toHaveAttribute('data-variant', 'card')
    await userEvent.click(labelOf(ios))
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Web' })))
    await expect(group).toHaveAttribute('data-value', 'design,web,ios')
    await expect(new FormData(form).getAll('labels')).toEqual(['design', 'web', 'ios'])
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Design' })))
    await expect(new FormData(form).getAll('labels')).toEqual(['web', 'ios'])
  },
}

// A disabled item that is checked stays in the value but, like any disabled
// input, is left out of the form data.
export const GroupDisabledItem: Story = {
  name: 'Group, disabled item skipped',
  render: () => <form>
    <CheckboxGroup label="Notify me by" name="channels" options={channels} defaultValue={['sms', 'push']} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(within(canvasElement).getByRole('checkbox', { name: 'SMS' })).toBeChecked()
    await expect(new FormData(form).getAll('channels')).toEqual(['push'])
  },
}

// Uncontrolled: the group keeps its own value and reports every change.
export const GroupUncontrolled: GroupStory = {
  name: 'Group uncontrolled',
  args: { onValueChange: fn() },
  render: args => <CheckboxGroup label="Notify me by" options={channels} defaultValue={['push']} onValueChange={args.onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const push = canvas.getByRole('checkbox', { name: 'Push' })
    await expect(push).toBeChecked()
    await userEvent.click(labelOf(push))
    await expect(push).not.toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Slack' })))
    await userEvent.click(labelOf(canvas.getByRole('checkbox', { name: 'Email' })))
    await expect(canvas.getByRole('checkbox', { name: 'Email' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['email', 'slack'])
  },
}

// In a Field, the group is named by the field's label through aria-labelledby
// (the label has no `for`), described by its description and error, and marked
// invalid; the boxes inside keep their own ids and names.
export const GroupInAField: Story = {
  name: 'Group in a Field',
  render: () => <Field invalid required>
    <Field.Label>Notify me by</Field.Label>
    <CheckboxGroup options={channels} />
    <Field.Description>Pick at least one.</Field.Description>
    <Field.Error>Choose a channel.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Notify me by' })
    const label = canvasElement.querySelector('.sl-field-label') as HTMLLabelElement
    await expect(label).not.toHaveAttribute('for')
    await expect(group).toHaveAttribute('aria-labelledby', label.id)
    await expect(group).toHaveAccessibleDescription('Pick at least one. Choose a channel.')
    await expect(group).toHaveAttribute('data-invalid')
    await expect(group).toHaveAttribute('data-required')
    await expect(group).not.toHaveAttribute('aria-invalid')
    const email = canvas.getByRole('checkbox', { name: 'Email' })
    await expect(email.id).not.toMatch(/-control$/)
    await expect(email).not.toBeRequired()
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toHaveAccessibleDescription('A digest every morning')
  },
}

// The group's ref reaches its root element.
const groupRef = createRef<HTMLDivElement>()
export const GroupRef: Story = {
  name: 'Group ref',
  render: () => <CheckboxGroup ref={groupRef} label="Notify me by" options={channels} className="channels" data-testid="channels" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Notify me by' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-checkbox-group', 'channels')
    await expect(group).toHaveAttribute('data-testid', 'channels')
  },
}

export const DocsDemo = docsDemo('checkbox')
