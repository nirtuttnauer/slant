import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, SecretInput, Slant, Stack, type SecretInputProps } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { expectAnnounced } from '../../support/charts'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

type WriteText = (text: string) => Promise<void>

// Swaps in a stub clipboard before the story renders, and returns what puts
// the browser's own back after it.
function clipboard(write: WriteText | undefined) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined })
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
}
let writeText = fn<WriteText>(async () => {})
const accepting = () => {
  writeText = fn<WriteText>(async () => {})
  return clipboard(writeText)
}
const refusing = () => {
  writeText = fn<WriteText>(async () => { throw new DOMException('Denied', 'NotAllowedError') })
  return clipboard(writeText)
}

const key = 'sl_demo_4f9a2c7e1b0d93'

const meta = {
  title: 'Slant/Forms/SecretInput',
  component: SecretInput,
  tags: ['slant'],
  ...slantStory,
  beforeEach: accepting,
  args: { label: 'API key', defaultValue: key, onRevealedChange: fn(), style: { maxWidth: 360 } },
} satisfies Meta<typeof SecretInput>
export default meta
type Story = StoryObj<typeof meta>

// A password input has no role of its own, so it is found by its name.
const secret = (canvasElement: HTMLElement, name: string | RegExp = 'API key') =>
  within(canvasElement).getByLabelText<HTMLInputElement>(name, { selector: 'input' })
const toggleOf = (input: HTMLElement) => within(input.closest('.sl-secret-input') as HTMLElement).getByRole('button', { name: 'Show value' })
const copyOf = (input: HTMLElement) => within(input.closest('.sl-secret-input') as HTMLElement).getByRole('button', { name: /^Cop/ })
const announcer = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')

export const Playground: Story = {}
export const Copyable: Story = { args: { copyable: true } }

// A masked, monospace input in an InputGroup, with the reveal toggle trailing
// it; no copy button unless copyable.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    await expect(input).toHaveAttribute('type', 'password')
    await expect(input).toHaveAttribute('autocomplete', 'off')
    await expect(input).toHaveAttribute('spellcheck', 'false')
    await expect(input).toHaveAttribute('autocapitalize', 'off')
    await expect(input).toHaveAttribute('data-mono', '')
    await expect(input).toHaveAttribute('aria-label', 'API key')
    await expect(input).toHaveValue(key)
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-secret-input')
    await expect(group).not.toHaveAttribute('data-revealed')
    const toggle = toggleOf(input)
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(toggle.closest('.sl-input-group-addon')).toHaveAttribute('data-side', 'end')
    await expect(within(group).getAllByRole('button')).toHaveLength(1)
  },
}

// A click on the toggle shows the value as text and a second hides it; focus
// stays in the input and the selection stays put.
export const Reveal: Story = {
  play: async ({ canvasElement, args }) => {
    const input = secret(canvasElement)
    const toggle = toggleOf(input)
    input.focus()
    input.setSelectionRange(3, 8)
    await realClick(toggle)
    await waitFor(() => expect(input).toHaveAttribute('type', 'text'))
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(toggle).toHaveAccessibleName('Show value')
    await expect(input.closest('.sl-secret-input')).toHaveAttribute('data-revealed', '')
    await expect(args.onRevealedChange).toHaveBeenLastCalledWith(true)
    await expect(input).toHaveFocus()
    await expect([input.selectionStart, input.selectionEnd]).toEqual([3, 8])
    await realClick(toggle)
    await waitFor(() => expect(input).toHaveAttribute('type', 'password'))
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onRevealedChange).toHaveBeenLastCalledWith(false)
    await expect(input).toHaveFocus()
    await expect([input.selectionStart, input.selectionEnd]).toEqual([3, 8])
  },
}

// Tab goes input, reveal toggle, copy button. Space and Enter press the
// toggle, which keeps focus; Enter on copy copies the current value.
export const Keyboard: Story = {
  args: { copyable: true },
  play: async ({ canvasElement, args }) => {
    const input = secret(canvasElement)
    const toggle = toggleOf(input)
    input.focus()
    await press('{End}9')
    await press('{Tab}')
    await expect(toggle).toHaveFocus()
    await press(' ')
    await waitFor(() => expect(input).toHaveAttribute('type', 'text'))
    await expect(toggle).toHaveFocus()
    await expect(args.onRevealedChange).toHaveBeenLastCalledWith(true)
    await press('{Enter}')
    await waitFor(() => expect(input).toHaveAttribute('type', 'password'))
    await expect(toggle).toHaveFocus()
    await press('{Tab}')
    const copy = copyOf(input)
    await expect(copy).toHaveFocus()
    await press('{Enter}')
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${key}9`))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await expectAnnounced(canvasElement, 'Copied')
  },
}

// Copy takes the current value, hidden or shown, and a click on it leaves focus in the input.
export const Copy: Story = {
  args: { copyable: true },
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    const copy = copyOf(input)
    await expect(copy).toHaveAccessibleName('Copy')
    await expect(copy).toHaveAttribute('data-icon', '')
    input.focus()
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(key))
    await expect(input).toHaveFocus()
    await realClick(toggleOf(input))
    await expect(input).toHaveFocus()
    await press('{End}{Backspace}{Backspace}')
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(key.slice(0, -2)))
  },
}

// A refused copy while the value is hidden only says it failed: a password
// field can't be copied from, so there is no fallback. Shown, the input's
// text is selected and the announcement says so.
export const CopyRefused: Story = {
  name: 'Copy refused',
  beforeEach: refusing,
  args: { copyable: true },
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    const copy = copyOf(input)
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(key))
    await waitFor(() => expect(announcer(canvasElement)).toHaveTextContent(/^Couldn’t copy to the clipboard$/))
    await expect(input).not.toHaveFocus()

    await realClick(toggleOf(input))
    await waitFor(() => expect(input).toHaveAttribute('type', 'text'))
    await realClick(copy)
    await waitFor(() => expect(input).toHaveFocus())
    await expect([input.selectionStart, input.selectionEnd]).toEqual([0, key.length])
    await expectAnnounced(canvasElement, 'The text is selected, so you can copy it yourself.')
  },
}

// No clipboard on the page: while hidden the copy button is aria-disabled and
// says copying isn't available; once the value shows the input is its
// fallback, so it is pressable and a press selects the input's text.
export const NoClipboard: Story = {
  name: 'No clipboard',
  beforeEach: () => clipboard(undefined),
  args: { copyable: true },
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    const copy = copyOf(input)
    await waitFor(() => expect(copy).toHaveAttribute('aria-disabled', 'true'))
    await expect(copy).toHaveAccessibleDescription('Copying isn’t available here')
    await realClick(toggleOf(input))
    await waitFor(() => expect(copy).not.toHaveAttribute('aria-disabled'))
    await expect(copy).toHaveAccessibleDescription('Copying isn’t available here. Press to select the text and copy it yourself.')
    await realClick(copy)
    await waitFor(() => expect(input).toHaveFocus())
    await expect([input.selectionStart, input.selectionEnd]).toEqual([0, key.length])
    await expectAnnounced(canvasElement, 'The text is selected, so you can copy it yourself.')
  },
}

// Read-only, a stored value shown once: the input is read-only, and reveal and copy still work.
export const ReadOnly: Story = {
  name: 'Read-only',
  args: { label: 'Deploy token', readOnly: true, defaultValue: undefined, value: 'dpl_demo_7Hq2Lm9xV4sTe1', copyable: true },
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement, 'Deploy token')
    await expect(input).toHaveAttribute('readonly')
    const toggle = toggleOf(input)
    await expect(toggle).toBeEnabled()
    await realClick(toggle)
    await waitFor(() => expect(input).toHaveAttribute('type', 'text'))
    await realClick(copyOf(input))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('dpl_demo_7Hq2Lm9xV4sTe1'))
  },
}

// Controlled: the state is the parent's. One that follows the change shows
// the value; one that holds `revealed={false}` keeps it hidden, and hears the
// same request again.
function Controlled(props: SecretInputProps) {
  const [revealed, setRevealed] = useState(false)
  return <SecretInput {...props} revealed={revealed} onRevealedChange={next => { setRevealed(next); props.onRevealedChange?.(next) }} />
}
export const ControlledReveal: Story = {
  name: 'Controlled',
  render: args => <Stack gap={12}>
    <Controlled {...args} label="Followed" />
    <SecretInput {...args} label="Held" revealed={false} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const followed = secret(canvasElement, 'Followed')
    await realClick(toggleOf(followed))
    await waitFor(() => expect(followed).toHaveAttribute('type', 'text'))
    await expect(args.onRevealedChange).toHaveBeenLastCalledWith(true)

    const held = secret(canvasElement, 'Held')
    await realClick(toggleOf(held))
    await expect(args.onRevealedChange).toHaveBeenCalledTimes(2)
    await expect(args.onRevealedChange).toHaveBeenLastCalledWith(true)
    await expect(held).toHaveAttribute('type', 'password')
    await expect(toggleOf(held)).toHaveAttribute('aria-pressed', 'false')
  },
}

// Uncontrolled: defaultRevealed starts it shown, and the field keeps its own state.
export const Uncontrolled: Story = {
  args: { defaultRevealed: true },
  play: async ({ canvasElement, args }) => {
    const input = secret(canvasElement)
    await expect(input).toHaveAttribute('type', 'text')
    await expect(toggleOf(input)).toHaveAttribute('aria-pressed', 'true')
    await realClick(toggleOf(input))
    await waitFor(() => expect(input).toHaveAttribute('type', 'password'))
    await expect(args.onRevealedChange).toHaveBeenCalledWith(false)
  },
}

// In a Field: the label names it (no aria-label then), the description and
// error describe it, and invalid, required and disabled reach the input; a
// disabled field disables both buttons too.
export const FieldWiring: Story = {
  name: 'Field wiring',
  render: args => <Stack gap={14}>
    <Field invalid required>
      <Field.Label>Signing key</Field.Label>
      <SecretInput {...args} label={undefined} copyable />
      <Field.Description>Starts with sl_.</Field.Description>
      <Field.Error>This key has expired.</Field.Error>
    </Field>
    <Field disabled>
      <Field.Label>Archived key</Field.Label>
      <SecretInput {...args} label={undefined} copyable />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement, /^Signing key/)
    await expect(input).not.toHaveAttribute('aria-label')
    await expect(within(canvasElement).getByText('Signing key').closest('label')).toHaveAttribute('for', input.id)
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toBeRequired()
    await expect(input).toHaveAccessibleDescription('Starts with sl_. This key has expired.')
    await expect(input.closest('.sl-input-group')).toHaveClass('sl-secret-input')

    const archived = secret(canvasElement, 'Archived key')
    await expect(archived).toBeDisabled()
    await expect(toggleOf(archived)).toBeDisabled()
    await expect(copyOf(archived)).toBeDisabled()
  },
}

// `label` names it; aria-labelledby names it instead, and then no aria-label is set.
export const Naming: Story = {
  render: args => <Stack gap={12}>
    <span id="secret-heading">Webhook secret</span>
    <SecretInput {...args} aria-labelledby="secret-heading" label="Ignored" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement, 'Webhook secret')
    await expect(input).not.toHaveAttribute('aria-label')
    await expect(input).toHaveAccessibleName('Webhook secret')
  },
}

// A `name` submits the value with the input itself, hidden or shown.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form><SecretInput {...args} name="key" /></form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(new FormData(form).get('key')).toBe(key)
    await realClick(toggleOf(secret(canvasElement)))
    await waitFor(() => expect(secret(canvasElement)).toHaveAttribute('type', 'text'))
    await expect(new FormData(form).get('key')).toBe(key)
  },
}

// The ref and other attributes reach the input; className and style the group.
const inputRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <SecretInput {...args} ref={inputRef} className="key-field" data-testid="key" autoComplete="new-password" />,
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'key')
    await expect(input).toHaveAttribute('autocomplete', 'new-password')
    await expect(input).not.toHaveClass('key-field')
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(group).toHaveClass('sl-secret-input', 'key-field')
    await expect(group.style.maxWidth).toBe('360px')
  },
}

// Each size is a step on the control-height scale, with both buttons inside it.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    {(['sm', 'md', 'lg'] as const).map(size => <SecretInput key={size} {...args} size={size} label={`Key ${size}`} copyable />)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const group = secret(canvasElement, `Key ${size}`).closest('.sl-input-group') as HTMLElement
      const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
      await expect(group.getBoundingClientRect().height).toBe(height)
    }
  },
}

// The toggle's name comes from the root's messages.
export const Messages: Story = {
  render: args => <Slant messages={{ showValue: 'Afficher la valeur' }}><SecretInput {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const input = secret(canvasElement)
    await expect(within(input.closest('.sl-secret-input') as HTMLElement).getByRole('button', { name: 'Afficher la valeur' }))
      .toHaveAttribute('aria-pressed', 'false')
  },
}

export const DocsDemo = docsDemo('secret-input')
