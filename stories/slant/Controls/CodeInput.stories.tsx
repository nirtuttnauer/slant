import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { CodeInput, Field, Slant, Stack } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Called with the joined code once every box holds a digit.
const onComplete = fn()
// Called with the new code string on every edit.
const onValueChange = fn()

function Code({ length = 6 }: { length?: number }) {
  const [value, setValue] = useState('')
  return <CodeInput length={length} value={value} onValueChange={setValue} onComplete={onComplete} label="Verification code" />
}

const meta = {
  title: 'Slant/Controls/CodeInput',
  component: CodeInput,
  tags: ['slant'],
  ...slantStory,
  render: () => <Code />,
} satisfies Meta<typeof CodeInput>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const SixDigits: Story = { name: 'Six digits' }
export const FourDigits: Story = { name: 'Four digits', render: () => <Code length={4} /> }

// A digit fills its box and moves on; anything else is dropped where it was
// typed; Backspace in an empty box steps back to the one before.
export const Typing: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Verification code' })
    const box = (n: number) => within(group).getByRole('textbox', { name: `Digit ${n}` })
    await expect(within(group).getAllByRole('textbox')).toHaveLength(6)
    await userEvent.click(box(1))
    await userEvent.keyboard('4')
    await expect(box(1)).toHaveValue('4')
    await expect(box(2)).toHaveFocus()
    await userEvent.keyboard('a')
    await expect(box(2)).toHaveValue('')
    await expect(box(2)).toHaveFocus()
    await userEvent.keyboard('{Backspace}')
    await expect(box(1)).toHaveFocus()
    await expect(onComplete).not.toHaveBeenCalled()
  },
}

// Filling the last box completes the code.
export const TypingCompletes: Story = {
  name: 'Typing completes',
  render: () => <Code length={4} />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Verification code' })
    await userEvent.click(within(group).getByRole('textbox', { name: 'Digit 1' }))
    await userEvent.keyboard('2580')
    await expect(onComplete).toHaveBeenCalledTimes(1)
    await expect(onComplete).toHaveBeenLastCalledWith('2580')
    await expect(within(group).getByRole('textbox', { name: 'Digit 4' })).toHaveFocus()
  },
}

// Pasting keeps the digits, fills every box, completes the code and focuses the last box.
export const Paste: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Verification code' })
    const boxes = within(group).getAllByRole('textbox')
    await userEvent.click(boxes[0])
    await userEvent.paste('12-34 56')
    await expect(boxes.map(input => (input as HTMLInputElement).value)).toEqual(['1', '2', '3', '4', '5', '6'])
    await expect(onComplete).toHaveBeenLastCalledWith('123456')
    await expect(boxes[5]).toHaveFocus()
  },
}

// Uncontrolled, it keeps its own code from defaultValue. With a name it
// submits the code through a hidden input: a space marks an empty box inside
// the code, and trailing empty boxes are left off.
export const Uncontrolled: Story = {
  render: () => <form aria-label="Sign in">
    <CodeInput length={4} defaultValue="12" name="otp" onValueChange={onValueChange} onComplete={onComplete} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByRole('form', { name: 'Sign in' }) as HTMLFormElement
    const group = within(form).getByRole('group', { name: 'Verification code' })
    const boxes = within(group).getAllByRole('textbox')
    const submitted = () => new FormData(form).get('otp')
    await expect(boxes.map(input => (input as HTMLInputElement).value)).toEqual(['1', '2', '', ''])
    await expect(form.querySelector('input[type="hidden"][name="otp"]')).not.toBeNull()
    await expect(submitted()).toBe('12')

    await userEvent.click(boxes[2])
    await userEvent.keyboard('3')
    await expect(onValueChange).toHaveBeenLastCalledWith('123')
    await expect(submitted()).toBe('123')

    // Clearing a box inside the code leaves a space in its place.
    await userEvent.click(boxes[1])
    await userEvent.keyboard('{Backspace}')
    await expect(boxes[1]).toHaveValue('')
    await expect(onValueChange).toHaveBeenLastCalledWith('1 3')
    await expect(submitted()).toBe('1 3')

    await userEvent.keyboard('7')
    await expect(submitted()).toBe('173')
    await userEvent.click(boxes[3])
    await userEvent.keyboard('9')
    await expect(onValueChange).toHaveBeenLastCalledWith('1739')
    await expect(onComplete).toHaveBeenLastCalledWith('1739')
    await expect(submitted()).toBe('1739')
  },
}

// invalid marks every box, disabled disables every box and keeps the code out
// of the form, and the labels come from the root's messages.
export const States: Story = {
  render: () => <Stack gap={14}>
    <form aria-label="Rejected">
      <CodeInput length={4} defaultValue="1234" name="rejected" invalid />
    </form>
    <form aria-label="Locked">
      <CodeInput length={4} defaultValue="1234" name="locked" disabled />
    </form>
    <Slant messages={{ verificationCode: 'Bestätigungscode', digit: index => `Ziffer ${index + 1}` }}>
      <CodeInput length={4} />
    </Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const rejected = canvas.getByRole('form', { name: 'Rejected' }) as HTMLFormElement
    for (const box of within(rejected).getAllByRole('textbox')) await expect(box).toHaveAttribute('aria-invalid', 'true')
    await expect(new FormData(rejected).get('rejected')).toBe('1234')

    const locked = canvas.getByRole('form', { name: 'Locked' }) as HTMLFormElement
    for (const box of within(locked).getAllByRole('textbox')) await expect(box).toBeDisabled()
    await expect(new FormData(locked).get('locked')).toBeNull()

    const translated = canvas.getByRole('group', { name: 'Bestätigungscode' })
    await expect(within(translated).getByRole('textbox', { name: 'Ziffer 1' })).toBeInTheDocument()
  },
}

// Inside a Field the group takes the field's label, description and error;
// the six boxes keep their own names and none of them takes the field's id.
export const InAField: Story = {
  name: 'In a field',
  render: () => <Field invalid>
    <Field.Label>Sign-in code</Field.Label>
    <CodeInput />
    <Field.Description>Sent to your phone.</Field.Description>
    <Field.Error>That code has expired.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Sign-in code' })
    const description = canvas.getByText('Sent to your phone.')
    const error = canvas.getByText('That code has expired.')
    await expect(group).toHaveAttribute('aria-describedby', `${description.id} ${error.closest('p')?.id}`)
    const boxes = within(group).getAllByRole('textbox')
    await expect(boxes).toHaveLength(6)
    await expect(boxes[0]).toHaveAccessibleName('Digit 1')
    for (const box of boxes) {
      await expect(box).toHaveAttribute('aria-invalid', 'true')
      await expect(box).not.toHaveAttribute('aria-describedby')
    }
    await expect(boxes.filter(box => box.id)).toHaveLength(0)
    await expect(canvasElement.querySelector('label')).not.toHaveAttribute('for')
  },
}

export const DocsDemo = docsDemo('code-input')
