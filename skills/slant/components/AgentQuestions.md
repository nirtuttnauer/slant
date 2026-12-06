# AgentQuestions

Questions an agent asks before it goes on, as a form: one fieldset per question, numbered, with its choices as radio cards (one answer) or checkbox cards (several), a Recommended badge on the suggested ones, and an optional Other choice that reveals a field for the reader's own words. Sending checks every question, shows what is missing under it and focuses the first; with nothing missing it calls onSubmit and turns into a read-only summary. The ref, className, style and other attributes go on the root <form>.

```tsx
import { AgentQuestions } from '@tutn/slant'
```

- Group: chat. Since 0.19.0, stable.
- Docs: [Agent questions](https://tutn.io/lab/slant/docs/agent-questions)
- Source: [react/src/chat/AgentQuestions.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/AgentQuestions.tsx)

## Usage

```tsx
import { AgentQuestions } from '@tutn/slant'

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
  questions={[{ id: 'goal', question: 'What should the summary focus on?', options: [], other: true }]} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AgentQuestions`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `questions` | `readonly AgentQuestion[]` | **required** | The questions, in order. |
| `title` | `ReactNode` | `messages.questions ("Questions")` | The heading over the questions. |
| `value` | `AgentAnswers` | — | The answers so far, for a controlled form. |
| `defaultValue` | `AgentAnswers` | `each question's recommended choices` | The answers it starts with when uncontrolled. |
| `onValueChange` | `(answers: AgentAnswers) => void` | — | Called with every answer each time one changes. |
| `onSubmit` | `(answers: AgentAnswers) => void` | — | Called with the answers when they are sent and every required question is answered. |
| `onSkip` | `() => void` | — | Adds a Skip button, which calls this. |
| `submitted` | `boolean` | — | Whether the answers have been sent: the form becomes a read-only summary. Pass it with onSubmittedChange to control it. |
| `defaultSubmitted` | `boolean` | `false` | Whether it starts sent, when uncontrolled. |
| `onSubmittedChange` | `(submitted: boolean) => void` | — | Called with true when the answers are sent. |
| `heading` | `'h3' \| 'h4' \| 'div'` | `'div'` | The element wrapping the title, so the questions sit in the page's outline. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `AgentQuestion` | `{ id: string; question: ReactNode; description?: ReactNode; options: AgentQuestionOption[]; multiple?: boolean; other?: boolean \| { label?: string; placeholder?: string }; required?: boolean }` | — | One question. required defaults to true; options may be empty with other, for an answer only in words. |
| `AgentQuestionOption` | `{ value: string; label: ReactNode; description?: ReactNode; recommended?: boolean; disabled?: boolean }` | — | One choice. A recommended one carries the Recommended badge and, uncontrolled, starts chosen. |
| `AgentAnswers` | `Record<string, { selected: string[]; other?: string }>` | — | The answers, keyed by question id. other is present only while Other is chosen; in a single question it replaces the choice. |
| `…rest` | `FormHTMLAttributes<HTMLFormElement>` | — | className, style, the ref and other attributes go on the root <form>, which carries data-submitted once sent. |

## Notes

### Answers

Each answer is `{ selected, other? }`: the chosen values, and the reader’s own words while Other is chosen. Uncontrolled, every question starts on its recommended choices (the first, for a single choice), unless `defaultValue` says otherwise. Pass `value` and `onValueChange` to hold them yourself. In a single question Other replaces the other choices, and typing in its field chooses it; choosing another option and coming back to Other brings the words back.

### Sending

Send answers checks every question. A required one (the default) needs a choice, and Other needs words. Errors show from the first attempt and clear as soon as their question is answered. With nothing missing, `onSubmit` receives every question’s answer, the words trimmed, and the form turns into a read-only summary. Control that with `submitted` and `onSubmittedChange` to keep the form open until your request succeeds. `onSkip` adds a Skip button and leaves what follows to you.

### In a conversation

Put it inside the assistant’s [Message](https://tutn.io/lab/slant/docs/message). The choices are [RadioGroup](https://tutn.io/lab/slant/docs/radio-group) and [CheckboxGroup](https://tutn.io/lab/slant/docs/checkbox) cards, so they look and behave as everywhere else in Slant, and mirror under `dir="rtl"`.

## Styles

Classes: `sl-question`, `sl-question-badge`, `sl-question-choices`, `sl-question-description`, `sl-question-error`, `sl-question-error-mark`, `sl-question-legend`, `sl-question-number`, `sl-question-other`, `sl-question-text`, `sl-questions`, `sl-questions-actions`, `sl-questions-answer`, `sl-questions-answers`, `sl-questions-mark`, `sl-questions-question`, `sl-questions-replies`, `sl-questions-reply`, `sl-questions-reply-item`, `sl-questions-status`, `sl-questions-summary`, `sl-questions-title`.

Tokens its styles read: `--sl-accent`, `--sl-danger`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`, `--sl-success-soft`, `--sl-surface`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
