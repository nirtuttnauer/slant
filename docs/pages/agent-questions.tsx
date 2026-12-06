import { useState } from 'react'
import { AgentQuestions, Button, Row, Stack, Text, type AgentAnswers, type AgentQuestion } from '@tutn/slant'
import type { DocPage } from '../types'

const questions: AgentQuestion[] = [
  { id: 'scope', question: 'Which tests should I run?', options: [
    { value: 'changed', label: 'Only the changed files', recommended: true },
    { value: 'all', label: 'The whole suite', description: 'About four minutes' },
  ], other: true },
  { id: 'browsers', question: 'Which browsers?', description: 'Leave them all off to skip the browser tests.', multiple: true, required: false, options: [
    { value: 'chromium', label: 'Chromium' },
    { value: 'webkit', label: 'WebKit' },
    { value: 'firefox', label: 'Firefox' },
  ] },
  { id: 'notes', question: 'Anything I should know?', options: [], other: { placeholder: 'A flaky test, a branch to avoid' }, required: false },
]

// Three questions: one choice with a recommended answer and Other, several
// choices that may stay empty, and one answered only in words. Sending
// checks them (choose Other and leave it empty to see an error), then turns
// the form into a summary; the line under it shows what onSubmit received.
function Demo() {
  const [sent, setSent] = useState<AgentAnswers | 'skipped' | null>(null)
  const [round, setRound] = useState(0)
  const again = () => {
    setSent(null)
    setRound(count => count + 1)
  }
  return <Stack gap={10}>
    <AgentQuestions key={round} title="Before I start" questions={questions} onSubmit={setSent} onSkip={() => setSent('skipped')} />
    <Row>
      <Button size="sm" variant="ghost" disabled={sent === null} onClick={again}>Ask again</Button>
      <Text variant="mono" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{sent === null ? 'Waiting for answers' : sent === 'skipped' ? 'onSkip()' : `onSubmit(${JSON.stringify(sent)})`}</Text>
    </Row>
  </Stack>
}

// AgentQuestions: questions an agent asks before it goes on.
const page: DocPage = {
  Demo,
  usage: `import { AgentQuestions } from '@tutn/slant'

// Uncontrolled: each question starts on its recommended choice.
<AgentQuestions title="Before I start" onSubmit={send} onSkip={skip} questions={[
  { id: 'scope', question: 'Which tests should I run?', options: [
    { value: 'changed', label: 'Only the changed files', recommended: true },
    { value: 'all', label: 'The whole suite', description: 'About four minutes' },
  ], other: true },
  { id: 'browsers', question: 'Which browsers?', multiple: true, required: false, options: [
    { value: 'chromium', label: 'Chromium' }, { value: 'webkit', label: 'WebKit' },
  ] },
]} />
// send({ scope: { selected: ['changed'] }, browsers: { selected: [] } })
// Other: send({ scope: { selected: [], other: 'Only the cart tests' }, … })

// Controlled answers and sent state, answered only in words.
const [answers, setAnswers] = useState<AgentAnswers>({})
const [sent, setSent] = useState(false)
<AgentQuestions value={answers} onValueChange={setAnswers} submitted={sent} onSubmittedChange={setSent}
  onSubmit={send} heading="h4"
  questions={[{ id: 'goal', question: 'What should the summary focus on?', options: [], other: true }]} />`,
  components: ['AgentQuestions'],
  props: [
    { name: 'AgentQuestion', type: '{ id: string; question: ReactNode; description?: ReactNode; options: AgentQuestionOption[]; multiple?: boolean; other?: boolean | { label?: string; placeholder?: string }; required?: boolean }', description: 'One question. required defaults to true; options may be empty with other, for an answer only in words.' },
    { name: 'AgentQuestionOption', type: '{ value: string; label: ReactNode; description?: ReactNode; recommended?: boolean; disabled?: boolean }', description: 'One choice. A recommended one carries the Recommended badge and, uncontrolled, starts chosen.' },
    { name: 'AgentAnswers', type: 'Record<string, { selected: string[]; other?: string }>', description: 'The answers, keyed by question id. other is present only while Other is chosen; in a single question it replaces the choice.' },
    { name: '…rest', type: 'FormHTMLAttributes<HTMLFormElement>', description: 'className, style, the ref and other attributes go on the root <form>, which carries data-submitted once sent.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves from question to question, into an Other field, and to Skip and Send answers' },
    { keys: '↑ ↓ ← →', does: 'choose among one question’s radios; choosing Other moves focus into its field' },
    { keys: 'Space', does: 'checks or unchecks a box in a question with several answers' },
    { keys: 'Enter', does: 'in an Other field, sends the answers, as in any form' },
  ],
  a11y: [
    'The root is a form named by the title. Each question is a fieldset whose legend holds its number (`messages.questionNumber`, “Question 1 of 3”, shown with two or more questions) and the question; the choices inside are a radio group or a group of checkboxes named by the question and described by its description.',
    'A recommended choice’s badge (`messages.questionRecommended`) is part of its label, so it is read with the choice: “Only the changed files Recommended”.',
    'Other is the last choice, named `messages.questionOther` or `other.label`. Its field is labelled by that choice, with `messages.questionOtherPlaceholder` or `other.placeholder` as a placeholder; a question with no options has the field alone, labelled by the question.',
    'Sending with something missing shows the error under its question, in the group’s `aria-describedby`: `messages.questionRequired` on the group (with `aria-invalid`), or `messages.questionOtherRequired` on the Other field. `messages.questionsIncomplete(count)` is announced, and focus goes to the first invalid question’s first control (its Other field, for an empty Other).',
    'Sent, the form is a summary: each question over its answer, `messages.questionNoAnswer` for an empty optional one, and `messages.answersSent` as a status line, which is announced. Focus moves to the summary. A form that mounts sent says nothing.',
  ],
  notes: <>
    <h3>Answers</h3>
    <p>Each answer is <code>{'{ selected, other? }'}</code>: the chosen values, and the reader’s own words while Other is chosen. Uncontrolled, every question starts on its recommended choices (the first, for a single choice), unless <code>defaultValue</code> says otherwise. Pass <code>value</code> and <code>onValueChange</code> to hold them yourself. In a single question Other replaces the other choices, and typing in its field chooses it; choosing another option and coming back to Other brings the words back.</p>
    <h3>Sending</h3>
    <p>Send answers checks every question. A required one (the default) needs a choice, and Other needs words. Errors show from the first attempt and clear as soon as their question is answered. With nothing missing, <code>onSubmit</code> receives every question’s answer, the words trimmed, and the form turns into a read-only summary. Control that with <code>submitted</code> and <code>onSubmittedChange</code> to keep the form open until your request succeeds. <code>onSkip</code> adds a Skip button and leaves what follows to you.</p>
    <h3>In a conversation</h3>
    <p>Put it inside the assistant’s <a href="/lab/slant/docs/message">Message</a>. The choices are <a href="/lab/slant/docs/radio-group">RadioGroup</a> and <a href="/lab/slant/docs/checkbox">CheckboxGroup</a> cards, so they look and behave as everywhere else in Slant, and mirror under <code>dir="rtl"</code>.</p>
  </>,
  related: ['agent-approval', 'radio-group', 'checkbox', 'message', 'thread', 'agent-plan'],
}

export default page
