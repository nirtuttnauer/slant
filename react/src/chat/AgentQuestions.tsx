import { forwardRef, useId, useRef, useState, type FormEvent, type FormHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon } from '../icons'
import { safeId, useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
// Straight from their files, not the group indexes, so no two groups' index
// modules import each other.
import { Checkbox, CheckboxGroup } from '../forms/Checkbox'
import { RadioGroup } from '../forms/RadioGroup'
import { Badge } from '../primitives/Badge'
import { Button } from '../primitives/Button'
import { Input } from '../primitives/Input'

export type AgentQuestionOption = {
  /** The value reported in the answer; unique within its question. */
  value: string
  /** What the choice says. */
  label: ReactNode
  /** A second, muted line under the label. */
  description?: ReactNode
  /** Marks the choice the agent suggests, with a "Recommended" badge. Uncontrolled, a recommended choice starts chosen. */
  recommended?: boolean
  /** Shown but not choosable. */
  disabled?: boolean
}

export type AgentQuestion = {
  /** A stable key; the answers are keyed by it. */
  id: string
  /** The question: "Which tests should I run?" It is the question group's name. */
  question: ReactNode
  /** A muted line under the question. */
  description?: ReactNode
  /** The choices. Leave it empty with `other` for a question answered only in your own words. */
  options: readonly AgentQuestionOption[]
  /** Lets the reader pick several choices (checkboxes) instead of one (radios). */
  multiple?: boolean
  /** Adds an "Other" choice with a text field for an answer of the reader's own. Pass `{ label, placeholder }` to name them. */
  other?: boolean | { label?: string; placeholder?: string }
  /**
   * The question must be answered before the answers can be sent.
   * @default true
   */
  required?: boolean
}

/** One question's answer: the chosen values, and the reader's own words when they chose Other. */
export type AgentAnswer = { selected: string[]; other?: string }

/** Every question's answer, keyed by the question's id. */
export type AgentAnswers = Record<string, AgentAnswer>

export type AgentQuestionsProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'title' | 'onSubmit' | 'defaultValue' | 'onChange'> & {
  /** The questions, in order. */
  questions: readonly AgentQuestion[]
  /**
   * The heading over the questions.
   * @default messages.questions ("Questions")
   */
  title?: ReactNode
  /** The answers so far, for a controlled form. */
  value?: AgentAnswers
  /**
   * The answers it starts with when uncontrolled.
   * @default each question's recommended choices
   */
  defaultValue?: AgentAnswers
  /** Called with every answer each time one changes. */
  onValueChange?: (answers: AgentAnswers) => void
  /** Called with the answers when they are sent and every required question is answered. */
  onSubmit?: (answers: AgentAnswers) => void
  /** Adds a Skip button, which calls this. */
  onSkip?: () => void
  /** Whether the answers have been sent: the form becomes a read-only summary. Pass it with onSubmittedChange to control it. */
  submitted?: boolean
  /** Whether it starts sent, when uncontrolled. */
  defaultSubmitted?: boolean
  /** Called with true when the answers are sent. */
  onSubmittedChange?: (submitted: boolean) => void
  /** The element wrapping the title, so the questions sit in the page's outline. */
  heading?: 'h3' | 'h4' | 'div'
}

type Problem = 'required' | 'other'

const none: AgentAnswer = { selected: [] }
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false
const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined
// An answer without an `other` key unless the reader chose Other.
const answer = (selected: string[], other?: string): AgentAnswer => other === undefined ? { selected } : { selected, other }
const answerOf = (answers: AgentAnswers, question: AgentQuestion) => answers[question.id] ?? none
// The Other choice's names, or null for a question without one.
const otherOf = (question: AgentQuestion) => question.other ? (typeof question.other === 'object' ? question.other : {}) : null
// The words typed for Other, read only when the question offers it.
const wordsOf = (question: AgentQuestion, given: AgentAnswer) => question.other ? given.other : undefined

// Each question's recommended choices: the first for a single choice, all of them for several.
function recommended(questions: readonly AgentQuestion[]): AgentAnswers {
  return Object.fromEntries(questions.map(question => {
    const picks = question.options.filter(option => option.recommended && !option.disabled).map(option => option.value)
    return [question.id, answer(question.multiple ? picks : picks.slice(0, 1))]
  }))
}

// What stops a question's answer from being sent: Other chosen with no words,
// or a required question with nothing chosen (or, answered only in words, nothing typed).
function problemOf(question: AgentQuestion, given: AgentAnswer): Problem | undefined {
  const required = question.required ?? true
  const words = wordsOf(question, given)
  if (question.options.length === 0) return required && question.other && !words?.trim() ? 'required' : undefined
  if (words !== undefined && !words.trim()) return 'other'
  if (required && given.selected.length === 0 && words === undefined) return 'required'
  return undefined
}

// The answers as sent: one per question, the words trimmed, a single
// question's choice dropped when Other replaced it.
function sendable(questions: readonly AgentQuestion[], answers: AgentAnswers): AgentAnswers {
  return Object.fromEntries(questions.map(question => {
    const given = answerOf(answers, question)
    const words = wordsOf(question, given)?.trim()
    if (question.options.length === 0) return [question.id, answer([], words || undefined)]
    const selected = question.multiple ? [...given.selected] : words === undefined ? given.selected.slice(0, 1) : []
    return [question.id, answer(selected, words)]
  }))
}

// Questions an agent asks before it goes on, as a form: one fieldset per
// question, numbered, with its choices as radio cards (one answer) or
// checkbox cards (several), a Recommended badge on the suggested ones, and an
// optional Other choice that reveals a field for the reader's own words.
// Sending checks every question, shows what is missing under it and focuses
// the first; with nothing missing it calls onSubmit and turns into a
// read-only summary. The ref, className, style and other attributes go on
// the root <form>.
export const AgentQuestions = forwardRef<HTMLFormElement, AgentQuestionsProps>(function AgentQuestions({
  questions, title, value, defaultValue, onValueChange, onSubmit, onSkip, submitted: submittedProp, defaultSubmitted = false, onSubmittedChange,
  heading: Heading = 'div', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const base = safeId('sl-questions', useId())
  const titleId = `${base}-title`
  const root = useRef<HTMLFormElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const summary = useRef<HTMLDivElement>(null)
  const [answers, setAnswers] = useControllableState<AgentAnswers>({
    value, defaultValue: () => defaultValue ?? recommended(questions), onChange: onValueChange,
  })
  const [submitted, setSubmitted] = useControllableState<boolean>({ value: submittedProp, defaultValue: defaultSubmitted, onChange: onSubmittedChange })
  // Send attempts so far: errors show from the first, and stay in step with
  // the answers after it, so a fixed question loses its error at once.
  const [attempts, setAttempts] = useState(0)
  // The words last typed for each question's Other, kept while another choice
  // replaces it so choosing Other again brings them back.
  const drafts = useRef<Record<string, string>>({})
  // Each question's fieldset and Other field, by question id.
  const sets = useRef(new Map<string, HTMLFieldSetElement>())
  const fields = useRef(new Map<string, HTMLInputElement>())
  // The question whose Other field takes focus once it renders.
  const reveal = useRef<string | null>(null)
  // The control a failed send focuses, once its error is in the DOM.
  const invalidTarget = useRef<HTMLElement | null>(null)

  const update = (question: AgentQuestion, next: AgentAnswer) => setAnswers(previous => ({ ...previous, [question.id]: next }))
  const keepDraft = (question: AgentQuestion, given: AgentAnswer) => {
    if (given.other !== undefined) drafts.current[question.id] = given.other
  }
  const restored = (question: AgentQuestion, given: AgentAnswer) => given.other ?? drafts.current[question.id] ?? ''

  const pickOne = (question: AgentQuestion, given: AgentAnswer, picked: string, otherValue: string) => {
    if (picked === otherValue) {
      reveal.current = question.id
      update(question, answer([], restored(question, given)))
      return
    }
    keepDraft(question, given)
    if (reveal.current === question.id) reveal.current = null
    update(question, answer([picked]))
  }
  const pickMany = (question: AgentQuestion, given: AgentAnswer, picked: string[], otherValue: string) => {
    const wantsOther = picked.includes(otherValue)
    const hadOther = wordsOf(question, given) !== undefined
    if (wantsOther && !hadOther) reveal.current = question.id
    if (!wantsOther) {
      keepDraft(question, given)
      if (reveal.current === question.id) reveal.current = null
    }
    update(question, answer(picked.filter(item => item !== otherValue), wantsOther ? restored(question, given) : undefined))
  }
  // Typing is choosing Other: in a single question it replaces the choice.
  const typeWords = (question: AgentQuestion, given: AgentAnswer, words: string) => {
    drafts.current[question.id] = words
    update(question, answer(question.multiple ? given.selected : [], words))
  }

  // A newly chosen Other moves focus into its field.
  useIsomorphicLayoutEffect(() => {
    const id = reveal.current
    if (id === null) return
    const field = fields.current.get(id)
    if (!field) return
    reveal.current = null
    field.focus()
  })

  // After a failed send renders its errors, focus the first invalid question's control.
  useIsomorphicLayoutEffect(() => {
    const target = invalidTarget.current
    invalidTarget.current = null
    if (target?.isConnected) target.focus()
  }, [attempts])

  // Sent after the first render: say so, and move focus that was in the form
  // (or dropped with the Send button) to the summary. A form that mounts sent
  // says nothing.
  const wasSubmitted = useRef(submitted)
  useIsomorphicLayoutEffect(() => {
    if (wasSubmitted.current === submitted) return
    wasSubmitted.current = submitted
    if (!submitted) return
    const active = document.activeElement
    if (active === null || active === document.body || root.current?.contains(active)) summary.current?.focus()
    announce(messages.answersSent)
  }, [submitted, announce, messages])

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitted) return
    const invalid = questions.filter(question => problemOf(question, answerOf(answers, question)))
    if (invalid.length > 0) {
      const [first] = invalid
      const set = sets.current.get(first.id)
      const words = problemOf(first, answerOf(answers, first)) === 'other' || first.options.length === 0
      invalidTarget.current = (words ? fields.current.get(first.id) : set?.querySelector<HTMLInputElement>('input:not([disabled])')) ?? null
      setAttempts(count => count + 1)
      announce(messages.questionsIncomplete(invalid.length))
      return
    }
    onSubmit?.(sendable(questions, answers))
    setSubmitted(true)
  }

  const register = <T extends HTMLElement>(map: Map<string, T>, id: string) => (node: T | null) => {
    if (node) map.set(id, node)
    else map.delete(id)
  }
  const labelOf = (option: AgentQuestionOption) => option.recommended
    ? <>{option.label}{' '}<Badge tone="accent" className="sl-question-badge">{messages.questionRecommended}</Badge></>
    : option.label

  const renderQuestion = (question: AgentQuestion, index: number) => {
    const id = safeId(base, 'question', index)
    const textId = `${id}-text`
    const descriptionId = `${id}-description`
    const errorId = `${id}-error`
    const otherLabelId = `${id}-other`
    const otherValue = `${id}-other-choice`
    const given = answerOf(answers, question)
    const other = otherOf(question)
    const words = wordsOf(question, given)
    const wordsOnly = question.options.length === 0
    const required = question.required ?? true
    const problem = attempts > 0 ? problemOf(question, given) : undefined
    const hasDescription = present(question.description)
    const describedBy = join(hasDescription && descriptionId, problem && errorId)
    const otherLabel = <span id={otherLabelId}>{other?.label ?? messages.questionOther}</span>

    const choices = wordsOnly ? null : question.multiple
      ? <CheckboxGroup className="sl-question-choices" variant="card" aria-labelledby={textId} aria-describedby={describedBy}
        aria-invalid={problem === 'required' || undefined} invalid={problem === 'required'} required={required}
        value={words === undefined ? given.selected : [...given.selected, otherValue]}
        onValueChange={picked => pickMany(question, given, picked, otherValue)}>
        {question.options.map(option => <Checkbox key={option.value} value={option.value} description={option.description} disabled={option.disabled}>
          {labelOf(option)}
        </Checkbox>)}
        {other && <Checkbox value={otherValue}>{otherLabel}</Checkbox>}
      </CheckboxGroup>
      : <RadioGroup className="sl-question-choices" variant="card" aria-labelledby={textId} aria-describedby={describedBy}
        invalid={problem === 'required'} required={required}
        value={words === undefined ? given.selected[0] ?? '' : otherValue}
        onValueChange={picked => pickOne(question, given, picked, otherValue)}>
        {question.options.map(option => <RadioGroup.Item key={option.value} value={option.value} description={option.description} disabled={option.disabled}>
          {labelOf(option)}
        </RadioGroup.Item>)}
        {other && <RadioGroup.Item value={otherValue}>{otherLabel}</RadioGroup.Item>}
      </RadioGroup>

    const field = other && (wordsOnly || words !== undefined) && <Input ref={register(fields.current, question.id)} size="sm"
      className="sl-question-other" data-alone={wordsOnly ? '' : undefined}
      aria-labelledby={wordsOnly ? textId : otherLabelId} aria-describedby={wordsOnly ? describedBy : problem === 'other' ? errorId : undefined}
      placeholder={other.placeholder ?? messages.questionOtherPlaceholder} required={wordsOnly && required ? true : undefined}
      invalid={wordsOnly ? problem !== undefined : problem === 'other'}
      value={words ?? ''} onChange={event => typeWords(question, given, event.currentTarget.value)} />

    return <fieldset key={question.id} ref={register(sets.current, question.id)} className="sl-question" data-invalid={problem ? '' : undefined}>
      <legend className="sl-question-legend">
        {questions.length > 1 && <><span className="sl-question-number">{messages.questionNumber(index + 1, questions.length)}</span>{' '}</>}
        <span id={textId} className="sl-question-text">{question.question}</span>
      </legend>
      {hasDescription && <p id={descriptionId} className="sl-question-description">{question.description}</p>}
      {choices}
      {field}
      {problem && <p id={errorId} className="sl-question-error">
        <span className="sl-question-error-mark" aria-hidden="true" />
        {problem === 'other' ? messages.questionOtherRequired : messages.questionRequired}
      </p>}
    </fieldset>
  }

  // A question's answer as the summary reads it: each choice's label, then the reader's words.
  const repliesOf = (question: AgentQuestion) => {
    const given = answerOf(answers, question)
    const words = wordsOf(question, given)?.trim()
    const chosen = question.multiple ? given.selected : words === undefined ? given.selected.slice(0, 1) : []
    const replies = chosen.map(item => ({ key: `choice-${item}`, node: question.options.find(option => option.value === item)?.label ?? item }))
    if (words) replies.push({ key: 'other', node: words })
    return replies
  }

  return <form noValidate aria-labelledby={titleId} {...rest} ref={rootRef} className={cx('sl-questions', className)}
    data-submitted={submitted ? '' : undefined} onSubmit={send}>
    <Heading id={titleId} className="sl-questions-title">{title ?? messages.questions}</Heading>
    {submitted
      ? <div ref={summary} className="sl-questions-summary" tabIndex={-1}>
        <dl className="sl-questions-answers">
          {questions.map(question => {
            const replies = repliesOf(question)
            return <div key={question.id} className="sl-questions-answer">
              <dt className="sl-questions-question">{question.question}</dt>
              <dd className="sl-questions-reply" data-empty={replies.length === 0 ? '' : undefined}>
                {replies.length === 0 ? messages.questionNoAnswer
                  : replies.length === 1 ? replies[0].node
                  : <ul className="sl-questions-replies">{replies.map(reply => <li key={reply.key} className="sl-questions-reply-item">{reply.node}</li>)}</ul>}
              </dd>
            </div>
          })}
        </dl>
        <p className="sl-questions-status">
          <span className="sl-questions-mark" aria-hidden="true"><CheckIcon size={12} upright /></span>
          {messages.answersSent}
        </p>
      </div>
      : <>
        {questions.map(renderQuestion)}
        <div className="sl-questions-actions">
          {onSkip && <Button size="sm" variant="secondary" className="sl-questions-skip" onClick={onSkip}>{messages.skipQuestions}</Button>}
          <Button size="sm" type="submit" variant="primary" className="sl-questions-send">{messages.submitAnswers}</Button>
        </div>
      </>}
  </form>
})
