import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  Badge, Button, Checkbox, Dialog, DiffView, Progress, Row, Stack, Text, Textarea, VisuallyHidden,
  CheckIcon, MessageIcon, SendIcon, TrashIcon,
  type DiffLine, type DiffViewLayout,
} from '@tutn/slant'

type ChangedFile = { path: string; language: string; before: string; after: string }
// A line of a file, as a review names it: its number on the new side, or on
// the old side for a removed line. It stays the same in both layouts and
// whatever is folded.
type Place = { file: string; line: number; removed: boolean }
// A draft has no round until it is sent.
type Comment = Place & { id: number; text: string; round: number | null }
type Composer = Place & { text: string }

// One round of a small change: retries for agent runs get a cap and jitter,
// the run's status says when it is retrying, and the docs catch up. The
// SwiftUI twin reviews the same four files.
const files: ChangedFile[] = [
  {
    path: 'src/agent/retry.ts',
    language: 'ts',
    before: `import { sleep } from './sleep'

export type RetryOptions = {
  attempts?: number
  delay?: number
}

// Runs the task until it succeeds, waiting longer after each failure.
export async function retry<T>(task: () => Promise<T>, options: RetryOptions = {}) {
  const { attempts = 3, delay = 500 } = options
  for (let attempt = 1; ; attempt++) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= attempts) throw error
      await sleep(delay * 2 ** attempt)
    }
  }
}
`,
    after: `import { sleep } from './sleep'

export type RetryOptions = {
  attempts?: number
  delay?: number
  /** The longest wait between two attempts, in milliseconds. */
  maxDelay?: number
  onRetry?: (attempt: number, error: unknown) => void
}

// Runs the task until it succeeds, waiting longer after each failure,
// up to maxDelay, with some jitter so parallel runs spread out.
export async function retry<T>(task: () => Promise<T>, options: RetryOptions = {}) {
  const { attempts = 3, delay = 500, maxDelay = 30_000, onRetry } = options
  for (let attempt = 1; ; attempt++) {
    try {
      return await task()
    } catch (error) {
      if (attempt >= attempts) throw error
      onRetry?.(attempt, error)
      const wait = Math.min(maxDelay, delay * 2 ** (attempt - 1))
      await sleep(wait / 2 + Math.random() * (wait / 2))
    }
  }
}
`,
  },
  {
    path: 'src/components/RunStatus.tsx',
    language: 'tsx',
    before: `import { Badge } from '@tutn/slant'
import type { Run } from '../agent/types'

export function RunStatus({ run }: { run: Run }) {
  if (run.state === 'failed') return <Badge tone="danger">Failed</Badge>
  if (run.state === 'done') return <Badge tone="success">Done</Badge>
  return <Badge tone="accent">Running</Badge>
}
`,
    after: `import { Badge } from '@tutn/slant'
import type { Run } from '../agent/types'

export function RunStatus({ run }: { run: Run }) {
  if (run.state === 'failed') return <Badge tone="danger">Failed</Badge>
  if (run.state === 'done') return <Badge tone="success">Done</Badge>
  if (run.retries > 0) {
    return <Badge tone="warning" className="run-status-retrying">
      Retrying ({run.retries} of {run.maxRetries})
    </Badge>
  }
  return <Badge tone="accent">Running</Badge>
}
`,
  },
  {
    path: 'src/styles/run-status.css',
    language: 'css',
    before: `.run-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
`,
    after: `.run-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.run-status-retrying {
  animation: run-status-pulse 1.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .run-status-retrying { animation: none; }
}

@keyframes run-status-pulse {
  50% { opacity: 0.6; }
}
`,
  },
  {
    path: 'docs/agents.md',
    language: 'md',
    before: `# Agent runs

Each run executes its steps in order and stops at the first failure.

## Failures

A failed step is retried three times, waiting 1, 2 and 4 seconds.
`,
    after: `# Agent runs

Each run executes its steps in order and stops at the first failure.

## Failures

A failed step is tried up to three times. The wait doubles after each
failure, from half a second up to 30 seconds, with some jitter so parallel
runs don't retry in step. Meanwhile the run's status reads "Retrying (1 of 2)".

Set \`maxDelay\` to change the cap.
`,
  },
]

// A text's lines, as DiffView splits them: no last empty line for a final newline.
const linesOf = (text: string) => {
  const lines = text.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

// A file's added and removed lines, the totals DiffView's bar shows. A
// shortest line diff, which DiffView makes, adds every new line and removes
// every old one outside the longest run of lines the two share in order.
function totals(before: string, after: string) {
  const a = linesOf(before), b = linesOf(after)
  let row: number[] = new Array(b.length + 1).fill(0)
  for (const line of a) {
    const next = [0]
    for (let j = 0; j < b.length; j++) next.push(line === b[j] ? row[j] + 1 : Math.max(row[j + 1], next[j]))
    row = next
  }
  const shared = row[b.length]
  return { added: b.length - shared, removed: a.length - shared }
}
const fileTotals = new Map(files.map(file => [file.path, totals(file.before, file.after)]))

// The first frame: round 1's comment on the retry wait, which this round
// answers, one draft under the line after it, and the stylesheet viewed.
const seed: Comment[] = [
  { id: 1, file: 'src/agent/retry.ts', line: 21, removed: false, round: 1,
    text: 'The wait doubles with no limit: by the sixth failure it is past 30 seconds. Cap it, and spread parallel runs out.' },
  { id: 2, file: 'src/agent/retry.ts', line: 22, removed: false, round: null,
    text: 'Math.random() here makes the retry tests flaky. Could random come in through the options, defaulting to Math.random?' },
]

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const drafted = (n: number) => n === 0 ? 'No draft comments' : count(n, 'draft comment')
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const dirOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
const placeOf = (file: string, line: DiffLine): Place =>
  ({ file, line: line.newNumber ?? line.oldNumber ?? 0, removed: line.type === 'remove' })
const where = (place: Place) => `${place.removed ? 'removed line' : 'line'} ${place.line}`
const keyOf = (place: Place) => `${place.file}:${place.removed ? '-' : '+'}${place.line}`
const same = (a: Place, b: Place) => a.file === b.file && a.line === b.line && a.removed === b.removed

// One review round over four changed files. Choose a file to see its diff,
// unified or split (wrapped, so both sides fit); tick Viewed when you have
// read it. Each line's gutter
// button opens a comment box under the line (Escape cancels, ⌘/Ctrl+Enter
// adds), and added comments wait there as drafts until Send round, which asks
// first, turns them into sent comments and opens the next round. Viewed
// leaves you on the file, so the box you just ticked stays the one you hear.
// Focus goes back to the line's button whenever the box or a comment goes.
export default function CodeReview() {
  const [current, setCurrent] = useState(files[0].path)
  const [reviewed, setReviewed] = useState<string[]>(['src/styles/run-status.css'])
  const [comments, setComments] = useState(seed)
  const [composer, setComposer] = useState<Composer | null>(null)
  const [round, setRound] = useState(2)
  const [layout, setLayout] = useState<DiffViewLayout>('unified')
  const [confirming, setConfirming] = useState(false)
  const [status, setStatus] = useState('')
  const nextId = useRef(seed.length + 1)
  const box = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  // What takes focus after the next render: the comment box, or a line's button by its key.
  const focusNext = useRef<'field' | string | null>(null)
  const filesId = useId()
  const reasonId = useId()

  useEffect(() => {
    const target = focusNext.current
    if (target === null) return
    focusNext.current = null
    if (target === 'field') { field.current?.focus(); return }
    const button = box.current?.querySelector<HTMLElement>(`[data-comment-line="${target}"]`)
    ;(button ?? box.current?.querySelector<HTMLElement>('.sl-diff-body'))?.focus()
  })

  const file = files.find(item => item.path === current) ?? files[0]
  const drafts = comments.filter(comment => comment.round === null)
  const allViewed = reviewed.length === files.length
  const canSend = drafts.length > 0 || allViewed
  const draftFiles = new Set(drafts.map(comment => comment.file)).size

  const view = (viewed: boolean) => {
    const next = viewed ? [...reviewed.filter(path => path !== current), current] : reviewed.filter(path => path !== current)
    setReviewed(next)
    setStatus(`${nameOf(current)} ${viewed ? 'viewed' : 'no longer viewed'}. ${next.length} of ${files.length} files reviewed.`)
  }

  // Opens the box under a line, or moves it there with what was typed.
  const compose = (place: Place) => {
    setComposer(previous => ({ ...place, text: previous?.text ?? '' }))
    focusNext.current = 'field'
  }
  const closeComposer = () => {
    if (!composer) return
    focusNext.current = keyOf(composer)
    setComposer(null)
  }
  const add = () => {
    const text = composer?.text.trim()
    if (!composer || !text) return
    const comment: Comment = { id: nextId.current++, file: composer.file, line: composer.line, removed: composer.removed, text, round: null }
    setComments(list => [...list, comment])
    focusNext.current = keyOf(comment)
    setComposer(null)
    setStatus(`Comment added on ${where(comment)} of ${nameOf(comment.file)}. ${drafted(drafts.length + 1)}.`)
  }
  const remove = (comment: Comment) => {
    setComments(list => list.filter(item => item.id !== comment.id))
    focusNext.current = keyOf(comment)
    setStatus(`Comment on ${where(comment)} of ${nameOf(comment.file)} deleted. ${drafted(drafts.length - 1)}.`)
  }
  const onComposerKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); closeComposer() }
    else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); add() }
  }

  // The drafts become this round's sent comments, and the next round opens.
  // Closing the dialog puts focus back on Send round.
  const send = () => {
    setComments(list => list.map(comment => comment.round === null ? { ...comment, round } : comment))
    setRound(round + 1)
    setConfirming(false)
    setStatus(`Round ${round} sent with ${drafts.length ? count(drafts.length, 'comment') : 'no comments'}. Round ${round + 1} is open.`)
  }

  const action = (line: DiffLine) => {
    const place = placeOf(file.path, line)
    return <Button size="sm" variant="ghost" icon aria-label={`Comment on ${where(place)}`} data-comment-line={keyOf(place)}
      onClick={() => compose(place)}>
      <MessageIcon size={14} />
    </Button>
  }

  // A line's comments, sent and draft, and the box while it is open there.
  const thread = (line: DiffLine) => {
    const place = placeOf(file.path, line)
    const here = comments.filter(comment => same(comment, place))
    const writing = composer && same(composer, place) ? composer : null
    if (!here.length && !writing) return null
    return <Stack gap={8} className="rc-review-thread">
      {here.map(comment => <article key={comment.id} className="rc-review-comment" data-draft={comment.round === null ? '' : undefined}
        aria-label={`Comment on ${where(comment)}`}>
        <Row gap={8} wrap={false} className="rc-review-comment-head">
          <span className="rc-review-author">You</span>
          {comment.round === null ? <Badge tone="accent" pixel>Draft</Badge> : <Badge>Sent in round {comment.round}</Badge>}
          {comment.round === null && <Button size="sm" variant="ghost" tone="danger" className="rc-review-delete"
            aria-label={`Delete comment on ${where(comment)}`} onClick={() => remove(comment)}>
            <TrashIcon size={14} />Delete
          </Button>}
        </Row>
        <p className="rc-review-text">{comment.text}</p>
      </article>)}
      {writing && <div className="rc-review-composer">
        <Textarea ref={field} rows={2} autosize maxRows={6} aria-label={`New comment on ${where(writing)}`}
          placeholder="Leave a comment for the agent" value={writing.text} onKeyDown={onComposerKey}
          onChange={event => setComposer({ ...writing, text: event.target.value })} />
        <Row gap={6} justify="end">
          <Button size="sm" variant="ghost" onClick={closeComposer}>Cancel</Button>
          <Button size="sm" variant="primary" aria-disabled={!writing.text.trim() || undefined} onClick={add}>Add comment</Button>
        </Row>
      </div>}
    </Stack>
  }

  return <div ref={box} className="rc-review">
    <Row justify="between" gap={8} wrap={false} className="rc-review-head">
      <div className="rc-review-title">
        <Text variant="title">Cap agent retries</Text>
        <Text variant="hint">{count(files.length, 'changed file')} · {count(comments.length - drafts.length, 'sent comment')}</Text>
      </div>
      <Badge tone="accent" pixel mono>Round {round}</Badge>
    </Row>
    <div className="rc-review-main">
      <section className="rc-review-files" aria-labelledby={filesId}>
        <Row justify="between" gap={8} wrap={false}>
          <h3 id={filesId} className="rc-review-heading">Changed files</h3>
          <Text variant="mono" muted>{reviewed.length} of {files.length} reviewed</Text>
        </Row>
        <Progress label="Files reviewed" value={reviewed.length} max={files.length} tone={allViewed ? 'success' : 'accent'}
          aria-valuetext={`${reviewed.length} of ${files.length} files`} />
        <ul className="rc-review-list">
          {files.map(item => {
            const { added, removed } = fileTotals.get(item.path) ?? { added: 0, removed: 0 }
            const viewed = reviewed.includes(item.path)
            const notes = drafts.filter(comment => comment.file === item.path).length
            return <li key={item.path}>
              <button type="button" className="rc-review-file" aria-current={item.path === current ? 'true' : undefined}
                data-reviewed={viewed ? '' : undefined} onClick={() => setCurrent(item.path)}>
                <span className="rc-review-mark" aria-hidden="true">{viewed && <CheckIcon size={10} upright />}</span>
                <span className="rc-review-path">
                  <span className="rc-review-name">{nameOf(item.path)}</span>{' '}
                  <span className="rc-review-dir">{dirOf(item.path)}</span>
                </span>
                {notes > 0 && <span className="rc-review-drafts" aria-hidden="true"><MessageIcon size={12} className="rc-review-drafts-icon" />{notes}</span>}
                <span className="rc-review-stat" aria-hidden="true">
                  <span className="rc-review-added">+{added}</span>
                  <span className="rc-review-removed">−{removed}</span>
                </span>
                <VisuallyHidden>
                  {`, ${added} added, ${removed} removed`}{notes > 0 ? `, ${count(notes, 'draft comment')}` : ''}{viewed ? ', reviewed' : ''}
                </VisuallyHidden>
              </button>
            </li>
          })}
        </ul>
      </section>
      <DiffView className="rc-review-diff" before={file.before} after={file.after} language={file.language} title={file.path}
        layoutToggle layout={layout} onLayoutChange={setLayout} wrap={layout === 'split'} maxHeight={360}
        header={<Checkbox size="sm" checked={reviewed.includes(file.path)} onCheckedChange={view}>Viewed</Checkbox>}
        renderLineAction={action} renderLineAfter={thread} />
    </div>
    <Row justify="between" gap={10} className="rc-review-foot">
      <Text variant="hint" id={reasonId} className="rc-review-reason">
        {canSend ? `${drafted(drafts.length)} · drafts stay with you until you send the round.` : 'Add a comment, or mark every file viewed, to send this round.'}
      </Text>
      <Button variant="primary" aria-disabled={!canSend || undefined} aria-describedby={canSend ? undefined : reasonId}
        onClick={() => { if (canSend) setConfirming(true) }}>
        <SendIcon size={14} />Send round {round}
        {drafts.length > 0 && <>
          <span className="rc-review-count" aria-hidden="true">{drafts.length}</span>
          <VisuallyHidden>{`, ${count(drafts.length, 'comment')}`}</VisuallyHidden>
        </>}
      </Button>
    </Row>
    <Text variant="hint" role="status" className="rc-review-status">{status}</Text>
    <Dialog role="alertdialog" open={confirming} onOpenChange={setConfirming} initialFocus={cancel}>
      <Dialog.Title>Send round {round} with {drafts.length ? count(drafts.length, 'comment') : 'no comments'}?</Dialog.Title>
      <Dialog.Body>
        {drafts.length
          ? `${reviewed.length} of ${files.length} files reviewed, and ${count(drafts.length, 'comment')} on ${count(draftFiles, 'file')}. The agent gets them together and answers in round ${round + 1}.`
          : `All ${files.length} files reviewed, with nothing to change: the agent takes the round as an approval.`}
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.Close ref={cancel}>Cancel</Dialog.Close>
        <Button variant="primary" onClick={send}><SendIcon size={14} />Send</Button>
      </Dialog.Footer>
    </Dialog>
  </div>
}
