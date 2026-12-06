import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { useSlant } from '../internal'
import { Badge } from '../primitives/Badge'
import type { Tone } from '../theme'

export type IssueCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The issue's title. Use a native link or button here when it opens something. */
  title: ReactNode
  /** A short identifier such as SL-142. */
  serial?: string
  /** A readable state, optionally coloured by its semantic tone. */
  status?: { label: string; tone?: Tone }
  /** A readable priority, such as High priority. */
  priority?: string
  /** Short category labels, kept in the supplied order. */
  tags?: readonly string[]
  /** An Avatar, a person's name or another ownership indicator. */
  assignee?: ReactNode
  /** A due-date label; a time element can carry its machine-readable date. */
  due?: ReactNode
  /** Completed and total subtask counts. The label defaults to `messages.issueSubtasks`. */
  subtasks?: { done: number; total: number; label?: string }
}

const count = (value: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0

// A readable work item. The caller supplies real links or buttons where needed.
export const IssueCard = forwardRef<HTMLDivElement, IssueCardProps>(function IssueCard(
  { title, serial, status, priority, tags, assignee, due, subtasks, className, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const total = count(subtasks?.total ?? 0)
  const done = Math.min(count(subtasks?.done ?? 0), total)
  return <div ref={ref} className={cx('sl-issue-card', className)} {...rest}>
    {(serial || status || priority) && <div className="sl-issue-card-header">
      {serial && <span className="sl-issue-card-serial">{serial}</span>}
      {priority && <span className="sl-issue-card-priority">{priority}</span>}
      {status && <Badge tone={status.tone} pixel>{status.label}</Badge>}
    </div>}
    <div className="sl-issue-card-title">{title}</div>
    {!!tags?.length && <ul className="sl-issue-card-tags">{tags.map((tag, index) => <li key={`${tag}-${index}`}><Badge>{tag}</Badge></li>)}</ul>}
    {subtasks && <div className="sl-issue-card-progress">
      <div className="sl-issue-card-progress-label"><span>{subtasks.label ?? messages.issueSubtasks}</span><span>{done} / {total}</span></div>
      <div className="sl-issue-card-progress-track" aria-hidden="true"><span style={{ inlineSize: `${total ? done / total * 100 : 0}%` }} /></div>
    </div>}
    {(due || assignee) && <div className="sl-issue-card-meta">
      {due && <div className="sl-issue-card-due">{due}</div>}
      {assignee && <div className="sl-issue-card-assignee">{assignee}</div>}
    </div>}
    {children && <div className="sl-issue-card-extra">{children}</div>}
  </div>
})
