import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
// Straight from their files, not the primitives index, so the two groups'
// index modules never import each other.
import { Pixel } from '../primitives/Pixel'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'

export type MarkerProps = HTMLAttributes<HTMLDivElement> & {
  /** The note: "Switched to a faster model", "Context compacted". */
  children: ReactNode
  /**
   * Drawn before the text, in the tone's colour, and hidden from screen
   * readers: the text says what happened.
   * @default the slanted pixel
   */
  icon?: ReactNode
  /** Colours the mark: what kind of note it is. The text stays muted in every tone. */
  tone?: Tone
  /** When it happened, after the text, in the mono face: "14:02", a `<time>`. */
  time?: ReactNode
}

// An inline note between turns of a conversation: a centred row of a mark,
// the text and the time, with a hairline running out to each side. It is
// role="note", so inside a Thread's polite log it is read when it arrives,
// and as a flex child it stretches across the log.
export const Marker = forwardRef<HTMLDivElement, MarkerProps>(function Marker(
  { icon, tone = 'accent', time, className, children, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-marker', className)} role="note" data-tone={tone} {...rest}>
    <span className="sl-marker-icon" aria-hidden="true">{icon ?? <Pixel tone="current" />}</span>
    <span className="sl-marker-text">{children}</span>
    {/* The hidden comma keeps the text and the time apart when the note is read as one line. */}
    {time !== undefined && time !== null && time !== false && <span className="sl-marker-time"><VisuallyHidden>, </VisuallyHidden>{time}</span>}
  </div>
})
