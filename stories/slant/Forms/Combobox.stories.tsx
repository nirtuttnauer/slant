import { createRef, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Combobox, Dialog, Field, Row, Slant, Stack, Text, type ComboboxOption, type ComboboxProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const people: ComboboxOption[] = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'hedy', label: 'Hedy Lamarr', disabled: true },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'katherine', label: 'Katherine Johnson' },
  { value: 'margaret', label: 'Margaret Hamilton' },
]

const meta = {
  title: 'Slant/Forms/Combobox',
  component: Combobox,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Assignee', options: people, placeholder: 'Choose a person', onValueChange: fn(), onInputValueChange: fn(), onOpenChange: fn(), style: { maxWidth: 320 } },
} satisfies Meta<typeof Combobox>
export default meta
type Story = StoryObj<typeof meta>

// The list is portaled to the end of the body (or into an open dialog), so
// its roles are found on the whole page; the input stays in the canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const combobox = (canvasElement: HTMLElement, name = 'Assignee') => within(canvasElement).getByRole<HTMLInputElement>('combobox', { name })
const listbox = (canvasElement: HTMLElement, name = 'Assignee') => page(canvasElement).getByRole('listbox', { name })
const toggle = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: 'Show options' })
const names = (list: HTMLElement) => within(list).getAllByRole('option').map(option => option.textContent)
// The option the input's aria-activedescendant names, by its text; null for none.
const activeName = (input: HTMLInputElement) => {
  const id = input.getAttribute('aria-activedescendant')
  return id ? input.ownerDocument.getElementById(id)?.textContent ?? 'missing' : null
}
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent

// A parent that owns the value and shows it, and can choose from outside.
function Controlled(props: ComboboxProps) {
  const [value, setValue] = useState<string | null>(props.value ?? null)
  return <Stack gap={10}>
    <Combobox {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
    <Text variant="hint">Value: {value ?? 'none'}</Text>
    <Row>
      <Button size="sm" onClick={() => setValue('margaret')}>Choose Margaret</Button>
      <Button size="sm" onClick={() => setValue(null)}>Clear value</Button>
    </Row>
  </Stack>
}

// An async source: every change of the text starts a search that answers a
// moment later, with the matches by first or last name, and the list says it
// is loading meanwhile.
function Async(props: ComboboxProps) {
  const [results, setResults] = useState<ComboboxOption[]>([])
  const [pending, setPending] = useState(false)
  const timer = useRef(0)
  const search = (text: string) => {
    props.onInputValueChange?.(text)
    window.clearTimeout(timer.current)
    setPending(true)
    timer.current = window.setTimeout(() => {
      const needle = text.trim().toLowerCase()
      setResults(people.filter(person => String(person.label).toLowerCase().split(' ').some(part => part.startsWith(needle))))
      setPending(false)
    }, 150)
  }
  return <Combobox {...props} options={results} filter={false} loading={pending} onInputValueChange={search} />
}

export const Playground: Story = {}

// An input in an InputGroup: role combobox with list autocomplete, collapsed,
// and a chevron button at the inline end that stays out of the tab order.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    await expect(input).toHaveAttribute('type', 'text')
    await expect(input).toHaveAttribute('aria-autocomplete', 'list')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveAttribute('autocomplete', 'off')
    await expect(input).not.toHaveAttribute('aria-controls')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-combobox')
    await expect(group).not.toHaveAttribute('data-open')
    const button = toggle(canvasElement)
    await expect(button).toHaveAttribute('tabindex', '-1')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(group.querySelector('.sl-input-group-addon[data-side="end"]')).toContainElement(button)
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
  },
}

// Typing opens the list filtered to the options whose text contains it,
// ignoring case, with the first enabled match active (the disabled one is
// shown but skipped), and reports the text. Enter chooses the active option:
// the input shows its text and the list closes.
export const Typing: Story = {
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'h')
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('h')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    const list = listbox(canvasElement)
    await expect(names(list)).toEqual(['Hedy Lamarr', 'Grace Hopper', 'Katherine Johnson', 'Margaret Hamilton'])
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).toHaveAttribute('aria-controls', list.id)
    await expect(activeName(input)).toBe('Grace Hopper')
    await expect(within(list).getByRole('option', { name: 'Hedy Lamarr' })).toHaveAttribute('aria-disabled', 'true')
    await expect(input.closest('.sl-combobox')).toHaveAttribute('data-open')
    await userEvent.type(input, 'AM')
    await expect(names(list)).toEqual(['Margaret Hamilton'])
    await expect(activeName(input)).toBe('Margaret Hamilton')
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('margaret')
    await expect(input).toHaveValue('Margaret Hamilton')
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('Margaret Hamilton')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// ArrowDown opens on the first option when none is chosen, and the arrows
// move through the list, skipping the disabled option and wrapping at both
// ends; Alt+ArrowUp closes it without choosing. ArrowUp opens on the last.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    input.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(names(listbox(canvasElement))).toHaveLength(6)
    await expect(activeName(input)).toBe('Ada Lovelace')
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeName(input)).toBe('Alan Turing')
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeName(input)).toBe('Grace Hopper')
    await userEvent.keyboard('{ArrowUp}')
    await expect(activeName(input)).toBe('Alan Turing')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(activeName(input)).toBe('Margaret Hamilton')
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeName(input)).toBe('Ada Lovelace')
    await expect(listbox(canvasElement).querySelector('[data-active]')).toHaveTextContent('Ada Lovelace')
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{ArrowUp}')
    await expect(activeName(input)).toBe('Margaret Hamilton')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(input).toHaveValue('')
  },
}

// With a value, ArrowDown opens on the chosen option (checked) and ArrowUp on
// the last; Alt+ArrowDown opens without an active option, and ArrowDown from
// there goes to the chosen one.
export const OpensOnChosen: Story = {
  name: 'Opens on the chosen option',
  args: { defaultValue: 'grace' },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await expect(input).toHaveValue('Grace Hopper')
    input.focus()
    await userEvent.keyboard('{ArrowDown}')
    const grace = within(listbox(canvasElement)).getByRole('option', { name: 'Grace Hopper' })
    await expect(activeName(input)).toBe('Grace Hopper')
    await expect(grace).toHaveAttribute('aria-selected', 'true')
    await expect(grace.querySelector('.sl-listbox-check svg')).not.toBeNull()
    await expect(within(listbox(canvasElement)).getByRole('option', { name: 'Ada Lovelace' })).toHaveAttribute('aria-selected', 'false')
    await userEvent.keyboard('{Escape}')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await userEvent.keyboard('{ArrowUp}')
    await expect(activeName(input)).toBe('Margaret Hamilton')
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    await expect(names(listbox(canvasElement))).toHaveLength(6)
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{ArrowDown}')
    await expect(activeName(input)).toBe('Grace Hopper')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(input).toHaveValue('Grace Hopper')
  },
}

// Home and End are the input's: they move the caret and leave the list and
// its active option alone.
export const HomeEnd: Story = {
  name: 'Home and End',
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'grace')
    await expect(activeName(input)).toBe('Grace Hopper')
    await userEvent.keyboard('{Home}')
    await expect(input.selectionStart).toBe(0)
    await userEvent.keyboard('{End}')
    await expect(input.selectionStart).toBe(5)
    await expect(activeName(input)).toBe('Grace Hopper')
    await expect(listbox(canvasElement)).toBeInTheDocument()
  },
}

// Enter that chooses an option doesn't submit the form around the field;
// with the list closed, Enter submits as usual, with the chosen value.
const submitted = fn()
export const EnterInForm: Story = {
  name: 'Enter in a form',
  render: args => <form onSubmit={event => { event.preventDefault(); submitted(new FormData(event.currentTarget).get('assignee')) }}>
    <Stack gap={10}>
      <Combobox {...args} name="assignee" />
      <Button type="submit">Save</Button>
    </Stack>
  </form>,
  play: async ({ canvasElement, args }) => {
    submitted.mockClear()
    const input = combobox(canvasElement)
    await userEvent.type(input, 'kat{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('katherine')
    await expect(input).toHaveValue('Katherine Johnson')
    await expect(submitted).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(submitted).toHaveBeenCalledTimes(1)
    await expect(submitted).toHaveBeenLastCalledWith('katherine')
  },
}

// By pointer: the chevron opens the full list with focus left in the input,
// hovering lights an option, a click chooses it and closes the list, and a
// disabled option ignores clicks. A second press on the chevron closes it.
export const Pointer: Story = {
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    const button = toggle(canvasElement)
    await userEvent.click(button)
    await expect(input).toHaveFocus()
    const list = listbox(canvasElement)
    await expect(names(list)).toHaveLength(6)
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', list.id)
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.hover(within(list).getByRole('option', { name: 'Alan Turing' }))
    await expect(activeName(input)).toBe('Alan Turing')
    await userEvent.click(within(list).getByRole('option', { name: 'Hedy Lamarr' }))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(listbox(canvasElement)).toBe(list)
    await userEvent.click(within(list).getByRole('option', { name: 'Grace Hopper' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('grace')
    await expect(input).toHaveValue('Grace Hopper')
    await expect(input).toHaveFocus()
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await userEvent.click(button)
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await userEvent.click(button)
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue('Grace Hopper')
  },
}

// Escape closes the open list and goes no further; on a closed list it
// clears the text (and the value), still going no further, so a dialog
// listening on the document stays open. With the field empty it reaches the document.
export const Escape: Story = {
  args: { defaultValue: 'ada' },
  play: async ({ canvasElement, args }) => {
    const escapes = fn()
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes(event.defaultPrevented) }
    document.addEventListener('keydown', listener)
    try {
      const input = combobox(canvasElement)
      input.focus()
      await userEvent.keyboard('{ArrowDown}')
      await expect(listbox(canvasElement)).toBeInTheDocument()
      await userEvent.keyboard('{Escape}')
      await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
      await expect(input).toHaveValue('Ada Lovelace')
      await expect(args.onValueChange).not.toHaveBeenCalled()
      await userEvent.keyboard('{Escape}')
      await expect(input).toHaveValue('')
      await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
      await expect(escapes).not.toHaveBeenCalled()
      await userEvent.keyboard('{Escape}')
      await expect(escapes).toHaveBeenCalledWith(false)
    } finally {
      document.removeEventListener('keydown', listener)
    }
  },
}

// A press outside the field and the list closes it; the blur that comes with
// it puts the chosen option's text back over what was typed.
export const OutsidePress: Story = {
  name: 'Outside press',
  args: { defaultValue: 'ada' },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'x')
    await expect(page(canvasElement).getByText('No results for “Ada Lovelacex”')).toBeInTheDocument()
    await userEvent.pointer({ keys: '[MouseLeft]', target: canvasElement.ownerDocument.body })
    await waitFor(() => expect(page(canvasElement).queryByText('No results for “Ada Lovelacex”')).toBeNull())
    await expect(input).not.toHaveFocus()
    await expect(input).toHaveValue('Ada Lovelace')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Tab closes the list without choosing and moves on; without allowCustom,
// the text goes back to the chosen option's (none here, so it empties).
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Combobox {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'gr')
    await expect(activeName(input)).toBe('Grace Hopper')
    await userEvent.keyboard('{Tab}')
    await expect(within(canvasElement).getByRole('button', { name: 'After' })).toHaveFocus()
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).toHaveValue('')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Clearing the text chooses nothing: the value becomes null, and the list
// stays open on every option.
export const ClearingText: Story = {
  name: 'Clearing the text',
  args: { defaultValue: 'alan' },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.clear(input)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(names(listbox(canvasElement))).toHaveLength(6)
    await expect(within(listbox(canvasElement)).getByRole('option', { name: 'Alan Turing' })).toHaveAttribute('aria-selected', 'false')
    input.blur()
    await expect(input).toHaveValue('')
  },
}

// No match: the popup says so in place of a list, so there is no listbox to
// point at and the input reports itself collapsed; Enter chooses nothing.
// emptyText replaces the line.
export const NoMatch: Story = {
  name: 'No match',
  render: args => <Stack gap={12}>
    <Combobox {...args} />
    <Combobox {...args} label="Reviewer" emptyText={query => `Nobody called “${query}”`} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'zz')
    await expect(page(canvasElement).getByText('No results for “zz”')).toHaveClass('sl-listbox-empty')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-controls')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    const reviewer = combobox(canvasElement, 'Reviewer')
    await userEvent.type(reviewer, 'qq')
    await expect(page(canvasElement).getByText('Nobody called “qq”')).toBeInTheDocument()
  },
}

// The number of results is read out politely once the list settles.
export const AnnouncesCount: Story = {
  name: 'Announces the count',
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'h')
    await waitFor(() => expect(announced(canvasElement)).toBe('4 results'))
    await userEvent.type(input, 'op')
    await waitFor(() => expect(announced(canvasElement)).toBe('1 result'))
  },
}

// An async source: `filter={false}` shows the options as given, and while
// `loading` the list is busy and says so. When the results arrive the first
// is active, Enter takes it, and the count is read out.
export const AsyncSource: Story = {
  name: 'Async source',
  args: { label: 'Repository owner' },
  render: args => <Async {...args} />,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement, 'Repository owner')
    await userEvent.type(input, 'ho')
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('ho')
    const list = listbox(canvasElement, 'Repository owner')
    await expect(list).toHaveAttribute('aria-busy', 'true')
    await expect(page(canvasElement).getByText('Loading…')).toHaveClass('sl-listbox-empty')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(names(listbox(canvasElement, 'Repository owner'))).toEqual(['Grace Hopper']))
    await expect(listbox(canvasElement, 'Repository owner')).not.toHaveAttribute('aria-busy')
    await expect(page(canvasElement).queryByText('Loading…')).toBeNull()
    await expect(activeName(input)).toBe('Grace Hopper')
    await waitFor(() => expect(announced(canvasElement)).toBe('1 result'))
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('grace')
    await expect(input).toHaveValue('Grace Hopper')
    // The option may leave the results; leaving the field still puts its text back.
    await userEvent.type(input, 'zz')
    await waitFor(() => expect(page(canvasElement).getByText('No results for “Grace Hopperzz”')).toBeInTheDocument())
    await expect(input).toHaveFocus()
    input.blur()
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('Grace Hopper')
    await expect(input).toHaveValue('Grace Hopper')
  },
}

// allowCustom keeps text that matches no option: the value is null and the
// form submits the text. Text naming an option, in any case, chooses it.
export const AllowCustom: Story = {
  name: 'Allow custom',
  args: { allowCustom: true },
  render: args => <form><Combobox {...args} name="assignee" /></form>,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await userEvent.type(input, 'Joan Clarke')
    await expect(new FormData(form).get('assignee')).toBe('Joan Clarke')
    input.blur()
    await expect(input).toHaveValue('Joan Clarke')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.clear(input)
    await userEvent.type(input, 'grace hopper')
    input.blur()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('grace')
    await expect(input).toHaveValue('Grace Hopper')
    await expect(new FormData(form).get('assignee')).toBe('grace')
    await userEvent.type(input, ' jr')
    input.blur()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(input).toHaveValue('Grace Hopper jr')
    await expect(new FormData(form).get('assignee')).toBe('Grace Hopper jr')
  },
}

// Controlled: the parent owns the value. Choosing reports it and the parent
// keeps it; a value set from outside rewrites the text, and null empties it.
export const ControlledValue: Story = {
  name: 'Controlled value',
  render: args => <Controlled {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = combobox(canvasElement)
    await userEvent.type(input, 'alan{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('alan')
    await expect(canvas.getByText('Value: alan')).toBeInTheDocument()
    await expect(input).toHaveValue('Alan Turing')
    await userEvent.click(canvas.getByRole('button', { name: 'Choose Margaret' }))
    await expect(input).toHaveValue('Margaret Hamilton')
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('Margaret Hamilton')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear value' }))
    await expect(input).toHaveValue('')
    await expect(canvas.getByText('Value: none')).toBeInTheDocument()
  },
}

// A value with no state behind it holds: choosing is reported, and the text
// goes back to the value the parent passed.
export const HeldValue: Story = {
  name: 'Held value',
  args: { value: 'ada' },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await expect(input).toHaveValue('Ada Lovelace')
    input.focus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('alan')
    await expect(input).toHaveValue('Ada Lovelace')
  },
}

// Controlled text and open state: the parent holds both, and the list shows
// only while `open` says so.
function ControlledTextAndOpen(props: ComboboxProps) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  return <Stack gap={10}>
    <Combobox {...props} inputValue={text} onInputValueChange={setText} open={open} onOpenChange={setOpen} />
    <Text variant="hint">Text: “{text}” · {open ? 'open' : 'closed'}</Text>
  </Stack>
}
export const ControlledText: Story = {
  name: 'Controlled text and open',
  render: args => <ControlledTextAndOpen {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = combobox(canvasElement)
    await userEvent.type(input, 'mar')
    await expect(canvas.getByText('Text: “mar” · open')).toBeInTheDocument()
    await expect(names(listbox(canvasElement))).toEqual(['Hedy Lamarr', 'Margaret Hamilton'])
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByText('Text: “Margaret Hamilton” · closed')).toBeInTheDocument()
  },
}

// Uncontrolled: no `value`, so it keeps its own from `defaultValue`, and the
// text from the option, unless defaultInputValue says otherwise.
export const Uncontrolled: Story = {
  render: args => <Stack gap={12}>
    <Combobox {...args} defaultValue="katherine" />
    <Combobox {...args} label="Second reviewer" defaultInputValue="Ka" defaultOpen />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await expect(input).toHaveValue('Katherine Johnson')
    const second = combobox(canvasElement, 'Second reviewer')
    await expect(second).toHaveValue('Ka')
    await expect(names(listbox(canvasElement, 'Second reviewer'))).toHaveLength(6)
    await userEvent.type(input, '{Backspace}')
    await expect(names(listbox(canvasElement))).toEqual(['Katherine Johnson'])
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(input).toHaveValue('Katherine Johnson')
    await expect(second).toHaveValue('Ka')
  },
}

// The ref and other attributes reach the input; className and style the group.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <Combobox {...args} ref={inputRef} className="assignee-picker" data-testid="assignee" />,
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'assignee')
    await expect(input).toHaveAttribute('placeholder', 'Choose a person')
    await expect(input).not.toHaveClass('assignee-picker')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-combobox', 'assignee-picker')
    await expect(group.style.maxWidth).toBe('320px')
  },
}

// In a Field: the label names the input and its list, the description and
// error describe it, and invalid, disabled and readOnly reach it. Read-only,
// it shows the value and never opens.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <Stack gap={14}>
    <Field invalid>
      <Field.Label>Owner</Field.Label>
      <Combobox {...args} label={undefined} />
      <Field.Description>Who answers for the release.</Field.Description>
      <Field.Error>Choose an owner.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Archived by</Field.Label>
      <Combobox {...args} label={undefined} defaultValue="ada" />
    </Field>
    <Field readOnly>
      <Field.Label>Created by</Field.Label>
      <Combobox {...args} label={undefined} defaultValue="alan" />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const owner = combobox(canvasElement, 'Owner')
    await expect(owner).not.toHaveAttribute('aria-label')
    await expect(canvas.getByText('Owner').closest('label')).toHaveAttribute('for', owner.id)
    await expect(owner).toHaveAttribute('aria-invalid', 'true')
    await expect(owner).toHaveAccessibleDescription('Who answers for the release. Choose an owner.')
    await userEvent.type(owner, 'a')
    await expect(listbox(canvasElement, 'Owner')).toHaveAttribute('aria-labelledby', canvas.getByText('Owner').closest('label')?.id)
    await userEvent.keyboard('{Escape}')
    const archived = combobox(canvasElement, 'Archived by')
    await expect(archived).toBeDisabled()
    await expect(archived).toHaveValue('Ada Lovelace')
    await expect(archived.closest('.sl-combobox')?.querySelector('.sl-combobox-toggle')).toBeDisabled()
    const created = combobox(canvasElement, 'Created by')
    await expect(created).toHaveAttribute('readonly')
    created.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(created).toHaveValue('Alan Turing')
  },
}

// A `name` submits the chosen value through a hidden input: empty while
// nothing is chosen, never the text shown.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form><Combobox {...args} name="assignee" defaultValue="ada" /></form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const hidden = form.querySelector('input[type="hidden"]') as HTMLInputElement
    await expect(hidden).toHaveAttribute('name', 'assignee')
    await expect(combobox(canvasElement)).not.toHaveAttribute('name')
    await expect(new FormData(form).get('assignee')).toBe('ada')
    const input = combobox(canvasElement)
    await userEvent.clear(input)
    await expect(new FormData(form).get('assignee')).toBe('')
    await userEvent.type(input, 'marg{Enter}')
    await expect(new FormData(form).get('assignee')).toBe('margaret')
    await expect(new FormData(form).getAll('assignee')).toEqual(['margaret'])
  },
}

// Inside an open Dialog the list portals into the <dialog>, in the top layer:
// a real click on an option reaches it though the page outside is inert.
// Escape closes the list, then clears the text, each time leaving the dialog
// open; only on an empty, closed field does it close the dialog.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Assign task" defaultOpen>
    <Dialog.Body><Combobox {...args} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Assign task' }) as HTMLDialogElement
    const input = within(dialog).getByRole<HTMLInputElement>('combobox', { name: 'Assignee' })
    await waitFor(() => expect(input).toHaveFocus())
    await press('gr')
    const list = listbox(canvasElement)
    await expect(dialog).toContainElement(list)
    await realClick(within(list).getByRole('option', { name: 'Grace Hopper' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('grace')
    await expect(input).toHaveValue('Grace Hopper')
    await expect(input).toHaveFocus()
    await expect(dialog.open).toBe(true)
    await press('{ArrowDown}')
    await expect(listbox(canvasElement)).toBeInTheDocument()
    await press('{Escape}')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await expect(input).toHaveValue('')
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// At the bottom of the viewport the list has no room below, so it flips above
// the field. Fixed to the viewport's bottom edge, so it stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24, width: 280 }}><Combobox {...args} /></div>,
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    input.focus()
    await userEvent.keyboard('{ArrowDown}')
    const popup = listbox(canvasElement).closest('.sl-listbox-popup') as HTMLElement
    const group = input.closest('.sl-combobox') as HTMLElement
    await expect(popup).toHaveAttribute('data-side', 'top')
    await waitFor(() => expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(group.getBoundingClientRect().top))
    await expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  },
}

// The list is as wide as the whole field, chevron included, and hangs from
// its inline start; right to left, that is the right edge, and the chevron
// sits at the left end.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Combobox {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    const group = input.closest('.sl-combobox') as HTMLElement
    const button = toggle(canvasElement)
    await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(input.getBoundingClientRect().left + 1)
    await userEvent.click(button)
    const popup = listbox(canvasElement).closest('.sl-listbox-popup') as HTMLElement
    await expect(popup.closest('.sl-portal')).toHaveAttribute('dir', 'rtl')
    await expect(popup).toHaveAttribute('data-side', 'bottom')
    await expect(Math.abs(popup.getBoundingClientRect().right - group.getBoundingClientRect().right)).toBeLessThanOrEqual(1)
    await expect(popup.getBoundingClientRect().width).toBeGreaterThanOrEqual(group.getBoundingClientRect().width - 1)
  },
}

// Each size is a step on the control-height scale, with the chevron inside it.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <Combobox key={size} {...args} size={size} label={`Assignee ${size}`} />)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const group = combobox(canvasElement, `Assignee ${size}`).closest('.sl-input-group') as HTMLElement
      await expect(group).toHaveAttribute('data-size', size)
      const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
      await expect(group.getBoundingClientRect().height).toBe(height)
    }
  },
}

// A <Slant messages> root replaces the built-in strings: the chevron's name,
// the empty line and the count.
export const Messages: Story = {
  render: args => <Slant messages={{ showOptions: 'Afficher les options', noResults: query => `Aucun résultat pour « ${query} »`, results: count => `${count} résultats` }}>
    <Combobox {...args} />
  </Slant>,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Afficher les options' })).toBeInTheDocument()
    const input = combobox(canvasElement)
    await userEvent.type(input, 'zz')
    await expect(page(canvasElement).getByText('Aucun résultat pour « zz »')).toBeInTheDocument()
    await waitFor(() => expect(announced(canvasElement)).toBe('0 résultats'))
  },
}

// The GPU runner is disabled and says why; the macOS runner is disabled without a reason.
const runners: ComboboxOption[] = [
  { value: 'cpu', label: 'CPU runner', description: '4 cores' },
  { value: 'gpu', label: 'GPU runner', description: '1× A100', disabled: true, reason: 'No GPU minutes left this month' },
  { value: 'arm', label: 'Arm runner', description: '8 cores' },
  { value: 'mac', label: 'macOS runner', disabled: true },
]

// A disabled option with a reason shows it under the label, after the
// description, and it is the option's accessible description, not part of its
// name. The option can't be chosen: a click does nothing, and typing its name
// leaves no option active, so Enter chooses nothing and leaves the field as a
// blur would. Options without a reason are unchanged.
export const DisabledReasons: Story = {
  name: 'Disabled reasons',
  args: { options: runners, label: 'Runner', placeholder: 'Choose a runner' },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement, 'Runner')
    await userEvent.click(toggle(canvasElement))
    await expect(input).toHaveFocus()
    const gpu = within(listbox(canvasElement, 'Runner')).getByRole('option', { name: /GPU runner/ })
    const reason = gpu.querySelector('.sl-listbox-reason') as HTMLElement
    await expect(gpu).toHaveAttribute('aria-disabled', 'true')
    await expect(reason).toHaveTextContent('No GPU minutes left this month')
    // Waited for: the popup fades in from transparent.
    await waitFor(() => expect(reason).toBeVisible())
    await expect(gpu.querySelector('.sl-listbox-description')?.nextElementSibling).toBe(reason)
    await expect(gpu).toHaveAttribute('aria-describedby', reason.id)
    await expect(gpu).toHaveAccessibleDescription('No GPU minutes left this month')
    await expect(gpu).not.toHaveAccessibleName(/minutes/)
    const mac = within(listbox(canvasElement, 'Runner')).getByRole('option', { name: 'macOS runner' })
    await expect(mac).not.toHaveAttribute('aria-describedby')
    await expect(mac.querySelector('.sl-listbox-reason')).toBeNull()

    await userEvent.click(gpu)
    await expect(listbox(canvasElement, 'Runner')).toBeInTheDocument()
    await expect(input).toHaveValue('')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('gpu')

    await userEvent.type(input, 'GPU')
    await waitFor(() => expect(names(listbox(canvasElement, 'Runner'))).toHaveLength(1))
    await expect(within(listbox(canvasElement, 'Runner')).getByRole('option')).toHaveAccessibleDescription('No GPU minutes left this month')
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await press('{Enter}')
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'))
    await expect(input).toHaveValue('')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('gpu')
  },
}

export const DocsDemo = docsDemo('combobox')
