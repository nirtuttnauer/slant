import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button, Dialog, PromptInput, Slant, Stack, Text,
  type PromptAttachment, type PromptChip, type PromptInputProps, type PromptTrigger, type PromptTriggerOption,
} from '@tutn/slant'
import { expect, fireEvent, fn, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const models = [{ id: 'fast', label: 'Fast' }, { id: 'balanced', label: 'Balanced' }, { id: 'deep', label: 'Deep' }]

// Spies for the parts, which args don't reach; each story that reads one clears it first.
const picked = fn()
const modelChange = fn()
const locked = { change: fn(), submit: fn() }

const meta = {
  title: 'Slant/Chat/PromptInput',
  component: PromptInput,
  subcomponents: { 'PromptInput.Attach': PromptInput.Attach, 'PromptInput.Models': PromptInput.Models },
  tags: ['slant'],
  ...slantStory,
  args: { onSubmit: fn(), onValueChange: fn(), onStop: fn() },
} satisfies Meta<typeof PromptInput>
export default meta
type Story = StoryObj<typeof meta>

// The field, by its accessible name.
const fieldOf = (container: HTMLElement, name = 'Message') => within(container).getByRole<HTMLTextAreaElement>('textbox', { name })
const formOf = (element: HTMLElement) => {
  const form = element.closest('form')
  if (!form) throw new Error('Not inside a form')
  return form
}
// What the file picker does: set the input's files, then fire `change`.
function pick(input: HTMLInputElement, files: File[]) {
  const data = new DataTransfer()
  for (const file of files) data.items.add(file)
  input.files = data.files
  return fireEvent.change(input)
}

// Attach, a model picker and send, in one surface. Focus inside rings the
// whole surface; the textarea's own ring is off.
export const Playground: Story = {
  render: args => <PromptInput {...args} toolbar={<><PromptInput.Attach onFiles={picked} /><PromptInput.Models models={models} /></>} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = fieldOf(canvasElement)
    const form = formOf(field)
    await expect(form).toHaveClass('sl-prompt')
    await expect(field).toHaveClass('sl-textarea', 'sl-prompt-field')
    await expect(field).toHaveAttribute('placeholder', 'Ask anything…')
    await expect(field).toHaveAttribute('rows', '1')
    await expect(field).toHaveAttribute('enterkeyhint', 'send')
    // The bar: the toolbar at the inline start, send at the end.
    await expect(canvas.getAllByRole('button')).toEqual([
      canvas.getByRole('button', { name: 'Attach files' }),
      canvas.getByRole('button', { name: 'Model, Fast' }),
      canvas.getByRole('button', { name: 'Send' }),
    ])
    const send = canvas.getByRole('button', { name: 'Send' })
    await expect(send).toHaveAttribute('type', 'submit')
    await expect(send).toHaveAttribute('data-variant', 'primary')
    await expect(send).toHaveAttribute('data-size', 'sm')
    await expect(getComputedStyle(form).outlineStyle).toBe('none')
    field.focus()
    await waitFor(() => expect(getComputedStyle(form).outlineStyle).toBe('solid'))
    await expect(getComputedStyle(field).outlineStyle).toBe('none')
    field.blur()
    await waitFor(() => expect(getComputedStyle(form).outlineStyle).toBe('none'))
  },
}

// The field starts one line tall, grows a line at a time to five, then
// scrolls; sending empties it and it shrinks back.
export const GrowsToFiveLines: Story = {
  name: 'Grows to five lines then scrolls',
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    const style = getComputedStyle(field)
    const line = Number.parseFloat(style.lineHeight)
    const lines = (count: number) => count * line + Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
    const newline = '{Shift>}{Enter}{/Shift}'
    await waitFor(() => expect(field.offsetHeight).toBeCloseTo(lines(1), 0))
    await userEvent.click(field)
    await userEvent.keyboard(`one${newline}two${newline}three`)
    await expect(field.value).toBe('one\ntwo\nthree')
    await waitFor(() => expect(field.offsetHeight).toBeCloseTo(lines(3), 0))
    await expect(field.style.overflowY).toBe('hidden')
    await userEvent.keyboard(`${newline}four${newline}five`)
    await waitFor(() => expect(field.offsetHeight).toBeCloseTo(lines(5), 0))
    await expect(field.style.overflowY).toBe('hidden')
    await userEvent.keyboard(`${newline}six${newline}seven`)
    await waitFor(() => expect(field.style.overflowY).toBe('auto'))
    await expect(field.offsetHeight).toBeCloseTo(lines(5), 0)
    await expect(field.scrollHeight).toBeGreaterThan(field.clientHeight)
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('one\ntwo\nthree\nfour\nfive\nsix\nseven')
    await expect(field.value).toBe('')
    await waitFor(() => expect(field.offsetHeight).toBeCloseTo(lines(1), 0))
  },
}

// Shift+Enter breaks the line; Enter sends the trimmed draft and clears the
// field, which keeps focus. An IME's Enter, committing a composition, never sends.
export const EnterAndShiftEnter: Story = {
  name: 'Enter and Shift+Enter',
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('Ship it{Shift>}{Enter}{/Shift}today')
    await expect(field.value).toBe('Ship it\ntoday')
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(fireEvent.keyDown(field, { key: 'Enter', isComposing: true })).toBe(true)
    await expect(fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })).toBe(true)
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await userEvent.keyboard('  ')
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).toHaveBeenLastCalledWith('Ship it\ntoday')
    await expect(field.value).toBe('')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('')
    await expect(field).toHaveFocus()
  },
}

// With nothing but spaces, the send button is aria-disabled (still focusable),
// and neither Enter nor the button sends; Enter adds no line either.
export const EmptyDraft: Story = {
  name: 'Empty draft does nothing',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const field = fieldOf(canvasElement)
    const send = canvas.getByRole('button', { name: 'Send' })
    await expect(send).toHaveAttribute('aria-disabled', 'true')
    await expect(send).toBeEnabled()
    await userEvent.click(field)
    await userEvent.keyboard('{Enter}   ')
    await expect(send).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{Enter}')
    await userEvent.click(send)
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(field.value).toBe('   ')
    // A word makes it sendable, and the draft goes out trimmed.
    field.focus()
    await userEvent.keyboard('hi ')
    await expect(send).not.toHaveAttribute('aria-disabled')
    await userEvent.click(send)
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).toHaveBeenLastCalledWith('hi')
    // Emptied by the send, the button stays focused for the next one.
    await expect(field.value).toBe('')
    await expect(send).toHaveAttribute('aria-disabled', 'true')
    await expect(send).toHaveFocus()
  },
}

// Disabled: the field and send are disabled, and a submit sends nothing.
export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'Waiting for the session' },
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    const form = formOf(field)
    await expect(field).toBeDisabled()
    await expect(within(canvasElement).getByRole('button', { name: 'Send' })).toBeDisabled()
    await expect(form).toHaveAttribute('data-disabled', '')
    fireEvent.submit(form)
    await expect(args.onSubmit).not.toHaveBeenCalled()
  },
}

// A parent that starts a reply on each send and ends it on stop.
function Replying(props: PromptInputProps) {
  const [busy, setBusy] = useState(false)
  return <PromptInput {...props} busy={busy}
    onSubmit={text => { props.onSubmit?.(text); setBusy(true) }}
    onStop={() => { props.onStop?.(); setBusy(false) }} />
}

// While busy, the send button is the same element as Stop, so focus stays on
// it both ways. The field stays editable, Enter sends nothing, and pressing
// Stop never sends the new draft.
export const BusyAndStop: Story = {
  name: 'Busy and Stop with focus kept',
  render: args => <Replying {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const field = fieldOf(canvasElement)
    const button = canvas.getByRole('button', { name: 'Send' })
    await userEvent.type(field, 'Summarise the run')
    await press('{Tab}')
    await expect(button).toHaveFocus()
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith('Summarise the run')
    await waitFor(() => expect(button).toHaveAccessibleName('Stop'))
    await expect(canvas.getByRole('button', { name: 'Stop' })).toBe(button)
    await expect(button).toHaveFocus()
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).not.toHaveAttribute('aria-disabled')
    await expect(formOf(field)).toHaveAttribute('data-busy', '')

    await userEvent.type(field, 'And the next step')
    await userEvent.keyboard('{Enter}')
    await expect(field.value).toBe('And the next step')
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)

    // The real pointer on Stop: it stops, and the draft stays unsent.
    await realClick(button)
    await expect(args.onStop).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(button).toHaveAccessibleName('Send'))
    await expect(button).toHaveAttribute('type', 'submit')
    await expect(button).toHaveFocus()
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(field.value).toBe('And the next step')
    await expect(formOf(field)).not.toHaveAttribute('data-busy')

    // The keyboard, both ways: Enter sends from the button, Enter on Stop stops.
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledTimes(2)
    await expect(args.onSubmit).toHaveBeenLastCalledWith('And the next step')
    await waitFor(() => expect(button).toHaveAccessibleName('Stop'))
    await press('{Enter}')
    await expect(args.onStop).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(button).toHaveAccessibleName('Send'))
    await expect(args.onSubmit).toHaveBeenCalledTimes(2)
    // The draft is empty now: Send is aria-disabled, and still has focus.
    await expect(button).toHaveAttribute('aria-disabled', 'true')
    await expect(button).toHaveFocus()
  },
}

// Escape in the field calls onStop while busy, and is left alone otherwise
// (so a dialog around it can still close).
export const EscapeStops: Story = {
  name: 'Escape stops',
  render: args => <Stack gap={12}>
    <PromptInput {...args} label="Busy" busy />
    <PromptInput label="Idle" onStop={args.onStop} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const busy = fieldOf(canvasElement, 'Busy'), idle = fieldOf(canvasElement, 'Idle')
    await expect(formOf(busy)).toHaveAttribute('data-busy', '')
    await expect(within(formOf(busy)).getByRole('button', { name: 'Stop' })).toBeInTheDocument()
    await realClick(busy)
    await press('{Escape}')
    await expect(args.onStop).toHaveBeenCalledTimes(1)
    await expect(busy).toHaveFocus()
    await expect(fireEvent.keyDown(busy, { key: 'Escape' })).toBe(false)
    await expect(args.onStop).toHaveBeenCalledTimes(2)
    await realClick(idle)
    await press('{Escape}')
    await expect(fireEvent.keyDown(idle, { key: 'Escape' })).toBe(true)
    await expect(args.onStop).toHaveBeenCalledTimes(2)
  },
}

const attached: PromptAttachment[] = [
  { id: 'brief', name: 'brief.pdf', type: 'PDF', size: '1.2 MB', progress: 100 },
  { id: 'screens', name: 'screens.zip', type: 'ZIP', size: '24 MB', progress: 46 },
]

function WithAttachments(props: PromptInputProps) {
  const [files, setFiles] = useState(attached)
  return <PromptInput {...props} attachments={files}
    onRemoveAttachment={id => { props.onRemoveAttachment?.(id); setFiles(list => list.filter(file => file.id !== id)) }} />
}

// Attachments list above the field as FileItems. With onRemoveAttachment
// each has a remove button naming its file; focus moves to the field.
// Without it, there are none.
export const Attachments: Story = {
  name: 'Attachments with remove',
  args: { onRemoveAttachment: fn() },
  render: args => <Stack gap={16}>
    <WithAttachments {...args} />
    <PromptInput label="Notes" attachments={[{ id: 'log', name: 'build.log', type: 'LOG', progress: 100 }]} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const [editable, fixed] = Array.from(canvasElement.querySelectorAll('form'))
    const field = fieldOf(editable)
    const list = within(editable).getByRole('list')
    await expect(list).toHaveClass('sl-files', 'sl-prompt-files')
    await expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    await expect(list.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await expect(within(editable).getByRole('progressbar', { name: 'screens.zip upload' })).toHaveAttribute('aria-valuenow', '46')

    await userEvent.click(within(editable).getByRole('button', { name: 'Remove brief.pdf' }))
    await expect(args.onRemoveAttachment).toHaveBeenLastCalledWith('brief')
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1))
    await expect(field).toHaveFocus()

    // By keyboard: Shift+Tab from the field reaches the last remove button.
    await press('{Shift>}{Tab}{/Shift}')
    await expect(within(editable).getByRole('button', { name: 'Remove screens.zip' })).toHaveFocus()
    await press('{Enter}')
    await expect(args.onRemoveAttachment).toHaveBeenLastCalledWith('screens')
    await waitFor(() => expect(within(editable).queryByRole('list')).toBeNull())
    await expect(field).toHaveFocus()

    await expect(within(fixed).getByRole('listitem')).toHaveTextContent('build.log')
    await expect(within(fixed).queryByRole('button', { name: /^Remove/ })).toBeNull()
  },
}

// Attach is a ghost icon button over a hidden file input. Pressing it opens
// the picker; a pick reaches onFiles and empties the input. It never submits.
export const AttachPicksFiles: Story = {
  name: 'Attach picks files',
  render: args => <PromptInput {...args} toolbar={<PromptInput.Attach onFiles={picked} accept="image/*,.pdf" />} />,
  play: async ({ canvasElement, args }) => {
    picked.mockClear()
    const button = within(canvasElement).getByRole('button', { name: 'Attach files' })
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).toHaveAttribute('data-variant', 'ghost')
    await expect(button).toHaveAttribute('data-icon', '')
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('No file input')
    await expect(input).toHaveAttribute('accept', 'image/*,.pdf')
    await expect(input.multiple).toBe(true)
    await expect(input.tabIndex).toBe(-1)
    await expect(input).not.toBeVisible()

    const open = spyOn(input, 'click').mockImplementation(() => undefined)
    await userEvent.click(button)
    await expect(open).toHaveBeenCalledTimes(1)
    open.mockRestore()
    await expect(args.onSubmit).not.toHaveBeenCalled()

    await pick(input, [new File(['png'], 'logo.png', { type: 'image/png' }), new File(['pdf'], 'brief.pdf', { type: 'application/pdf' })])
    await expect(picked).toHaveBeenCalledTimes(1)
    await expect(((picked.mock.lastCall?.[0] ?? []) as File[]).map(file => file.name)).toEqual(['logo.png', 'brief.pdf'])
    await expect(input.files).toHaveLength(0)
  },
}

// The model picker: a quiet Menu whose trigger reads "Model, <chosen>", with
// one radio item per model. Uncontrolled, it starts on the first.
export const ModelsMenu: Story = {
  name: 'Models menu',
  render: args => <PromptInput {...args} toolbar={<PromptInput.Models models={models} onValueChange={modelChange} />} />,
  play: async ({ canvasElement }) => {
    modelChange.mockClear()
    const canvas = within(canvasElement), body = within(canvasElement.ownerDocument.body)
    const trigger = canvas.getByRole('button', { name: 'Model, Fast' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trigger).toHaveAttribute('data-variant', 'ghost')
    await expect(trigger).toHaveAttribute('data-size', 'sm')
    await userEvent.click(trigger)
    const menu = body.getByRole('menu', { name: 'Model' })
    await expect(within(menu).getAllByRole('menuitemradio').map(item => item.textContent)).toEqual(['Fast', 'Balanced', 'Deep'])
    await expect(within(menu).getByRole('menuitemradio', { name: 'Fast' })).toHaveAttribute('aria-checked', 'true')
    await waitFor(() => expect(within(menu).getByRole('menuitemradio', { name: 'Fast' })).toHaveFocus())
    await press('{ArrowDown}')
    await waitFor(() => expect(within(menu).getByRole('menuitemradio', { name: 'Balanced' })).toHaveFocus())
    await press('{Enter}')
    await expect(modelChange).toHaveBeenLastCalledWith('balanced')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(canvas.getByRole('button', { name: 'Model, Balanced' })).toBe(trigger)
    await expect(trigger).toHaveFocus()
    // ArrowDown on the trigger opens it on the chosen model; Escape closes it.
    await press('{ArrowDown}')
    await waitFor(() => expect(body.getByRole('menuitemradio', { name: 'Balanced' })).toHaveFocus())
    await expect(body.getByRole('menuitemradio', { name: 'Balanced' })).toHaveAttribute('aria-checked', 'true')
    await press('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
    await expect(body.queryByRole('menu')).toBeNull()
  },
}

// A parent that owns the draft and the model, with a button that fills the draft.
function ControlledPrompt(props: PromptInputProps) {
  const [draft, setDraft] = useState('Draft from the parent')
  const [model, setModel] = useState('deep')
  const [sent, setSent] = useState<string[]>([])
  return <Stack gap={12}>
    <PromptInput {...props} value={draft} onValueChange={value => { props.onValueChange?.(value); setDraft(value) }}
      onSubmit={text => { props.onSubmit?.(text); setSent(list => [...list, text]) }}
      toolbar={<PromptInput.Models models={models} value={model} onValueChange={setModel} />} />
    <Button onClick={() => setDraft('Filled in')}>Fill</Button>
    <Text data-testid="sent">Sent: {sent.join(' | ')}</Text>
    <Text data-testid="model">Model: {model}</Text>
    <PromptInput label="Locked" value="Locked draft" onValueChange={locked.change} onSubmit={locked.submit} />
  </Stack>
}

// Controlled, the draft and the model are the parent's: it sets them, hears
// every change, and clears the draft on the '' that follows a send. A parent
// that keeps its value keeps the field as it is.
export const Controlled: Story = {
  render: args => <ControlledPrompt {...args} />,
  play: async ({ canvasElement, args }) => {
    locked.change.mockClear()
    locked.submit.mockClear()
    const canvas = within(canvasElement), body = within(canvasElement.ownerDocument.body)
    const field = fieldOf(canvasElement)
    await expect(field.value).toBe('Draft from the parent')
    await userEvent.click(canvas.getByRole('button', { name: 'Fill' }))
    await expect(field.value).toBe('Filled in')
    await userEvent.clear(field)
    await userEvent.type(field, 'Hello')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('Hello')
    await expect(field.value).toBe('Hello')
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('Hello')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('')
    await expect(field.value).toBe('')
    await expect(canvas.getByTestId('sent')).toHaveTextContent('Sent: Hello')

    await userEvent.click(canvas.getByRole('button', { name: 'Model, Deep' }))
    await userEvent.click(body.getByRole('menuitemradio', { name: 'Fast' }))
    await expect(canvas.getByTestId('model')).toHaveTextContent('Model: fast')
    await expect(canvas.getByRole('button', { name: 'Model, Fast' })).toBeInTheDocument()

    const fixed = fieldOf(canvasElement, 'Locked')
    await userEvent.type(fixed, 'x')
    await expect(locked.change).toHaveBeenCalled()
    await expect(fixed.value).toBe('Locked draft')
    await userEvent.keyboard('{Enter}')
    await expect(locked.submit).toHaveBeenLastCalledWith('Locked draft')
    await expect(locked.change).toHaveBeenLastCalledWith('')
    await expect(fixed.value).toBe('Locked draft')
  },
}

// A <Slant messages> root renames the built-in strings; a label prop still wins.
export const Messages: Story = {
  render: args => <Slant messages={{ promptLabel: 'Prompt', promptPlaceholder: 'Write to the agent', send: 'Go', attachFiles: 'Add files', model: 'Engine' }}>
    <PromptInput {...args} sendLabel="Send now" toolbar={<><PromptInput.Attach onFiles={picked} /><PromptInput.Models models={models} /></>} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(fieldOf(canvasElement, 'Prompt')).toHaveAttribute('placeholder', 'Write to the agent')
    await expect(canvas.getByRole('button', { name: 'Send now' })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Add files' })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Engine, Fast' })).toBeInTheDocument()
  },
}

// Under RTL the toolbar sits at the right and send at the left edge, and the
// draft runs right to left; Enter still sends.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><PromptInput {...args} toolbar={<PromptInput.Attach onFiles={picked} />} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const field = fieldOf(canvasElement)
    const form = formOf(field)
    const send = canvas.getByRole('button', { name: 'Send' }).getBoundingClientRect()
    const attach = canvas.getByRole('button', { name: 'Attach files' }).getBoundingClientRect()
    await expect(getComputedStyle(field).direction).toBe('rtl')
    await expect(send.right).toBeLessThan(attach.left)
    const style = getComputedStyle(form)
    const inset = Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft)
    await expect(send.left - form.getBoundingClientRect().left).toBeCloseTo(inset, 0)
    await userEvent.type(field, 'مرحبا{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('مرحبا')
  },
}

// The ref reaches the form, with className, style and other attributes;
// textareaRef the field; each part's ref its own element.
const formRef = createRef<HTMLFormElement>()
const textareaRef = createRef<HTMLTextAreaElement>()
const attachRef = createRef<HTMLButtonElement>()
const modelsRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <PromptInput {...args} ref={formRef} textareaRef={textareaRef} name="prompt" className="composer" style={{ maxWidth: 420 }} data-testid="composer"
    toolbar={<>
      <PromptInput.Attach ref={attachRef} onFiles={picked} className="attach" />
      <PromptInput.Models ref={modelsRef} models={models} className="models" data-testid="models" />
    </>} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('composer')
    await expect(formRef.current).toBe(form)
    await expect(form.tagName).toBe('FORM')
    await expect(form).toHaveClass('sl-prompt', 'composer')
    await expect(form.style.maxWidth).toBe('420px')
    const field = fieldOf(canvasElement)
    await expect(textareaRef.current).toBe(field)
    await expect(field).toHaveAttribute('name', 'prompt')
    await expect(attachRef.current).toBe(canvas.getByRole('button', { name: 'Attach files' }))
    await expect(attachRef.current).toHaveClass('sl-btn', 'sl-prompt-attach', 'attach')
    await expect(modelsRef.current).toBe(canvas.getByTestId('models'))
    await expect(modelsRef.current).toHaveClass('sl-menu', 'sl-prompt-models', 'models')
    // With a name, the form's own data carries the draft.
    await userEvent.type(field, 'Hi')
    await expect(new FormData(formRef.current ?? undefined).get('prompt')).toBe('Hi')
  },
}

// Trigger menus and chips. `@` lists people and inserts a chip; `/` lists
// commands, only at the start, and inserts plain text.
const people: PromptTriggerOption[] = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Engineering' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compilers' },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Flight software' },
]
const commands: PromptTriggerOption[] = [
  { value: 'review', label: '/review', textValue: 'review', description: 'Review the open diff' },
  { value: 'test', label: '/test', textValue: 'test', description: 'Run the tests' },
  { value: 'explain', label: '/explain', textValue: 'explain', description: 'Explain the selection' },
]
const triggers: PromptTrigger[] = [
  { char: '@', label: 'People', options: people },
  { char: '/', label: 'Commands', options: commands, insert: 'text' },
]
const ada: PromptChip = { char: '@', value: 'ada', label: 'Ada Lovelace' }
const grace: PromptChip = { char: '@', value: 'grace', label: 'Grace Hopper' }
const margaret: PromptChip = { char: '@', value: 'margaret', label: 'Margaret Hamilton' }

// Spies for the stories below that args don't reach; each story clears its own first.
const queryChange = fn()
const seeded = fn()

// The menu portals to the end of the body (or into an open dialog).
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const menuOf = (canvasElement: HTMLElement, name = 'People') => page(canvasElement).getByRole('listbox', { name })
const noMenu = (canvasElement: HTMLElement) => page(canvasElement).queryByRole('listbox')
const popupOf = (canvasElement: HTMLElement) => {
  const popup = canvasElement.ownerDocument.querySelector<HTMLElement>('.sl-prompt-menu')
  if (!popup) throw new Error('No menu')
  return popup
}
const labelsOf = (list: HTMLElement) => within(list).queryAllByRole('option').map(option => option.querySelector('.sl-listbox-label')?.textContent)
const activeOf = (canvasElement: HTMLElement) => menuOf(canvasElement).querySelector('[data-active] .sl-listbox-label')?.textContent
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
// The chips the mirror marks, by their text.
const chipsIn = (element: HTMLElement) => Array.from(formOf(element).querySelectorAll('mark.sl-prompt-chip'), mark => mark.textContent)
const mirrorOf = (element: HTMLElement) => {
  const mirror = formOf(element).querySelector<HTMLElement>('.sl-prompt-mirror')
  if (!mirror) throw new Error('No mirror')
  return mirror
}
// A real hover, from the browser itself in the vitest run.
async function hover(element: Element) {
  if (!inVitest()) return userEvent.hover(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element)
}
// A trusted click at a point inside the element, from the browser itself in the vitest run.
async function clickAt(element: HTMLElement, x: number, y: number) {
  if (!inVitest()) {
    const box = element.getBoundingClientRect()
    return userEvent.pointer([{ keys: '[MouseLeft]', target: element, coords: { clientX: box.left + x, clientY: box.top + y } }])
  }
  const { userEvent: browser } = await import('vitest/browser')
  await browser.click(element, { position: { x, y } })
}
// Puts the caret at `at` (the end by default), as the reader would.
function caretTo(field: HTMLTextAreaElement, at = field.value.length) {
  field.focus()
  field.setSelectionRange(at, at)
}

// `@` after a space (not inside a word) opens the People menu while focus
// stays in the field; the typed text filters it and the count is read out.
// While it is open, the field points at the list and its active option
// (aria-controls, aria-activedescendant) without the combobox role or
// aria-expanded. A space, the caret leaving the word or a blur closes it.
export const MentionMenu: Story = {
  name: '@ opens a menu and filters',
  args: { triggers },
  play: async ({ canvasElement }) => {
    const field = fieldOf(canvasElement)
    const form = formOf(field)
    await realClick(field)
    await press('mail@')
    await expect(noMenu(canvasElement)).toBeNull()
    await press(' @')
    const menu = await waitFor(() => menuOf(canvasElement))
    await expect(labelsOf(menu)).toEqual(['Ada Lovelace', 'Grace Hopper', 'Margaret Hamilton'])
    await expect(field).toHaveFocus()
    const first = within(menu).getAllByRole('option')[0]
    await expect(first).toHaveAttribute('data-active', '')
    await expect(field).toHaveAttribute('aria-autocomplete', 'list')
    await expect(field).toHaveAttribute('aria-haspopup', 'listbox')
    await expect(field).toHaveAttribute('aria-controls', menu.id)
    await expect(field).toHaveAttribute('aria-activedescendant', first.id)
    await expect(field).not.toHaveAttribute('role')
    await expect(field).not.toHaveAttribute('aria-expanded')
    await waitFor(() => expect(announced(canvasElement)).toBe('3 results'))

    await press('gr')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Grace Hopper']))
    await waitFor(() => expect(announced(canvasElement)).toBe('1 result'))
    // Anchored to the whole surface, at least as wide, above it or (with no room) below.
    const popup = popupOf(canvasElement).getBoundingClientRect(), surface = form.getBoundingClientRect()
    await expect(popup.width).toBeGreaterThanOrEqual(surface.width - 1)
    await expect(popup.left).toBeCloseTo(surface.left, 0)
    await expect(popup.bottom <= surface.top + 1 || popup.top >= surface.bottom - 1).toBe(true)

    // The caret leaving the word closes the menu; coming back opens it again.
    caretTo(field, 0)
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
    await expect(field).not.toHaveAttribute('aria-autocomplete')
    await expect(field).not.toHaveAttribute('aria-controls')
    await expect(field).not.toHaveAttribute('aria-activedescendant')
    caretTo(field)
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Grace Hopper']))
    // A space ends the word.
    await press(' ')
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
    await expect(field.value).toBe('mail@ @gr ')
    // Leaving the field closes it too.
    await press('@')
    await waitFor(() => expect(menuOf(canvasElement)).toBeInTheDocument())
    field.blur()
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
  },
}

// ArrowDown and ArrowUp move the active option, wrapping; Home and End stay
// with the caret. Enter picks (and sends nothing), Tab picks too; with no
// option to pick, Enter sends as usual.
export const MenuKeys: Story = {
  name: 'Arrows, Enter and Tab pick',
  args: { triggers },
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('@')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Ada Lovelace'))
    await press('{ArrowDown}')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Grace Hopper'))
    await press('{ArrowDown}')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Margaret Hamilton'))
    await press('{ArrowDown}')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Ada Lovelace'))
    await press('{ArrowUp}')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Margaret Hamilton'))
    await press('{ArrowUp}')
    await waitFor(() => expect(activeOf(canvasElement)).toBe('Grace Hopper'))
    const option = within(menuOf(canvasElement)).getByRole('option', { name: /Grace Hopper/ })
    await expect(field).toHaveAttribute('aria-activedescendant', option.id)
    // Home and End are the caret's: the menu leaves them alone.
    await expect(fireEvent.keyDown(field, { key: 'Home' })).toBe(true)
    await expect(fireEvent.keyDown(field, { key: 'End' })).toBe(true)
    await expect(field.value).toBe('@')

    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('@Grace Hopper '))
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(field.selectionStart).toBe(14)
    await expect(field.selectionEnd).toBe(14)
    await expect(noMenu(canvasElement)).toBeNull()
    await waitFor(() => expect(announced(canvasElement)).toBe('Grace Hopper added'))

    await press('and @mar')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Margaret Hamilton']))
    await press('{Tab}')
    await waitFor(() => expect(field.value).toBe('@Grace Hopper and @Margaret Hamilton '))
    await expect(field).toHaveFocus()
    await expect(chipsIn(field)).toEqual(['@Grace Hopper', '@Margaret Hamilton'])

    // Nothing matches: no list, no active option, and Enter sends.
    await press('@zz')
    await waitFor(() => expect(popupOf(canvasElement)).toHaveTextContent('No results for “zz”'))
    await expect(noMenu(canvasElement)).toBeNull()
    await expect(field).not.toHaveAttribute('aria-controls')
    await expect(field).not.toHaveAttribute('aria-activedescendant')
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('@Grace Hopper and @Margaret Hamilton @zz', { chips: [grace, margaret] })
    await expect(field.value).toBe('')
  },
}

// Escape closes the menu and does nothing else: a busy reply goes on. The
// same word stays closed, so the next Escape stops the reply; typing on in
// the word opens the menu again.
export const EscapeClosesMenu: Story = {
  name: 'Escape closes the menu, not the reply',
  render: args => <PromptInput {...args} triggers={triggers} busy />,
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('Ask @ad')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Ada Lovelace']))
    await press('{Escape}')
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
    await expect(args.onStop).not.toHaveBeenCalled()
    await expect(field.value).toBe('Ask @ad')
    await expect(field).toHaveFocus()
    await press('{Escape}')
    await expect(args.onStop).toHaveBeenCalledTimes(1)
    await expect(noMenu(canvasElement)).toBeNull()
    await press('a')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Ada Lovelace']))
    // Its default is prevented, so nothing around the composer closes on it.
    await expect(fireEvent.keyDown(field, { key: 'Escape' })).toBe(false)
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
    await expect(args.onStop).toHaveBeenCalledTimes(1)
  },
}

// The pointer: hovering an option makes it active, a click picks it, and
// focus never leaves the field.
export const PointerPicks: Story = {
  name: 'Hover and click pick',
  args: { triggers },
  play: async ({ canvasElement }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('@')
    const options = await waitFor(() => within(menuOf(canvasElement)).getAllByRole('option'))
    await hover(options[2])
    await waitFor(() => expect(options[2]).toHaveAttribute('data-active', ''))
    await expect(field).toHaveAttribute('aria-activedescendant', options[2].id)
    await realClick(options[1])
    await waitFor(() => expect(field.value).toBe('@Grace Hopper '))
    await expect(field).toHaveFocus()
    await expect(noMenu(canvasElement)).toBeNull()
    await expect(chipsIn(field)).toEqual(['@Grace Hopper'])
  },
}

// A chip is its text in the draft, marked by the mirror behind the field
// (same place, same width). It goes whole: Backspace at its end, Delete at
// its start, each announced. A caret placed inside it snaps to an edge (the
// nearer one from the pointer, the far one from the arrow keys), and an edit
// through its text drops it.
export const AtomicChips: Story = {
  name: 'Chips are drawn and go whole',
  args: { triggers, onChipsChange: fn() },
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await expect(formOf(field).querySelector('.sl-prompt-mirror')).toBeNull()
    await press('@ada')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Ada Lovelace']))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('@Ada Lovelace '))
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([ada])
    await waitFor(() => expect(announced(canvasElement)).toBe('Ada Lovelace added'))

    const mirror = mirrorOf(field)
    await expect(mirror).toHaveAttribute('aria-hidden', 'true')
    await expect(getComputedStyle(mirror).color).toBe('rgba(0, 0, 0, 0)')
    await expect(getComputedStyle(field).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    const mark = mirror.querySelector<HTMLElement>('mark.sl-prompt-chip')
    if (!mark) throw new Error('No chip')
    await expect(mark).toHaveTextContent('@Ada Lovelace')
    await expect(getComputedStyle(mark).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    // Drawn under the field's own text: from its padding, as wide as the words.
    const style = getComputedStyle(field)
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('No canvas')
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const box = mark.getBoundingClientRect(), fieldBox = field.getBoundingClientRect()
    await expect(Math.abs(box.left - fieldBox.left - Number.parseFloat(style.paddingLeft))).toBeLessThan(1)
    await expect(Math.abs(box.width - context.measureText('@Ada Lovelace').width)).toBeLessThan(1)

    // A caret placed inside snaps: to the nearer edge from the pointer…
    await clickAt(field, box.left - fieldBox.left + box.width * 0.85, box.top - fieldBox.top + box.height / 2)
    await waitFor(() => expect(field.selectionStart).toBe(13))
    await clickAt(field, box.left - fieldBox.left + box.width * 0.15, box.top - fieldBox.top + box.height / 2)
    await waitFor(() => expect(field.selectionStart).toBe(0))
    // …and past the chip from the arrow keys.
    await press('{ArrowRight}')
    await waitFor(() => expect(field.selectionStart).toBe(13))
    await press('{ArrowLeft}')
    await waitFor(() => expect(field.selectionStart).toBe(0))

    // Backspace takes the space, then the whole chip.
    caretTo(field)
    await press('{Backspace}')
    await waitFor(() => expect(field.value).toBe('@Ada Lovelace'))
    await expect(chipsIn(field)).toEqual(['@Ada Lovelace'])
    await press('{Backspace}')
    await waitFor(() => expect(field.value).toBe(''))
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([])
    await waitFor(() => expect(announced(canvasElement)).toBe('Ada Lovelace removed'))
    await expect(formOf(field).querySelector('.sl-prompt-mirror')).toBeNull()

    // Delete at its start.
    await press('Ping @gr')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Grace Hopper']))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('Ping @Grace Hopper '))
    caretTo(field, 5)
    await press('{Delete}')
    await waitFor(() => expect(field.value).toBe('Ping  '))
    await expect(field.selectionStart).toBe(5)
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([])
    await waitFor(() => expect(announced(canvasElement)).toBe('Grace Hopper removed'))

    // An edit through the chip's text leaves the text and drops the chip.
    await press('@mar')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Margaret Hamilton']))
    await press('{Enter}')
    await waitFor(() => expect(chipsIn(field)).toEqual(['@Margaret Hamilton']))
    field.setSelectionRange(6, 14)
    await press('Peggy')
    await waitFor(() => expect(field.value).toBe('Ping @Peggy Hamilton '))
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([])
    await expect(chipsIn(field)).toEqual([])
  },
}

// `/` opens Commands only at the start of the draft (spaces before it are
// fine); its picks are plain text, with no chip.
export const SlashCommands: Story = {
  name: '/ only at the start, as text',
  args: { triggers, onChipsChange: fn() },
  play: async ({ canvasElement, args }) => {
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('/')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement, 'Commands'))).toEqual(['/review', '/test', '/explain']))
    await press('te')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement, 'Commands'))).toEqual(['/test']))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('/test '))
    await expect(chipsIn(field)).toEqual([])
    await expect(args.onChipsChange).not.toHaveBeenCalled()
    await press('then /')
    await expect(noMenu(canvasElement)).toBeNull()
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('/test then /', { chips: [] })
    await press('  /ex')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement, 'Commands'))).toEqual(['/explain']))
    await press('{Tab}')
    await waitFor(() => expect(field.value).toBe('  /explain '))
  },
}

// While a trigger's options are on their way the menu says so, its list
// marked busy; with nothing matching it says that instead, with no list.
// onQueryChange hears the query as it changes, and null when the menu closes.
export const LoadingAndEmpty: Story = {
  name: 'Loading and no results',
  render: args => <PromptInput {...args} triggers={[
    { char: '@', label: 'People', options: people },
    { char: '#', label: 'Files', options: [], filter: false, loading: true, onQueryChange: queryChange },
  ]} />,
  play: async ({ canvasElement, args }) => {
    queryChange.mockClear()
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('#')
    const files = await waitFor(() => menuOf(canvasElement, 'Files'))
    await expect(files).toHaveAttribute('aria-busy', 'true')
    await expect(within(files).queryAllByRole('option')).toHaveLength(0)
    await expect(popupOf(canvasElement)).toHaveTextContent('Loading…')
    await expect(field).toHaveAttribute('aria-controls', files.id)
    await expect(field).not.toHaveAttribute('aria-activedescendant')
    await waitFor(() => expect(queryChange).toHaveBeenLastCalledWith(''))
    await press('ci')
    await waitFor(() => expect(queryChange).toHaveBeenLastCalledWith('ci'))
    await press(' ')
    await waitFor(() => expect(queryChange).toHaveBeenLastCalledWith(null))
    await expect(noMenu(canvasElement)).toBeNull()

    await press('@zzz')
    await waitFor(() => expect(popupOf(canvasElement)).toHaveTextContent('No results for “zzz”'))
    await expect(noMenu(canvasElement)).toBeNull()
    await expect(field).toHaveAttribute('aria-autocomplete', 'list')
    await expect(field).not.toHaveAttribute('aria-controls')
    await waitFor(() => expect(announced(canvasElement)).toBe('0 results'))
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('#ci @zzz', { chips: [] })
  },
}

// onSubmit's second argument holds the draft's chips in order; the chips
// clear with the draft. Uncontrolled, defaultChips seed them.
export const SubmitDetail: Story = {
  name: 'onSubmit gets the chips',
  args: { triggers, onChipsChange: fn() },
  render: args => <Stack gap={12}>
    <PromptInput {...args} />
    <PromptInput label="Seeded" defaultValue="Thanks @Grace Hopper" defaultChips={[grace]} onSubmit={seeded} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    seeded.mockClear()
    const field = fieldOf(canvasElement)
    await realClick(field)
    await press('Ask @mar')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Margaret Hamilton']))
    await press('{Enter}')
    await press('and @ad')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Ada Lovelace']))
    await press('{Tab}')
    await press('to pair')
    await expect(field.value).toBe('Ask @Margaret Hamilton and @Ada Lovelace to pair')
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([margaret, ada])
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('Ask @Margaret Hamilton and @Ada Lovelace to pair', { chips: [margaret, ada] })
    await expect(field.value).toBe('')
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([])
    await waitFor(() => expect(chipsIn(field)).toEqual([]))

    const other = fieldOf(canvasElement, 'Seeded')
    await expect(chipsIn(other)).toEqual(['@Grace Hopper'])
    await realClick(within(formOf(other)).getByRole('button', { name: 'Send' }))
    await expect(seeded).toHaveBeenLastCalledWith('Thanks @Grace Hopper', { chips: [grace] })
    await waitFor(() => expect(chipsIn(other)).toEqual([]))
  },
}

// A parent that owns the draft and the chips.
function ChipsParent(props: PromptInputProps) {
  const [draft, setDraft] = useState('Ask @Grace Hopper about it')
  const [chips, setChips] = useState<PromptChip[]>([grace])
  return <Stack gap={12}>
    <PromptInput {...props} triggers={triggers} value={draft} onValueChange={value => { props.onValueChange?.(value); setDraft(value) }}
      chips={chips} onChipsChange={next => { props.onChipsChange?.(next); setChips(next) }} />
    <Button onClick={() => setDraft('Ask someone else')}>Rewrite</Button>
    <Button onClick={() => { setDraft('Pair @Ada Lovelace with @Grace Hopper'); setChips([grace, ada]) }}>Pair</Button>
    <Text data-testid="chips">Chips: {chips.map(chip => chip.value).join(', ')}</Text>
  </Stack>
}

// Controlled, the chips are the parent's, with the draft: picks reach it,
// a draft that loses a chip's text drops the chip, and chips it sets are
// drawn wherever their text is and sent in draft order.
export const ControlledChips: Story = {
  name: 'Controlled chips',
  args: { onChipsChange: fn() },
  render: args => <ChipsParent {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const field = fieldOf(canvasElement)
    await expect(chipsIn(field)).toEqual(['@Grace Hopper'])
    caretTo(field)
    await press(' @ad')
    await waitFor(() => expect(labelsOf(menuOf(canvasElement))).toEqual(['Ada Lovelace']))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('Ask @Grace Hopper about it @Ada Lovelace '))
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([grace, ada])
    await expect(canvas.getByTestId('chips')).toHaveTextContent('Chips: grace, ada')
    await expect(chipsIn(field)).toEqual(['@Grace Hopper', '@Ada Lovelace'])

    await realClick(canvas.getByRole('button', { name: 'Rewrite' }))
    await waitFor(() => expect(canvas.getByTestId('chips')).toHaveTextContent(/^Chips:$/))
    await expect(args.onChipsChange).toHaveBeenLastCalledWith([])
    await expect(chipsIn(field)).toEqual([])

    await realClick(canvas.getByRole('button', { name: 'Pair' }))
    await waitFor(() => expect(chipsIn(field)).toEqual(['@Ada Lovelace', '@Grace Hopper']))
    caretTo(field)
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('Pair @Ada Lovelace with @Grace Hopper', { chips: [ada, grace] })
    await waitFor(() => expect(field.value).toBe(''))
    await expect(canvas.getByTestId('chips')).toHaveTextContent(/^Chips:$/)
  },
}

// Past maxRows the field scrolls, and the mirror scrolls with it (and gets
// the same scrollbar, so its text wraps at the same width).
export const MirrorScrolls: Story = {
  name: 'The mirror scrolls with the field',
  args: { maxRows: 3, defaultValue: 'Ask @Ada Lovelace\nline 2\nline 3\nline 4\nline 5\nline 6', defaultChips: [ada] },
  play: async ({ canvasElement }) => {
    const field = fieldOf(canvasElement)
    const mirror = mirrorOf(field)
    await waitFor(() => expect(field.style.overflowY).toBe('auto'))
    await waitFor(() => expect(mirror.style.overflowY).toBe('auto'))
    await expect(Math.abs(mirror.scrollHeight - field.scrollHeight)).toBeLessThanOrEqual(1)
    field.scrollTop = field.scrollHeight
    await waitFor(() => expect(field.scrollTop).toBeGreaterThan(0))
    await waitFor(() => expect(mirror.scrollTop).toBe(field.scrollTop))
  },
}

// Inside an open Dialog the menu portals into the <dialog>: a real click on
// an option reaches it. Escape closes the menu and leaves the dialog open;
// only the next one closes the dialog.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Ask the team" defaultOpen>
    <Dialog.Body><PromptInput {...args} triggers={triggers} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Ask the team' }) as HTMLDialogElement
    const field = within(dialog).getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' })
    await realClick(field)
    await press('@')
    const menu = await waitFor(() => menuOf(canvasElement))
    await expect(dialog).toContainElement(menu)
    await realClick(within(menu).getByRole('option', { name: /Ada Lovelace/ }))
    await waitFor(() => expect(field.value).toBe('@Ada Lovelace '))
    await expect(field).toHaveFocus()
    await expect(dialog.open).toBe(true)
    await press('@')
    await waitFor(() => expect(menuOf(canvasElement)).toBeInTheDocument())
    await press('{Escape}')
    await waitFor(() => expect(noMenu(canvasElement)).toBeNull())
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// Under RTL the menu hangs from the surface's right edge, and the chip is
// drawn where the field puts its text, from the right; it still goes whole.
export const TriggersRightToLeft: Story = {
  name: 'Triggers right to left',
  render: args => <Slant dir="rtl"><PromptInput {...args} triggers={triggers} /></Slant>,
  play: async ({ canvasElement }) => {
    const field = fieldOf(canvasElement)
    const form = formOf(field)
    await realClick(field)
    await press('@')
    await waitFor(() => expect(menuOf(canvasElement)).toBeInTheDocument())
    const popup = popupOf(canvasElement).getBoundingClientRect(), surface = form.getBoundingClientRect()
    await expect(popup.right).toBeCloseTo(surface.right, 0)
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('@Ada Lovelace '))
    const mark = mirrorOf(field).querySelector<HTMLElement>('mark.sl-prompt-chip')
    if (!mark) throw new Error('No chip')
    await expect(getComputedStyle(mirrorOf(field)).direction).toBe('rtl')
    const box = mark.getBoundingClientRect(), fieldBox = field.getBoundingClientRect()
    await expect(Math.abs(fieldBox.right - box.right - Number.parseFloat(getComputedStyle(field).paddingRight))).toBeLessThan(1)
    await press('{Backspace}{Backspace}')
    await waitFor(() => expect(field.value).toBe(''))
  },
}

export const DocsDemo = docsDemo('prompt-input')
