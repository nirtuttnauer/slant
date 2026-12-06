import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel } from '../internal'
import type { Tone } from '../theme'

export type SpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  /** About 12, 16 or 22px square: `sm` fits a small button or a line of text. */
  size?: 'sm' | 'md' | 'lg'
  /**
   * Semantic colour. Omitted, the spinner paints in the surrounding text
   * colour (currentColor), so it suits any button, badge or line of text.
   */
  tone?: Tone
  /**
   * Names the spinner for screen readers (`role="img"` with this label).
   * Omitted, it is decorative and aria-hidden: name the busy region instead.
   */
  label?: string
}

// A small busy indicator built from the slanted pixel: a 2×2 of pixels lit in
// turn, about once a second, with a fading trail. Logical, like the rest of
// the kit: the light starts at the inline start, so RTL turns the other way.
// With motion off it rests on one frame of that trail.
export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner({ size = 'md', tone, label, className, ...rest }, ref) {
  return <span ref={ref} className={cx('sl-spinner', className)} data-size={size} data-tone={tone} {...a11yLabel(label)} {...rest}>
    <i className="sl-spinner-pixel" /><i className="sl-spinner-pixel" /><i className="sl-spinner-pixel" /><i className="sl-spinner-pixel" />
  </span>
})
