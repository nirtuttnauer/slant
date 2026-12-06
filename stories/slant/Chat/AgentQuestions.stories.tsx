import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { AgentQuestions, Slant, Stack, type AgentAnswers, type AgentQuestion, type AgentQuestionsProps, type SlantProps } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const questions: AgentQuestion[] = [
  { id: 'scope', question: 'Which tests should I run?', options: [
    { value: 'changed', label: 'Only the changed files', recommended: true },
    { value: 'all', label: 'The whole suite', description: 'About four minutes' },
  ], other: true },
  { id: 'browsers', question: 'Which browsers?', multiple: true, required: false, options: [{ value: 'chromium', label: 'Chromium' }, { value: 'webkit', label: 'WebKit' }] },
]

const meta = {
  title: 'Slant/Chat/AgentQuestions',
  component: AgentQuestions,
  tags: ['slant'],
  ...slantStory,
  args: {
    title: 'Before I start', questions,
    onSubmit: fn(), onSkip: fn(), onValueChange: fn(), onSubmittedChange: fn(), style: { maxWidth: 480 },
  },
} satisfies Meta<typeof AgentQuestions>
export default meta
type Story = StoryObj<typeof meta>

// The form (named by its title), a question's choices (a group named by the
// question), and the root's live region.
const formOf = (canvasElement: HTMLElement, name: string = 'Before I start') => within(canvasElement).getByRole('form', { name })
const radiosOf = (form: HTMLElement, name: string) => within(form).getByRole('radiogroup', { name })
const boxesOf = (form: HTMLElement, name: string) => within(form).getByRole('group', { name })
const polite = (canvasElement: HTMLElement) => {
  const region = canvasElement.querySelector('[data-sl-announcer="polite"]')
  if (!region) throw new Error('No announcer')
  return region
}
// Long enough for the announcer's 50ms beat; used only to show nothing was said.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))
const errorOf = (form: HTMLElement) => Array.from(form.querySelectorAll('.sl-question-error'), error => error.textContent)
// A real click on a choice lands on its card, the <label>: the native input inside is hidden.
const pick = (input: HTMLElement) => realClick(input.closest('label') ?? input)

export const Playground: Story = {}

// One fieldset per question: its number and the question in the legend, its
// choices as cards in a radio group (one answer) or a group of checkboxes
// (several), named by the question. The recommended choice carries the
// badge in its name and starts chosen; Other is the last choice, with no
// field until it is chosen. Skip and Send answers close the form.
export const Anatomy: Story = {
  name: 'Parts',
  args: { heading: 'h4' },
  play: async ({ canvasElement }) => {
    const form = formOf(canvasElement)
    await expect(form).toHaveClass('sl-questions')
    await expect((form as HTMLFormElement).noValidate).toBe(true)
    await expect(form).not.toHaveAttribute('data-submitted')
    await expect(within(form).getByRole('heading', { level: 4, name: 'Before I start' })).toHaveClass('sl-questions-title')

    const sets = form.querySelectorAll('fieldset.sl-question')
    await expect(sets).toHaveLength(2)
    await expect(within(form).getByRole('group', { name: 'Question 1 of 2 Which tests should I run?' })).toBe(sets[0])
    await expect(within(form).getByRole('group', { name: 'Question 2 of 2 Which browsers?' })).toBe(sets[1])
    await expect(sets[0].querySelector('.sl-question-number')).toHaveTextContent('Question 1 of 2')

    const scope = radiosOf(form, 'Which tests should I run?')
    await expect(scope).toHaveClass('sl-radio-group', 'sl-question-choices')
    await expect(scope).toHaveAttribute('data-variant', 'card')
    await expect(scope).toHaveAttribute('aria-required', 'true')
    const radios = within(scope).getAllByRole('radio')
    await expect(radios.map(radio => radio.getAttribute('aria-labelledby') && document.getElementById(radio.getAttribute('aria-labelledby') ?? '')?.textContent))
      .toEqual(['Only the changed files Recommended', 'The whole suite', 'Other'])
    const recommended = within(scope).getByRole('radio', { name: 'Only the changed files Recommended' })
    await expect(recommended).toBeChecked()
    const badge = scope.querySelector('.sl-question-badge')
    await expect(badge).toHaveClass('sl-badge')
    await expect(badge).toHaveAttribute('data-tone', 'accent')
    await expect(badge).toHaveTextContent('Recommended')
    await expect(within(scope).getByRole('radio', { name: 'The whole suite' })).toHaveAccessibleDescription('About four minutes')
    await expect(within(scope).getByRole('radio', { name: 'Other' })).not.toBeChecked()
    await expect(within(form).queryByRole('textbox')).toBeNull()

    const browsers = boxesOf(form, 'Which browsers?')
    await expect(browsers).toHaveClass('sl-checkbox-group', 'sl-question-choices')
    await expect(within(browsers).getAllByRole('checkbox').map(box => (box as HTMLInputElement).checked)).toEqual([false, false])

    await expect(within(form).getByRole('button', { name: 'Skip' })).toHaveAttribute('data-variant', 'secondary')
    const send = within(form).getByRole('button', { name: 'Send answers' })
    await expect(send).toHaveAttribute('type', 'submit')
    await expect(send).toHaveAttribute('data-variant', 'primary')
    await expect(errorOf(form)).toEqual([])
  },
}

// With one question there is no number, and without a title the form is
// named `messages.questions`. Without onSkip there is no Skip button.
export const OneQuestion: Story = {
  name: 'One question, default title',
  args: { title: undefined, onSkip: undefined, questions: [questions[0]] },
  play: async ({ canvasElement }) => {
    const form = formOf(canvasElement, 'Questions')
    await expect(form.querySelector('.sl-question-number')).toBeNull()
    await expect(within(form).getByRole('group', { name: 'Which tests should I run?' })).toHaveClass('sl-question')
    await expect(within(form).getAllByRole('button').map(button => button.textContent)).toEqual(['Send answers'])
  },
}

// The keyboard end to end: the arrows choose among the radios, and reaching
// Other moves focus into its field; Space checks a box; Enter in the field
// sends. The form turns into a summary, which takes focus, and says so.
export const Keys: Story = {
  name: 'Answering with the keyboard',
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    const scope = radiosOf(form, 'Which tests should I run?')
    within(scope).getByRole('radio', { name: 'Only the changed files Recommended' }).focus()
    await press('{ArrowDown}')
    await expect(within(scope).getByRole('radio', { name: 'The whole suite' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: ['all'] }, browsers: { selected: [] } })

    await press('{ArrowDown}')
    await expect(within(scope).getByRole('radio', { name: 'Other' })).toBeChecked()
    const field = await waitFor(() => within(form).getByRole('textbox', { name: 'Other' }))
    await expect(field).toHaveClass('sl-input', 'sl-question-other')
    await expect(field).toHaveAttribute('placeholder', 'Type your answer')
    await waitFor(() => expect(field).toHaveFocus())
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: [], other: '' }, browsers: { selected: [] } })
    await press('Only the cart tests')
    await expect(field).toHaveValue('Only the cart tests')

    await press('{Tab}')
    const chromium = within(form).getByRole('checkbox', { name: 'Chromium' })
    await expect(chromium).toHaveFocus()
    await press(' ')
    await expect(chromium).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: [], other: 'Only the cart tests' }, browsers: { selected: ['chromium'] } })

    await press('{Shift>}{Tab}{/Shift}')
    await expect(field).toHaveFocus()
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).toHaveBeenCalledWith({ scope: { selected: [], other: 'Only the cart tests' }, browsers: { selected: ['chromium'] } })
    await expect(args.onSubmittedChange).toHaveBeenCalledWith(true)
    await expect(form).toHaveAttribute('data-submitted', '')
    const summary = form.querySelector<HTMLElement>('.sl-questions-summary')
    await expect(summary).toHaveAttribute('tabindex', '-1')
    await waitFor(() => expect(summary).toHaveFocus())
    await waitFor(() => expect(polite(canvasElement).textContent).toBe('Answers sent'))
  },
}

const unanswered: AgentQuestion[] = [
  { id: 'scope', question: 'Which tests should I run?', options: [{ value: 'changed', label: 'Only the changed files' }, { value: 'all', label: 'The whole suite' }], other: true },
  { id: 'browsers', question: 'Which browsers?', multiple: true, options: [{ value: 'chromium', label: 'Chromium' }, { value: 'webkit', label: 'WebKit' }] },
  { id: 'notes', question: 'Anything else?', options: [], other: true, required: false },
]

// Sending checks every question. A required one with nothing chosen gets
// "Choose an answer." under it, on the group (aria-invalid, and in its
// description); Other with no words gets its own error on the field. The
// count is announced and focus goes to the first invalid question's first
// control. An error clears as soon as its question is answered.
export const Validation: Story = {
  name: 'Sending checks the answers',
  args: { questions: unanswered },
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    const region = polite(canvasElement)
    const scope = radiosOf(form, 'Which tests should I run?')
    const browsers = boxesOf(form, 'Which browsers?')
    await expect(scope).not.toHaveAttribute('aria-invalid')
    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(errorOf(form)).toEqual(['Choose an answer.', 'Choose an answer.'])
    await expect(scope).toHaveAttribute('aria-invalid', 'true')
    await expect(scope).toHaveAccessibleDescription('Choose an answer.')
    await expect(browsers).toHaveAttribute('aria-invalid', 'true')
    await expect(browsers).toHaveAccessibleDescription('Choose an answer.')
    await expect(form.querySelectorAll('fieldset[data-invalid]')).toHaveLength(2)
    await waitFor(() => expect(within(scope).getByRole('radio', { name: 'Only the changed files' })).toHaveFocus())
    await waitFor(() => expect(region.textContent).toBe('2 questions need an answer'))

    await pick(within(scope).getByRole('radio', { name: 'The whole suite' }))
    await expect(scope).not.toHaveAttribute('aria-invalid')
    await expect(errorOf(form)).toEqual(['Choose an answer.'])
    await pick(within(browsers).getByRole('checkbox', { name: 'WebKit' }))
    await expect(browsers).not.toHaveAttribute('aria-invalid')
    await expect(errorOf(form)).toEqual([])

    await pick(within(scope).getByRole('radio', { name: 'Other' }))
    const field = await waitFor(() => within(form).getByRole('textbox', { name: 'Other' }))
    await waitFor(() => expect(field).toHaveFocus())
    region.textContent = ''
    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    await expect(errorOf(form)).toEqual(['Type your answer, or choose another option.'])
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription('Type your answer, or choose another option.')
    await expect(scope).not.toHaveAttribute('aria-invalid')
    await waitFor(() => expect(field).toHaveFocus())
    await waitFor(() => expect(region.textContent).toBe('1 question needs an answer'))

    await press('  Smoke tests ')
    await expect(field).not.toHaveAttribute('aria-invalid')
    await expect(errorOf(form)).toEqual([])
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).toHaveBeenCalledWith({ scope: { selected: [], other: 'Smoke tests' }, browsers: { selected: ['webkit'] }, notes: { selected: [] } })
  },
}

const otherNamed: AgentQuestion[] = [
  questions[0],
  { id: 'browsers', question: 'Which browsers?', multiple: true, options: [{ value: 'chromium', label: 'Chromium' }, { value: 'webkit', label: 'WebKit' }],
    other: { label: 'Another browser', placeholder: 'Name it' } },
]

// Other by pointer. In a single question it replaces the choice, and its
// words come back after choosing something else and then Other again. In a
// question with several answers it joins the boxes already checked. `other`
// as an object renames the choice and the field's placeholder.
export const Other: Story = {
  name: 'Other and its words',
  args: { questions: otherNamed },
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    const scope = radiosOf(form, 'Which tests should I run?')
    await pick(within(scope).getByRole('radio', { name: 'Other' }))
    const field = await waitFor(() => within(form).getByRole('textbox', { name: 'Other' }))
    await waitFor(() => expect(field).toHaveFocus())
    await press('Only the cart')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: [], other: 'Only the cart' }, browsers: { selected: [] } })
    await pick(within(scope).getByRole('radio', { name: 'The whole suite' }))
    await expect(within(form).queryByRole('textbox')).toBeNull()
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: ['all'] }, browsers: { selected: [] } })
    await pick(within(scope).getByRole('radio', { name: 'Other' }))
    await waitFor(() => expect(within(form).getByRole('textbox', { name: 'Other' })).toHaveValue('Only the cart'))

    const browsers = boxesOf(form, 'Which browsers?')
    await pick(within(browsers).getByRole('checkbox', { name: 'Chromium' }))
    await pick(within(browsers).getByRole('checkbox', { name: 'Another browser' }))
    const another = await waitFor(() => within(form).getByRole('textbox', { name: 'Another browser' }))
    await expect(another).toHaveAttribute('placeholder', 'Name it')
    await waitFor(() => expect(another).toHaveFocus())
    await press('Edge')
    await expect(within(browsers).getByRole('checkbox', { name: 'Chromium' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: [], other: 'Only the cart' }, browsers: { selected: ['chromium'], other: 'Edge' } })
    await pick(within(browsers).getByRole('checkbox', { name: 'Another browser' }))
    await expect(within(form).queryByRole('textbox', { name: 'Another browser' })).toBeNull()
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: [], other: 'Only the cart' }, browsers: { selected: ['chromium'] } })
  },
}

// A question with no options and `other` is answered only in words: its
// field stands alone, named by the question. Typing is the answer; a
// required one sent empty gets the error on the field, which takes focus.
export const WordsOnly: Story = {
  name: 'Answered only in words',
  args: { questions: [{ id: 'goal', question: 'What should the summary focus on?', description: 'A sentence is enough.', options: [], other: true }] },
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    const field = within(form).getByRole('textbox', { name: 'What should the summary focus on?' })
    await expect(field).toHaveAttribute('data-alone', '')
    await expect(field).toHaveAccessibleDescription('A sentence is enough.')
    await expect(field).toBeRequired()
    await expect(within(form).queryByRole('radio')).toBeNull()
    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    await expect(errorOf(form)).toEqual(['Choose an answer.'])
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription('A sentence is enough. Choose an answer.')
    await waitFor(() => expect(field).toHaveFocus())
    await press('The API changes')
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ goal: { selected: [], other: 'The API changes' } })
    await press('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledWith({ goal: { selected: [], other: 'The API changes' } })
  },
}

const reviewed: AgentQuestion[] = [
  ...questions,
  { id: 'notes', question: 'Anything else?', options: [], other: true, required: false },
]

// Sent, the form is a read-only summary: each question over its answer as
// text (several as a list, the reader's words as written), "No answer" for an
// empty optional one, and the status line with its mark.
export const Summary: Story = {
  name: 'The summary once sent',
  args: { questions: reviewed, defaultValue: { scope: { selected: ['all'] }, browsers: { selected: ['chromium', 'webkit'] } } },
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    await expect(args.onSubmit).toHaveBeenCalledWith({ scope: { selected: ['all'] }, browsers: { selected: ['chromium', 'webkit'] }, notes: { selected: [] } })
    await expect(within(form).queryAllByRole('button')).toHaveLength(0)
    await expect(within(form).queryAllByRole('radio')).toHaveLength(0)
    await expect(form.querySelector('fieldset')).toBeNull()
    const terms = Array.from(form.querySelectorAll('dt'), term => term.textContent)
    await expect(terms).toEqual(['Which tests should I run?', 'Which browsers?', 'Anything else?'])
    const replies = form.querySelectorAll<HTMLElement>('dd.sl-questions-reply')
    await expect(replies[0]).toHaveTextContent('The whole suite')
    await expect(within(replies[1]).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Chromium', 'WebKit'])
    await expect(replies[2]).toHaveTextContent('No answer')
    await expect(replies[2]).toHaveAttribute('data-empty', '')
    const status = form.querySelector<HTMLElement>('.sl-questions-status')
    await expect(status).toHaveTextContent('Answers sent')
    await expect(status?.querySelector('.sl-questions-mark')).toHaveAttribute('aria-hidden', 'true')
    await waitFor(() => expect(form.querySelector('.sl-questions-summary')).toHaveFocus())
    await waitFor(() => expect(polite(canvasElement).textContent).toBe('Answers sent'))
  },
}

// Skip calls onSkip and leaves the form as it is.
export const Skip: Story = {
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    await realClick(within(form).getByRole('button', { name: 'Skip' }))
    await expect(args.onSkip).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(form).not.toHaveAttribute('data-submitted')
  },
}

// A disabled choice is shown but passed over, and a recommended one that is
// disabled doesn't start chosen.
export const DisabledChoice: Story = {
  name: 'A disabled choice',
  args: { questions: [{ id: 'model', question: 'Which model?', options: [
    { value: 'fast', label: 'Fast' }, { value: 'deep', label: 'Deep', recommended: true, disabled: true }, { value: 'balanced', label: 'Balanced' },
  ] }] },
  play: async ({ canvasElement }) => {
    const group = radiosOf(formOf(canvasElement), 'Which model?')
    await expect(within(group).getAllByRole('radio').filter(radio => (radio as HTMLInputElement).checked)).toHaveLength(0)
    await expect(within(group).getByRole('radio', { name: 'Deep Recommended' })).toBeDisabled()
    await pick(within(group).getByRole('radio', { name: 'Fast' }))
    await press('{ArrowDown}')
    await expect(within(group).getByRole('radio', { name: 'Balanced' })).toBeChecked()
  },
}

// A parent that holds the answers and the sent state.
function Holding(props: AgentQuestionsProps) {
  const [answers, setAnswers] = useState<AgentAnswers>({})
  const [sent, setSent] = useState(false)
  return <AgentQuestions {...props} value={answers} onValueChange={next => { props.onValueChange?.(next); setAnswers(next) }}
    submitted={sent} onSubmittedChange={next => { props.onSubmittedChange?.(next); setSent(next) }} />
}

// Controlled: `value` decides what is chosen, so a parent that holds it still
// hears the change but the radio stays; `submitted` decides whether the form
// is a summary, so one held false calls onSubmit and stays a form. A parent
// that takes both works like the uncontrolled form, and one whose
// `submitted` comes in true shows the summary and says nothing.
export const Controlled: Story = {
  render: args => <Stack>
    <AgentQuestions {...args} title="Held answers" value={{ scope: { selected: ['changed'] } }} />
    <AgentQuestions {...args} title="Kept open" submitted={false} />
    <Holding {...args} title="Parent’s answers" />
    <AgentQuestions {...args} title="Already sent" submitted value={{ scope: { selected: ['all'] } }} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const region = polite(canvasElement)
    await settle()
    await expect(region).toBeEmptyDOMElement()
    const sent = formOf(canvasElement, 'Already sent')
    await expect(sent).toHaveAttribute('data-submitted', '')
    await expect(sent.querySelector('dd')).toHaveTextContent('The whole suite')

    const held = formOf(canvasElement, 'Held answers')
    await pick(within(radiosOf(held, 'Which tests should I run?')).getByRole('radio', { name: 'The whole suite' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith({ scope: { selected: ['all'] } })
    await expect(within(held).getByRole('radio', { name: 'Only the changed files Recommended' })).toBeChecked()

    const open = formOf(canvasElement, 'Kept open')
    await realClick(within(open).getByRole('button', { name: 'Send answers' }))
    await expect(args.onSubmit).toHaveBeenLastCalledWith({ scope: { selected: ['changed'] }, browsers: { selected: [] } })
    await expect(args.onSubmittedChange).toHaveBeenLastCalledWith(true)
    await expect(open).not.toHaveAttribute('data-submitted')
    await expect(within(open).getByRole('button', { name: 'Send answers' })).toBeInTheDocument()

    const parent = formOf(canvasElement, 'Parent’s answers')
    await expect(within(parent).getAllByRole('radio').filter(radio => (radio as HTMLInputElement).checked)).toHaveLength(0)
    await pick(within(parent).getByRole('radio', { name: 'The whole suite' }))
    await expect(within(parent).getByRole('radio', { name: 'The whole suite' })).toBeChecked()
    await realClick(within(parent).getByRole('button', { name: 'Send answers' }))
    await expect(args.onSubmit).toHaveBeenLastCalledWith({ scope: { selected: ['all'] }, browsers: { selected: [] } })
    await expect(parent).toHaveAttribute('data-submitted', '')
    await waitFor(() => expect(parent.querySelector('.sl-questions-summary')).toHaveFocus())
    await waitFor(() => expect(region.textContent).toBe('Answers sent'))
  },
}

// Uncontrolled, defaultSubmitted starts it as a summary, saying nothing.
export const DefaultSubmitted: Story = {
  name: 'Starts sent',
  args: { defaultSubmitted: true, defaultValue: { scope: { selected: [], other: 'Only the cart tests' } } },
  play: async ({ canvasElement, args }) => {
    const form = formOf(canvasElement)
    await expect(form).toHaveAttribute('data-submitted', '')
    const replies = form.querySelectorAll('dd')
    await expect(replies[0]).toHaveTextContent('Only the cart tests')
    await expect(replies[1]).toHaveTextContent('No answer')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await expect(form.querySelector('.sl-questions-summary')).not.toHaveFocus()
    await expect(args.onSubmittedChange).not.toHaveBeenCalled()
  },
}

const words: SlantProps['messages'] = {
  questions: 'Questions', questionNumber: (index, total) => `Question ${index} sur ${total}`, questionRecommended: 'Conseillé', questionOther: 'Autre',
  questionOtherPlaceholder: 'Votre réponse', questionRequired: 'Choisissez une réponse.', questionOtherRequired: 'Écrivez votre réponse.',
  questionsIncomplete: count => `${count} question(s) sans réponse`, submitAnswers: 'Envoyer', skipQuestions: 'Passer', answersSent: 'Réponses envoyées',
  questionNoAnswer: 'Sans réponse',
}

// Every string comes from the root's messages; `other` as an object still wins for its question.
export const Messages: Story = {
  render: args => <Slant messages={words}><AgentQuestions {...args} title="Avant de commencer" questions={[
    { ...questions[0], other: true }, { ...questions[1], other: { label: 'Un autre' } },
  ]} /></Slant>,
  play: async ({ canvasElement }) => {
    const form = formOf(canvasElement, 'Avant de commencer')
    await expect(within(form).getByRole('group', { name: 'Question 1 sur 2 Which tests should I run?' })).toBeInTheDocument()
    await expect(within(form).getByRole('radio', { name: 'Only the changed files Conseillé' })).toBeChecked()
    await expect(within(form).getByRole('radio', { name: 'Autre' })).toBeInTheDocument()
    await expect(within(form).getByRole('checkbox', { name: 'Un autre' })).toBeInTheDocument()
    await expect(within(form).getAllByRole('button').map(button => button.textContent)).toEqual(['Passer', 'Envoyer'])
    await pick(within(form).getByRole('radio', { name: 'Autre' }))
    await expect(await waitFor(() => within(form).getByRole('textbox', { name: 'Autre' }))).toHaveAttribute('placeholder', 'Votre réponse')
    await realClick(within(form).getByRole('button', { name: 'Envoyer' }))
    await expect(errorOf(form)).toEqual(['Écrivez votre réponse.'])
  },
}

// Under RTL the choices' marks sit at the right of their labels, the summary's
// hairline runs down the right, and Send answers sits at the left end.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><AgentQuestions {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const form = formOf(canvasElement)
    await expect(getComputedStyle(form).direction).toBe('rtl')
    const card = form.querySelector('.sl-radio')
    const mark = card?.querySelector('.sl-radio-mark')?.getBoundingClientRect()
    const label = card?.querySelector('.sl-radio-label')?.getBoundingClientRect()
    if (!mark || !label) throw new Error('Missing a part')
    await expect(mark.left).toBeGreaterThanOrEqual(label.right - 1)
    const skip = within(form).getByRole('button', { name: 'Skip' }).getBoundingClientRect()
    const send = within(form).getByRole('button', { name: 'Send answers' }).getBoundingClientRect()
    await expect(send.right).toBeLessThanOrEqual(skip.left + 1)
    await expect(send.left).toBeLessThan(form.getBoundingClientRect().left + form.getBoundingClientRect().width / 2)

    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    const answer = await waitFor(() => {
      const found = form.querySelector<HTMLElement>('.sl-questions-answer')
      if (!found) throw new Error('No summary yet')
      return found
    })
    const style = getComputedStyle(answer)
    await expect(style.borderRightWidth).toBe('2px')
    await expect(style.borderLeftWidth).toBe('0px')
  },
}

// The ref reaches the root <form>, and className, style and other attributes land on it.
const formRef = createRef<HTMLFormElement>()
export const Ref: Story = {
  render: args => <AgentQuestions {...args} ref={formRef} id="questions" className="agent-ask" data-testid="questions" style={{ maxWidth: 420 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('questions')
    await expect(formRef.current).toBe(root)
    await expect(root.tagName).toBe('FORM')
    await expect(root).toHaveClass('sl-questions', 'agent-ask')
    await expect(root).toHaveAttribute('id', 'questions')
    await expect(root.style.maxWidth).toBe('420px')
  },
}

export const DocsDemo = docsDemo('agent-questions')
