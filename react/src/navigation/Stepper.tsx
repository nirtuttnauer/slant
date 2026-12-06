import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon, MinusIcon, XIcon } from '../icons'
import { useSlant } from '../internal'
import { Pixel, Text, VisuallyHidden } from '../primitives'

/** Where a step stands: done, under way, failed, passed over, or still to come. */
export type StepperStatus = 'complete' | 'current' | 'failed' | 'skipped' | 'upcoming'

export type StepperStep = {
  /** The step's name. */
  name: ReactNode
  /** A line under the name: how long it took, what it is doing. */
  detail?: ReactNode
  /**
   * The step's own state. It wins over the one `current` gives the step, so
   * steps can finish out of order, fail or be skipped. Every step whose state
   * is `current` carries `aria-current="step"`, so several may.
   */
  status?: StepperStatus
  /** Content under the name and the detail: instructions, a form, a link. */
  body?: ReactNode
  /** A control for the step, such as a Retry Button, at the end of its body. */
  action?: ReactNode
}
export type StepperProps = HTMLAttributes<HTMLOListElement> & {
  /** The steps, in order. */
  steps: StepperStep[]
  /**
   * Index of the current step: earlier steps are complete, later ones upcoming.
   * `steps.length` marks every step complete. It sets only the steps without a
   * `status` of their own; leave it out and those steps are upcoming.
   */
  current?: number
  /** The list's accessible name. */
  label?: string
}

const present = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''

// Progress steps. Completed steps are checked, failed ones crossed, skipped
// ones dashed; a current one carries the slanted pixel and aria-current="step".
// A step's own status wins; the rest follow `current`. Each step's state is
// read out after its name, in the root's words (messages.stepComplete and the
// rest). A step's body and action sit under its name and detail.
export const Stepper = forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  { steps, current, label, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const words: Record<StepperStatus, string> = {
    complete: messages.stepComplete, current: messages.stepCurrent, upcoming: messages.stepUpcoming,
    failed: messages.stepFailed, skipped: messages.stepSkipped,
  }
  const marks: Record<StepperStatus, ReactNode> = {
    complete: <CheckIcon size={12} />, current: <Pixel />, failed: <XIcon size={12} />, skipped: <MinusIcon size={12} />, upcoming: null,
  }
  return <ol ref={ref} className={cx('sl-steps', className)} aria-label={label} {...rest}>
    {steps.map((step, index) => {
      const state: StepperStatus = step.status
        ?? (current === undefined ? 'upcoming' : index < current ? 'complete' : index === current ? 'current' : 'upcoming')
      // biome-ignore lint/suspicious/noArrayIndexKey: a step is its position in the list
      return <li key={index} className="sl-step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
        <span className="sl-step-mark" aria-hidden="true">{marks[state]}</span>
        <div className="sl-step-body">
          <p className="sl-step-name">{step.name}<VisuallyHidden>, {words[state]}</VisuallyHidden></p>
          {present(step.detail) && <Text variant="hint" className="sl-step-detail">{step.detail}</Text>}
          {present(step.body) && <div className="sl-step-content">{step.body}</div>}
          {present(step.action) && <div className="sl-step-action">{step.action}</div>}
        </div>
      </li>
    })}
  </ol>
})
