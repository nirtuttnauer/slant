import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { useSlant } from '../internal'
import { Meter } from './Meter'
import type { Tone } from '../theme'

export type GoalProgressItem = {
  id: string
  label: string
  value: number
  tone?: Tone
}

export type GoalProgressProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The goal's visible name. */
  label: string
  /** Work completed, as a percentage. Invalid values become zero; values clamp to 0–100. */
  value: number
  /** Time used, as a percentage, on the same scale as the work. */
  elapsed: number
  /** Your assessment, deadline or owner. Health is never inferred from the two percentages. */
  summary?: ReactNode
  /** Counts by state, shown as a segmented strip with a readable legend. */
  breakdown?: readonly GoalProgressItem[]
  /** The work meter's colour. */
  tone?: Tone
}

const percent = (value: number) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
const count = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0

export const GoalProgress = forwardRef<HTMLDivElement, GoalProgressProps>(function GoalProgress(
  { label, value, elapsed, summary, breakdown = [], tone = 'accent', className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const done = percent(value), time = percent(elapsed)
  // Normalize before summing so several large finite counts cannot overflow.
  const max = Math.max(0, ...breakdown.map(item => count(item.value)))
  const total = breakdown.reduce((sum, item) => sum + (max ? count(item.value) / max : 0), 0)
  return <div ref={ref} className={cx('sl-goal-progress', className)} {...rest}>
    <div className="sl-goal-progress-heading"><span>{label}</span><strong>{Math.round(done)}<span>%</span></strong></div>
    {summary != null && <div className="sl-goal-progress-summary">{summary}</div>}
    <div className="sl-goal-progress-meters">
      <div><span>{messages.goalWorkDone}</span><Meter label={`${label}: ${messages.goalWorkDone}`} value={done} variant="pixels" tone={tone} /><span>{Math.round(done)}%</span></div>
      <div><span>{messages.goalTimeElapsed}</span><Meter label={`${label}: ${messages.goalTimeElapsed}`} value={time} tone="neutral" /><span>{Math.round(time)}%</span></div>
    </div>
    {breakdown.length > 0 && <div className="sl-goal-progress-breakdown">
      <div className="sl-goal-progress-strip" aria-hidden="true">{breakdown.map(item => <span key={item.id} data-tone={item.tone ?? 'neutral'} style={{ flexGrow: max && total ? count(item.value) / max / total : 0 }} />)}</div>
      <ul>{breakdown.map(item => <li key={item.id}><span className="sl-goal-progress-dot" data-tone={item.tone ?? 'neutral'} aria-hidden="true" /><span>{item.label}</span><span>{count(item.value)}</span></li>)}</ul>
    </div>}
  </div>
})
