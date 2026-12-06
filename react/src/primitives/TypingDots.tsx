import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel } from '../internal'

export type TypingDotsProps = HTMLAttributes<HTMLSpanElement> & {
  /** Announced to screen readers as an image; without it the dots are decorative. */
  label?: string
}

// Three slanted pixels pulsing in turn, in the current text colour.
export const TypingDots = forwardRef<HTMLSpanElement, TypingDotsProps>(function TypingDots({ label, className, ...rest }, ref) {
  return <span ref={ref} className={cx('sl-dots', className)} {...a11yLabel(label)} {...rest}>
    <i className="sl-dot" /><i className="sl-dot" /><i className="sl-dot" />
  </span>
})
