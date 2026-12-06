import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Field, Row, Select, Slant, Stack, type SelectOption, type SelectProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Berlin can't be chosen; New York and Newcastle share their first letters.
const cities: SelectOption[] = [
  { value: 'amsterdam', label: 'Amsterdam' },
  { value: 'athens', label: 'Athens' },
  { value: 'berlin', label: 'Berlin', disabled: true },
  { value: 'lisbon', label: 'Lisbon' },
  { value: 'london', label: 'London' },
  { value: 'new-york', label: 'New York' },
  { value: 'newcastle', label: 'Newcastle' },
  { value: 'tokyo', label: 'Tokyo' },
]

// Thirty options for the page keys and scrolling; Helsinki (the eleventh) can't be chosen.
const zones: SelectOption[] = [
  'Amsterdam', 'Athens', 'Auckland', 'Bangkok', 'Berlin', 'Bogotá', 'Cairo', 'Chicago', 'Dubai', 'Dublin',
  'Helsinki', 'Hong Kong', 'Istanbul', 'Jakarta', 'Lagos', 'Lima', 'Lisbon', 'London', 'Madrid', 'Mexico City',
  'Mumbai', 'Nairobi', 'New York', 'Oslo', 'Paris', 'Rome', 'Seoul', 'Sydney', 'Tokyo', 'Toronto',
].map(city => ({ value: city.toLowerCase().replace(/ /g, '-'), label: city, disabled: city === 'Helsinki' }))

function Controlled(props: SelectProps) {
  const [value, setValue] = useState(props.value ?? null)
  return <Select {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const meta = {
  title: 'Slant/Forms/Select',
  component: Select,
  tags: ['slant'],
  ...slantStory,
  args: { options: cities, label: 'City', onValueChange: fn(), onOpenChange: fn() },
  render: args => <div style={{ maxWidth: 280 }}><Select {...args} /></div>,
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>

// The list is portaled to the end of the body, so it is found on the whole
// page; the button stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const combobox = (canvasElement: HTMLElement, name = 'City') => within(canvasElement).getByRole('combobox', { name })
const listbox = (canvasElement: HTMLElement) => page(canvasElement).queryByRole('listbox')
const option = (canvasElement: HTMLElement, name: string | RegExp) => page(canvasElement).getByRole('option', { name })
// The label of the option the button's aria-activedescendant names, when that option is lit; else null.
function activeLabel(button: HTMLElement) {
  const id = button.getAttribute('aria-activedescendant')
  const element = id ? button.ownerDocument.getElementById(id) : null
  return element?.hasAttribute('data-active') ? element.querySelector('.sl-listbox-label')?.textContent ?? null : null
}
const shown = (button: HTMLElement) => button.querySelector('.sl-select-value')?.textContent
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// Longer than the typeahead's half-second window, so the next letters start a new search.
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// Closed: a combobox button announcing a listbox, named by `label` rather
// than by its text, which is the muted placeholder until something is chosen.
export const Closed: Story = {
  play: async ({ canvasElement }) => {
    const button = combobox(canvasElement)
    await expect(button.tagName).toBe('BUTTON')
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).toHaveClass('sl-select')
    await expect(button).toHaveAttribute('data-size', 'md')
    await expect(button).toHaveAttribute('aria-haspopup', 'listbox')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).not.toHaveAttribute('aria-controls')
    await expect(button).not.toHaveAttribute('aria-activedescendant')
    await expect(button).toHaveAttribute('aria-label', 'City')
    await expect(shown(button)).toBe('Choose…')
    await expect(button.querySelector('.sl-select-value')).toHaveAttribute('data-placeholder')
    await expect(button.querySelector('.sl-select-chevron')).toHaveAttribute('aria-hidden', 'true')
    await expect(listbox(canvasElement)).toBeNull()
  },
}

// A press on the button opens the list under it, named like the button, on
// the first enabled option; hovering lights an option, a click on a disabled
// one does nothing, and a click on another chooses it, closes the list and
// leaves focus on the button. Reopened, the list lands on the chosen option,
// and a second press closes it.
export const Mouse: Story = {
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    await userEvent.click(button)
    const list = listbox(canvasElement) as HTMLElement
    await expect(list).toHaveAccessibleName('City')
    await expect(button).toHaveFocus()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', list.id)
    await expect(activeLabel(button)).toBe('Amsterdam')
    await expect(canvasElement).not.toContainElement(list)
    const popup = list.closest('.sl-listbox-popup') as HTMLElement
    await expect(popup).toHaveAttribute('data-side', 'bottom')
    await expect(near(popup.getBoundingClientRect().left, button.getBoundingClientRect().left)).toBe(true)
    await expect(popup.getBoundingClientRect().width).toBeGreaterThanOrEqual(button.getBoundingClientRect().width - 1)
    await expect(within(list).getAllByRole('option').filter(item => item.getAttribute('aria-selected') === 'true')).toEqual([])
    await expect(option(canvasElement, 'Berlin')).toHaveAttribute('aria-disabled', 'true')

    await userEvent.hover(option(canvasElement, 'London'))
    await expect(activeLabel(button)).toBe('London')
    await userEvent.click(option(canvasElement, 'Berlin'))
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.click(option(canvasElement, 'London'))
    await expect(listbox(canvasElement)).toBeNull()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(shown(button)).toBe('London')
    await expect(button.querySelector('.sl-select-value')).not.toHaveAttribute('data-placeholder')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('london')
    await expect(button).toHaveFocus()

    await userEvent.click(button)
    await expect(activeLabel(button)).toBe('London')
    await expect(option(canvasElement, 'London')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// On the closed button: ArrowDown, Enter, Space and Alt+ArrowDown open on the
// chosen option, else the first enabled one; ArrowUp on the chosen one, else
// the last; Home and End on the first and last; a letter on the next option
// starting with it, counted from the chosen one. None of them chooses.
export const OpeningKeys: Story = {
  name: 'Opening keys',
  render: args => <Stack gap={12} style={{ maxWidth: 280 }}>
    <Select {...args} />
    <Select {...args} label="Home city" defaultValue="london" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const opens = async (button: HTMLElement, keys: string, landing: string) => {
      await expect(listbox(canvasElement)).toBeNull()
      await userEvent.keyboard(keys)
      await expect(listbox(canvasElement)).toBeInTheDocument()
      await expect(button).toHaveAttribute('aria-expanded', 'true')
      await expect(activeLabel(button)).toBe(landing)
      await expect(button).toHaveFocus()
      await userEvent.keyboard('{Escape}')
    }
    const empty = combobox(canvasElement)
    empty.focus()
    await opens(empty, '{ArrowDown}', 'Amsterdam')
    await opens(empty, '{ArrowUp}', 'Tokyo')
    await opens(empty, '{Enter}', 'Amsterdam')
    await opens(empty, ' ', 'Amsterdam')
    await opens(empty, '{Alt>}{ArrowDown}{/Alt}', 'Amsterdam')
    await opens(empty, '{Home}', 'Amsterdam')
    await opens(empty, '{End}', 'Tokyo')
    await opens(empty, 'l', 'Lisbon')

    const chosen = combobox(canvasElement, 'Home city')
    chosen.focus()
    await opens(chosen, '{ArrowDown}', 'London')
    await opens(chosen, '{ArrowUp}', 'London')
    await opens(chosen, '{Enter}', 'London')
    await opens(chosen, ' ', 'London')
    await opens(chosen, '{Alt>}{ArrowDown}{/Alt}', 'London')
    await opens(chosen, '{Home}', 'Amsterdam')
    await opens(chosen, '{End}', 'Tokyo')
    await opens(chosen, 'l', 'Lisbon')
    await expect(shown(chosen)).toBe('London')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// In the open list, the arrows move one enabled option without wrapping, Alt+
// ArrowDown stays put, and Home and End jump. Enter, Space and Alt+ArrowUp
// each choose the active option and close the list, with focus left on the button.
export const MovingAndChoosing: Story = {
  name: 'Moving and choosing',
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    const at = (name: string) => expect(activeLabel(button)).toBe(name)
    button.focus()
    await userEvent.keyboard('{ArrowDown}')
    await at('Amsterdam')
    await userEvent.keyboard('{ArrowUp}')
    await at('Amsterdam')
    await userEvent.keyboard('{ArrowDown}')
    await at('Athens')
    await userEvent.keyboard('{ArrowDown}')
    await at('Lisbon')
    await userEvent.keyboard('{ArrowUp}')
    await at('Athens')
    await userEvent.keyboard('{End}')
    await at('Tokyo')
    await userEvent.keyboard('{ArrowDown}')
    await at('Tokyo')
    await userEvent.keyboard('{Home}')
    await at('Amsterdam')
    await userEvent.keyboard('{ArrowDown}{Alt>}{ArrowDown}{/Alt}')
    await at('Athens')
    await expect(listbox(canvasElement)).toBeInTheDocument()

    await userEvent.keyboard('{Enter}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(shown(button)).toBe('Athens')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('athens')
    await expect(button).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    await at('Athens')
    await userEvent.keyboard('{ArrowDown} ')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(shown(button)).toBe('Lisbon')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('lisbon')

    await userEvent.keyboard('{Enter}{ArrowDown}')
    await at('London')
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(shown(button)).toBe('London')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('london')
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await expect(button).toHaveFocus()
  },
}

// A long list opens scrolled to the chosen option. Page Down and Page Up move
// ten options, landing past a disabled one and stopping at the ends, and the
// active option stays in view.
export const PageKeys: Story = {
  name: 'Page keys',
  args: { options: zones, label: 'Time zone', defaultValue: 'tokyo' },
  play: async ({ canvasElement }) => {
    const button = combobox(canvasElement, 'Time zone')
    const at = (name: string) => expect(activeLabel(button)).toBe(name)
    const inView = async (name: string) => {
      const list = (listbox(canvasElement) as HTMLElement).getBoundingClientRect()
      const item = option(canvasElement, name).getBoundingClientRect()
      await expect(item.top).toBeGreaterThanOrEqual(list.top - 1)
      await expect(item.bottom).toBeLessThanOrEqual(list.bottom + 1)
    }
    button.focus()
    await userEvent.keyboard('{ArrowDown}')
    await at('Tokyo')
    await expect((listbox(canvasElement) as HTMLElement).scrollTop).toBeGreaterThan(0)
    await inView('Tokyo')
    await userEvent.keyboard('{Home}')
    await at('Amsterdam')
    await inView('Amsterdam')
    await userEvent.keyboard('{PageDown}')
    await at('Hong Kong')
    await userEvent.keyboard('{PageDown}')
    await at('Nairobi')
    await inView('Nairobi')
    await userEvent.keyboard('{PageDown}')
    await at('Toronto')
    await userEvent.keyboard('{PageUp}')
    await at('Mexico City')
    await userEvent.keyboard('{PageUp}')
    await at('Dublin')
    await userEvent.keyboard('{PageUp}')
    await at('Amsterdam')
    await userEvent.keyboard('{Escape}')
    await expect(shown(button)).toBe('Tokyo')
  },
}

// Typing jumps to the next enabled option whose text starts with the letters
// typed within half a second; a repeated letter cycles, and a Space in the
// middle of a search is part of it. A Space with no search under way chooses.
export const Typeahead: Story = {
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    const at = (name: string) => expect(activeLabel(button)).toBe(name)
    button.focus()
    await userEvent.keyboard('{ArrowDown}')
    await at('Amsterdam')
    await userEvent.keyboard('a')
    await at('Athens')
    await userEvent.keyboard('a')
    await at('Amsterdam')
    await pause(600)
    await userEvent.keyboard('l')
    await at('Lisbon')
    await userEvent.keyboard('o')
    await at('London')
    await pause(600)
    await userEvent.keyboard('b')
    await at('London')
    await pause(600)
    await userEvent.keyboard('newc')
    await at('Newcastle')
    await pause(600)
    await userEvent.keyboard('new y')
    await at('New York')
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await pause(600)
    await userEvent.keyboard(' ')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(shown(button)).toBe('New York')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('new-york')
  },
}

// Escape closes the list without choosing and leaves focus on the button. A
// press outside closes it too, and so does focus moving anywhere else.
export const Dismissing: Story = {
  render: args => <Row><div style={{ width: 240 }}><Select {...args} /></div><Button>Elsewhere</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    await userEvent.click(button)
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{Escape}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toHaveFocus()
    await expect(shown(button)).toBe('Choose…')

    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await userEvent.pointer({ keys: '[MouseLeft]', target: canvasElement.ownerDocument.body })
    await waitFor(() => expect(listbox(canvasElement)).toBeNull())

    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    within(canvasElement).getByRole('button', { name: 'Elsewhere' }).focus()
    await waitFor(() => expect(listbox(canvasElement)).toBeNull())
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Tab closes the list without choosing and moves on as usual: to the next
// control, and with Shift to the one before.
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Button>Before</Button><div style={{ width: 240 }}><Select {...args} /></div><Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), button = combobox(canvasElement)
    button.focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await userEvent.keyboard('{Tab}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    button.focus()
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(shown(button)).toBe('Choose…')
  },
}

// Controlled value: the button shows what `value` says; a parent that turns a
// choice down keeps showing the placeholder (null), and one that takes it
// shows the new option.
export const ControlledValue: Story = {
  name: 'Controlled value',
  render: args => <Stack gap={12} style={{ maxWidth: 280 }}>
    <Select {...args} value={null} label="Fixed" />
    <Controlled {...args} value="athens" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const fixed = combobox(canvasElement, 'Fixed')
    fixed.focus()
    await userEvent.keyboard('{ArrowDown}{End}{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('tokyo')
    await expect(shown(fixed)).toBe('Choose…')
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeLabel(fixed)).toBe('Amsterdam')
    await userEvent.keyboard('{Escape}')

    const city = combobox(canvasElement)
    await expect(shown(city)).toBe('Athens')
    city.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeLabel(city)).toBe('Athens')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('lisbon')
    await expect(shown(city)).toBe('Lisbon')
  },
}

// Controlled open: rendered open, the list stays as `open` says, landing on
// the first enabled option, and reports Escape and a choice through
// onOpenChange.
export const ControlledOpen: Story = {
  name: 'Controlled open',
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(activeLabel(button)).toBe('Amsterdam')
    button.focus()
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await userEvent.click(option(canvasElement, 'Tokyo'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('tokyo')
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(shown(button)).toBe('Tokyo')
    await expect(option(canvasElement, 'Tokyo')).toHaveAttribute('aria-selected', 'true')
  },
}

// Uncontrolled from defaultValue and defaultOpen: it starts open on the chosen
// option, and Escape closes it. The ref, className, style and other attributes
// reach the button.
const selectRef = createRef<HTMLButtonElement>()
export const Uncontrolled: Story = {
  render: args => <Select {...args} ref={selectRef} defaultValue="tokyo" defaultOpen className="trip" style={{ maxWidth: 280 }} data-testid="trip" />,
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    await expect(selectRef.current).toBe(button)
    await expect(button).toHaveClass('sl-select', 'trip')
    await expect(button).toHaveAttribute('data-testid', 'trip')
    await expect(button.style.maxWidth).toBe('280px')
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(activeLabel(button)).toBe('Tokyo')
    button.focus()
    await userEvent.keyboard('{Escape}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await userEvent.keyboard('{Home}{Enter}')
    await expect(shown(button)).toBe('Amsterdam')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('amsterdam')
  },
}

// Inside a Field: the label names the button (through `for`) and the list
// (through aria-labelledby), the description and error describe it, and
// required and invalid reach it as ARIA. A click on the label only focuses
// the button, as it does a native select.
export const InField: Story = {
  name: 'In a field',
  render: args => <Field required invalid style={{ maxWidth: 280 }}>
    <Field.Label>Office</Field.Label>
    <Select options={args.options} onValueChange={args.onValueChange} />
    <Field.Description>Where the review happens.</Field.Description>
    <Field.Error>Choose an office.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = combobox(canvasElement, 'Office')
    const label = canvas.getByText('Office').closest('label') as HTMLLabelElement
    const description = canvas.getByText('Where the review happens.')
    const error = canvas.getByText('Choose an office.')
    await expect(label.htmlFor).toBe(button.id)
    await expect(button).not.toHaveAttribute('aria-label')
    await expect(button).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(button).toHaveAttribute('aria-required', 'true')
    await expect(button).toHaveAttribute('aria-invalid', 'true')
    await realClick(label)
    await waitFor(() => expect(button).toHaveFocus())
    await expect(listbox(canvasElement)).toBeNull()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await realClick(button)
    const list = listbox(canvasElement) as HTMLElement
    await expect(list).toHaveAttribute('aria-labelledby', label.id)
    await expect(list).not.toHaveAttribute('aria-label')
    await expect(list).toHaveAccessibleName('Office')
    await userEvent.keyboard('{Escape}')
  },
}

// A disabled Field disables the button: it takes no focus, presses and keys
// do nothing, and the hidden input is not submitted.
export const Disabled: Story = {
  render: args => <form style={{ maxWidth: 280 }}>
    <Field disabled>
      <Field.Label>Office</Field.Label>
      <Select options={args.options} onValueChange={args.onValueChange} defaultValue="london" name="office" />
    </Field>
  </form>,
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement, 'Office')
    await expect(button).toBeDisabled()
    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeNull()
    await expect(button).not.toHaveFocus()
    await expect(shown(button)).toBe('London')
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('office')).toBeNull()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Read-only: focusable and showing its value, but no key or press opens it.
// It still submits its value.
export const ReadOnly: Story = {
  name: 'Read-only',
  render: args => <form style={{ maxWidth: 280 }}><Select {...args} readOnly defaultValue="london" name="city" /></form>,
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement)
    await expect(button).toHaveAttribute('aria-readonly', 'true')
    await expect(button).toBeEnabled()
    button.focus()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{Enter} {Alt>}{ArrowDown}{/Alt}{Home}l')
    await expect(listbox(canvasElement)).toBeNull()
    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeNull()
    await expect(button).toHaveFocus()
    await expect(shown(button)).toBe('London')
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('city')).toBe('london')
  },
}

// With a `name`, a hidden input carries the chosen value: empty while none
// is, then the option's value. `form` ties it to a form elsewhere.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <Stack gap={12} style={{ maxWidth: 280 }}>
    <form data-testid="trip"><Select {...args} name="city" /></form>
    <form id="select-elsewhere" data-testid="elsewhere" />
    <Select options={args.options} label="Backup city" name="backup" form="select-elsewhere" defaultValue="tokyo" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trip = canvas.getByTestId('trip') as HTMLFormElement
    await expect(new FormData(trip).get('city')).toBe('')
    combobox(canvasElement).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(new FormData(trip).get('city')).toBe('athens')
    await expect(new FormData(trip).get('backup')).toBeNull()
    await expect(new FormData(canvas.getByTestId('elsewhere') as HTMLFormElement).get('backup')).toBe('tokyo')
  },
}

// Inside a modal Dialog the list renders inside the <dialog>, in the top
// layer: a real click on an option reaches it, though the page outside is
// inert. Escape closes the list first, then the dialog.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Schedule review" defaultOpen>
    <Dialog.Body><Select {...args} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Schedule review' }) as HTMLDialogElement
    const button = within(dialog).getByRole('combobox', { name: 'City' })
    await realClick(button)
    const list = listbox(canvasElement) as HTMLElement
    await expect(dialog).toContainElement(list)
    const london = within(list).getByRole('option', { name: 'London' })
    const rect = london.getBoundingClientRect()
    await expect(london.contains(canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))).toBe(true)
    await realClick(london)
    await expect(listbox(canvasElement)).toBeNull()
    await expect(shown(button)).toBe('London')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('london')
    await expect(button).toHaveFocus()
    await expect(dialog.open).toBe(true)
    await realClick(button)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await press('{Escape}')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(dialog.open).toBe(true)
    await expect(button).toHaveFocus()
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// At the bottom of the viewport the list has no room below, so it flips above
// the button. Fixed to the viewport's bottom edge, so it stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24, width: 240 }}><Select {...args} /></div>,
  play: async ({ canvasElement }) => {
    const button = combobox(canvasElement)
    await userEvent.click(button)
    const popup = (listbox(canvasElement) as HTMLElement).closest('.sl-listbox-popup') as HTMLElement
    await expect(popup).toHaveAttribute('data-side', 'top')
    await waitFor(() => expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(button.getBoundingClientRect().top))
    await expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
    await userEvent.click(option(canvasElement, 'Lisbon'))
    await expect(shown(button)).toBe('Lisbon')
  },
}

// Right to left, the value sits at the right and the chevron at the left (the
// inline end), and the list lines up with the button's right edge. The arrows
// still move down and up the list.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><div style={{ width: 260 }}><Select {...args} defaultValue="london" /></div></Slant>,
  play: async ({ canvasElement }) => {
    const button = combobox(canvasElement)
    const value = button.querySelector('.sl-select-value') as HTMLElement
    const chevron = button.querySelector('.sl-select-chevron') as Element
    await expect(chevron.getBoundingClientRect().right).toBeLessThanOrEqual(value.getBoundingClientRect().left)
    await expect(near(value.getBoundingClientRect().right, button.getBoundingClientRect().right - 13)).toBe(true)
    await userEvent.click(button)
    const popup = (listbox(canvasElement) as HTMLElement).closest('.sl-listbox-popup') as HTMLElement
    await expect(popup.closest('.sl-portal')).toHaveAttribute('dir', 'rtl')
    await expect(near(popup.getBoundingClientRect().right, button.getBoundingClientRect().right)).toBe(true)
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeLabel(button)).toBe('New York')
    await userEvent.keyboard('{Enter}')
    await expect(shown(button)).toBe('New York')
  },
}

// The three heights on the control scale, as an Input's.
export const Sizes: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 280 }}>
    <Select {...args} size="sm" label="Small" defaultValue="lisbon" />
    <Select {...args} label="Medium" defaultValue="lisbon" />
    <Select {...args} size="lg" label="Large" defaultValue="lisbon" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const height = (name: string) => combobox(canvasElement, name).getBoundingClientRect().height
    const token = (name: string) => Number.parseFloat(getComputedStyle(canvasElement.querySelector('.slant') as Element).getPropertyValue(name))
    await expect(near(height('Small'), token('--sl-control-sm'))).toBe(true)
    await expect(near(height('Medium'), token('--sl-control-md'))).toBe(true)
    await expect(near(height('Large'), token('--sl-control-lg'))).toBe(true)
  },
}

// Rich options: the list shows each label and description; the closed select
// shows the chosen option's textValue, which typeahead matches too. With no
// options, the popup says so and there is no list to point at.
const people: SelectOption[] = [
  { value: 'ada', label: <><strong>Ada</strong> Lovelace</>, textValue: 'Ada Lovelace', description: 'Design systems' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compilers' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Orbits and checks' },
]
export const RichOptions: Story = {
  name: 'Rich options',
  render: args => <Stack gap={12} style={{ maxWidth: 280 }}>
    <Select {...args} options={people} label="Owner" defaultValue="ada" />
    <Select {...args} options={[]} label="Empty" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const owner = combobox(canvasElement, 'Owner')
    await expect(shown(owner)).toBe('Ada Lovelace')
    await expect(owner.querySelector('strong')).toBeNull()
    owner.focus()
    await userEvent.keyboard('{ArrowDown}')
    const ada = option(canvasElement, /Ada Lovelace/)
    await expect(ada.querySelector('strong')).toHaveTextContent('Ada')
    await expect(ada.querySelector('.sl-listbox-description')).toHaveTextContent('Design systems')
    await userEvent.keyboard('k')
    await expect(activeLabel(owner)).toBe('Katherine Johnson')
    await userEvent.keyboard('{Escape}')

    const empty = combobox(canvasElement, 'Empty')
    await userEvent.click(empty)
    await expect(empty).toHaveAttribute('aria-expanded', 'true')
    await expect(empty).not.toHaveAttribute('aria-controls')
    await expect(empty).not.toHaveAttribute('aria-activedescendant')
    await expect(listbox(canvasElement)).toBeNull()
    await expect(page(canvasElement).getByText('No options')).toHaveClass('sl-listbox-empty')
    await userEvent.keyboard('{Enter}')
    await expect(page(canvasElement).queryByText('No options')).toBeNull()
  },
}

// The GPU runner is disabled and says why; the macOS runner is disabled without a reason.
const runners: SelectOption[] = [
  { value: 'cpu', label: 'CPU runner', description: '4 cores' },
  { value: 'gpu', label: 'GPU runner', description: '1× A100', disabled: true, reason: 'No GPU minutes left this month' },
  { value: 'arm', label: 'Arm runner', description: '8 cores' },
  { value: 'mac', label: 'macOS runner', disabled: true },
]

// A disabled option with a reason shows it under the label, after the
// description, at full strength while the rest of the option dims. The
// reason is the option's accessible description and not part of its name.
// The option can't be chosen: hovering doesn't light it, a click does
// nothing, typing its first letter doesn't reach it, and the arrows step over
// it, so Enter takes the next option. Options without a reason are unchanged.
export const DisabledReasons: Story = {
  name: 'Disabled reasons',
  args: { options: runners, label: 'Runner' },
  play: async ({ canvasElement, args }) => {
    const button = combobox(canvasElement, 'Runner')
    await userEvent.click(button)
    await expect(activeLabel(button)).toBe('CPU runner')
    const gpu = option(canvasElement, /GPU runner/)
    const reason = gpu.querySelector('.sl-listbox-reason') as HTMLElement
    await expect(gpu).toHaveAttribute('aria-disabled', 'true')
    await expect(reason).toHaveTextContent('No GPU minutes left this month')
    // Waited for: the popup fades in from transparent.
    await waitFor(() => expect(reason).toBeVisible())
    await expect(gpu.querySelector('.sl-listbox-description')?.nextElementSibling).toBe(reason)
    await expect(gpu).toHaveAttribute('aria-describedby', reason.id)
    await expect(gpu).toHaveAccessibleDescription('No GPU minutes left this month')
    await expect(gpu).toHaveAccessibleName(/^GPU runner/)
    await expect(gpu).not.toHaveAccessibleName(/minutes/)
    await expect(getComputedStyle(gpu).opacity).toBe('1')
    await expect(Number(getComputedStyle(gpu.querySelector('.sl-listbox-label') as HTMLElement).opacity)).toBeLessThan(1)
    await expect(Number(getComputedStyle(reason).opacity)).toBe(1)

    const mac = option(canvasElement, 'macOS runner')
    await expect(mac).toHaveAttribute('aria-disabled', 'true')
    await expect(mac).not.toHaveAttribute('aria-describedby')
    await expect(mac).not.toHaveAttribute('data-reason')
    await expect(mac.querySelector('.sl-listbox-reason')).toBeNull()
    await expect(Number(getComputedStyle(mac).opacity)).toBeLessThan(1)
    await expect(option(canvasElement, /CPU runner/)).not.toHaveAttribute('aria-describedby')

    await userEvent.hover(gpu)
    await expect(activeLabel(button)).toBe('CPU runner')
    await userEvent.click(gpu)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(button).toHaveFocus()

    await press('g')
    await expect(activeLabel(button)).toBe('CPU runner')
    await pause(600)
    await press('{ArrowDown}')
    await waitFor(() => expect(activeLabel(button)).toBe('Arm runner'))
    await press('{Enter}')
    await waitFor(() => expect(listbox(canvasElement)).toBeNull())
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('arm')
    await expect(shown(button)).toBe('Arm runner')
  },
}

export const DocsDemo = docsDemo('select')
