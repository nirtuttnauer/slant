import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type ShimmerProps = HTMLAttributes<HTMLSpanElement> & {
  /** The text. It stays real text: selectable, read by screen readers, found by search. */
  children?: ReactNode
  /**
   * While true, the text is muted and a light band sweeps across it. False
   * renders the children as plain text, in the colour around them.
   */
  active?: boolean
  /** Milliseconds per sweep. */
  duration?: number
}

// Text with a light band sweeping across it, for work in progress such as
// "Thinking…". The text is drawn in --sl-muted, which holds 4.5:1 in every
// theme, and the band brightens it to --sl-text through background-clip.
// The sweep runs from the inline start; with motion off, or in forced colours,
// it rests as plain muted text.
export const Shimmer = forwardRef<HTMLSpanElement, ShimmerProps>(function Shimmer(
  { active = true, duration = 2000, className, style, children, ...rest }, ref,
) {
  const vars = active ? { '--sl-shimmer-duration': `${duration}ms` } as CSSProperties : undefined
  return <span ref={ref} className={cx('sl-shimmer', className)} data-active={active ? '' : undefined} style={vars ? { ...vars, ...style } : style} {...rest}>
    {children}
  </span>
})
