import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Field, Slant, Stack, TagInput, Text, type TagInputProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const labels = [
  { value: 'design', label: 'Design' },
  { value: 'research', label: 'Research' },
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'legacy', label: 'Legacy', disabled: true },
  { value: 'docs', label: 'Docs' },
]

// Holds the tags as a controlled caller would.
function Controlled(props: TagInputProps) {
  const [value, setValue] = useState(props.value ?? [])
  return <TagInput {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const meta = {
  title: 'Slant/Forms/TagInput',
  component: TagInput,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Labels', placeholder: 'Add a label', onValueChange: fn(), style: { maxWidth: 360 } },
} satisfies Meta<typeof TagInput>
export default meta
type Story = StoryObj<typeof meta>

// The suggestions are portaled to the end of the body, so they are found on
// the whole page; the field stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const textbox = (canvasElement: HTMLElement, name = 'Labels') => within(canvasElement).getByRole<HTMLInputElement>('textbox', { name })
const combobox = (canvasElement: HTMLElement, name = 'Labels') => within(canvasElement).getByRole<HTMLInputElement>('combobox', { name })
const fieldOf = (input: HTMLElement) => input.closest('.sl-tag-input') as HTMLElement
const tagsOf = (input: HTMLElement) => Array.from(fieldOf(input).querySelectorAll('.sl-tag-input-tag-label'), node => node.textContent)
const removeButton = (container: HTMLElement, tag: string) => within(container).getByRole('button', { name: `Remove ${tag}` })
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
// The text of the option aria-activedescendant names, if any.
const activeOf = (input: HTMLElement) => {
  const id = input.getAttribute('aria-activedescendant')
  return id ? input.ownerDocument.getElementById(id)?.textContent : undefined
}

export const Playground: Story = { args: { suggestions: labels, defaultValue: ['design'] } }

// The field holds a list of the tags, each its text and a remove button kept
// out of the tab order, then the input. Without suggestions the input is a
// plain text box, and it never carries the name.
export const Anatomy: Story = {
  args: { defaultValue: ['design', 'research'], name: 'labels' },
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    const field = fieldOf(input)
    await expect(field).toHaveAttribute('data-size', 'md')
    const list = within(field).getByRole('list')
    await expect(list.tagName).toBe('UL')
    const items = within(list).getAllByRole('listitem')
    await expect(items.map(item => item.querySelector('.sl-tag-input-tag-label')?.textContent)).toEqual(['design', 'research'])
    const remove = removeButton(canvasElement, 'design')
    await expect(items[0]).toContainElement(remove)
    await expect(remove).toHaveAttribute('tabindex', '-1')
    await expect(remove).toHaveAttribute('type', 'button')
    await expect(list.nextElementSibling).toBe(input)
    await expect(input).not.toHaveAttribute('aria-expanded')
    await expect(input).not.toHaveAttribute('name')
  },
}

// Enter adds the trimmed text, and so does typing a comma, the default
// delimiter; either clears the input and announces the tag. Empty text and a
// tag already there (ignoring case) are skipped, and the text stays. Enter
// with text is the field's, so a form around it isn't submitted.
export const Adding: Story = {
  play: async ({ canvasElement, args }) => {
    const enters = fn()
    const listener = (event: KeyboardEvent) => { if (event.key === 'Enter') enters(event.defaultPrevented) }
    document.addEventListener('keydown', listener)
    try {
      const input = textbox(canvasElement)
      await userEvent.type(input, '  design {Enter}')
      await expect(tagsOf(input)).toEqual(['design'])
      await expect(input).toHaveValue('')
      await expect(args.onValueChange).toHaveBeenLastCalledWith(['design'])
      await expect(enters).toHaveBeenLastCalledWith(true)
      await waitFor(() => expect(announced(canvasElement)).toBe('design added'))

      await userEvent.type(input, 'user research,')
      await expect(tagsOf(input)).toEqual(['design', 'user research'])
      await expect(input).toHaveValue('')

      // Nothing to add: Enter goes on to the form.
      await userEvent.type(input, '{Enter}')
      await expect(enters).toHaveBeenLastCalledWith(false)
      await userEvent.type(input, 'Design{Enter}')
      await expect(tagsOf(input)).toEqual(['design', 'user research'])
      await expect(input).toHaveValue('Design')
      await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    } finally {
      document.removeEventListener('keydown', listener)
    }
  },
}

// `validate` checks custom text, and what it turns down stays in the input.
// At `max` adding stops; below it again, the same text goes in.
export const Validation: Story = {
  args: { label: 'Recipients', placeholder: 'Add an email', validate: (text: string) => /^\S+@\S+$/.test(text), max: 2 },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement, 'Recipients')
    await userEvent.type(input, 'ada{Enter}')
    await expect(tagsOf(input)).toEqual([])
    await expect(input).toHaveValue('ada')
    await userEvent.type(input, '@tutn.io{Enter}')
    await expect(tagsOf(input)).toEqual(['ada@tutn.io'])
    await userEvent.type(input, 'bo@tutn.io,')
    await expect(tagsOf(input)).toEqual(['ada@tutn.io', 'bo@tutn.io'])
    await userEvent.type(input, 'cy@tutn.io{Enter}')
    await expect(tagsOf(input)).toEqual(['ada@tutn.io', 'bo@tutn.io'])
    await expect(input).toHaveValue('cy@tutn.io')
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    await realClick(removeButton(canvasElement, 'bo@tutn.io'))
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['ada@tutn.io', 'cy@tutn.io'])
  },
}

// A paste with delimiters or line breaks adds each piece in one change; empty
// pieces and tags already there are dropped, and the pieces turned down stay
// in the input. A paste with neither is plain text.
export const Paste: Story = {
  args: { defaultValue: ['design'], validate: (text: string) => !/\s/.test(text) },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    input.focus()
    await userEvent.paste('research, Design,\nfrontend\r\nuser research, , backend')
    await expect(tagsOf(input)).toEqual(['design', 'research', 'frontend', 'backend'])
    await expect(input).toHaveValue('user research')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['design', 'research', 'frontend', 'backend'])
    await waitFor(() => expect(announced(canvasElement)).toBe('research added. frontend added. backend added'))
    await userEvent.clear(input)
    await userEvent.paste('docs')
    await expect(input).toHaveValue('docs')
    await expect(tagsOf(input)).toEqual(['design', 'research', 'frontend', 'backend'])
  },
}

// Backspace in the empty input removes the last tag. Left Arrow at the
// input's start moves to the last tag's remove button; Left and Right move
// along the tags and back into the input. Backspace, Delete or Enter on a tag
// removes it and moves on to the next tag, or the input.
export const RemovingByKeyboard: Story = {
  name: 'Removing by keyboard',
  args: { defaultValue: ['design', 'research', 'frontend', 'backend'] },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    input.focus()
    await press('{Backspace}')
    await expect(tagsOf(input)).toEqual(['design', 'research', 'frontend'])
    await expect(input).toHaveFocus()
    await waitFor(() => expect(announced(canvasElement)).toBe('backend removed'))

    await press('{ArrowLeft}')
    await expect(removeButton(canvasElement, 'frontend')).toHaveFocus()
    await press('{ArrowLeft}')
    await press('{ArrowLeft}')
    await expect(removeButton(canvasElement, 'design')).toHaveFocus()
    await press('{ArrowLeft}')
    await expect(removeButton(canvasElement, 'design')).toHaveFocus()
    await press('{ArrowRight}')
    await expect(removeButton(canvasElement, 'research')).toHaveFocus()

    await press('{Delete}')
    await expect(tagsOf(input)).toEqual(['design', 'frontend'])
    await expect(removeButton(canvasElement, 'frontend')).toHaveFocus()
    await waitFor(() => expect(announced(canvasElement)).toBe('research removed'))
    await press('{Backspace}')
    await expect(tagsOf(input)).toEqual(['design'])
    await expect(input).toHaveFocus()

    // With text, Left moves the caret until it is at the start.
    await userEvent.type(input, 'ux')
    await press('{ArrowLeft}')
    await press('{ArrowLeft}')
    await expect(input).toHaveFocus()
    await press('{ArrowLeft}')
    await expect(removeButton(canvasElement, 'design')).toHaveFocus()
    await press('{ArrowRight}')
    await expect(input).toHaveFocus()
    await expect(input.selectionStart).toBe(0)

    await press('{ArrowLeft}')
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual([])
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue('ux')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await press('{Home}')
    await press('{ArrowLeft}')
    await expect(input).toHaveFocus()
  },
}

// A click on a remove button removes the tag and leaves focus in the input; a
// press on a tag's text or the field's padding focuses the input.
export const RemovingByPointer: Story = {
  name: 'Removing by pointer',
  args: { defaultValue: ['design', 'research'] },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    await realClick(removeButton(canvasElement, 'design'))
    await expect(tagsOf(input)).toEqual(['research'])
    await expect(input).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['research'])
    await waitFor(() => expect(announced(canvasElement)).toBe('design removed'))
    input.blur()
    await realClick(fieldOf(input).querySelector('.sl-tag-input-tag-label') as HTMLElement)
    await expect(input).toHaveFocus()
  },
}

// With suggestions the input is a combobox. Down and Up Arrow open the list
// and move through it, wrapping and skipping disabled options; the tags
// already added are left out. Enter adds the active one and closes the list.
// Typing filters, with no option active, so Enter adds the text as typed,
// and text that is a suggestion's adds that suggestion, shown by its label.
export const Suggestions: Story = {
  args: { suggestions: labels, defaultValue: ['design'] },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await expect(input).toHaveAttribute('aria-autocomplete', 'list')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).not.toHaveAttribute('aria-controls')
    await expect(tagsOf(input)).toEqual(['Design'])
    await expect(removeButton(canvasElement, 'Design')).toBeInTheDocument()

    input.focus()
    await press('{ArrowDown}')
    const list = page(canvasElement).getByRole('listbox', { name: 'Labels' })
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).toHaveAttribute('aria-controls', list.id)
    await expect(within(list).getAllByRole('option').map(option => option.textContent)).toEqual(['Research', 'Frontend', 'Backend', 'Legacy', 'Docs'])
    await expect(activeOf(input)).toBe('Research')
    await expect(within(list).getByRole('option', { name: 'Research' })).toHaveAttribute('data-active')
    await press('{ArrowDown}')
    await press('{ArrowDown}')
    await expect(activeOf(input)).toBe('Backend')
    await press('{ArrowDown}')
    await expect(activeOf(input)).toBe('Docs')
    await press('{ArrowDown}')
    await expect(activeOf(input)).toBe('Research')
    await press('{ArrowUp}')
    await expect(activeOf(input)).toBe('Docs')
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['Design', 'Docs'])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['design', 'docs'])
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(announced(canvasElement)).toBe('Docs added'))

    await userEvent.type(input, 'end')
    const filtered = page(canvasElement).getByRole('listbox', { name: 'Labels' })
    await expect(within(filtered).getAllByRole('option').map(option => option.textContent)).toEqual(['Frontend', 'Backend'])
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['Design', 'Docs', 'end'])

    await userEvent.type(input, 'research,')
    await expect(tagsOf(input)).toEqual(['Design', 'Docs', 'end', 'Research'])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['design', 'docs', 'end', 'research'])

    // Up opens on the last enabled option.
    await press('{ArrowUp}')
    await expect(activeOf(input)).toBe('Backend')
  },
}

// Escape closes the list, then clears the text, and goes no further either
// time, so a dialog around the field stays open. With nothing left to do it
// reaches the document.
export const EscapeKey: Story = {
  name: 'Escape',
  args: { suggestions: labels },
  play: async ({ canvasElement }) => {
    const escapes = fn()
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes(event.defaultPrevented) }
    document.addEventListener('keydown', listener)
    try {
      const input = combobox(canvasElement)
      await userEvent.type(input, 'fr')
      await expect(page(canvasElement).getByRole('listbox', { name: 'Labels' })).toBeInTheDocument()
      await press('{Escape}')
      await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
      await expect(input).toHaveValue('fr')
      await expect(input).toHaveFocus()
      await press('{Escape}')
      await expect(input).toHaveValue('')
      await expect(escapes).not.toHaveBeenCalled()
      await press('{Escape}')
      await expect(escapes).toHaveBeenCalledWith(false)
    } finally {
      document.removeEventListener('keydown', listener)
    }
  },
}

// A click on a suggestion adds it and keeps focus in the input. A press
// outside closes the list, and so does focus leaving the field.
export const SuggestionsByPointer: Story = {
  name: 'Suggestions by pointer',
  args: { suggestions: labels },
  render: args => <Stack gap={12}>
    <TagInput {...args} />
    <Text>Elsewhere on the page</Text>
    <Button>Next field</Button>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'e')
    const list = page(canvasElement).getByRole('listbox', { name: 'Labels' })
    await realClick(within(list).getByRole('option', { name: 'Research' }))
    await expect(tagsOf(input)).toEqual(['Research'])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['research'])
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue('')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()

    await press('{ArrowDown}')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Labels' })).toBeInTheDocument()
    await realClick(within(canvasElement).getByText('Elsewhere on the page'))
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()

    input.focus()
    await press('{ArrowDown}')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Labels' })).toBeInTheDocument()
    await press('{Tab}')
    await expect(within(canvasElement).getByRole('button', { name: 'Next field' })).toHaveFocus()
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
  },
}

// Accepting suggestions only, the first match is active as the reader types,
// so Enter takes it. Text that matches nothing shows (and announces) a "No
// results" line instead of a list, and is never added.
export const SuggestionsOnly: Story = {
  name: 'Suggestions only',
  args: { suggestions: labels, allowCustom: false },
  play: async ({ canvasElement, args }) => {
    const input = combobox(canvasElement)
    await userEvent.type(input, 'res')
    await expect(activeOf(input)).toBe('Research')
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['Research'])

    await userEvent.type(input, 'xyz')
    await expect(page(canvasElement).queryByRole('listbox')).toBeNull()
    const empty = page(canvasElement).getByText('No results for “xyz”')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).toHaveAttribute('aria-controls', empty.id)
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await waitFor(() => expect(announced(canvasElement)).toBe('No results for “xyz”'))
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['Research'])
    await expect(input).toHaveValue('xyz')

    await userEvent.clear(input)
    await userEvent.type(input, 'Backend,')
    await expect(tagsOf(input)).toEqual(['Research', 'Backend'])
    await userEvent.type(input, 'nope,')
    await expect(input).toHaveValue('nope,')
    await expect(tagsOf(input)).toEqual(['Research', 'Backend'])
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
  },
}

// Controlled: the tags are the caller's. A caller that keeps `value` as it is
// turns every change down, and still hears each one asked for.
export const ControlledValue: Story = {
  name: 'Controlled',
  args: { value: ['design'] },
  render: args => <Stack gap={12}>
    <Controlled {...args} label="Kept" />
    <TagInput {...args} label="Fixed" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const kept = textbox(canvasElement, 'Kept')
    await userEvent.type(kept, 'ux{Enter}')
    await expect(tagsOf(kept)).toEqual(['design', 'ux'])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['design', 'ux'])

    const fixed = textbox(canvasElement, 'Fixed')
    await userEvent.type(fixed, 'docs{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['design', 'docs'])
    await expect(tagsOf(fixed)).toEqual(['design'])
    await realClick(removeButton(fieldOf(fixed), 'design'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await expect(tagsOf(fixed)).toEqual(['design'])
  },
}

// Uncontrolled: no `value`, so the field keeps its own, from `defaultValue`.
export const Uncontrolled: Story = {
  args: { defaultValue: ['design'] },
  play: async ({ canvasElement, args }) => {
    const input = textbox(canvasElement)
    await expect(tagsOf(input)).toEqual(['design'])
    await userEvent.type(input, 'ux{Enter}')
    await expect(tagsOf(input)).toEqual(['design', 'ux'])
    await press('{Backspace}')
    await press('{Backspace}')
    await expect(tagsOf(input)).toEqual([])
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await expect(within(fieldOf(input)).queryByRole('list')).toBeNull()
  },
}

// The name: `label`, unless aria-labelledby names the input, and then no
// aria-label is set. The list of suggestions is named the same way.
export const Naming: Story = {
  render: () => <Stack gap={12}>
    <TagInput label="Topics" suggestions={labels} />
    <span id="tag-input-heading">Release note tags</span>
    <TagInput aria-labelledby="tag-input-heading" label="Ignored" suggestions={labels} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const topics = combobox(canvasElement, 'Topics')
    await expect(topics).toHaveAttribute('aria-label', 'Topics')
    topics.focus()
    await press('{ArrowDown}')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Topics' })).toBeInTheDocument()
    await press('{Escape}')

    const notes = combobox(canvasElement, 'Release note tags')
    await expect(notes).not.toHaveAttribute('aria-label')
    notes.focus()
    await press('{ArrowDown}')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Release note tags' })).toHaveAttribute('aria-labelledby', 'tag-input-heading')
  },
}

// In a Field: the label names the input and the list, the description and
// error describe it, invalid reaches it, and required means at least one tag.
// Disabled or read-only, the tags show without remove buttons and stay put.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: () => <Stack gap={14}>
    <Field invalid required>
      <Field.Label>Reviewers</Field.Label>
      <TagInput suggestions={labels} />
      <Field.Description>Pick at least one.</Field.Description>
      <Field.Error>Add a reviewer.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Archived labels</Field.Label>
      <TagInput defaultValue={['design']} name="archived" />
    </Field>
    <Field readOnly>
      <Field.Label>Locked labels</Field.Label>
      <TagInput defaultValue={['design']} />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = combobox(canvasElement, 'Reviewers')
    await expect(input).not.toHaveAttribute('aria-label')
    await expect(canvas.getByText('Reviewers').closest('label')).toHaveAttribute('for', input.id)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(fieldOf(input)).toHaveAttribute('data-invalid')
    await expect(input).toHaveAccessibleDescription('Pick at least one. Add a reviewer.')
    await expect(input).toHaveAttribute('aria-required', 'true')
    await expect(input).toHaveAttribute('required')
    input.focus()
    await press('{ArrowDown}')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Reviewers' })).toBeInTheDocument()
    await press('{Enter}')
    await expect(tagsOf(input)).toEqual(['Design'])
    await expect(input).not.toHaveAttribute('required')
    await expect(input).toHaveAttribute('aria-required', 'true')

    const archived = textbox(canvasElement, 'Archived labels')
    await expect(archived).toBeDisabled()
    await expect(fieldOf(archived)).toHaveAttribute('data-disabled')
    await expect(within(fieldOf(archived)).queryByRole('button')).toBeNull()
    await expect(fieldOf(archived).querySelector('input[type="hidden"]')).toBeDisabled()

    const locked = textbox(canvasElement, 'Locked labels')
    await expect(locked).toHaveAttribute('readonly')
    await expect(fieldOf(locked)).toHaveAttribute('data-readonly')
    await expect(within(fieldOf(locked)).queryByRole('button')).toBeNull()
    locked.focus()
    await press('{Backspace}')
    await expect(tagsOf(locked)).toEqual(['design'])
  },
}

// A `name` submits one hidden input per tag, so FormData.getAll is the list,
// and none while the field is empty; the text being typed is never
// submitted. `form` ties the hidden inputs to a form elsewhere.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <Stack gap={12}>
    <form id="tag-input-form"><TagInput {...args} name="labels" defaultValue={['design', 'research']} /></form>
    <TagInput label="More labels" name="more" form="tag-input-form" defaultValue={['docs']} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const input = textbox(canvasElement)
    await expect(new FormData(form).getAll('labels')).toEqual(['design', 'research'])
    await expect(new FormData(form).getAll('more')).toEqual(['docs'])
    await userEvent.type(input, 'front')
    await expect([...new FormData(form).keys()]).toEqual(['labels', 'labels', 'more'])
    await userEvent.type(input, 'end{Enter}')
    await expect(new FormData(form).getAll('labels')).toEqual(['design', 'research', 'frontend'])
    await press('{Backspace}')
    await press('{Backspace}')
    await press('{Backspace}')
    await expect(new FormData(form).getAll('labels')).toEqual([])
    await expect(form.querySelector('input[type="hidden"]')).toBeNull()
  },
}

// Inside an open Dialog the list portals into the <dialog>, in the top layer:
// a real click on a suggestion reaches it though the page outside is inert.
// Escape closes the list, then clears the text, and only then the dialog.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Edit labels" defaultOpen>
    <Dialog.Body><TagInput {...args} suggestions={labels} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Edit labels' }) as HTMLDialogElement
    const input = within(dialog).getByRole<HTMLInputElement>('combobox', { name: 'Labels' })
    input.focus()
    await press('{ArrowDown}')
    const list = page(canvasElement).getByRole('listbox', { name: 'Labels' })
    await expect(dialog).toContainElement(list)
    await realClick(within(list).getByRole('option', { name: 'Research' }))
    await expect(tagsOf(input)).toEqual(['Research'])
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['research'])
    await expect(input).toHaveFocus()
    await expect(dialog.open).toBe(true)

    await userEvent.type(input, 'fr')
    await expect(page(canvasElement).getByRole('listbox', { name: 'Labels' })).toBeInTheDocument()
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

// At the bottom of the viewport the list has no room below, so it flips
// above the field, as wide as it. Fixed to the viewport's bottom edge, so it
// stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  args: { suggestions: labels },
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24, width: 320 }}><TagInput {...args} /></div>,
  play: async ({ canvasElement }) => {
    const input = combobox(canvasElement)
    input.focus()
    await press('{ArrowDown}')
    const popup = page(canvasElement).getByRole('listbox', { name: 'Labels' }).closest('.sl-listbox-popup') as HTMLElement
    const field = fieldOf(input)
    await expect(popup).toHaveAttribute('data-side', 'top')
    await waitFor(() => expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(field.getBoundingClientRect().top))
    await expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
    await expect(Math.round(popup.getBoundingClientRect().width)).toBeGreaterThanOrEqual(Math.round(field.getBoundingClientRect().width))
  },
}

// Under dir="rtl" the tags lead from the right, and the arrows mirror: Right
// Arrow at the input's start reaches the last tag, Left moves back toward the
// input.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><TagInput {...args} defaultValue={['design', 'research']} /></Slant>,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    const list = within(fieldOf(input)).getByRole('list')
    await expect(list.getBoundingClientRect().left).toBeGreaterThanOrEqual(input.getBoundingClientRect().right - 1)
    input.focus()
    await press('{ArrowLeft}')
    await expect(input).toHaveFocus()
    await press('{ArrowRight}')
    await expect(removeButton(canvasElement, 'research')).toHaveFocus()
    await press('{ArrowRight}')
    await expect(removeButton(canvasElement, 'design')).toHaveFocus()
    await press('{ArrowLeft}')
    await expect(removeButton(canvasElement, 'research')).toHaveFocus()
    await press('{ArrowLeft}')
    await expect(input).toHaveFocus()
  },
}

// Each size is a step on the control-height scale while the tags fit on one
// line; more tags than fit wrap onto more lines, the input onto its own.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <Stack key={size} gap={6}>
      <TagInput {...args} size={size} label={`Empty ${size}`} />
      <TagInput {...args} size={size} label={`Tagged ${size}`} defaultValue={['design', 'research']} />
    </Stack>)}
    <TagInput {...args} label="Wrapping" style={{ maxWidth: 220 }} defaultValue={['design', 'research', 'frontend', 'backend', 'docs']} />
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      for (const name of [`Empty ${size}`, `Tagged ${size}`]) {
        const field = fieldOf(textbox(canvasElement, name))
        await expect(field).toHaveAttribute('data-size', size)
        const height = Number.parseFloat(getComputedStyle(field).getPropertyValue(`--sl-control-${size}`))
        await expect(field.getBoundingClientRect().height).toBe(height)
      }
    }
    const wrapping = textbox(canvasElement, 'Wrapping')
    const tags = within(fieldOf(wrapping)).getByRole('list')
    await expect(fieldOf(wrapping).getBoundingClientRect().height).toBeGreaterThan(Number.parseFloat(getComputedStyle(fieldOf(wrapping)).getPropertyValue('--sl-control-md')))
    await expect(wrapping.getBoundingClientRect().top).toBeGreaterThanOrEqual(tags.getBoundingClientRect().bottom)
  },
}

// The ref and other attributes reach the input; className and style the field.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <TagInput {...args} ref={inputRef} className="label-field" data-testid="labels" />,
  play: async ({ canvasElement }) => {
    const input = textbox(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'labels')
    await expect(input).not.toHaveClass('label-field')
    const field = fieldOf(input)
    await expect(field).toHaveClass('sl-tag-input', 'label-field')
    await expect(field.style.maxWidth).toBe('360px')
  },
}

export const DocsDemo = docsDemo('tag-input')
