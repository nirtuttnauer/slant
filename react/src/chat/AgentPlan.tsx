import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { clamp, safeId, useSlant } from '../internal'
import { Stepper, type StepperStep } from '../navigation/Stepper'
import { Row } from '../primitives/Layout'
import { Text } from '../primitives/Text'

export type AgentPlanProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** The plan's heading. It also names the section and its list of steps. */
  title: ReactNode
  /** A line under the heading: what the plan is for, or how long it should take. */
  description?: ReactNode
  /** The steps the agent intends to take, in order: `{ name, detail? }`. */
  steps: StepperStep[]
  /**
   * Index of the step under way: earlier steps are done. -1 before the plan
   * starts, `steps.length` once every step is done. Rendered as `data-state`:
   * `proposed` below 0, `done` from `steps.length`, `running` between.
   */
  current: number
  /** Buttons under the steps, such as Approve and Edit, in a wrapping row. */
  actions?: ReactNode
  /** The heading's element, so the plan sits in the page's outline. */
  heading?: 'h2' | 'h3' | 'h4'
}

// The steps an agent intends to take, as a section named by its heading: the
// title, a muted "2 of 4 done" line in the root's words, a Stepper of the
// steps (labelled by the same heading), and the caller's buttons under it.
// The ref, className, style and other attributes go on the <section>; an
// aria-label or aria-labelledby of the caller's names it instead of the heading.
export const AgentPlan = forwardRef<HTMLElement, AgentPlanProps>(function AgentPlan(
  { title, description, steps, current, actions, heading: Heading = 'h3', className, 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, ...rest }, ref,
) {
  const { messages } = useSlant()
  const headingId = safeId(useId(), 'title')
  const total = steps.length
  const state = current < 0 ? 'proposed' : current >= total ? 'done' : 'running'
  const hasDescription = description !== undefined && description !== null && description !== false
  const hasActions = actions !== undefined && actions !== null && actions !== false
  return <section ref={ref} className={cx('sl-plan', className)} data-state={state}
    aria-label={ariaLabel} aria-labelledby={labelledBy ?? (ariaLabel ? undefined : headingId)} {...rest}>
    <div className="sl-plan-head">
      <Heading id={headingId} className="sl-plan-title">{title}</Heading>
      <p className="sl-plan-progress">{messages.planProgress(clamp(current, 0, total), total)}</p>
      {hasDescription && <Text muted className="sl-plan-description">{description}</Text>}
    </div>
    <Stepper className="sl-plan-steps" steps={steps} current={current} aria-labelledby={headingId} />
    {hasActions && <Row className="sl-plan-actions">{actions}</Row>}
  </section>
})
