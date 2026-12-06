import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export type VisuallyHiddenProps = HTMLAttributes<HTMLElement> & {
  /** The element to render: a legend for a fieldset, a caption for a table, a label for a control. */
  as?: 'span' | 'p' | 'legend' | 'label' | 'caption' | 'div'
}

// Text for screen readers only.
export const VisuallyHidden = forwardRef<HTMLElement, VisuallyHiddenProps>(function VisuallyHidden({ as: Tag = 'span', className, ...rest }, ref) {
  return <Tag ref={ref as never} className={cx('sl-sr', className)} {...rest} />
})
