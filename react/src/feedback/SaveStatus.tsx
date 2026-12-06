import { forwardRef, useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { RelativeTime } from '../data/RelativeTime'
import { CheckIcon, CircleAlertIcon, TriangleAlertIcon } from '../icons'
import { useAnnouncer, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { Button } from '../primitives/Button'
import { Pixel } from '../primitives/Pixel'
import type { Tone } from '../theme'
import { Spinner } from './Spinner'

export type SaveState = 'saved' | 'saving' | 'unsaved' | 'offline' | 'conflict' | 'error'

export type SaveStatusProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * Where the saves stand: `saved`, `saving`, `unsaved` (changes not saved
   * yet), `offline` (held until the connection is back), `conflict` (changed
   * elsewhere) or `error` (the last save failed). Rendered as `data-state`.
   */
  state: SaveState
  /**
   * When it last saved: a Date, a timestamp in milliseconds, or a string
   * `new Date()` reads. Shown as a RelativeTime after the line in every
   * state, so a change of state never adds or removes it.
   */
  savedAt?: Date | number | string
  /**
   * Adds a small ghost Retry button (`messages.retry`), shown in `error` and
   * `offline`. It keeps its room in the other states, hidden and inert.
   */
  onRetry?: () => void
  /** A control of yours after the line, shown in every state: a Review button for a conflict, say. */
  action?: ReactNode
  /** Replaces the state's line ("Draft: incomplete"). The mark still follows `state`. */
  children?: ReactNode
  /** The text size: `sm` for a dense toolbar. */
  size?: 'sm' | 'md'
  /**
   * Speaks the line through the root's polite live region when the state
   * changes to `saved` (from `saving` only), `offline`, `conflict` or `error`.
   * Nothing is said on mount, or for `saving` and `unsaved`.
   */
  announce?: boolean
}

const states: readonly SaveState[] = ['saved', 'saving', 'unsaved', 'offline', 'conflict', 'error']
const tones: Record<SaveState, Tone> = { saved: 'success', saving: 'neutral', unsaved: 'accent', offline: 'warning', conflict: 'warning', error: 'danger' }
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false

function mark(state: SaveState, size: 'sm' | 'md') {
  const icon = size === 'sm' ? 14 : 16
  if (state === 'saved') return <CheckIcon size={icon} />
  if (state === 'saving') return <Spinner size={size} />
  if (state === 'unsaved') return <Pixel tone="accent" size={size === 'sm' ? 7 : 8} />
  if (state === 'error') return <CircleAlertIcon size={icon} />
  return <TriangleAlertIcon size={icon} />
}

// Where an editor stands with its saves: a mark, the state's line, when it
// last saved, and a retry. Nothing in it changes size with the state: the
// line is one cell holding every state's label stacked (the others hidden),
// and the time and the retry keep their room in every state. It is not a
// live region; changes worth hearing go through the root's announcer. The
// ref, className, style and other attributes go on the root.
export const SaveStatus = forwardRef<HTMLDivElement, SaveStatusProps>(function SaveStatus(
  { state, savedAt, onRetry, action, children, size = 'md', announce = true, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const speak = useAnnouncer()
  const root = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(ref, root)
  const line = useRef<HTMLSpanElement>(null)
  const retry = useRef<HTMLSpanElement>(null)
  const custom = present(children)
  const hasRetry = Boolean(onRetry)
  const retryShown = state === 'error' || state === 'offline'

  // The hidden Retry is inert (React 18 has no `inert` prop). When it hides
  // while focused (pressed, and the state moved on to saving), focus moves to
  // the status itself instead of falling to the page.
  useIsomorphicLayoutEffect(() => {
    const element = retry.current
    if (!element) return
    if (!retryShown && element.contains(element.ownerDocument.activeElement)) root.current?.focus({ preventScroll: true })
    element.inert = !retryShown
  }, [retryShown, hasRetry])

  // The state at the last render, so only a change speaks.
  const previous = useRef(state)
  useEffect(() => {
    const from = previous.current
    previous.current = state
    if (from === state || !announce) return
    if (state === 'saving' || state === 'unsaved' || (state === 'saved' && from !== 'saving')) return
    const text = line.current?.querySelector('[data-shown]')?.textContent?.trim()
    if (text) speak(text)
  }, [state, announce, speak])

  return <div ref={merged} tabIndex={hasRetry ? -1 : undefined} className={cx('sl-save-status', className)} data-state={state} data-size={size} {...rest}>
    <span className="sl-save-status-mark" data-tone={tones[state]} aria-hidden="true">{mark(state, size)}</span>
    <span ref={line} className="sl-save-status-line">
      {states.map(each => {
        const shown = !custom && each === state
        return <span key={each} className="sl-save-status-label" data-shown={shown ? '' : undefined} aria-hidden={shown ? undefined : true}>
          {messages.saveState(each)}
        </span>
      })}
      {custom && <span className="sl-save-status-label" data-shown="">{children}</span>}
    </span>
    {savedAt !== undefined && <span className="sl-save-status-time">
      <span className="sl-save-status-separator" aria-hidden="true" />
      <RelativeTime date={savedAt} />
    </span>}
    {onRetry && <span ref={retry} className="sl-save-status-retry" data-shown={retryShown ? '' : undefined} aria-hidden={retryShown ? undefined : true}>
      <Button size="sm" variant="ghost" onClick={onRetry}>{messages.retry}</Button>
    </span>}
    {present(action) && <span className="sl-save-status-action">{action}</span>}
  </div>
})
