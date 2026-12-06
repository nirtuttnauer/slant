import { forwardRef, useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { useAnnouncer, useMergedRefs, useSlant } from '../internal'
import { DismissButton } from '../internal/DismissButton'
import { Pixel } from '../primitives/Pixel'
import { Text } from '../primitives/Text'
import type { Tone } from '../theme'
import { Progress } from './Progress'

export type AlertProps = Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'role'> & {
  /** Colours the leading pixel and the progress bar; warning and danger also make the alert urgent. */
  tone?: Tone
  /** The first line. */
  title: ReactNode
  /** The body copy under the title, in muted text. */
  children?: ReactNode
  /** A trailing control, e.g. a `<Button size="sm">`; takes the place of the dismiss button. */
  action?: ReactNode
  /** Shows a thin progress bar under the body (0–100). */
  progress?: number
  /** Adds a trailing dismiss button. */
  onDismiss?: () => void
  /**
   * The dismiss button's accessible name.
   * @default 'Dismiss' (the root's `messages.dismiss`)
   */
  dismissLabel?: string
  /**
   * Speaks the title, followed by the body when it is a string, through the
   * root's announcer on mount and whenever the title changes: assertively for
   * the warning and danger tones, politely otherwise. The alert then carries no
   * live role, so it is not announced twice.
   */
  announce?: boolean
  /**
   * The live role when `announce` is off: `alert` for the warning and danger
   * tones, `status` otherwise. Ignored with `announce`.
   */
  role?: 'status' | 'alert'
}

const urgent = (tone: Tone) => tone === 'warning' || tone === 'danger'
const textOf = (node: ReactNode) => typeof node === 'string' || typeof node === 'number' ? String(node).trim() : ''

// An inline notice: a pixel in the tone's colour, a title and body, and an
// optional action, progress bar, or dismiss button.
export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone = 'accent', title, children, action, progress, onDismiss, dismissLabel, announce = false, role, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const speak = useAnnouncer()
  const root = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(ref, root)

  // The title last spoken, so a re-render or a changing body (a progress
  // count, say) does not repeat it. A title that is not a string is read from
  // the rendered text.
  const spoken = useRef<string | null>(null)
  useEffect(() => {
    if (!announce) { spoken.current = null; return }
    const heading = textOf(title) || root.current?.querySelector('.sl-alert-title')?.textContent?.trim() || ''
    if (!heading || heading === spoken.current) return
    spoken.current = heading
    const body = textOf(children)
    speak(body ? `${heading}${/[.!?…:]$/.test(heading) ? '' : '.'} ${body}` : heading, urgent(tone) ? 'assertive' : 'polite')
  })

  const trailing = action ?? (onDismiss ? <DismissButton label={dismissLabel} onClick={onDismiss} /> : null)
  return <div ref={merged} className={cx('sl-alert', className)} data-tone={tone}
    role={announce ? undefined : role ?? (urgent(tone) ? 'alert' : 'status')} {...rest}>
    <Pixel tone={tone} className="sl-alert-pixel" />
    <div className="sl-alert-body">
      <Text variant="title" className="sl-alert-title">{title}</Text>
      {children !== undefined && children !== null && children !== false && <Text muted>{children}</Text>}
      {typeof progress === 'number' && <Progress className="sl-alert-progress" value={progress} tone={tone}
        label={typeof title === 'string' ? title : messages.progress} />}
    </div>
    {trailing}
  </div>
})
