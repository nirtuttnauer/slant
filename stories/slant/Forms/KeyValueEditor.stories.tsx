import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, KeyValueEditor, Slant, Stack, type KeyValueEditorProps, type KeyValuePair } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const env: KeyValuePair[] = [
  { key: 'NODE_ENV', value: 'production' },
  { key: 'PORT', value: '8080' },
]
const typedEnv: KeyValuePair[] = [
  { key: 'NODE_ENV', value: 'production', type: 'text' },
  { key: 'PORT', value: '8080', type: 'number' },
  { key: 'DEBUG', value: 'true', type: 'boolean' },
  { key: 'LIMITS', value: '{"cpu":2}', type: 'json' },
]
const allTypes = ['text', 'number', 'boolean', 'json'] as const

// Holds the pairs as a controlled caller would.
function Controlled({ initial = env, onChange, ...props }: KeyValueEditorProps & { initial?: KeyValuePair[]; onChange?: (value: KeyValuePair[]) => void }) {
  const [value, setValue] = useState(initial)
  return <KeyValueEditor label="Environment" {...props} value={value} onValueChange={next => { setValue(next); onChange?.(next) }} />
}

const editorIn = (canvasElement: HTMLElement, name = 'Environment') => within(canvasElement).getByRole('group', { name })
const cell = (root: HTMLElement, name: string) => within(root).getByRole('textbox', { name })
const rowNames = (root: HTMLElement) => Array.from(root.querySelectorAll(':scope > .sl-repeater-list > .sl-repeater-row > .sl-repeater-item'))
  .map(row => row.getAttribute('aria-label'))
const errorOf = (control: HTMLElement) => {
  const id = control.getAttribute('aria-describedby')
  return id ? control.ownerDocument.getElementById(id)?.textContent ?? null : null
}
const typeInto = async (control: HTMLElement, text: string) => {
  await userEvent.clear(control)
  if (text) await userEvent.type(control, text)
}
// Leaves a cell the way a reader does: Tab on to the next stop.
const leave = async (control: HTMLElement) => {
  control.focus()
  await press('{Tab}')
}

const onPairsChange = fn()

const meta = {
  title: 'Slant/Forms/KeyValueEditor',
  component: KeyValueEditor,
  tags: ['slant'],
  ...slantStory,
  render: () => <Controlled />,
} satisfies Meta<typeof KeyValueEditor>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const Playground: Story = {}
export const Typed: Story = { render: () => <Controlled initial={typedEnv} types={allTypes} /> }

// The anatomy: Repeater's group with the editor's class, column heads hidden
// from assistive technology, and each row a group named by its key holding
// cells named by column and position. One type: no type column.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    await expect(root).toHaveClass('sl-repeater', 'sl-key-value-editor')
    await expect(root).not.toHaveAttribute('data-typed')
    const head = root.querySelector('.sl-key-value-head') as HTMLElement
    await expect(head).toHaveAttribute('aria-hidden', 'true')
    await expect(Array.from(head.querySelectorAll('.sl-key-value-head-cell')).map(item => item.textContent)).toEqual(['Key', 'Value'])
    await expect(rowNames(root)).toEqual(['NODE_ENV', 'PORT'])
    await expect(cell(root, 'Key 1')).toHaveValue('NODE_ENV')
    await expect(cell(root, 'Value 1')).toHaveValue('production')
    await expect(cell(root, 'Key 2')).toHaveValue('PORT')
    await expect(cell(root, 'Key 1')).toHaveAttribute('data-mono')
    await expect(within(root).queryByRole('combobox')).toBeNull()
    await expect(within(root).getByRole('button', { name: 'Remove PORT' })).toBeInTheDocument()
    // The heads line up with the cells.
    const [keyHead, valueHead] = Array.from(head.querySelectorAll('.sl-key-value-head-cell'))
    await expect(Math.abs(keyHead.getBoundingClientRect().left - cell(root, 'Key 1').getBoundingClientRect().left)).toBeLessThan(1.5)
    await expect(Math.abs(valueHead.getBoundingClientRect().left - cell(root, 'Value 1').getBoundingClientRect().left)).toBeLessThan(1.5)
  },
}

// Editing writes the pairs back; a row is named by its key, or "Item 2"
// while the key is empty. Add appends an empty pair and focuses its key.
export const Editing: Story = {
  render: () => <Controlled onChange={onPairsChange} />,
  play: async ({ canvasElement }) => {
    onPairsChange.mockClear()
    const root = editorIn(canvasElement)
    await typeInto(cell(root, 'Value 2'), '3000')
    await waitFor(() => expect(onPairsChange).toHaveBeenLastCalledWith([env[0], { key: 'PORT', value: '3000' }]))
    await typeInto(cell(root, 'Key 2'), '')
    await waitFor(() => expect(rowNames(root)).toEqual(['NODE_ENV', 'Item 2']))
    await realClick(within(root).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(cell(root, 'Key 3')).toHaveFocus())
    await expect(onPairsChange).toHaveBeenLastCalledWith([env[0], { key: '', value: '3000' }, { key: '', value: '' }])
    await userEvent.type(cell(root, 'Key 3'), 'HOST')
    await waitFor(() => expect(rowNames(root)).toEqual(['NODE_ENV', 'Item 2', 'HOST']))
  },
}

// A key used twice marks every row using it at once, without waiting for a
// blur; fixing either clears both. Spaces round a key don't count.
export const DuplicateKeys: Story = {
  name: 'Duplicate keys',
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    await typeInto(cell(root, 'Key 2'), ' NODE_ENV')
    for (const name of ['Key 1', 'Key 2']) {
      await waitFor(() => expect(cell(root, name)).toHaveAttribute('aria-invalid', 'true'))
      await expect(errorOf(cell(root, name))).toBe('“NODE_ENV” is used more than once')
    }
    await expect(cell(root, 'Key 2')).toHaveFocus()
    await expect(root.querySelectorAll('.sl-key-value-error')).toHaveLength(2)
    await userEvent.type(cell(root, 'Key 2'), '2')
    await waitFor(() => expect(cell(root, 'Key 1')).not.toHaveAttribute('aria-invalid'))
    await expect(cell(root, 'Key 2')).not.toHaveAttribute('aria-describedby')
    await expect(root.querySelector('.sl-key-value-error')).toBeNull()
  },
}

// caseSensitive={false}: "Accept" and "accept" are the same key.
export const CaseInsensitive: Story = {
  name: 'Case-insensitive keys',
  render: () => <Stack gap={16}>
    <KeyValueEditor label="Headers" caseSensitive={false} defaultValue={[{ key: 'Accept', value: 'text/html' }, { key: 'accept', value: '*/*' }]} name="headers" />
    <KeyValueEditor label="Exact" defaultValue={[{ key: 'Accept', value: 'text/html' }, { key: 'accept', value: '*/*' }]} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const headers = editorIn(canvasElement, 'Headers')
    await expect(cell(headers, 'Key 1')).toHaveAttribute('aria-invalid', 'true')
    await expect(errorOf(cell(headers, 'Key 2'))).toBe('“accept” is used more than once')
    const exact = editorIn(canvasElement, 'Exact')
    await expect(cell(exact, 'Key 1')).not.toHaveAttribute('aria-invalid')
    // The last of the duplicates wins, in the place of the first.
    await expect((headers.querySelector('input[type="hidden"]') as HTMLInputElement).value).toBe('{"accept":"*/*"}')
  },
}

// An empty key beside a value, a value that doesn't parse, and validateKey's
// refusals show once the cell has lost focus; a wholly empty row never errs.
export const Checks: Story = {
  render: () => <Controlled initial={[{ key: 'PORT', value: '8080', type: 'number' }, { key: 'LIMITS', value: '{}', type: 'json' }]} types={allTypes}
    validateKey={key => /^[A-Z_][A-Z0-9_]*$/.test(key) ? null : 'Use capitals, digits and underscores'} />,
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    // validateKey: not while typing, then on leaving the key.
    await typeInto(cell(root, 'Key 1'), 'port')
    await expect(cell(root, 'Key 1')).not.toHaveAttribute('aria-invalid')
    await leave(cell(root, 'Key 1'))
    await waitFor(() => expect(errorOf(cell(root, 'Key 1'))).toBe('Use capitals, digits and underscores'))
    await expect(cell(root, 'Key 1')).toHaveAttribute('aria-invalid', 'true')
    await typeInto(cell(root, 'Key 1'), 'PORT')
    await waitFor(() => expect(cell(root, 'Key 1')).not.toHaveAttribute('aria-invalid'))

    // A number that isn't one.
    await typeInto(cell(root, 'Value 1'), '80a')
    await expect(cell(root, 'Value 1')).not.toHaveAttribute('aria-invalid')
    await leave(cell(root, 'Value 1'))
    await waitFor(() => expect(errorOf(cell(root, 'Value 1'))).toBe('This isn’t a number'))
    await typeInto(cell(root, 'Value 1'), '1e3')
    await waitFor(() => expect(cell(root, 'Value 1')).not.toHaveAttribute('aria-invalid'))

    // JSON that doesn't parse.
    await typeInto(cell(root, 'Value 2'), 'cpu: 2')
    await leave(cell(root, 'Value 2'))
    await waitFor(() => expect(errorOf(cell(root, 'Value 2'))).toBe('This isn’t valid JSON'))
    await expect(cell(root, 'Value 2')).toHaveAttribute('aria-invalid', 'true')

    // An empty key beside a value.
    await typeInto(cell(root, 'Key 1'), '')
    await leave(cell(root, 'Key 1'))
    await waitFor(() => expect(errorOf(cell(root, 'Key 1'))).toBe('Enter a key'))
    await expect(rowNames(root)[0]).toBe('Item 1')

    // A wholly empty row, tabbed through, is no error.
    await realClick(within(root).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(cell(root, 'Key 3')).toHaveFocus())
    await press('{Tab}')
    await press('{Tab}')
    await press('{Tab}')
    await expect(cell(root, 'Key 3')).not.toHaveAttribute('aria-invalid')
    await expect(cell(root, 'Value 3')).not.toHaveAttribute('aria-invalid')
  },
}

// Several types: a type Select per row, named "Type 2". Changing it converts
// the value where it can and clears it otherwise; booleans are Switches.
export const Types: Story = {
  render: () => <Controlled initial={[{ key: 'A', value: 'hello' }, { key: 'B', value: '8080' }, { key: 'C', value: 'true' }]} types={allTypes} onChange={onPairsChange} />,
  play: async ({ canvasElement }) => {
    onPairsChange.mockClear()
    const root = editorIn(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    await expect(root).toHaveAttribute('data-typed')
    await expect(Array.from(root.querySelectorAll('.sl-key-value-head-cell')).map(item => item.textContent)).toEqual(['Key', 'Type', 'Value'])
    const typeOf = (position: number) => within(root).getByRole('combobox', { name: `Type ${position}` })
    // A pair without a type takes the first.
    await expect(typeOf(1)).toHaveTextContent('Text')
    const choose = async (position: number, option: string) => {
      await realClick(typeOf(position))
      await realClick(await body.findByRole('option', { name: option }))
      await waitFor(() => expect(typeOf(position)).toHaveTextContent(option))
    }
    await choose(1, 'Number')
    await expect(cell(root, 'Value 1')).toHaveValue('')
    await expect(cell(root, 'Value 1')).toHaveAttribute('inputmode', 'decimal')
    await expect(onPairsChange).toHaveBeenLastCalledWith([{ key: 'A', value: '', type: 'number' }, { key: 'B', value: '8080' }, { key: 'C', value: 'true' }])
    await choose(2, 'Number')
    await expect(cell(root, 'Value 2')).toHaveValue('8080')
    await choose(2, 'JSON')
    const json = cell(root, 'Value 2')
    await expect(json.tagName).toBe('TEXTAREA')
    await expect(json).toHaveValue('8080')
    await expect(json).toHaveAttribute('data-mono')
    await choose(3, 'Yes or no')
    const flag = within(root).getByRole('switch', { name: 'Value 3' })
    await expect(flag).toBeChecked()
    flag.focus()
    await press(' ')
    await waitFor(() => expect(flag).not.toBeChecked())
    await expect(onPairsChange).toHaveBeenLastCalledWith([
      { key: 'A', value: '', type: 'number' }, { key: 'B', value: '8080', type: 'json' }, { key: 'C', value: 'false', type: 'boolean' },
    ])
    await realClick(flag)
    await waitFor(() => expect(flag).toBeChecked())
    await choose(2, 'Yes or no')
    await expect(within(root).getByRole('switch', { name: 'Value 2' })).not.toBeChecked()
    await choose(3, 'Text')
    await expect(cell(root, 'Value 3')).toHaveValue('true')
  },
}

// The JSON value grows with its content.
export const JsonGrows: Story = {
  name: 'JSON grows',
  render: () => <KeyValueEditor label="Config" types={['json']} defaultValue={[{ key: 'limits', value: '{"cpu":2}' }]} />,
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement, 'Config')
    const json = cell(root, 'Value 1')
    const before = json.getBoundingClientRect().height
    await userEvent.type(json, '{Enter}{Enter}{Enter}')
    await waitFor(() => expect(json.getBoundingClientRect().height).toBeGreaterThan(before + 30))
  },
}

// With a name, a hidden input carries one JSON object: non-empty keys,
// values parsed by type (one that doesn't parse as its text), the last of
// duplicate keys winning; `{}` with no pairs. A disabled editor submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <form aria-label="Deploy">
    <Controlled initial={typedEnv} types={allTypes} name="env" />
    <KeyValueEditor label="Empty" name="empty" />
    <KeyValueEditor label="Off" name="off" disabled defaultValue={env} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByRole('form', { name: 'Deploy' }) as HTMLFormElement
    const submitted = (name: string) => new FormData(form).get(name)
    await expect(JSON.parse(String(submitted('env')))).toEqual({ NODE_ENV: 'production', PORT: 8080, DEBUG: true, LIMITS: { cpu: 2 } })
    await expect(submitted('empty')).toBe('{}')
    await expect(submitted('off')).toBeNull()
    const root = editorIn(canvasElement)
    await typeInto(cell(root, 'Value 2'), 'eighty')
    await waitFor(() => expect(JSON.parse(String(submitted('env')))).toEqual({ NODE_ENV: 'production', PORT: 'eighty', DEBUG: true, LIMITS: { cpu: 2 } }))
    await typeInto(cell(root, 'Key 4'), 'PORT')
    await waitFor(() => expect(submitted('env')).toBe('{"NODE_ENV":"production","PORT":{"cpu":2},"DEBUG":true}'))
    // An empty row isn't submitted.
    await realClick(within(root).getByRole('button', { name: 'Add' }))
    await waitFor(() => expect(cell(root, 'Key 5')).toHaveFocus())
    await expect(submitted('env')).toBe('{"NODE_ENV":"production","PORT":{"cpu":2},"DEBUG":true}')
  },
}

// Uncontrolled from defaultValue; the ref, className and other attributes
// reach Repeater's root.
const editorRef = createRef<HTMLDivElement>()
export const Uncontrolled: Story = {
  render: () => <KeyValueEditor ref={editorRef} label="Labels" defaultValue={[{ key: 'team', value: 'web' }]} onValueChange={onPairsChange}
    className="labels" data-testid="labels" size="sm" />,
  play: async ({ canvasElement }) => {
    onPairsChange.mockClear()
    const root = editorIn(canvasElement, 'Labels')
    await expect(editorRef.current).toBe(root)
    await expect(root).toHaveClass('sl-repeater', 'sl-key-value-editor', 'labels')
    await expect(root).toHaveAttribute('data-testid', 'labels')
    await expect(root).toHaveAttribute('data-size', 'sm')
    await expect(cell(root, 'Key 1')).toHaveAttribute('data-size', 'sm')
    await userEvent.type(cell(root, 'Value 1'), '-ios')
    await waitFor(() => expect(onPairsChange).toHaveBeenLastCalledWith([{ key: 'team', value: 'web-ios' }]))
  },
}

// Controlled: a value from outside replaces the rows; a value that never changes holds.
function Parent() {
  const [pairs, setPairs] = useState(env)
  return <Stack gap={12}>
    <KeyValueEditor label="Environment" value={pairs} onValueChange={setPairs} />
    <Button size="sm" onClick={() => setPairs([{ key: 'CI', value: 'true' }])}>Load CI</Button>
    <KeyValueEditor label="Fixed" value={env} />
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: () => <Parent />,
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    await realClick(within(canvasElement).getByRole('button', { name: 'Load CI' }))
    await waitFor(() => expect(rowNames(root)).toEqual(['CI']))
    await expect(cell(root, 'Value 1')).toHaveValue('true')
    const fixed = editorIn(canvasElement, 'Fixed')
    await userEvent.type(cell(fixed, 'Value 1'), 'x')
    await expect(cell(fixed, 'Value 1')).toHaveValue('production')
  },
}

// Errors follow their row as it moves: they are kept by Repeater's row id.
export const ErrorsFollowRows: Story = {
  name: 'Errors follow their row',
  render: () => <Controlled initial={[{ key: 'A', value: '1' }, { key: 'B', value: 'x', type: 'number' }]} types={['text', 'number']} />,
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    await leave(cell(root, 'Value 2'))
    await waitFor(() => expect(errorOf(cell(root, 'Value 2'))).toBe('This isn’t a number'))
    within(root).getByRole('button', { name: 'Move B up' }).focus()
    await press('{Alt>}{ArrowUp}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['B', 'A']))
    await expect(errorOf(cell(root, 'Value 1'))).toBe('This isn’t a number')
    await expect(cell(root, 'Value 2')).not.toHaveAttribute('aria-invalid')
    await expect(within(root).getByRole('button', { name: 'Move B up' })).toHaveFocus()
  },
}

// Inside a Field: the label names the group, the description and error
// describe it, invalid marks it; a disabled field disables every cell.
export const InField: Story = {
  name: 'In a field',
  render: () => <Stack gap={16}>
    <Field invalid>
      <Field.Label>Environment</Field.Label>
      <KeyValueEditor defaultValue={env} />
      <Field.Description>Read at start-up.</Field.Description>
      <Field.Error>Fix the variables.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Locked</Field.Label>
      <KeyValueEditor defaultValue={env} types={['text', 'boolean']} />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = editorIn(canvasElement)
    const label = canvas.getByText('Environment')
    const description = canvas.getByText('Read at start-up.')
    const error = canvas.getByText('Fix the variables.').closest('p') as HTMLElement
    await expect(root).toHaveAttribute('aria-labelledby', label.id)
    await expect(root).not.toHaveAttribute('aria-label')
    await expect(root).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(root).toHaveAttribute('data-invalid')
    await expect(cell(root, 'Key 1')).not.toHaveAttribute('id', root.id)
    await expect(cell(root, 'Key 1')).not.toHaveAttribute('aria-describedby')

    const locked = editorIn(canvasElement, 'Locked')
    await expect(locked).toHaveAttribute('aria-disabled', 'true')
    for (const control of within(locked).getAllByRole('textbox')) await expect(control).toBeDisabled()
    for (const control of within(locked).getAllByRole('combobox')) await expect(control).toBeDisabled()
    for (const control of within(locked).getAllByRole('button')) await expect(control).toBeDisabled()
  },
}

// Read-only: the cells stay focusable and readable but nothing changes them,
// a boolean says so, and there are no buttons, grip or Add.
export const ReadOnly: Story = {
  name: 'Read-only',
  render: () => <KeyValueEditor label="Settings" readOnly types={['text', 'boolean']} defaultValue={[{ key: 'beta', value: 'true', type: 'boolean' }]} onValueChange={onPairsChange} />,
  play: async ({ canvasElement }) => {
    onPairsChange.mockClear()
    const root = editorIn(canvasElement, 'Settings')
    await expect(within(root).queryAllByRole('button')).toEqual([])
    await expect(root.querySelector('.sl-repeater-handle')).toBeNull()
    await expect(root.querySelector('.sl-key-value-head-grip')).toBeNull()
    await expect(root.querySelector('.sl-key-value-head-actions')).toBeNull()
    await expect(cell(root, 'Key 1')).toHaveAttribute('readonly')
    await expect(within(root).getByRole('combobox', { name: 'Type 1' })).toHaveAttribute('aria-readonly', 'true')
    const flag = within(root).getByRole('switch', { name: 'Value 1' })
    await expect(flag).toHaveAttribute('aria-readonly', 'true')
    await realClick(flag)
    flag.focus()
    await press(' ')
    await expect(flag).toBeChecked()
    await expect(onPairsChange).not.toHaveBeenCalled()
  },
}

// Under RTL the key column sits on the right, and the heads stay over their cells.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Controlled types={['text', 'number']} /></Slant>,
  play: async ({ canvasElement }) => {
    const root = editorIn(canvasElement)
    await expect(getComputedStyle(root).direction).toBe('rtl')
    const key = cell(root, 'Key 1').getBoundingClientRect()
    const value = cell(root, 'Value 1').getBoundingClientRect()
    await expect(key.left).toBeGreaterThan(value.right)
    const [keyHead, , valueHead] = Array.from(root.querySelectorAll('.sl-key-value-head-cell'))
    await expect(Math.abs(keyHead.getBoundingClientRect().right - key.right)).toBeLessThan(1.5)
    await expect(Math.abs(valueHead.getBoundingClientRect().right - value.right)).toBeLessThan(1.5)
  },
}

// Column names come from keyLabel and valueLabel, or the root's messages.
export const Messages: Story = {
  render: () => <Stack gap={16}>
    <KeyValueEditor label="Words" keyLabel="Word" valueLabel="Say it as" defaultValue={[{ key: 'Nir', value: 'neer' }]} />
    <Slant messages={{ key: 'Clé', value: 'Valeur', keyValueCell: (column, position) => `${column} n° ${position}` }}>
      <KeyValueEditor label="Variables" defaultValue={env} />
    </Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    const words = editorIn(canvasElement, 'Words')
    await expect(cell(words, 'Word 1')).toHaveValue('Nir')
    await expect(cell(words, 'Say it as 1')).toHaveValue('neer')
    const french = editorIn(canvasElement, 'Variables')
    await expect(cell(french, 'Clé n° 2')).toHaveValue('PORT')
    await expect(Array.from(french.querySelectorAll('.sl-key-value-head-cell')).map(item => item.textContent)).toEqual(['Clé', 'Valeur'])
  },
}

export const DocsDemo = docsDemo('key-value-editor')
