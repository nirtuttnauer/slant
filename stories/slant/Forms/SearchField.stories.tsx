import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, Input, SearchField, Slant, Stack, type SearchFieldProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Most stories hold the query themselves, as a controlled caller would.
function Controlled(props: SearchFieldProps) {
  const [value, setValue] = useState(props.value)
  return <SearchField {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const meta = {
  title: 'Slant/Forms/SearchField',
  component: SearchField,
  tags: ['slant'],
  ...slantStory,
  args: { value: '', onValueChange: fn(), onSearch: fn(), label: 'Search tasks', placeholder: 'Search tasks', style: { maxWidth: 320 } },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof SearchField>
export default meta
type Story = StoryObj<typeof meta>

const searchbox = (canvasElement: HTMLElement, name = 'Search tasks') =>
  within(canvasElement).getByRole<HTMLInputElement>('searchbox', { name })

export const Playground: Story = {}
export const WithShortcut: Story = { name: 'With shortcut', args: { shortcut: '/' } }

// A search input inside an InputGroup: the search icon leads, and nothing
// trails while the field is empty and has no shortcut.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const input = searchbox(canvasElement)
    await expect(input).toHaveAttribute('type', 'search')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-search-field')
    await expect(group.querySelector('.sl-input-group-addon[data-side="start"] svg')).not.toBeNull()
    await expect(group.querySelector('.sl-input-group-addon[data-side="end"]')).toBeNull()
  },
}

// The name: `label`, else messages.search; a Field's label or
// aria-labelledby names it instead, and then no aria-label is set.
export const Naming: Story = {
  render: args => <Stack gap={12}>
    <SearchField onValueChange={args.onValueChange} />
    <Slant messages={{ search: 'Rechercher' }}><SearchField /></Slant>
    <span id="search-heading">Find a checkpoint</span>
    <SearchField aria-labelledby="search-heading" label="Ignored" />
    <Field>
      <Field.Label>Filter files</Field.Label>
      <SearchField />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    await expect(searchbox(canvasElement, 'Search')).toHaveAttribute('aria-label', 'Search')
    await expect(searchbox(canvasElement, 'Rechercher')).toBeInTheDocument()
    await expect(searchbox(canvasElement, 'Find a checkpoint')).not.toHaveAttribute('aria-label')
    const filter = searchbox(canvasElement, 'Filter files')
    await expect(filter).not.toHaveAttribute('aria-label')
    await expect(within(canvasElement).getByText('Filter files').closest('label')).toHaveAttribute('for', filter.id)
  },
}

// Typing reports each change. The clear button shows only while there is
// text; it empties the field, reports '', and puts focus back in the input.
export const Clear: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = searchbox(canvasElement)
    await expect(canvas.queryByRole('button', { name: 'Clear search' })).toBeNull()
    await userEvent.type(input, 'design')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('design')
    const clear = canvas.getByRole('button', { name: 'Clear search' })
    await expect(clear).toHaveAttribute('tabindex', '-1')
    input.blur()
    await userEvent.click(clear)
    await expect(input).toHaveValue('')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('')
    await expect(input).toHaveFocus()
    await expect(canvas.queryByRole('button', { name: 'Clear search' })).toBeNull()
  },
}

// Escape clears when there is text and goes no further, so a dialog listening
// on the document stays open; with an empty field it does nothing of its own
// and reaches the document. Enter calls onSearch.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const escapes = fn()
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes(event.defaultPrevented) }
    document.addEventListener('keydown', listener)
    try {
      const input = searchbox(canvasElement)
      await userEvent.type(input, 'handoff{Enter}')
      await expect(args.onSearch).toHaveBeenCalledWith('handoff')
      await userEvent.keyboard('{Escape}')
      await expect(input).toHaveValue('')
      await expect(args.onValueChange).toHaveBeenLastCalledWith('')
      await expect(escapes).not.toHaveBeenCalled()
      await userEvent.keyboard('{Escape}')
      await expect(escapes).toHaveBeenCalledWith(false)
      await userEvent.keyboard('{Enter}')
      await expect(args.onSearch).toHaveBeenLastCalledWith('')
    } finally {
      document.removeEventListener('keydown', listener)
    }
  },
}

// The shortcut focuses the field from anywhere on the page, without typing
// itself; not while the reader types in another field, nor with a modifier.
// It is shown as a key hint while the field is empty, and set as aria-keyshortcuts.
export const Shortcut: Story = {
  args: { shortcut: '/' },
  render: args => <Stack gap={12}>
    <Controlled {...args} />
    <Input aria-label="Notes" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = searchbox(canvasElement)
    const notes = canvas.getByRole('textbox', { name: 'Notes' })
    await expect(input).toHaveAttribute('aria-keyshortcuts', '/')
    const hint = input.closest('.sl-input-group')?.querySelector('kbd') as HTMLElement
    await expect(hint).toHaveTextContent('/')
    await expect(hint).toHaveAttribute('aria-hidden', 'true')

    // From the page: focused, and the key isn't typed.
    ;(document.activeElement as HTMLElement | null)?.blur()
    await userEvent.keyboard('/')
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue('')

    // From another field, the key is that field's.
    notes.focus()
    await userEvent.keyboard('/')
    await expect(notes).toHaveFocus()
    await expect(notes).toHaveValue('/')

    // With a modifier, it isn't the shortcut.
    notes.blur()
    await userEvent.keyboard('{Control>}/{/Control}')
    await expect(input).not.toHaveFocus()

    // Typing hides the hint, and the clear button takes its place.
    await userEvent.type(input, 'x')
    await expect(input.closest('.sl-input-group')?.querySelector('kbd')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Clear search' })).toBeInTheDocument()
  },
}

// Each size is a step on the control-height scale, with the key hint or the
// clear button inside it.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <Stack key={size} gap={6}>
      <Controlled {...args} size={size} label={`Empty ${size}`} shortcut="k" />
      <Controlled {...args} size={size} label={`Filled ${size}`} value="handoff" />
    </Stack>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      for (const name of [`Empty ${size}`, `Filled ${size}`]) {
        const group = searchbox(canvasElement, name).closest('.sl-input-group') as HTMLElement
        const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
        await expect(group.getBoundingClientRect().height).toBe(height)
      }
    }
  },
}

// A `name` submits the query with the input itself.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form><Controlled {...args} name="q" value="handoff" /></form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(new FormData(form).get('q')).toBe('handoff')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Clear search' }))
    await expect(new FormData(form).get('q')).toBe('')
  },
}

// In a Field: the label names it, the description and error describe it, and
// invalid and disabled reach the input.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <Stack gap={14}>
    <Field invalid>
      <Field.Label>Branch</Field.Label>
      <Controlled {...args} label={undefined} value="feature/" />
      <Field.Description>Search by branch name.</Field.Description>
      <Field.Error>No branch matches.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Archive</Field.Label>
      <Controlled {...args} label={undefined} />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const input = searchbox(canvasElement, 'Branch')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Search by branch name. No branch matches.')
    await expect(searchbox(canvasElement, 'Archive')).toBeDisabled()
  },
}

// Uncontrolled: no `value`, so the field keeps its own, from `defaultValue`.
export const Uncontrolled: Story = {
  render: args => <SearchField {...args} value={undefined} defaultValue="handoff" />,
  play: async ({ canvasElement, args }) => {
    const input = searchbox(canvasElement)
    await expect(input).toHaveValue('handoff')
    await userEvent.type(input, '.md')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('handoff.md')
    await userEvent.keyboard('{Escape}')
    await expect(input).toHaveValue('')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('')
  },
}

// The ref and other attributes reach the input; className and style the group.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <SearchField {...args} ref={inputRef} className="task-search" data-testid="search" />,
  play: async ({ canvasElement }) => {
    const input = searchbox(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'search')
    await expect(input).not.toHaveClass('task-search')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-search-field', 'task-search')
    await expect(group.style.maxWidth).toBe('320px')
  },
}

export const DocsDemo = docsDemo('search-field')
