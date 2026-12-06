import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Switch, type SwitchProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Most stories hold the switch's state themselves, as a controlled caller would.
function Controlled(props: SwitchProps) {
  const [checked, setChecked] = useState(props.checked)
  return <Switch {...props} checked={checked} onCheckedChange={next => { setChecked(next); props.onCheckedChange?.(next) }} />
}

const meta = {
  title: 'Slant/Controls/Switch',
  component: Switch,
  tags: ['slant'],
  ...slantStory,
  args: { checked: false, onCheckedChange: fn(), 'aria-label': 'Auto-save' },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof Switch>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Small: Story = { args: { size: 'sm' } }

export const Toggles: Story = {
  play: async ({ canvasElement, args }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(control)
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    control.focus()
    await userEvent.keyboard(' ')
    await expect(control).toHaveAttribute('aria-checked', 'false')
  },
}

// It is a native button: Space and Enter both flip it and report the new state.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(control.tagName).toBe('BUTTON')
    control.focus()
    await userEvent.keyboard(' ')
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard('{Enter}')
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false)
    await expect(args.onCheckedChange).toHaveBeenCalledTimes(2)
  },
}

// Disabled: a click neither flips it nor reports a change.
export const Disabled: Story = {
  args: { disabled: true, checked: true },
  play: async ({ canvasElement, args }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(control).toBeDisabled()
    await userEvent.click(control)
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(args.onCheckedChange).not.toHaveBeenCalled()
  },
}

// Uncontrolled: no `checked`, so the switch keeps its own state, starting from
// `defaultChecked`, and still reports every change.
export const Uncontrolled: Story = {
  args: { defaultChecked: true },
  render: args => <Switch {...args} checked={undefined} />,
  play: async ({ canvasElement, args }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(control)
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false)
    await userEvent.click(control)
    await expect(control).toHaveAttribute('aria-checked', 'true')
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true)
    await expect(args.onCheckedChange).toHaveBeenCalledTimes(2)
  },
}

// With a `name` it submits like a checkbox: its value (`on` by default) only
// while it is on, and nothing while it is disabled.
export const FormValue: Story = {
  name: 'Form value',
  args: { name: 'autosave' },
  render: args => <form>
    <Controlled {...args} />
    <Controlled {...args} aria-label="Sync" name="sync" value="yes" checked />
    <Controlled {...args} aria-label="Managed" name="managed" checked disabled />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(new FormData(form).get('autosave')).toBeNull()
    await userEvent.click(control)
    await expect(new FormData(form).get('autosave')).toBe('on')
    await expect(new FormData(form).get('sync')).toBe('yes')
    await expect(new FormData(form).get('managed')).toBeNull()
    await userEvent.click(control)
    await expect(new FormData(form).get('autosave')).toBeNull()
  },
}

// The ref reaches the button, and className and other attributes land on it.
const switchRef = createRef<HTMLButtonElement>()
export const Ref: Story = {
  render: args => <Switch {...args} ref={switchRef} className="settings-switch" data-testid="autosave" />,
  play: async ({ canvasElement }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expect(switchRef.current).toBe(control)
    await expect(control).toHaveClass('sl-switch', 'settings-switch')
    await expect(control).toHaveAttribute('data-testid', 'autosave')
  },
}

export const DocsDemo = docsDemo('switch')
