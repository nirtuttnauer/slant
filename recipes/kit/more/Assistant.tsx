import { useEffect, useRef, useState } from 'react'
import {
  AgentApproval, AgentQuestions, AgentTask, CodeBlock, Marker, Message, PaperclipIcon, Pixel, PromptInput, Reasoning, Row, Sources, Stack, Text, Thread,
  type AgentAnswers, type AgentApprovalDecision, type AgentQuestion, type AgentSubtask, type MessageRating, type PromptAttachment, type PromptChip,
  type PromptModel, type PromptSubmitDetail, type PromptTrigger, type SourceItem, type Tone,
} from '@tutn/slant'

// A shell command the assistant asks to run: the approval card's parts, then
// the run it becomes once allowed (its task, what it runs over, what it
// reports, and the line that follows it).
type Command = { title: string; reason: string; source: string; task: string; target: string; result: string; after: string }
type Reply = {
  reasoning: string
  text: string
  code?: { language: string; title?: string; source: string }
  sources?: SourceItem[]
  // A command to run once the reader allows it, or questions to answer first.
  command?: Command
  questions?: boolean
}
// Where an answer's request stands: the reader's decision on its command and
// the run that decision started, or whether its questions were sent.
type Progress = { decision: AgentApprovalDecision | null; run?: 'running' | 'done'; sent?: boolean }
// An answer keeps the one it is replacing while a retry thinks, so Stop can put it back.
type Answer = {
  kind: 'answer'; id: number; reply: Reply; thinking: boolean; duration: number; rating: MessageRating; progress: Progress
  replacing?: Pick<Answer, 'reply' | 'duration'>
}
type Turn =
  | { kind: 'said'; id: number; author: 'user' | 'assistant'; text: string; files?: string[] }
  | Answer
  | { kind: 'marker'; id: number; text: string; tone: Tone }

const models: PromptModel[] = [{ id: 'fast', label: 'Fast' }, { id: 'balanced', label: 'Balanced' }, { id: 'deep', label: 'Deep' }]
// How long each model thinks before it answers, in milliseconds.
const thinkFor: Record<string, number> = { fast: 600, balanced: 1100, deep: 1800 }
const seconds = (model: string) => Math.max(1, Math.round(thinkFor[model] / 1000))
// How long an allowed command runs before it finishes, in milliseconds.
const runFor = 1400
const waiting: Progress = { decision: null }

const doc = (slug: string, title: string, description: string): SourceItem => ({ href: `/lab/slant/docs/${slug}`, title, site: 'Slant docs', description })

// Asks to run the failing test alone; allowed, it runs as a task.
const approvalReply: Reply = {
  reasoning: 'The fix should make the retry test pass. Running it alone is the quickest check, and a shell command needs their go-ahead.',
  text: 'I’d like to run the failing test on its own first:',
  command: {
    title: 'Run a shell command', reason: 'To check the fix before I push it.', source: 'npm test -- retry.test.ts',
    task: 'Run retry.test.ts', target: 'retry.test.ts', result: '2 passed in 0.4 s', after: 'Both pass on their own, so the fix holds.',
  },
}

// Asks two questions before it runs anything; the answer follows what was sent.
const questionsReply: Reply = {
  reasoning: 'Running tests can take a while. Ask which ones, and what to do when one fails, before starting.',
  text: 'Before I run anything, two questions:',
  questions: true,
}

const questions: AgentQuestion[] = [
  { id: 'scope', question: 'Which tests should I run?', other: { placeholder: 'A file or a pattern' }, options: [
    { value: 'changed', label: 'Only the changed files', description: 'retry.test.ts and queue.test.ts', recommended: true },
    { value: 'all', label: 'The whole suite', description: 'About four minutes' },
  ] },
  { id: 'failing', question: 'If one fails, what should I do?', options: [
    { value: 'fix', label: 'Try a fix and run it again' },
    { value: 'stop', label: 'Stop and tell me' },
  ] },
]

// The answer to the questions: the run they describe, which asks to go ahead.
function replyToAnswers(answers: AgentAnswers): Reply {
  const scope = answers.scope ?? { selected: [] }
  const words = scope.other
  const all = !words && scope.selected[0] === 'all'
  const target = words || (all ? 'the whole suite' : 'the changed files')
  const fix = answers.failing?.selected[0] === 'fix'
  return {
    reasoning: `They want ${target}, and ${fix ? 'a fix' : 'to hear about it'} if one fails. Running tests is a shell command, so ask before running it.`,
    text: `Got it: ${target}. If one fails, I’ll ${fix ? 'try a fix and run it again' : 'stop and tell you'}. May I run it?`,
    command: {
      title: 'Run the tests', reason: `To run ${target}.`, source: words ? `npm test -- ${words}` : all ? 'npm test' : 'npm test -- --changed',
      task: `Run ${target}`, target, result: all ? '48 passed in 3.9 s' : '12 passed in 0.6 s',
      after: fix ? 'All green, so there was nothing to fix.' : 'All green: nothing to report.',
    },
  }
}

// The canned answers, in turn.
const replies: Reply[] = [
  {
    reasoning: 'Nothing saves the agent’s place between sessions. Write a checkpoint after every step, and start the next session from the latest one.',
    text: 'Saved. The agent writes a checkpoint after every step, and the next session resumes from the latest:',
    code: { language: 'ts', title: 'resume.ts', source: "const last = await checkpoints.latest('TASK-24')\nawait agent.run({ from: last?.step ?? 0 })" },
  },
  {
    reasoning: 'The next session should start where this one failed. Pin the failing test, then give the command that runs it alone.',
    text: 'Done. The next session starts from step 3, with the failing test pinned. To run it alone:',
    code: { language: 'bash', source: 'npm test -- retry.test.ts' },
  },
  approvalReply,
  {
    reasoning: 'They want to read further. Point at the pages for the pieces this thread is made of.',
    text: 'This thread is four Slant pieces. Each page has the props, the keys and a live demo.',
    sources: [
      doc('thread', 'Thread', 'The log the answers land in, with Jump to latest.'),
      doc('message', 'Message', 'Copy, retry and rate under each answer.'),
      doc('marker', 'Marker', 'Notes between turns, like a model switch.'),
      doc('prompt-input', 'PromptInput', 'The composer, with files and a model menu.'),
    ],
  },
  questionsReply,
  {
    reasoning: 'A change this size wants a review before it merges. Open the pull request as a draft and say what changed.',
    text: 'I opened a draft PR, listed what changed in the description, and asked the review bot to look.',
  },
]

// A draft that starts with a command gets that command's answer, out of turn.
const commandReplies: Record<string, Reply> = {
  '/review': {
    reasoning: 'They want the open diff reviewed. Read it through, then sort what blocks a merge from what is a nit.',
    text: 'Reviewed the diff: no blockers, two nits. The retry delay is a magic number, and the backoff never caps:',
    code: { language: 'ts', title: 'retry.ts', source: 'const RETRY_DELAY_MS = 250\nconst delay = Math.min(RETRY_DELAY_MS * 2 ** attempt, 2000)' },
  },
  '/test': questionsReply,
  '/explain': {
    reasoning: 'They want the last error explained. The retry test timed out: by the third try the backoff waits longer than the test allows.',
    text: 'The test timed out. By the third retry the backoff waits 2 s, and the test gives up at 1 s. Cap the backoff, or give the test a longer timeout.',
  },
}

// `@` mentions a person or a file as a chip; `/` starts the draft with a command, as text.
const people = new Set(['ada', 'grace'])
const triggers: PromptTrigger[] = [
  { char: '@', label: 'People and files', options: [
    { value: 'ada', label: 'Ada Lovelace', description: 'Owns the build' },
    { value: 'grace', label: 'Grace Hopper', description: 'Reviews releases' },
    { value: 'retry.test.ts', label: 'retry.test.ts', description: 'File' },
  ] },
  { char: '/', label: 'Commands', insert: 'text', options: [
    { value: 'review', label: '/review', textValue: 'review', description: 'Review the open diff' },
    { value: 'test', label: '/test', textValue: 'test', description: 'Run the tests, after two questions' },
    { value: 'explain', label: '/explain', textValue: 'explain', description: 'Explain the last error' },
  ] },
]

const listOf = (items: string[]) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
// What the answer says first about the chips: who it looped in, which files it read.
function mentioning(chips: readonly PromptChip[]) {
  const named = [...new Set(chips.filter(chip => people.has(chip.value)).map(chip => chip.label))]
  const files = [...new Set(chips.filter(chip => !people.has(chip.value)).map(chip => chip.label))]
  return [named.length > 0 && `I looped in ${listOf(named)}.`, files.length > 0 && `I read ${listOf(files)} first.`].filter(Boolean).join(' ')
}

// The subtasks of a run: two steps done before it, then the tests, nested.
const subtasksOf = (command: Command, done: boolean): AgentSubtask[] => [
  { id: 'read', title: 'Read package.json', status: 'done', detail: 'scripts.test' },
  { id: 'build', title: 'Build the test bundle', status: 'done', detail: '0.8 s' },
  { id: 'run', title: `Run ${command.target}`, status: done ? 'done' : 'running', subtasks: [
    { id: 'timeout', title: 'retries after a timeout', status: 'done' },
    { id: 'gives-up', title: 'gives up after three tries', status: done ? 'done' : 'running' },
  ] },
]

// The first frame, the same on the server and the client: a finished answer,
// its reasoning folded, with code, sources and the actions under it.
const seed: Turn[] = [
  { kind: 'said', id: 1, author: 'assistant', text: 'Hi. I can hand this task to an agent, or show you how this chat is built. Type / for a command, or @ to mention someone.' },
  { kind: 'said', id: 2, author: 'user', text: 'How do I build a composer like this one?' },
  {
    kind: 'answer', id: 3, thinking: false, duration: 2, rating: null, progress: waiting,
    reply: {
      reasoning: 'They want the composer. PromptInput grows with the draft, sends on Enter and turns Send into Stop while a reply is on its way, so one component covers it.',
      text: 'With PromptInput. It grows to five lines, sends on Enter, and turns Send into Stop while a reply is on its way:',
      code: { language: 'tsx', title: 'Composer.tsx', source: '<PromptInput\n  busy={replying}\n  onSubmit={send}\n  onStop={stop}\n  toolbar={<PromptInput.Attach onFiles={attach} />}\n/>' },
      sources: [
        doc('prompt-input', 'PromptInput', 'Enter sends, Shift+Enter adds a line.'),
        doc('reasoning', 'Reasoning', 'Folds itself away once the model is done.'),
        doc('code-block', 'CodeBlock', 'Highlighted source with a copy button.'),
      ],
    },
  },
]

const copyTextOf = (reply: Reply) => [reply.text, reply.code?.source, reply.command?.source].filter(Boolean).join('\n\n')
const answered = (progress: Progress) => progress.decision !== null || Boolean(progress.sent)
const titleOf = (round: number) => round > 1 ? `Before I start (${round})` : 'Before I start'
const typeOf = (name: string) => {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : 'FILE'
}
const sizeOf = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

// A chat with an assistant. Sending shows its reasoning while it thinks for
// about a second, then folds it away as the canned answer arrives, some with
// code or sources, each with copy, retry and rate under it. Stop (or Escape
// in the field) cancels a reply; a stopped retry keeps the answer it was
// replacing. Some answers ask first: one asks to run a command, and Allow
// runs it as a task with nested subtasks (Allow always skips the asking next
// time) while Reject leaves a marker; another asks two questions, and its
// answer follows what was sent. `@` mentions a person or a file as a chip,
// and a draft starting with `/review`, `/test` or `/explain` gets that
// command's answer. Switching model leaves a marker in the thread, and
// attached files are only listed, never uploaded. No timer runs until the
// reader acts, and nothing with a side effect runs inside a state updater,
// which StrictMode calls twice.
export default function Assistant() {
  const [turns, setTurns] = useState<Turn[]>(seed)
  // The answers being written, if any: one from the composer, or the reply
  // to questions sent meanwhile.
  const [pending, setPending] = useState<number[]>([])
  const [model, setModel] = useState('balanced')
  const [attachments, setAttachments] = useState<PromptAttachment[]>([])
  const field = useRef<HTMLTextAreaElement>(null)
  // Every timer, by what it waits for, so each can be cancelled and all of them cleared.
  const timers = useRef(new Map<string, number>())
  const nextId = useRef(seed.length + 1)
  const replyIndex = useRef(0)
  // Allow always: later commands run without asking.
  const allowedAlways = useRef(false)
  useEffect(() => {
    const all = timers.current
    return () => { for (const timer of all.values()) window.clearTimeout(timer) }
  }, [])

  const busy = pending.length > 0
  const running = turns.some(turn => turn.kind === 'answer' && turn.progress.run === 'running')
  const newId = () => nextId.current++
  const nextReply = () => replies[replyIndex.current++ % replies.length]
  const latestAnswer = turns.reduce<number | undefined>((latest, turn) => turn.kind === 'answer' ? turn.id : latest, undefined)
  // Each round of questions by its answer: a named form is a landmark, so
  // the second and later rounds are numbered to keep their names apart.
  const rounds = new Map<number, number>()
  for (const turn of turns) if (turn.kind === 'answer' && turn.reply.questions) rounds.set(turn.id, rounds.size + 1)
  const update = (id: number, change: (answer: Answer) => Turn) =>
    setTurns(list => list.map(turn => turn.kind === 'answer' && turn.id === id ? change(turn) : turn))
  const later = (key: string, wait: number, run: () => void) => {
    window.clearTimeout(timers.current.get(key))
    timers.current.set(key, window.setTimeout(() => { timers.current.delete(key); run() }, wait))
  }

  // An allowed command finishes after a moment.
  const finishLater = (id: number) => later(`run-${id}`, runFor, () =>
    update(id, answer => ({ ...answer, progress: { ...answer.progress, run: 'done' } })))

  // The answer lands after the model's thinking time. Its Reasoning, the same
  // element all along, stops thinking and folds itself. A command lands
  // already running once Allow always was pressed.
  const answerLater = (id: number, reply: Reply) => {
    setPending(list => [...list, id])
    later(`answer-${id}`, thinkFor[model], () => {
      const auto = Boolean(reply.command) && allowedAlways.current
      update(id, answer => ({ ...answer, thinking: false, replacing: undefined, progress: auto ? { decision: 'always', run: 'running' } : answer.progress }))
      setPending(list => list.filter(item => item !== id))
      if (auto) finishLater(id)
    })
  }

  // A command's answer, a mention's note before it, else the next in turn.
  const replyFor = (text: string, chips: readonly PromptChip[]): Reply => {
    const reply = commandReplies[text.split(/\s/)[0]] ?? nextReply()
    const note = mentioning(chips)
    return note ? { ...reply, text: `${note} ${reply.text}` } : reply
  }

  const send = (text: string, detail?: PromptSubmitDetail) => {
    if (busy) return
    const reply = replyFor(text, detail?.chips ?? [])
    const question: Turn = { kind: 'said', id: newId(), author: 'user', text, files: attachments.map(file => file.name) }
    const answer: Answer = { kind: 'answer', id: newId(), reply, thinking: true, duration: seconds(model), rating: null, progress: waiting }
    setTurns(list => [...list, question, answer])
    setAttachments([])
    answerLater(answer.id, reply)
  }

  // Writes the latest answer again, in place. Its Retry button goes away
  // while it thinks, so focus moves to the field, where Escape stops it.
  const retry = (id: number) => {
    if (busy) return
    const reply = nextReply()
    update(id, answer => ({ ...answer, reply, thinking: true, duration: seconds(model), rating: null, progress: waiting, replacing: { reply: answer.reply, duration: answer.duration } }))
    field.current?.focus()
    answerLater(id, reply)
  }

  const stop = () => {
    if (!busy) return
    const stopping = pending
    for (const id of stopping) window.clearTimeout(timers.current.get(`answer-${id}`))
    setTurns(list => list.map((turn): Turn => turn.kind !== 'answer' || !stopping.includes(turn.id) ? turn
      : turn.replacing ? { ...turn, ...turn.replacing, thinking: false, replacing: undefined }
      : { kind: 'marker', id: turn.id, text: 'Stopped before answering', tone: 'warning' }))
    setPending([])
    field.current?.focus()
  }

  // Allowed, the command runs as a task in the same answer; rejected, a marker says so.
  const decide = (id: number, decision: AgentApprovalDecision) => {
    if (decision === 'reject') {
      const marker: Turn = { kind: 'marker', id: newId(), text: 'Command rejected', tone: 'danger' }
      setTurns(list => [...list.map(turn => turn.kind === 'answer' && turn.id === id ? { ...turn, progress: { decision } } : turn), marker])
      return
    }
    if (decision === 'always') allowedAlways.current = true
    update(id, answer => ({ ...answer, progress: { decision, run: 'running' } }))
    finishLater(id)
  }

  // The answers sent, the assistant answers them in a new turn.
  const answerQuestions = (id: number, answers: AgentAnswers) => {
    const reply = replyToAnswers(answers)
    const answer: Answer = { kind: 'answer', id: newId(), reply, thinking: true, duration: seconds(model), rating: null, progress: waiting }
    setTurns(list => [...list.map(turn => turn.kind === 'answer' && turn.id === id ? { ...turn, progress: { ...turn.progress, sent: true } } : turn), answer])
    answerLater(answer.id, reply)
  }

  const switchModel = (id: string) => {
    if (id === model) return
    const marker: Turn = { kind: 'marker', id: newId(), text: `Switched to ${models.find(item => item.id === id)?.label ?? id}`, tone: 'accent' }
    setModel(id)
    setTurns(list => [...list, marker])
  }

  // Lists the picked files as attachments; nothing is uploaded.
  const attach = (files: File[]) => {
    const added = files.map((file): PromptAttachment => ({ id: `file-${newId()}`, name: file.name, type: typeOf(file.name), size: sizeOf(file.size), progress: 100, status: 'done', statusText: 'Attached' }))
    setAttachments(list => [...list, ...added])
  }

  return <div>
    <Row gap={10} className="rc-assistant-head">
      <span className="rc-assistant-avatar" aria-hidden="true"><Pixel /></span>
      <div><Text variant="title">Assistant</Text><Text variant="hint">{busy ? 'Thinking…' : running ? 'Running a command…' : 'Online'}</Text></div>
    </Row>
    <Thread label="Conversation" maxHeight={320}>
      {turns.map(turn => {
        if (turn.kind === 'marker') return <Marker key={turn.id} tone={turn.tone}>{turn.text}</Marker>
        if (turn.kind === 'said') return <Message key={turn.id} author={turn.author}>
          {turn.text}
          {turn.files && turn.files.length > 0 && <span className="rc-assistant-files"><PaperclipIcon size={13} />{turn.files.join(', ')}</span>}
        </Message>
        const { reply, thinking, progress } = turn
        const { command } = reply
        // The actions come in once the answer has; an answer whose request
        // was answered keeps it, so it can't be retried.
        return <Message key={turn.id} author="assistant"
          copyable={!thinking} copyText={copyTextOf(reply)}
          onRetry={!thinking && turn.id === latestAnswer && !answered(progress) ? () => retry(turn.id) : undefined}
          rating={thinking ? undefined : turn.rating}
          onRatingChange={thinking ? undefined : rating => update(turn.id, answer => ({ ...answer, rating }))}>
          <Stack gap={8}>
            <Reasoning heading="div" thinking={thinking} duration={turn.duration}>{reply.reasoning}</Reasoning>
            {!thinking && <>
              <span>{reply.text}</span>
              {reply.code && <CodeBlock code={reply.code.source} language={reply.code.language} title={reply.code.title} copyable />}
              {reply.sources && <Sources heading="div" items={reply.sources} />}
              {command && <AgentApproval tool="Bash" title={command.title} reason={command.reason}
                value={progress.decision} onValueChange={decision => decide(turn.id, decision)}>
                <CodeBlock code={command.source} language="bash" />
              </AgentApproval>}
              {command && progress.run && <AgentTask title={command.task} status={progress.run}
                detail={progress.run === 'done' ? command.result : command.source} subtasks={subtasksOf(command, progress.run === 'done')} />}
              {command && progress.run === 'done' && <span>{command.after}</span>}
              {reply.questions && <AgentQuestions heading="div" title={titleOf(rounds.get(turn.id) ?? 1)} questions={questions}
                onSubmit={answers => answerQuestions(turn.id, answers)} />}
            </>}
          </Stack>
        </Message>
      })}
    </Thread>
    <PromptInput placeholder="Ask the assistant…" busy={busy} onSubmit={send} onStop={stop} textareaRef={field} triggers={triggers}
      attachments={attachments} onRemoveAttachment={id => setAttachments(list => list.filter(file => file.id !== id))}
      toolbar={<>
        <PromptInput.Attach onFiles={attach} />
        <PromptInput.Models models={models} value={model} onValueChange={switchModel} />
      </>} />
  </div>
}
