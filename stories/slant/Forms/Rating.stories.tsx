import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, Rating, Slant, type RatingProps } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function Controlled(props: RatingProps) {
  const [value, setValue] = useState(props.value)
  return <Rating {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

// The marks' fill, as a string of 1s and 0s.
const fills = (root: HTMLElement) => Array.from(root.querySelectorAll('.sl-rating-mark'), mark => mark.hasAttribute('data-filled') ? '1' : '0').join('')

const meta = {
  title: 'Slant/Forms/Rating',
  component: Rating,
  tags: ['slant'],
  ...slantStory,
  args: { value: 3, onValueChange: fn(), label: 'Quality' },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof Rating>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Sizes: Story = {
  render: args => <>
    <Controlled {...args} size="sm" label="Small" />
    <Controlled {...args} label="Medium" />
    <Controlled {...args} size="lg" label="Large" />
  </>,
}

// A radiogroup of `max` radios named "n of max"; only the chosen one is
// checked and in the tab order, and the marks up to it are filled.
export const Marks: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    const radios = within(group).getAllByRole('radio')
    await expect(radios.map(radio => radio.getAttribute('aria-label'))).toEqual(['1 of 5', '2 of 5', '3 of 5', '4 of 5', '5 of 5'])
    await expect(radios.filter(radio => radio.getAttribute('aria-checked') === 'true')).toEqual([radios[2]])
    await expect(radios.filter(radio => radio.tabIndex === 0)).toEqual([radios[2]])
    await expect(fills(group)).toBe('11100')
  },
}

// The arrows set the rating as they move, as a radio group's do; Home and End
// jump to the ends.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    radio('3 of 5').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('4 of 5')).toHaveFocus()
    await expect(radio('4 of 5')).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await expect(fills(group)).toBe('11110')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('2 of 5')).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await userEvent.keyboard('{End}')
    await expect(radio('5 of 5')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(5)
    await userEvent.keyboard('{Home}')
    await expect(radio('1 of 5')).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await expect(fills(group)).toBe('10000')
  },
}

// Under RTL, Left and Right swap: Left raises the rating.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Controlled {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    within(group).getByRole('radio', { name: '3 of 5' }).focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(within(group).getByRole('radio', { name: '4 of 5' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(group).getByRole('radio', { name: '2 of 5' })).toBeChecked()
  },
}

// A click sets the rating; a click on the current mark clears it to 0, and
// the tab stop falls back to the first mark.
export const ClickToClear: Story = {
  name: 'Click to clear',
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await userEvent.click(radio('4 of 5'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await expect(radio('4 of 5')).toBeChecked()
    await userEvent.click(radio('4 of 5'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await expect(within(group).getAllByRole('radio').filter(item => item.getAttribute('aria-checked') === 'true')).toEqual([])
    await expect(within(group).getAllByRole('radio').filter(item => item.tabIndex === 0)).toEqual([radio('1 of 5')])
    await userEvent.unhover(group)
    await expect(fills(group)).toBe('00000')
  },
}

// Hovering previews the rating a click would set; leaving shows the value again.
export const HoverPreview: Story = {
  name: 'Hover preview',
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    await userEvent.hover(within(group).getByRole('radio', { name: '5 of 5' }))
    await expect(fills(group)).toBe('11111')
    await userEvent.hover(within(group).getByRole('radio', { name: '1 of 5' }))
    await expect(fills(group)).toBe('10000')
    await userEvent.unhover(group)
    await expect(fills(group)).toBe('11100')
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Read-only: one picture named "Rated 3 of 5", with the marks and no buttons.
export const ReadOnly: Story = {
  name: 'Read-only',
  args: { readOnly: true },
  play: async ({ canvasElement }) => {
    const picture = within(canvasElement).getByRole('img', { name: 'Rated 3 of 5' })
    await expect(picture).toHaveClass('sl-rating')
    await expect(picture).toHaveAttribute('data-readonly')
    await expect(within(canvasElement).queryAllByRole('button')).toEqual([])
    await expect(within(canvasElement).queryAllByRole('radio')).toEqual([])
    await expect(fills(picture)).toBe('11100')
  },
}

// Disabled: every mark is disabled and out of the tab order, and nothing is submitted.
export const Disabled: Story = {
  args: { disabled: true },
  render: args => <form><Controlled {...args} name="quality" /></form>,
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    await expect(group).toHaveAttribute('aria-disabled', 'true')
    for (const radio of within(group).getAllByRole('radio')) {
      await expect(radio).toBeDisabled()
      await expect(radio.tabIndex).toBe(-1)
    }
    await userEvent.click(within(group).getByRole('radio', { name: '5 of 5' }))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('quality')).toBeNull()
  },
}

// With a `name`, a hidden input carries the number (a read-only rating's too).
export const FormValue: Story = {
  name: 'Form value',
  render: args => <form>
    <Controlled {...args} name="quality" />
    <Rating value={4} readOnly name="shown" />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(new FormData(form).get('quality')).toBe('3')
    await userEvent.click(within(canvasElement).getByRole('radio', { name: '5 of 5' }))
    await expect(new FormData(form).get('quality')).toBe('5')
    await userEvent.click(within(canvasElement).getByRole('radio', { name: '5 of 5' }))
    await expect(new FormData(form).get('quality')).toBe('0')
    await expect(new FormData(form).get('shown')).toBe('4')
  },
}

// Uncontrolled, from `defaultValue` (0 without one); `max` sets the count. The
// ref and attributes reach the radiogroup.
const ratingRef = createRef<HTMLDivElement>()
export const Uncontrolled: Story = {
  render: args => <>
    <Rating ref={ratingRef} defaultValue={2} onValueChange={args.onValueChange} label="Quality" className="score" data-testid="score" />
    <Rating max={10} label="Effort" />
  </>,
  play: async ({ canvasElement, args }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Quality' })
    await expect(ratingRef.current).toBe(group)
    await expect(group).toHaveClass('sl-rating', 'score')
    await expect(group).toHaveAttribute('data-testid', 'score')
    await expect(within(group).getByRole('radio', { name: '2 of 5' })).toBeChecked()
    await userEvent.click(within(group).getByRole('radio', { name: '3 of 5' }))
    await expect(within(group).getByRole('radio', { name: '3 of 5' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    const effort = within(canvasElement).getByRole('radiogroup', { name: 'Effort' })
    await expect(within(effort).getAllByRole('radio')).toHaveLength(10)
    await expect(within(effort).getByRole('radio', { name: '1 of 10' }).tabIndex).toBe(0)
    await expect(fills(effort)).toBe('0000000000')
  },
}

// Inside a Field: the label names the radiogroup through aria-labelledby, the
// description and error describe it, required and invalid reach it as ARIA,
// and the radios don't take the field's id.
export const InField: Story = {
  name: 'In a field',
  render: () => <Field required invalid>
    <Field.Label>Handoff quality</Field.Label>
    <Rating />
    <Field.Description>How clear was the handoff?</Field.Description>
    <Field.Error>Pick a score.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Handoff quality' })
    const description = within(canvasElement).getByText('How clear was the handoff?')
    const error = within(canvasElement).getByText('Pick a score.')
    await expect(group).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(group).toHaveAttribute('aria-required', 'true')
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(within(canvasElement).getByText('Handoff quality').closest('label')).not.toHaveAttribute('for')
    for (const radio of within(group).getAllByRole('radio')) await expect(radio).not.toHaveAttribute('id')
  },
}

export const DocsDemo = docsDemo('rating')
