import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Field, Row, ShortcutRecorder, Slant, Stack, Text, type ShortcutRecorderProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { ariaKeyShortcuts, formatCombo, isApple, parseCombo, type KeyCombo } from '../../../react/src/internal'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Stories can't change the platform, so the caps and the spoken form are
// worked out here from the same helpers, on whichever platform runs them.
const combo = (text: string) => parseCombo(text) as KeyCombo
const capsOf = (text: string) => formatCombo(combo(text), isApple())
const keysOf = (text: string) => capsOf(text).join(' ')
// Said as drawn where a cap is a word (Ctrl, Win, Esc, K), by name where it's a symbol (⌘ → Meta).
const spokenOf = (text: string) => {
  const caps = capsOf(text)
  return ariaKeyShortcuts(combo(text), isApple()).split('+').map((word, index) => (/[\p{L}\p{N}]/u.test(caps[index] ?? '') ? caps[index] : word)).join(' ')
}
// The key user-event holds for Mod: ⌘ on a Mac, Ctrl elsewhere.
const mod = () => (isApple() ? 'Meta' : 'Control')
const withMod = (keys: string) => `{${mod()}>}${keys}{/${mod()}}`

const LABEL = 'Open the command bar'
// The record button, named by its label and then its shortcut.
const recorder = (canvasElement: HTMLElement, label = LABEL) =>
  within(canvasElement).getByRole('button', { name: (name: string) => name === label || name.startsWith(`${label} `) })
const field = (button: HTMLElement) => button.closest('.sl-shortcut-recorder') as HTMLElement
const shownCaps = (button: HTMLElement) => Array.from(button.querySelectorAll('.sl-shortcut-recorder-keys .sl-kbd'), cap => cap.textContent)
const clearButton = (button: HTMLElement) => within(field(button)).queryByRole('button', { name: 'Clear shortcut' })
const errorLine = (button: HTMLElement) => {
  const next = field(button).nextElementSibling
  return next?.classList.contains('sl-shortcut-recorder-error') ? next as HTMLElement : null
}
const hint = (button: HTMLElement) => field(button).querySelector('.sl-shortcut-recorder-hint') as HTMLElement
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const near = (a: number, b: number) => Math.abs(a - b) <= 1

const meta = {
  title: 'Slant/Forms/ShortcutRecorder',
  component: ShortcutRecorder,
  tags: ['slant'],
  ...slantStory,
  args: { label: LABEL, onValueChange: fn(), onRecordingChange: fn() },
  render: args => <div style={{ maxWidth: 320 }}><ShortcutRecorder {...args} /></div>,
} satisfies Meta<typeof ShortcutRecorder>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = { args: { defaultValue: 'Mod+K' } }

// A shortcut shows as the platform's key caps, hidden from screen readers and
// spoken in words after the label instead. With none, the muted placeholder,
// and no clear button.
export const Display: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <ShortcutRecorder {...args} defaultValue="Mod+Shift+K" />
    <ShortcutRecorder {...args} label="Archive" />
    <ShortcutRecorder {...args} label="Search" placeholder="Not set" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const button = recorder(canvasElement)
    await expect(button.tagName).toBe('BUTTON')
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).toHaveClass('sl-shortcut-recorder-button')
    await expect(button).not.toHaveAttribute('aria-label')
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(button).not.toHaveAttribute('aria-keyshortcuts')
    await expect(field(button)).toHaveAttribute('data-size', 'md')
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+K'))
    await expect(button.querySelector('.sl-shortcut-recorder-keys')).toHaveAttribute('aria-hidden', 'true')
    await expect(button).toHaveAccessibleName(`${LABEL} ${spokenOf('Mod+Shift+K')}`)
    await expect(clearButton(button)).toBeInTheDocument()
    await expect(hint(button)).toHaveTextContent('')
    await expect(errorLine(button)).toBeNull()

    const empty = recorder(canvasElement, 'Archive')
    await expect(empty.querySelector('.sl-shortcut-recorder-value')).toHaveAttribute('data-placeholder')
    await expect(empty.querySelector('.sl-shortcut-recorder-value')).toHaveTextContent('None')
    await expect(empty).toHaveAccessibleName('Archive None')
    await expect(shownCaps(empty)).toEqual([])
    await expect(clearButton(empty)).toBeNull()
    await expect(recorder(canvasElement, 'Search')).toHaveAccessibleName('Search Not set')
  },
}

// Enter starts a recording (real keys): the field takes the accent, the
// hint says to press a shortcut and joins the description, and the name
// reads the prompt the button shows. Modifiers held alone show as caps; the full combination is
// kept, announced, and ends the recording with focus still on the button.
// Space starts another, and Escape cancels it, keeping the shortcut.
export const Recording: Story = {
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    button.focus()
    await press('{Enter}')
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await expect(field(button)).toHaveAttribute('data-recording')
    await expect(args.onRecordingChange).toHaveBeenLastCalledWith(true)
    await expect(hint(button)).toHaveTextContent('Press a shortcut…')
    await expect(hint(button)).toHaveAttribute('aria-live', 'polite')
    await expect(button.getAttribute('aria-describedby')?.split(' ')).toContain(hint(button).id)
    await expect(button.querySelector('.sl-shortcut-recorder-prompt')).toHaveTextContent('Press a shortcut…')
    await expect(button.querySelector('.sl-shortcut-recorder-mark')).toHaveAttribute('aria-hidden', 'true')
    await expect(button).toHaveAccessibleName(`${LABEL} Press a shortcut…`)
    await expect(shownCaps(button)).toEqual([])

    await press('{Shift>}')
    await waitFor(() => expect(shownCaps(button)).toEqual(capsOf('Shift+A').slice(0, -1)))
    await press(`{${mod()}>}`)
    await waitFor(() => expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+A').slice(0, -1)))
    await press('K')
    await press(`{/${mod()}}{/Shift}`)
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('Mod+Shift+K')
    await expect(args.onRecordingChange).toHaveBeenLastCalledWith(false)
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+K'))
    await expect(button).toHaveAccessibleName(`${LABEL} ${spokenOf('Mod+Shift+K')}`)
    await expect(button).toHaveFocus()
    await expect(hint(button)).toHaveTextContent('')
    await waitFor(() => expect(announced(canvasElement)).toBe(`Shortcut set to ${keysOf('Mod+Shift+K')}`))

    await press(' ')
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await press('{Escape}')
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+K'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(button).toHaveFocus()
  },
}

// Backspace or Delete while recording clears the shortcut and ends the
// recording; the × does too, putting focus back on the button. Each says so.
export const Clearing: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <ShortcutRecorder {...args} defaultValue="Mod+K" />
    <ShortcutRecorder {...args} label="Archive" defaultValue="Mod+E" />
    <ShortcutRecorder {...args} label="Search" defaultValue="Mod+F" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const first = recorder(canvasElement)
    first.focus()
    await userEvent.keyboard('{Enter}{Backspace}')
    await waitFor(() => expect(first).not.toHaveAttribute('data-recording'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
    await expect(shownCaps(first)).toEqual([])
    await expect(first).toHaveAccessibleName(`${LABEL} None`)
    await expect(clearButton(first)).toBeNull()
    await waitFor(() => expect(announced(canvasElement)).toBe('Shortcut cleared'))

    const second = recorder(canvasElement, 'Archive')
    second.focus()
    await userEvent.keyboard('{Enter}{Delete}')
    await waitFor(() => expect(shownCaps(second)).toEqual([]))
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)

    // The × by keyboard: Tab reaches it, Enter clears.
    const third = recorder(canvasElement, 'Search')
    third.focus()
    await press('{Tab}')
    await expect(clearButton(third)).toHaveFocus()
    await press('{Enter}')
    await waitFor(() => expect(shownCaps(third)).toEqual([]))
    await expect(third).toHaveFocus()
    await expect(clearButton(third)).toBeNull()
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(null)
  },
}

// The × with the pointer.
export const ClearByPointer: Story = {
  name: 'Clear by pointer',
  args: { defaultValue: 'Mod+K' },
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    await realClick(clearButton(button) as HTMLElement)
    await waitFor(() => expect(shownCaps(button)).toEqual([]))
    await expect(button).toHaveFocus()
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(args.onValueChange).toHaveBeenCalledWith(null)
    await waitFor(() => expect(announced(canvasElement)).toBe('Shortcut cleared'))
  },
}

// Refused, each for its reason, in order: kept by the browser, a printable
// key without a modifier (Shift doesn't count), taken by another action
// (named, or not), and a `validate` rule. Each keeps the recording on, shows
// its reason under the field, in the button's description, with aria-invalid,
// and announces it. A combination that passes clears the reason and is kept.
export const Refusals: Story = {
  args: {
    defaultValue: 'Mod+J',
    conflicts: [{ keys: 'Mod+S', label: 'Save' }, 'Mod+P'],
    validate: keys => keys.key === 'Q' ? 'Q is for quitting' : null,
  },
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    const refused = async (keys: string, reason: string) => {
      await userEvent.keyboard(keys)
      await waitFor(() => expect(errorLine(button)).toHaveTextContent(reason))
      await expect(button).toHaveAttribute('data-recording')
      await expect(button).toHaveAttribute('aria-invalid', 'true')
      await expect(field(button)).toHaveAttribute('data-invalid')
      await expect(button.getAttribute('aria-describedby')?.split(' ')).toContain((errorLine(button) as HTMLElement).id)
      await waitFor(() => expect(announced(canvasElement)).toBe(reason))
    }
    button.focus()
    await userEvent.keyboard('{Enter}')
    await expect(button).not.toHaveAttribute('aria-invalid')
    await refused(withMod('w'), `${keysOf('Mod+W')} is kept by the browser or the system`)
    await refused(withMod('t'), `${keysOf('Mod+T')} is kept by the browser or the system`)
    await refused('k', `${keysOf('K')} needs a modifier such as Ctrl, Alt or ⌘`)
    await refused('{Shift>}k{/Shift}', `${keysOf('Shift+K')} needs a modifier such as Ctrl, Alt or ⌘`)
    await refused(' ', `${keysOf('Space')} needs a modifier such as Ctrl, Alt or ⌘`)
    await refused(withMod('s'), `${keysOf('Mod+S')} is already used by Save`)
    await refused(withMod('p'), `${keysOf('Mod+P')} is already in use`)
    await refused('{Alt>}q{/Alt}', 'Q is for quitting')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(shownCaps(button)).toEqual([])

    await userEvent.keyboard('{Alt>}k{/Alt}')
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(errorLine(button)).toBeNull()
    await expect(button).not.toHaveAttribute('aria-invalid')
    await expect(field(button)).not.toHaveAttribute('data-invalid')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('Alt+K')
    await expect(shownCaps(button)).toEqual(capsOf('Alt+K'))

    // Escape after a refusal cancels, and the reason goes with it.
    await userEvent.keyboard(`{Enter}${withMod('w')}`)
    await waitFor(() => expect(errorLine(button)).toBeInTheDocument())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(errorLine(button)).toBeNull())
    await expect(button).not.toHaveAttribute('aria-invalid')
    await expect(shownCaps(button)).toEqual(capsOf('Alt+K'))
  },
}

// Left mid-recording with a refusal showing and a modifier held, so axe
// checks the prompt, the held cap and the reason in every theme.
export const RefusalShowing: Story = {
  name: 'Refusal showing',
  args: { defaultValue: 'Mod+K', conflicts: [{ keys: 'Mod+S', label: 'Save' }] },
  play: async ({ canvasElement }) => {
    const button = recorder(canvasElement)
    button.focus()
    await userEvent.keyboard(`{Enter}${withMod('s')}{Shift>}`)
    await waitFor(() => expect(errorLine(button)).toHaveTextContent(`${keysOf('Mod+S')} is already used by Save`))
    await waitFor(() => expect(shownCaps(button)).toEqual(capsOf('Shift+A').slice(0, -1)))
    await expect(errorLine(button)?.querySelector('.sl-shortcut-recorder-error-mark')).toHaveAttribute('aria-hidden', 'true')
    await expect(button).toHaveAttribute('data-recording')
  },
}

// The recorder's own shortcut is never a conflict, so an app can pass its
// whole list: pressing it again keeps it.
export const OwnShortcut: Story = {
  name: 'Own shortcut',
  args: { defaultValue: 'Mod+K', conflicts: ['Mod+K', { keys: 'Mod+S', label: 'Save' }] },
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    button.focus()
    await userEvent.keyboard(`{Enter}${withMod('k')}`)
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(errorLine(button)).toBeNull()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await waitFor(() => expect(announced(canvasElement)).toBe(`Shortcut set to ${keysOf('Mod+K')}`))
  },
}

// Named keys may go alone (F5, ArrowUp); `requireModifier={false}` lets a
// letter go alone too; `allowReserved` takes what the browser keeps.
export const Options: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <ShortcutRecorder {...args} />
    <ShortcutRecorder {...args} label="Jump" requireModifier={false} />
    <ShortcutRecorder {...args} label="Close" allowReserved />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const first = recorder(canvasElement)
    first.focus()
    await userEvent.keyboard('{Enter}{F5}')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('F5'))
    await userEvent.keyboard('{Enter}{ArrowUp}')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('ArrowUp'))
    await expect(shownCaps(first)).toEqual(capsOf('ArrowUp'))

    const jump = recorder(canvasElement, 'Jump')
    jump.focus()
    await userEvent.keyboard('{Enter}j')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('J'))
    await expect(jump).not.toHaveAttribute('data-recording')

    const close = recorder(canvasElement, 'Close')
    close.focus()
    await userEvent.keyboard(`{Enter}${withMod('w')}`)
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('Mod+W'))
    await expect(errorLine(close)).toBeNull()
  },
}

// Tab and Shift+Tab end the recording without a change and move focus on, as
// does focus leaving any other way (a click elsewhere).
export const LeavingWhileRecording: Story = {
  name: 'Leaving while recording',
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <Button>Before</Button>
    <ShortcutRecorder {...args} defaultValue="Mod+K" clearable={false} />
    <Button>After</Button>
    <Text>Elsewhere</Text>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = recorder(canvasElement)
    button.focus()
    await press('{Enter}')
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus())
    await expect(button).not.toHaveAttribute('data-recording')

    button.focus()
    await press('{Enter}')
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus())
    await expect(button).not.toHaveAttribute('data-recording')

    await realClick(button)
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await realClick(canvas.getByText('Elsewhere'))
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(shownCaps(button)).toEqual(capsOf('Mod+K'))
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// A click starts a recording and a second click cancels it; a click on the
// Field's label only focuses the button.
export const Pointer: Story = {
  render: args => <Field style={{ maxWidth: 320 }}>
    <Field.Label>Open the command bar</Field.Label>
    <ShortcutRecorder defaultValue="Mod+K" onValueChange={args.onValueChange} onRecordingChange={args.onRecordingChange} />
  </Field>,
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    const label = within(canvasElement).getByText(LABEL).closest('label') as HTMLLabelElement
    await realClick(label)
    await waitFor(() => expect(button).toHaveFocus())
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(args.onRecordingChange).not.toHaveBeenCalled()

    await realClick(button)
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await expect(button).toHaveFocus()
    await realClick(button)
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(args.onRecordingChange).toHaveBeenLastCalledWith(false)
    await realClick(button)
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('Alt+ArrowUp'))
  },
}

// Controlled: the value and the recording state follow the parent. A parent
// that starts recording moves focus to the field; one that changes the
// value from outside redraws it; one that ignores a change keeps its value.
function Controlled(props: ShortcutRecorderProps & { locked?: boolean }) {
  const { locked, ...rest } = props
  const [value, setValue] = useState<string | null>('Mod+K')
  const [recording, setRecording] = useState(false)
  return <Stack gap={12} style={{ maxWidth: 320 }}>
    <ShortcutRecorder {...rest} value={value} recording={recording}
      onValueChange={next => { if (!locked) setValue(next); props.onValueChange?.(next) }}
      onRecordingChange={next => { setRecording(next); props.onRecordingChange?.(next) }} />
    <Row>
      <Button onClick={() => setRecording(true)}>Record</Button>
      <Button onClick={() => setValue('Mod+Shift+P')}>Reset</Button>
      <Button onClick={() => setValue(null)}>Unset</Button>
    </Row>
    <Text data-testid="value">{value ?? 'none'}</Text>
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: args => <Controlled {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = recorder(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Record' }))
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await expect(button).toHaveFocus()
    await userEvent.keyboard(withMod('{Shift>}l{/Shift}'))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('Mod+Shift+L'))
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+L'))
    await expect(args.onRecordingChange).toHaveBeenLastCalledWith(false)

    await realClick(canvas.getByRole('button', { name: 'Reset' }))
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Shift+P'))
    await realClick(canvas.getByRole('button', { name: 'Unset' }))
    await expect(shownCaps(button)).toEqual([])
    await expect(button).toHaveAccessibleName(`${LABEL} None`)
  },
}

// A parent that turns a change down keeps its value; the request is still reported.
export const ControlledRefusing: Story = {
  name: 'Controlled, refusing',
  render: args => <Controlled {...args} locked />,
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    button.focus()
    await userEvent.keyboard(`{Enter}${withMod('b')}`)
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('Mod+B'))
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(shownCaps(button)).toEqual(capsOf('Mod+K'))
    await expect(within(canvasElement).getByTestId('value')).toHaveTextContent('Mod+K')
  },
}

// Uncontrolled from defaultValue and defaultRecording: it starts listening,
// with focus. The ref and other attributes reach the record button; className
// and style the field around it.
const recorderRef = createRef<HTMLButtonElement>()
export const Uncontrolled: Story = {
  render: args => <ShortcutRecorder {...args} ref={recorderRef} defaultValue="Mod+K" defaultRecording
    className="palette" style={{ maxWidth: 320 }} data-testid="palette" />,
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    await expect(recorderRef.current).toBe(button)
    await expect(button).toHaveAttribute('data-testid', 'palette')
    await expect(button).not.toHaveClass('palette')
    await expect(field(button)).toHaveClass('sl-shortcut-recorder', 'palette')
    await expect(field(button).style.maxWidth).toBe('320px')
    await waitFor(() => expect(button).toHaveFocus())
    await expect(button).toHaveAttribute('data-recording')
    await userEvent.keyboard(withMod('{Alt>}n{/Alt}'))
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('Mod+Alt+N'))
    await expect(shownCaps(button)).toEqual(capsOf('Mod+Alt+N'))
  },
}

// Inside a Field: the label names the button, followed by its shortcut,
// through aria-labelledby; the description and error describe it; invalid
// reaches it as aria-invalid.
export const InField: Story = {
  name: 'In a field',
  render: args => <Field invalid style={{ maxWidth: 320 }}>
    <Field.Label>Open the command bar</Field.Label>
    <ShortcutRecorder defaultValue="Mod+K" onValueChange={args.onValueChange} />
    <Field.Description>Works anywhere in the app.</Field.Description>
    <Field.Error>Choose another shortcut.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = recorder(canvasElement)
    const label = canvas.getByText(LABEL).closest('label') as HTMLLabelElement
    const value = button.querySelector('.sl-shortcut-recorder-value') as HTMLElement
    const description = canvas.getByText('Works anywhere in the app.')
    const error = canvas.getByText('Choose another shortcut.')
    await expect(label.htmlFor).toBe(button.id)
    await expect(button).toHaveAttribute('aria-labelledby', `${label.id} ${value.id}`)
    await expect(button).toHaveAccessibleName(`${LABEL} ${spokenOf('Mod+K')}`)
    await expect(button).not.toHaveAttribute('aria-label')
    await expect(button).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(button).toHaveAttribute('aria-invalid', 'true')
    await expect(field(button)).toHaveAttribute('data-invalid')

    // Recording adds the hint; a refusal adds its reason after the field's own parts.
    button.focus()
    await userEvent.keyboard('{Enter}k')
    await waitFor(() => expect(errorLine(button)).toBeInTheDocument())
    await expect(button).toHaveAttribute('aria-describedby', `${description.id} ${error.id} ${hint(button).id} ${(errorLine(button) as HTMLElement).id}`)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(button).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`))
  },
}

// A disabled Field disables the button: no focus, presses and keys do
// nothing, no clear button, and the hidden input isn't submitted.
export const Disabled: Story = {
  render: args => <form style={{ maxWidth: 320 }}>
    <Field disabled>
      <Field.Label>Open the command bar</Field.Label>
      <ShortcutRecorder defaultValue="Mod+K" name="palette" onValueChange={args.onValueChange} onRecordingChange={args.onRecordingChange} />
    </Field>
  </form>,
  play: async ({ canvasElement, args }) => {
    const button = recorder(canvasElement)
    await expect(button).toBeDisabled()
    await expect(field(button)).toHaveAttribute('data-disabled')
    await expect(clearButton(button)).toBeNull()
    await userEvent.click(button)
    await expect(button).not.toHaveFocus()
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(args.onRecordingChange).not.toHaveBeenCalled()
    await expect(shownCaps(button)).toEqual(capsOf('Mod+K'))
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('palette')).toBeNull()
  },
}

// Read-only: focusable and reading its shortcut, but neither keys nor a click
// record, and there's no clear button. It still submits its value.
export const ReadOnly: Story = {
  name: 'Read-only',
  render: args => <form style={{ maxWidth: 320 }}>
    <Stack gap={12}>
      <ShortcutRecorder {...args} readOnly defaultValue="Mod+K" name="palette" />
      <ShortcutRecorder label="Archive" readOnly />
    </Stack>
  </form>,
  play: async ({ canvasElement, args }) => {
    await expect(recorder(canvasElement, 'Archive')).toHaveAccessibleName('Archive None')
    const button = recorder(canvasElement)
    await expect(button).toBeEnabled()
    await expect(field(button)).toHaveAttribute('data-readonly')
    await expect(clearButton(button)).toBeNull()
    button.focus()
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter} {Backspace}')
    await realClick(button)
    await expect(button).not.toHaveAttribute('data-recording')
    await expect(button).toHaveFocus()
    await expect(args.onRecordingChange).not.toHaveBeenCalled()
    await expect(shownCaps(button)).toEqual(capsOf('Mod+K'))
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('palette')).toBe('Mod+K')
  },
}

// With a `name`, a hidden input carries the canonical text: empty while there
// is no shortcut, then what was recorded. `form` ties it to a form elsewhere.
export const FormValue: Story = {
  name: 'Form value',
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <form data-testid="settings"><ShortcutRecorder {...args} name="palette" /></form>
    <form id="shortcut-elsewhere" data-testid="elsewhere" />
    <ShortcutRecorder label="Archive" name="archive" form="shortcut-elsewhere" defaultValue="Mod+Shift+E" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const settings = canvas.getByTestId('settings') as HTMLFormElement
    await expect(new FormData(settings).get('palette')).toBe('')
    recorder(canvasElement).focus()
    await userEvent.keyboard(`{Enter}${withMod('{Shift>}o{/Shift}')}`)
    await waitFor(() => expect(new FormData(settings).get('palette')).toBe('Mod+Shift+O'))
    await expect(new FormData(settings).get('archive')).toBeNull()
    await expect(new FormData(canvas.getByTestId('elsewhere') as HTMLFormElement).get('archive')).toBe('Mod+Shift+E')
  },
}

// Inside a modal Dialog, Escape while recording only cancels the recording
// (real keys, so the browser's own dialog handling would see it): the dialog
// stays open. Escape again, not recording, closes it.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Shortcuts" defaultOpen>
    <Dialog.Body><ShortcutRecorder {...args} defaultValue="Mod+K" /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Shortcuts' }) as HTMLDialogElement
    const button = recorder(dialog)
    await realClick(button)
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await press('{Escape}')
    await waitFor(() => expect(button).not.toHaveAttribute('data-recording'))
    await expect(dialog.open).toBe(true)
    await expect(button).toHaveFocus()
    await press('{Enter}')
    await waitFor(() => expect(button).toHaveAttribute('data-recording'))
    await press(`{${mod()}>}{Shift>}U{/Shift}{/${mod()}}`)
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('Mod+Shift+U'))
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

// Right to left, the shortcut sits at the right and the × at the left (the
// inline end), but the caps keep their left-to-right order, as a shortcut is written.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><div style={{ width: 280 }}><ShortcutRecorder {...args} defaultValue="Mod+Shift+K" /></div></Slant>,
  play: async ({ canvasElement }) => {
    const button = recorder(canvasElement)
    const caps = Array.from(button.querySelectorAll('.sl-shortcut-recorder-keys .sl-kbd'))
    const x = clearButton(button) as HTMLElement
    await expect(x.getBoundingClientRect().right).toBeLessThanOrEqual(button.getBoundingClientRect().left + 1)
    for (let index = 1; index < caps.length; index++) {
      await expect(caps[index - 1].getBoundingClientRect().left).toBeLessThan(caps[index].getBoundingClientRect().left)
    }
    await expect(caps.map(cap => cap.textContent)).toEqual(capsOf('Mod+Shift+K'))
    const keys = button.querySelector('.sl-shortcut-recorder-keys') as HTMLElement
    await expect(near(keys.getBoundingClientRect().right, button.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(button).paddingRight))).toBe(true)
  },
}

// The three heights on the control scale, as an Input's.
export const Sizes: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 320 }}>
    <ShortcutRecorder {...args} size="sm" label="Small" defaultValue="Mod+K" />
    <ShortcutRecorder {...args} label="Medium" defaultValue="Mod+K" />
    <ShortcutRecorder {...args} size="lg" label="Large" defaultValue="Mod+K" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const height = (name: string) => field(recorder(canvasElement, name)).getBoundingClientRect().height
    const token = (name: string) => Number.parseFloat(getComputedStyle(canvasElement.querySelector('.slant') as Element).getPropertyValue(name))
    await expect(near(height('Small'), token('--sl-control-sm'))).toBe(true)
    await expect(near(height('Medium'), token('--sl-control-md'))).toBe(true)
    await expect(near(height('Large'), token('--sl-control-lg'))).toBe(true)
  },
}

export const DocsDemo = docsDemo('shortcut-recorder')
