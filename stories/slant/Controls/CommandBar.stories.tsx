import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Card, CommandBar, Slant, Stack, Text, type CommandBarProps } from '@tutn/slant'
import { useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A parent that owns the query, shows it, and can clear it from outside.
function ControlledQuery(props: CommandBarProps) {
  const [query, setQuery] = useState('')
  return <Stack gap={12}>
    <Card padding={false}>
      <CommandBar {...props} value={query} onValueChange={next => { setQuery(next); props.onValueChange?.(next) }} />
    </Card>
    <Stack gap={6}>
      <Text variant="hint">Query: “{query}”</Text>
      <Button size="sm" onClick={() => setQuery('')}>Clear</Button>
    </Stack>
  </Stack>
}

const meta = {
  title: 'Slant/Controls/CommandBar',
  component: CommandBar,
  tags: ['slant'],
  ...slantStory,
  args: {
    commands: [
      { id: 'new', name: 'New task', hint: 'N' },
      { id: 'checkpoint', name: 'Save checkpoint', keywords: ['snapshot'] },
      { id: 'handoff', name: 'Draft handoff' },
    ],
    onRun: fn(),
  },
  render: args => <Card padding={false}><CommandBar {...args} /></Card>,
} satisfies Meta<typeof CommandBar>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// The listbox shows exactly these commands, in this order.
async function expectOptions(list: HTMLElement, names: string[]) {
  const options = within(list).getAllByRole('option')
  await expect(options).toHaveLength(names.length)
  for (const [index, name] of names.entries()) await expect(options[index]).toHaveTextContent(name)
}

// The query matches names and keywords, ignoring case; a click runs an option.
export const Filters: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    const list = canvas.getByRole('listbox', { name: 'Commands' })
    await expectOptions(list, ['New task', 'Save checkpoint', 'Draft handoff'])
    await userEvent.type(box, 'snap')
    await expectOptions(list, ['Save checkpoint'])
    await userEvent.clear(box)
    await userEvent.type(box, 'TASK')
    await expectOptions(list, ['New task'])
    await userEvent.click(within(list).getByRole('option', { name: /New task/ }))
    await expect(args.onRun).toHaveBeenLastCalledWith({ id: 'new', name: 'New task', hint: 'N' })
    await expect(box).toHaveValue('')
  },
}

// The arrows move aria-selected and the box's aria-activedescendant, wrapping;
// Enter runs the highlighted command and clears the query.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    const option = (name: string) => canvas.getByRole('option', { name: new RegExp(name) })
    // Waited for: under load the highlight can land a frame after the key.
    const highlighted = (name: string) => waitFor(() => expect(box).toHaveAttribute('aria-activedescendant', option(name).id))
    await waitFor(() => expect(option('New task')).toHaveAttribute('aria-selected', 'true'))
    await highlighted('New task')
    box.focus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(option('Save checkpoint')).toHaveAttribute('aria-selected', 'true'))
    await waitFor(() => expect(option('New task')).toHaveAttribute('aria-selected', 'false'))
    await highlighted('Save checkpoint')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await waitFor(() => expect(option('Draft handoff')).toHaveAttribute('aria-selected', 'true'))
    await highlighted('Draft handoff')
    await userEvent.keyboard('{ArrowDown}')
    await highlighted('New task')
    await userEvent.keyboard('{ArrowUp}{Enter}')
    await expect(args.onRun).toHaveBeenCalledTimes(1)
    await expect(args.onRun).toHaveBeenLastCalledWith({ id: 'handoff', name: 'Draft handoff' })
    await highlighted('New task')
  },
}

// No match: one disabled option says so, nothing is active, Enter runs nothing.
export const NoMatch: Story = {
  name: 'No match',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    await userEvent.type(box, 'zzz')
    const options = canvas.getAllByRole('option')
    await expect(options).toHaveLength(1)
    await expect(options[0]).toHaveTextContent('No commands match “zzz”')
    await expect(options[0]).toHaveAttribute('aria-disabled', 'true')
    await expect(options[0]).toHaveAttribute('aria-selected', 'false')
    await expect(box).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{Enter}')
    await expect(args.onRun).not.toHaveBeenCalled()
  },
}

// Controlled: the parent owns the query. Typing reports it through
// onValueChange; the parent clearing it from outside resets the highlight to
// the top; running a command asks for '' and the parent clears the box.
export const Controlled: Story = {
  name: 'Controlled query',
  args: { onValueChange: fn() },
  render: args => <ControlledQuery {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    const list = canvas.getByRole('listbox', { name: 'Commands' })
    const highlighted = (name: string) => waitFor(() => expect(box).toHaveAttribute('aria-activedescendant', canvas.getByRole('option', { name: new RegExp(name) }).id))
    await userEvent.type(box, 'e')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('e')
    await expect(canvas.getByText('Query: “e”')).toBeInTheDocument()
    await expectOptions(list, ['New task', 'Save checkpoint'])
    await userEvent.keyboard('{ArrowDown}')
    await highlighted('Save checkpoint')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }))
    await expect(box).toHaveValue('')
    await expectOptions(list, ['New task', 'Save checkpoint', 'Draft handoff'])
    await highlighted('New task')
    await userEvent.type(box, 'hand')
    await userEvent.keyboard('{Enter}')
    await expect(args.onRun).toHaveBeenLastCalledWith({ id: 'handoff', name: 'Draft handoff' })
    await expect(args.onValueChange).toHaveBeenLastCalledWith('')
    await expect(box).toHaveValue('')
    await expect(canvas.getByText('Query: “”')).toBeInTheDocument()
  },
}

// A value with no state behind it holds: typing is reported, and the box keeps
// what the parent passed.
export const HeldQuery: Story = {
  name: 'Held query',
  args: { value: 'snap', onValueChange: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    await expect(box).toHaveValue('snap')
    await expectOptions(canvas.getByRole('listbox', { name: 'Commands' }), ['Save checkpoint'])
    await userEvent.type(box, 'x')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('snapx')
    await expect(box).toHaveValue('snap')
  },
}

// Command ids are the caller's data; one with spaces and a slash still makes a
// valid option id, so aria-activedescendant resolves to the highlighted option.
export const IdsWithSpaces: Story = {
  name: 'Ids with spaces',
  args: {
    commands: [
      { id: 'new task', name: 'New task' },
      { id: 'save checkpoint/now', name: 'Save checkpoint' },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    const target = () => canvasElement.ownerDocument.getElementById(box.getAttribute('aria-activedescendant') ?? '')
    await expect(box.getAttribute('aria-activedescendant')).not.toMatch(/[\s/]/)
    await expect(target()).toBe(canvas.getByRole('option', { name: 'New task' }))
    box.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(target()).toBe(canvas.getByRole('option', { name: 'Save checkpoint' }))
    await expect(canvasElement.querySelector(`#${box.getAttribute('aria-activedescendant')}`)).toBe(target())
    await userEvent.keyboard('{Enter}')
    await expect(args.onRun).toHaveBeenLastCalledWith({ id: 'save checkpoint/now', name: 'Save checkpoint' })
  },
}

// A <Slant messages> root replaces the built-in strings: the box's and the
// list's names, the placeholder, the hint line and the empty-state text.
export const Messages: Story = {
  render: args => <Slant messages={{
    searchCommands: 'Find an action',
    searchCommandsPlaceholder: 'Find an action…',
    commands: 'Actions',
    commandHint: 'Arrows move, Enter runs',
    noCommands: query => `Nothing called “${query}”`,
  }}>
    <Card padding={false}><CommandBar {...args} /></Card>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Find an action' })
    await expect(box).toHaveAttribute('placeholder', 'Find an action…')
    await expect(canvas.getByRole('listbox', { name: 'Actions' })).toBeInTheDocument()
    await expect(canvas.getByText('Arrows move, Enter runs')).toBeInTheDocument()
    await userEvent.type(box, 'zzz')
    const options = canvas.getAllByRole('option')
    await expect(options).toHaveLength(1)
    await expect(options[0]).toHaveTextContent('Nothing called “zzz”')
  },
}

// Deploy is disabled and says why; Rebase is disabled without a reason.
const withDisabled: CommandBarProps['commands'] = [
  { id: 'new', name: 'New task', hint: 'N' },
  { id: 'deploy', name: 'Deploy preview', hint: 'D', disabled: true, reason: 'Commit or stash your changes first' },
  { id: 'rebase', name: 'Rebase on main', disabled: true },
  { id: 'handoff', name: 'Hand off for review' },
]

// A disabled command is muted and marked aria-disabled. The arrows still move
// onto it (aria-selected and aria-activedescendant follow), so its reason,
// shown under its name and given as the option's description, is heard; Enter
// and a click on it run nothing and keep the query. The next enabled command
// still runs.
export const DisabledCommands: Story = {
  name: 'Disabled commands',
  args: { commands: withDisabled },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const box = canvas.getByRole('combobox', { name: 'Search commands' })
    const option = (name: RegExp) => canvas.getByRole('option', { name })
    const highlighted = (name: RegExp) => waitFor(() => expect(box).toHaveAttribute('aria-activedescendant', option(name).id))
    const deploy = option(/Deploy preview/)
    const reason = deploy.querySelector('.sl-command-reason') as HTMLElement
    await expect(deploy).toHaveAttribute('aria-disabled', 'true')
    await expect(reason).toBeVisible()
    await expect(reason).toHaveTextContent('Commit or stash your changes first')
    await expect(deploy).toHaveAttribute('aria-describedby', reason.id)
    await expect(deploy).toHaveAccessibleDescription('Commit or stash your changes first')
    await expect(deploy).not.toHaveAccessibleName(/stash/)
    // Below the name, not beside it.
    const name = deploy.querySelector('.sl-command-name') as HTMLElement
    await expect(reason.getBoundingClientRect().top).toBeGreaterThanOrEqual(name.getBoundingClientRect().bottom - 1)
    // Muted, in the status line's colour; an enabled command is not.
    const muted = getComputedStyle(canvasElement.querySelector('.sl-command-status') as HTMLElement).color
    await expect(getComputedStyle(deploy).color).toBe(muted)
    await expect(getComputedStyle(option(/New task/)).color).not.toBe(muted)
    const rebase = option(/Rebase on main/)
    await expect(rebase).toHaveAttribute('aria-disabled', 'true')
    await expect(rebase).not.toHaveAttribute('aria-describedby')
    await expect(rebase.querySelector('.sl-command-reason')).toBeNull()
    await expect(getComputedStyle(rebase).color).toBe(getComputedStyle(deploy).color)
    const fresh = option(/New task/)
    await expect(fresh).not.toHaveAttribute('aria-disabled')
    await expect(fresh).not.toHaveAttribute('aria-describedby')

    box.focus()
    await userEvent.type(box, 'e')
    await press('{ArrowDown}')
    await highlighted(/Deploy preview/)
    await expect(deploy).toHaveAttribute('aria-selected', 'true')
    await press('{Enter}')
    await expect(args.onRun).not.toHaveBeenCalled()
    await expect(box).toHaveValue('e')
    await highlighted(/Deploy preview/)
    // A synthetic click: Playwright won't press an aria-disabled element.
    await userEvent.click(option(/Deploy preview/))
    await expect(args.onRun).not.toHaveBeenCalled()
    await expect(box).toHaveValue('e')
    // The click took focus off the box (the options aren't focusable); back to it.
    box.focus()
    await press('{ArrowDown}')
    await highlighted(/Rebase on main/)
    await press('{Enter}')
    await expect(args.onRun).not.toHaveBeenCalled()
    await press('{ArrowDown}')
    await highlighted(/Hand off for review/)
    await press('{Enter}')
    await expect(args.onRun).toHaveBeenCalledTimes(1)
    await expect(args.onRun).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'handoff' }))
    await expect(box).toHaveValue('')
  },
}

// Enter on a disabled command is still the bar's: a form around it isn't
// submitted. (With nothing listed, Enter is left to the browser, which
// submits; that shows the form would have.)
export const DisabledInForm: Story = {
  name: 'Disabled in a form',
  args: { commands: withDisabled },
  render: args => <form onSubmit={event => { event.preventDefault(); event.currentTarget.dataset.submitted = '' }}>
    <Card padding={false}><CommandBar {...args} /></Card>
  </form>,
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByRole('combobox', { name: 'Search commands' })
    const form = canvasElement.querySelector('form') as HTMLFormElement
    box.focus()
    await userEvent.type(box, 'deploy')
    await waitFor(() => expect(box).toHaveAttribute('aria-activedescendant', within(canvasElement).getByRole('option', { name: /Deploy preview/ }).id))
    await press('{Enter}')
    await expect(args.onRun).not.toHaveBeenCalled()
    await expect(form).not.toHaveAttribute('data-submitted')
    await userEvent.clear(box)
    await userEvent.type(box, 'zzz')
    await press('{Enter}')
    await waitFor(() => expect(form).toHaveAttribute('data-submitted'))
    await expect(args.onRun).not.toHaveBeenCalled()
  },
}

export const DocsDemo = docsDemo('command-bar')
