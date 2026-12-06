import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CircleCheckIcon, CircleIcon, CircleXIcon, MinusIcon, TriangleAlertIcon } from '../icons'
import { safeId, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'
import { Spinner } from './Spinner'

export type ChecklistStatus = 'pass' | 'fail' | 'warn' | 'pending' | 'skipped'

export type ChecklistItem = {
  /** Unique within the checklist; the React key. */
  id: string
  /** What is checked: "Tests pass". */
  label: ReactNode
  /** How it came out: pass, fail, warn, pending (not run yet, or running) or skipped. */
  status: ChecklistStatus
  /** Why it came out that way: "108 KB of 107 KB". */
  reason?: ReactNode
  /** What to do about it, after a "Next step:" lead-in (`messages.nextStep`). */
  next?: ReactNode
  /** A link to what the check is based on: a run, a report, a log. `label` defaults to `messages.evidence`. */
  evidence?: { href: string; label?: ReactNode }
  /** A control for the check at the row's inline end: Fix, Re-run, Waive. */
  action?: ReactNode
}

export type ChecklistGroup = {
  /** The React key; the label's text is used when it is a string, else the position. */
  id?: string
  /** The group's heading. */
  label: ReactNode
  /** The checks in the group. */
  items: readonly ChecklistItem[]
}

export type ChecklistProps = HTMLAttributes<HTMLDivElement> & {
  /** The checks, in one list. Pass this or `groups`. */
  items?: readonly ChecklistItem[]
  /** The checks in groups, each under its heading with its own count. Pass this or `items`. */
  groups?: readonly ChecklistGroup[]
  /** Names the checklist: the root becomes a `group` with this name. */
  label?: string
  /**
   * Shows the count over every check at the top: `messages.checklistSummary`,
   * "3 passed, 1 failed, 2 warnings".
   */
  summary?: boolean
  /**
   * For checks still running: the summary becomes a polite status region, so
   * its count is read as checks finish, and pending checks show a Spinner.
   */
  live?: boolean
  /** The level of the groups' headings, to fit the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

type Counts = Record<ChecklistStatus, number>

const tones: Record<ChecklistStatus, Tone> = { pass: 'success', fail: 'danger', warn: 'warning', pending: 'neutral', skipped: 'neutral' }
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false

function countOf(items: readonly ChecklistItem[]): Counts {
  const counts: Counts = { pass: 0, fail: 0, warn: 0, pending: 0, skipped: 0 }
  for (const item of items) counts[item.status] += 1
  return counts
}

function mark(status: ChecklistStatus, live: boolean) {
  if (status === 'pass') return <CircleCheckIcon size={16} />
  if (status === 'fail') return <CircleXIcon size={16} />
  if (status === 'warn') return <TriangleAlertIcon size={16} />
  if (status === 'skipped') return <MinusIcon size={16} />
  return live ? <Spinner size="sm" /> : <CircleIcon size={16} />
}

function Check({ item, base, live }: { item: ChecklistItem; base: string; live: boolean }) {
  const { messages } = useSlant()
  const labelId = safeId(base, item.id, 'label')
  return <li className="sl-checklist-item" data-status={item.status}>
    <span className="sl-checklist-mark" data-tone={tones[item.status]} aria-hidden="true">{mark(item.status, live)}</span>
    <div className="sl-checklist-body">
      <span id={labelId} className="sl-checklist-label">{item.label}<VisuallyHidden>, {messages.checkStatus(item.status)}</VisuallyHidden></span>
      {present(item.reason) && <div className="sl-checklist-reason">{item.reason}</div>}
      {present(item.next) && <div className="sl-checklist-next">
        <span className="sl-checklist-next-lead">{messages.nextStep}:</span> {item.next}
      </div>}
      {item.evidence && <a className="sl-checklist-evidence" href={item.evidence.href} aria-describedby={labelId}>
        {item.evidence.label ?? messages.evidence}
      </a>}
    </div>
    {present(item.action) && <div className="sl-checklist-action">{item.action}</div>}
  </li>
}

// Checks that pass, fail, warn, wait or were skipped, in one list or in
// groups, under a count. Each row has a mark in its tone, the label with its
// status read after it, the reason, a next step, a link to the evidence and an
// action. Unordered: for steps in order, use Stepper or AgentPlan. The ref,
// className, style and other attributes go on the root.
export const Checklist = forwardRef<HTMLDivElement, ChecklistProps>(function Checklist(
  { items, groups, label, summary = true, live = false, headingLevel = 3, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const base = safeId(useId(), 'check')
  const all = groups ? groups.flatMap(group => group.items) : items ?? []
  const Heading = `h${headingLevel}` as 'h3'

  const named = Boolean(label || rest['aria-labelledby'] || rest['aria-label'])
  return <div ref={ref} role={named ? 'group' : undefined} aria-label={label} className={cx('sl-checklist', className)}
    data-live={live ? '' : undefined} {...rest}>
    {summary && <p className="sl-checklist-summary" role={live ? 'status' : undefined}>{messages.checklistSummary(countOf(all))}</p>}
    {groups
      ? groups.map((group, index) => {
        const key = group.id ?? (typeof group.label === 'string' ? group.label : String(index))
        const headingId = safeId(base, 'group', index)
        return <section key={key} className="sl-checklist-group">
          <div className="sl-checklist-group-head">
            <Heading id={headingId} className="sl-checklist-group-label">{group.label}</Heading>
            <span className="sl-checklist-group-count">{messages.checklistSummary(countOf(group.items))}</span>
          </div>
          <ul className="sl-checklist-list" aria-labelledby={headingId}>
            {group.items.map(item => <Check key={item.id} item={item} base={base} live={live} />)}
          </ul>
        </section>
      })
      : <ul className="sl-checklist-list">
        {all.map(item => <Check key={item.id} item={item} base={base} live={live} />)}
      </ul>}
  </div>
})
