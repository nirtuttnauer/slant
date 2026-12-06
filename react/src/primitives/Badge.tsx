import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import type { Tone } from '../theme'
import { Pixel } from './Pixel'

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  /** Text colour; `accent` also tints the background. */
  tone?: Tone
  /** Leads with a slanted pixel in the badge's colour. */
  pixel?: boolean
  /** Monospace at 11px, for numbers and deltas. */
  mono?: boolean
}

// A small static label: a status, a count, a version.
export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ tone = 'neutral', pixel, mono, className, children, ...rest }, ref) {
  return <span ref={ref} className={cx('sl-badge', className)} data-tone={tone} data-mono={mono ? '' : undefined} {...rest}>
    {pixel && <Pixel tone="current" size={7} />}{children}
  </span>
})
