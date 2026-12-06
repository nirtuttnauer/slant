import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export type SkeletonProps = HTMLAttributes<HTMLSpanElement> & {
  /**
   * The shape: lines of text, a rectangle (an image, a chart, a card), or a
   * circle (an avatar).
   */
  variant?: 'text' | 'block' | 'circle'
  /** For `text`: how many lines. With more than one, the last is shorter, as a paragraph's is. */
  lines?: number
  /**
   * The width, in px for a number or any CSS length for a string (`'60%'`,
   * `'12ch'`). Text and block fill their container by default; a circle is 32px.
   */
  width?: number | string
  /**
   * The height, in px or a CSS length. For a block it defaults to 64px; a
   * circle matches its width; for text it sets each line's bar, which sits in
   * a line box of 1.5em, so the lines take the room the text will.
   */
  height?: number | string
  /** A soft light sweeping across the shapes. False holds them still. */
  animate?: boolean
}

const length = (value: number | string | undefined) => (typeof value === 'number' ? `${value}px` : value)

// A placeholder for content that is still loading: lines of text, a block or a
// circle. Always aria-hidden; set aria-busy on the region that is loading, and
// put the content's own name on it, so a screen reader hears one thing.
export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { variant = 'text', lines = 1, width, height, animate = true, className, style, ...rest }, ref,
) {
  const count = variant === 'text' ? Math.max(1, Math.floor(lines)) : 0
  const vars = { '--sl-skeleton-width': length(width), '--sl-skeleton-height': length(height) } as CSSProperties
  return <span ref={ref} className={cx('sl-skeleton', className)} data-variant={variant} data-animate={animate ? '' : undefined}
    style={{ ...vars, ...style }} {...rest} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <span key={i} className="sl-skeleton-line" />)}
  </span>
})
