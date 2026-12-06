import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type SeparatorProps = HTMLAttributes<HTMLDivElement> & {
  /** A rule across the content (horizontal), or between items in a row (vertical, stretching to the row's height). */
  orientation?: 'horizontal' | 'vertical'
  /**
   * Draws the rule for looks only (`role="none"`). Set it to false when the
   * rule divides content a reader should hear about: it becomes a
   * `role="separator"`.
   */
  decorative?: boolean
  /**
   * A short label in the middle of the rule ("or"), with the line drawn on
   * both sides. Assistive technology reads it as text only while the
   * separator is decorative; a `role="separator"` hides its content, so give
   * that one an `aria-label`.
   */
  children?: ReactNode
}

// A hairline between pieces of content. Decorative by default; with
// decorative={false} it's announced as a separator, with aria-orientation
// when vertical.
export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { orientation = 'horizontal', decorative = true, className, children, ...rest }, ref,
) {
  const label = children !== undefined && children !== null && children !== false && children !== ''
  // Horizontal is the separator role's default, so only vertical is spelled out.
  const semantics = decorative
    ? { role: 'none' as const }
    : { role: 'separator' as const, 'aria-orientation': orientation === 'vertical' ? 'vertical' as const : undefined }
  return <div ref={ref} className={cx('sl-separator', className)} data-orientation={orientation} data-label={label ? '' : undefined}
    {...semantics} {...rest}>
    {label && <span className="sl-separator-label">{children}</span>}
  </div>
})
