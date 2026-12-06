import { forwardRef, type LabelHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  /** Marks the control as required with a small mark after the text. The mark is visual only: the control itself says it is required. */
  required?: boolean
  /** Dims the label to match a disabled control. */
  disabled?: boolean
  /** Muted text after the label's own, such as "Optional". It sits inside the label, so it is read as part of the control's name. */
  hint?: ReactNode
  /**
   * Something to do about the control, such as a "Forgot password?" link, on
   * the label's line at the inline end. It renders beside the label element,
   * not inside it, so a link or button there stays its own control.
   */
  action?: ReactNode
}

const given = (node: ReactNode) => node !== undefined && node !== null && node !== false

// A form label in the kit's type. On its own it names a control through
// `htmlFor`; inside a Field, use Field.Label, which wires itself. With an
// `action`, the label and the action share a row: the ref, className and other
// attributes still go on the <label>.
export const Label = forwardRef<HTMLLabelElement, LabelProps>(function Label({ required, disabled, hint, action, className, children, ...rest }, ref) {
  const label = <label ref={ref} className={cx('sl-label', className)} data-required={required ? '' : undefined} data-disabled={disabled ? '' : undefined} {...rest}>
    {children}
    {required && <span className="sl-label-required" aria-hidden="true">*</span>}
    {given(hint) && <span className="sl-label-hint">{hint}</span>}
  </label>
  if (!given(action)) return label
  return <div className="sl-label-row">
    {label}
    <span className="sl-label-action">{action}</span>
  </div>
})
