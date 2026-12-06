import { forwardRef, useEffect, useId, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { Disclosure } from '../controls/Disclosure'
import { cx } from '../cx'
import { Timeline, type TimelineItem } from '../data/Timeline'
import { Spinner } from '../feedback/Spinner'
import { CircleCheckIcon, CircleIcon, CircleXIcon } from '../icons'
import { safeId, useAnnouncer, useSlant } from '../internal'
import { Text } from '../primitives/Text'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'

export type AgentTaskStatus = 'pending' | 'running' | 'done' | 'failed'

/** One step inside a task: a tool call a task made, or a task an agent handed off. */
export type AgentSubtask = {
  /** A stable key, unique among its siblings. */
  id: string
  /** What the subtask does: "Read package.json". */
  title: ReactNode
  /** Where it stands, as on AgentTask. */
  status: AgentTaskStatus
  /** A muted detail line: the path, how long it took. */
  detail?: ReactNode
  /** Its own subtasks, nested one level deeper. */
  subtasks?: readonly AgentSubtask[]
}

export type AgentTaskProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** What the step does: "Run the tests". A string title is also what the finish announcement says. */
  title: ReactNode
  /**
   * Where it stands: pending, running, done or failed. Drawn as a mark, read
   * after the title (`messages.taskStatus`), and rendered as `data-status`. A
   * change to done or failed is announced politely, when the title is a string.
   */
  status: AgentTaskStatus
  /** A detail line: the command, the file, how long it took. */
  detail?: ReactNode
  /** What it did along the way, as a Timeline: `{ id, title, meta?, time?, done? }`. */
  steps?: TimelineItem[]
  /**
   * The tool calls the task made, nested: `{ id, title, status, detail?, subtasks? }`.
   * Shown after the steps and before the output, folded under a toggle that
   * counts them over the whole tree (`messages.taskSubtasks(done, total)`).
   */
  subtasks?: readonly AgentSubtask[]
  /** Whether the subtasks are open. Pass it with onSubtasksOpenChange to control it; leave it out and it keeps its own state. */
  subtasksOpen?: boolean
  /**
   * Whether the subtasks start open, when uncontrolled.
   * @default true while the task is running or failed, else false (read when the subtasks first appear)
   */
  defaultSubtasksOpen?: boolean
  /** Called with the requested state when the subtasks' toggle is pressed. */
  onSubtasksOpenChange?: (open: boolean) => void
  /** The step's output, folded under a toggle named `messages.taskOutput`. Pass plain text, Text or a CodeBlock. */
  children?: ReactNode
  /** Whether the output is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. */
  open?: boolean
  /**
   * Whether the output starts open, when uncontrolled.
   * @default true for a failed task, else false (read when the output first appears)
   */
  defaultOpen?: boolean
  /** Called with the requested state when the output's toggle is pressed. */
  onOpenChange?: (open: boolean) => void
  /** The element wrapping the title, so the step sits in the page's outline. */
  heading?: 'h3' | 'h4' | 'div'
}

const tones: Record<AgentTaskStatus, Tone> = { pending: 'neutral', running: 'accent', done: 'success', failed: 'danger' }
const marks: Record<AgentTaskStatus, ReactNode> = {
  pending: <CircleIcon size={16} />,
  running: <Spinner size="sm" />,
  done: <CircleCheckIcon size={16} />,
  failed: <CircleXIcon size={16} />,
}
// A subtask's mark: the same shapes, a size down.
const subtaskMarks: Record<AgentTaskStatus, ReactNode> = {
  pending: <CircleIcon size={12} />,
  running: <Spinner size="sm" />,
  done: <CircleCheckIcon size={12} />,
  failed: <CircleXIcon size={12} />,
}
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false

// How many subtasks are done, and how many there are, over the whole tree.
const tally = (subtasks: readonly AgentSubtask[]): { done: number; total: number } => subtasks.reduce((sum, subtask) => {
  const inner = subtask.subtasks ? tally(subtask.subtasks) : { done: 0, total: 0 }
  return { done: sum.done + inner.done + (subtask.status === 'done' ? 1 : 0), total: sum.total + inner.total + 1 }
}, { done: 0, total: 0 })

// One level of the subtask tree: a list of rows, each with its own subtasks
// nested one step in. Only the outermost list is named (by the task's title).
function SubtaskList({ subtasks, labelledBy }: { subtasks: readonly AgentSubtask[]; labelledBy?: string }) {
  const { messages } = useSlant()
  return <ul role="list" className="sl-task-tree" aria-labelledby={labelledBy}>
    {subtasks.map(subtask => <li key={subtask.id} className="sl-task-subtask" data-status={subtask.status}>
      <div className="sl-task-subtask-row">
        <span className="sl-task-subtask-mark" data-tone={tones[subtask.status]} aria-hidden="true">{subtaskMarks[subtask.status]}</span>
        <span className="sl-task-subtask-text">
          <span className="sl-task-subtask-title">{subtask.title}<VisuallyHidden>, {messages.taskStatus(subtask.status)}</VisuallyHidden></span>
          {present(subtask.detail) && <span className="sl-task-subtask-detail">{subtask.detail}</span>}
        </span>
      </div>
      {subtask.subtasks && subtask.subtasks.length > 0 && <SubtaskList subtasks={subtask.subtasks} />}
    </li>)}
  </ul>
}

// One step an agent took: a status mark and the title, with the status read
// after it, a muted detail line, what it did as a Timeline, the tool calls it
// made as a nested list, and its output, both folded in Disclosures. The ref,
// className, style and other attributes go on the root <div>.
export const AgentTask = forwardRef<HTMLDivElement, AgentTaskProps>(function AgentTask({
  title, status, detail, steps, subtasks, subtasksOpen, defaultSubtasksOpen, onSubtasksOpenChange,
  children, open, defaultOpen, onOpenChange, heading: Heading = 'div', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const titleId = safeId(useId(), 'title')
  const hasOutput = present(children)
  const hasSubtasks = subtasks !== undefined && subtasks.length > 0
  const count = hasSubtasks ? tally(subtasks) : null

  // The status at the last render, so only a change speaks: a task that
  // mounts done, or re-renders while done, stays quiet.
  const previous = useRef(status)
  useEffect(() => {
    if (previous.current === status) return
    previous.current = status
    if ((status === 'done' || status === 'failed') && typeof title === 'string' && title.trim()) {
      announce(`${title.trim()}, ${messages.taskStatus(status)}`)
    }
  }, [status, title, announce, messages])

  return <div ref={ref} className={cx('sl-task', className)} data-status={status} data-output={hasOutput ? '' : undefined}
    data-subtasks={hasSubtasks ? '' : undefined} {...rest}>
    <div className="sl-task-head">
      <span className="sl-task-mark" data-tone={tones[status]} aria-hidden="true">{marks[status]}</span>
      <div className="sl-task-text">
        <Heading id={titleId} className="sl-task-title">{title}<VisuallyHidden>, {messages.taskStatus(status)}</VisuallyHidden></Heading>
        {present(detail) && <Text variant="hint" className="sl-task-detail">{detail}</Text>}
      </div>
    </div>
    {steps && steps.length > 0 && <Timeline className="sl-task-steps" items={steps} aria-labelledby={titleId} />}
    {hasSubtasks && count && <Disclosure className="sl-task-subtasks" heading="div" title={messages.taskSubtasks(count.done, count.total)}
      open={subtasksOpen} defaultOpen={defaultSubtasksOpen ?? (status === 'running' || status === 'failed')} onOpenChange={onSubtasksOpenChange}
      toggleProps={{ className: 'sl-task-toggle', 'aria-describedby': titleId }}>
      <SubtaskList subtasks={subtasks} labelledBy={titleId} />
    </Disclosure>}
    {hasOutput && <Disclosure className="sl-task-output" heading="div" title={messages.taskOutput}
      open={open} defaultOpen={defaultOpen ?? status === 'failed'} onOpenChange={onOpenChange}
      toggleProps={{ className: 'sl-task-toggle', 'aria-describedby': titleId }}>
      {children}
    </Disclosure>}
  </div>
})
