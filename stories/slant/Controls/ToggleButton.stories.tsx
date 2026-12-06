import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ButtonGroup, Field, Slant, ToggleButton, ToggleGroup, type ToggleButtonProps, type ToggleGroupProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const marks = [{ value: 'bold', label: 'Bold' }, { value: 'italic', label: 'Italic' }, { value: 'underline', label: 'Underline' }] as const
const views = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'timeline', label: 'Timeline', disabled: true },
  { value: 'calendar', label: 'Calendar' },
] as const

// Called with every value the groups report.
const onValueChange = fn()

function Controlled(props: ToggleButtonProps) {
  const [pressed, setPressed] = useState(props.pressed)
  return <ToggleButton {...props} pressed={pressed} onPressedChange={next => { setPressed(next); props.onPressedChange?.(next) }} />
}

function Group(props: ToggleGroupProps) {
  const [value, setValue] = useState(props.value ?? [])
  return <ToggleGroup {...props} value={value} onValueChange={next => { setValue(next); onValueChange(next) }} />
}

const meta = {
  title: 'Slant/Controls/ToggleButton',
  component: ToggleButton,
  subcomponents: { ToggleGroup },
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Watch', pressed: false, onPressedChange: fn() },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof ToggleButton>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// A click, Space and Enter flip aria-pressed and data-pressed and report the
// new state. On its own the toggle is ghost.
export const Pressed: Story = {
  play: async ({ canvasElement, args }) => {
    const toggle = within(canvasElement).getByRole('button', { name: 'Watch' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(toggle).not.toHaveAttribute('data-pressed')
    await expect(toggle).toHaveAttribute('data-variant', 'ghost')
    await expect(toggle).toHaveClass('sl-btn', 'sl-toggle')
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(toggle).toHaveAttribute('data-pressed', '')
    await expect(args.onPressedChange).toHaveBeenLastCalledWith(true)
    await userEvent.keyboard(' ')
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onPressedChange).toHaveBeenLastCalledWith(false)
    await userEvent.keyboard('{Enter}')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onPressedChange).toHaveBeenCalledTimes(3)
  },
}

// Uncontrolled: no `pressed`, so the toggle keeps its own state from
// `defaultPressed`. The ref reaches the button, and attributes land on it.
const toggleRef = createRef<HTMLButtonElement>()
export const Uncontrolled: Story = {
  render: args => <ToggleButton ref={toggleRef} defaultPressed onPressedChange={args.onPressedChange} className="watch" data-testid="watch" variant="secondary">Watch</ToggleButton>,
  play: async ({ canvasElement, args }) => {
    const toggle = within(canvasElement).getByRole('button', { name: 'Watch' })
    await expect(toggleRef.current).toBe(toggle)
    await expect(toggle).toHaveClass('sl-toggle', 'watch')
    await expect(toggle).toHaveAttribute('data-testid', 'watch')
    await expect(toggle).toHaveAttribute('data-variant', 'secondary')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onPressedChange).toHaveBeenLastCalledWith(false)
  },
}

// Disabled: a click neither flips it nor reports a change.
export const Disabled: Story = {
  args: { disabled: true, pressed: true },
  play: async ({ canvasElement, args }) => {
    const toggle = within(canvasElement).getByRole('button', { name: 'Watch' })
    await expect(toggle).toBeDisabled()
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onPressedChange).not.toHaveBeenCalled()
  },
}

// Inside a ButtonGroup a toggle takes the group's variant and size, like any Button.
export const InButtonGroup: Story = {
  name: 'In a button group',
  render: () => <ButtonGroup label="Editor" size="sm">
    <ToggleButton>Wrap</ToggleButton>
    <ToggleButton variant="primary" defaultPressed>Preview</ToggleButton>
  </ButtonGroup>,
  play: async ({ canvasElement }) => {
    const wrap = within(canvasElement).getByRole('button', { name: 'Wrap' })
    await expect(wrap).toHaveAttribute('data-variant', 'secondary')
    await expect(wrap).toHaveAttribute('data-size', 'sm')
    await expect(within(canvasElement).getByRole('button', { name: 'Preview' })).toHaveAttribute('data-variant', 'primary')
  },
}

// Single: pressing another item replaces the value, pressing the pressed one empties it.
export const Single: Story = {
  render: () => <Group items={marks} value={['bold']} label="Text style" />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('group', { name: 'Text style' })
    const item = (name: string) => within(group).getByRole('button', { name })
    await expect(item('Bold')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(item('Italic'))
    await expect(onValueChange).toHaveBeenLastCalledWith(['italic'])
    await expect(item('Italic')).toHaveAttribute('aria-pressed', 'true')
    await expect(item('Bold')).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(item('Italic'))
    await expect(onValueChange).toHaveBeenLastCalledWith([])
    await expect(within(group).queryAllByRole('button', { pressed: true })).toEqual([])
  },
}

// Multiple: each item toggles on its own, and the value keeps the items'
// document order, not the order they were pressed in.
export const Multiple: Story = {
  render: () => <Group type="multiple" items={marks} label="Text style" />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('group', { name: 'Text style' })
    const item = (name: string) => within(group).getByRole('button', { name })
    await userEvent.click(item('Underline'))
    await expect(onValueChange).toHaveBeenLastCalledWith(['underline'])
    await userEvent.click(item('Bold'))
    await expect(onValueChange).toHaveBeenLastCalledWith(['bold', 'underline'])
    await userEvent.click(item('Italic'))
    await expect(onValueChange).toHaveBeenLastCalledWith(['bold', 'italic', 'underline'])
    await userEvent.click(item('Bold'))
    await expect(onValueChange).toHaveBeenLastCalledWith(['italic', 'underline'])
    await expect(item('Bold')).toHaveAttribute('aria-pressed', 'false')
  },
}

// One tab stop, the first pressed enabled item. The arrows move focus but
// press nothing, skip disabled items and wrap; Home and End jump; Space and
// Enter press the focused item.
export const Keyboard: Story = {
  render: () => <Group items={views} value={['calendar']} label="View" />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('group', { name: 'View' })
    const item = (name: string) => within(group).getByRole('button', { name })
    const tabStops = () => within(group).getAllByRole('button').filter(button => button.tabIndex === 0)
    await expect(tabStops()).toEqual([item('Calendar')])
    item('Calendar').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('List')).toHaveFocus()
    await expect(item('List')).toHaveAttribute('aria-pressed', 'false')
    await expect(tabStops()).toEqual([item('List')])
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('Board')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('Calendar')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(item('Board')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(item('List')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(item('Calendar')).toHaveFocus()
    await expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Home}')
    await userEvent.keyboard(' ')
    await expect(onValueChange).toHaveBeenLastCalledWith(['list'])
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{Enter}')
    await expect(onValueChange).toHaveBeenLastCalledWith(['board'])
    await expect(item('Board')).toHaveAttribute('aria-pressed', 'true')
  },
}

// While focus is inside, the tab stop follows it, so Tab and Shift+Tab leave
// the group; once focus has left, it goes back to the pressed item.
export const TabStop: Story = {
  name: 'Tab stop',
  render: () => <>
    <button type="button">Before</button>
    <Group items={marks} value={['italic']} label="Text style" />
    <button type="button">After</button>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const item = (name: string) => within(canvas.getByRole('group', { name: 'Text style' })).getByRole('button', { name })
    canvas.getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(item('Italic')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('Underline')).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await userEvent.tab()
    await expect(item('Italic')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(item('Italic')).toHaveFocus()
  },
}

// A column moves with Up and Down; Left and Right do nothing there.
export const Vertical: Story = {
  render: () => <Group items={marks} label="Text style" orientation="vertical" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Text style' })
    const item = (name: string) => within(group).getByRole('button', { name })
    await expect(group).toHaveAttribute('data-orientation', 'vertical')
    await expect(item('Bold')).toHaveAttribute('data-attached', 'vertical')
    item('Bold').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(item('Italic')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('Italic')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(item('Bold')).toHaveFocus()
  },
}

// Under RTL, Left and Right swap: Left steps on, Right steps back.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Group items={marks} label="Text style" /></Slant>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Text style' })
    const item = (name: string) => within(group).getByRole('button', { name })
    item('Bold').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(item('Italic')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(item('Bold')).toHaveFocus()
  },
}

// Attached by default: every item renders data-attached with the group's
// orientation and takes the group's size and variant unless it sets its own.
export const Attached: Story = {
  render: () => <>
    <ToggleGroup items={marks} label="Text style" size="sm" defaultValue={['bold']} />
    <ToggleGroup label="Spaced" attached={false} variant="ghost">
      <ToggleButton value="a">Alpha</ToggleButton>
      <ToggleButton value="b" variant="secondary" size="lg">Beta</ToggleButton>
    </ToggleGroup>
  </>,
  play: async ({ canvasElement }) => {
    const attached = within(canvasElement).getByRole('group', { name: 'Text style' })
    await expect(attached).toHaveClass('sl-toggle-group')
    await expect(attached).toHaveAttribute('data-attached')
    for (const button of within(attached).getAllByRole('button')) {
      await expect(button).toHaveAttribute('data-attached', 'horizontal')
      await expect(button).toHaveAttribute('data-size', 'sm')
      await expect(button).toHaveAttribute('data-variant', 'secondary')
    }
    const spaced = within(canvasElement).getByRole('group', { name: 'Spaced' })
    await expect(spaced).not.toHaveAttribute('data-attached')
    const alpha = within(spaced).getByRole('button', { name: 'Alpha' })
    await expect(alpha).not.toHaveAttribute('data-attached')
    await expect(alpha).toHaveAttribute('data-variant', 'ghost')
    const beta = within(spaced).getByRole('button', { name: 'Beta' })
    await expect(beta).toHaveAttribute('data-variant', 'secondary')
    await expect(beta).toHaveAttribute('data-size', 'lg')
  },
}

// Disabled items are skipped and can't be pressed; a disabled group leaves no
// tab stop and submits nothing.
export const DisabledItems: Story = {
  name: 'Disabled items',
  render: () => <form>
    <Group items={views} label="View" name="view" />
    <ToggleGroup items={marks} label="Locked" name="locked" defaultValue={['bold']} disabled />
  </form>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const view = within(canvasElement).getByRole('group', { name: 'View' })
    await expect(within(view).getByRole('button', { name: 'Timeline' })).toBeDisabled()
    await userEvent.click(within(view).getByRole('button', { name: 'Timeline' }))
    await expect(onValueChange).not.toHaveBeenCalled()
    const locked = within(canvasElement).getByRole('group', { name: 'Locked' })
    await expect(locked).toHaveAttribute('data-disabled')
    for (const button of within(locked).getAllByRole('button')) {
      await expect(button).toBeDisabled()
      await expect(button.tabIndex).toBe(-1)
    }
    await expect(new FormData(form).getAll('locked')).toEqual([])
  },
}

// With a `name`, one hidden input per pressed value: FormData.getAll gives the array.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <form>
    <ToggleGroup type="multiple" items={marks} label="Text style" name="style" defaultValue={['italic']} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const group = within(canvasElement).getByRole('group', { name: 'Text style' })
    await expect(new FormData(form).getAll('style')).toEqual(['italic'])
    await userEvent.click(within(group).getByRole('button', { name: 'Underline' }))
    await userEvent.click(within(group).getByRole('button', { name: 'Bold' }))
    await expect(new FormData(form).getAll('style')).toEqual(['bold', 'italic', 'underline'])
    await userEvent.click(within(group).getByRole('button', { name: 'Italic' }))
    await expect(new FormData(form).getAll('style')).toEqual(['bold', 'underline'])
  },
}

// Uncontrolled, from `defaultValue`, with compound children; the ref and
// attributes reach the group element.
const groupRef = createRef<HTMLDivElement>()
export const UncontrolledGroup: Story = {
  name: 'Uncontrolled group',
  render: () => <ToggleGroup ref={groupRef} defaultValue={['b']} onValueChange={onValueChange} label="Letters" className="letters" data-testid="letters">
    <ToggleButton value="a">A</ToggleButton>
    <ToggleButton value="b">B</ToggleButton>
  </ToggleGroup>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('group', { name: 'Letters' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-toggle-group', 'letters')
    await expect(group).toHaveAttribute('data-testid', 'letters')
    await expect(within(group).getByRole('button', { name: 'B' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(group).getByRole('button', { name: 'A' }))
    await expect(within(group).getByRole('button', { name: 'A' })).toHaveAttribute('aria-pressed', 'true')
    await expect(within(group).getByRole('button', { name: 'B' })).toHaveAttribute('aria-pressed', 'false')
    await expect(onValueChange).toHaveBeenLastCalledWith(['a'])
  },
}

// Inside a Field: the field's label names the group through aria-labelledby,
// the description and (while invalid) the error describe it, and the items
// don't take the field's id.
export const InField: Story = {
  name: 'In a field',
  render: () => <Field invalid>
    <Field.Label>Labels</Field.Label>
    <ToggleGroup type="multiple" items={marks} attached={false} />
    <Field.Description>Pick any.</Field.Description>
    <Field.Error>Pick at least one.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Labels' })
    const description = within(canvasElement).getByText('Pick any.')
    const error = within(canvasElement).getByText('Pick at least one.')
    await expect(group).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(group).toHaveAttribute('data-invalid')
    await expect(group).not.toHaveAttribute('aria-invalid')
    await expect(within(canvasElement).getByText('Labels').closest('label')).not.toHaveAttribute('for')
    for (const button of within(group).getAllByRole('button')) await expect(button).not.toHaveAttribute('id')
  },
}

export const DocsDemo = docsDemo('toggle-button')
