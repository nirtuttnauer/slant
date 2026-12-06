import {
  forwardRef, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent,
} from 'react'
import { cx } from '../cx'
import { safeId, useMergedRefs, useSlant } from '../internal'
import { Button } from '../primitives/Button'
import type { Tone } from '../theme'

export type HoldButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Called once when a hold reaches the end: the pointer or Space/Enter stayed down for the whole `duration`. */
  onConfirm: () => void
  /** How long the hold takes, in milliseconds. */
  duration?: number
  /** Emphasis, as on Button: a solid fill in the tone's colour, a raised surface, or no background. */
  variant?: 'primary' | 'secondary' | 'ghost'
  /** Semantic colour, as on Button. A hold usually guards something destructive, so it starts as danger. */
  tone?: Tone
  /** Height on the control scale, as on Button. */
  size?: 'sm' | 'md' | 'lg'
  /**
   * How to use the button, given to assistive technology as its accessible
   * description. Pass `''` for none.
   * @default 'Press and hold to confirm' (the root's `messages.holdToConfirm`)
   */
  hint?: string
}

type Source = 'pointer' | 'key'
type Phase = 'idle' | 'holding' | 'confirmed' | 'draining'

// An early release drains the fill back to empty in this long, from wherever it got to.
const drain = 200
const isActivationKey = (key: string) => key === ' ' || key === 'Enter'

// A button that confirms only when held: press with the primary pointer, or
// hold Space or Enter, for `duration` and it calls onConfirm once and
// announces it. Letting go early drains the fill back to empty. A click or a
// tap of the key confirms nothing, and its default action is prevented, so
// even type="submit" does not submit.
//
// The wait is drawn as a row of slanted pixels behind the label. The progress
// (0–1) runs on requestAnimationFrame and is written to the root's
// --sl-hold-progress property through the ref, so a hold re-renders only when
// it starts, confirms and ends. Being driven from JS, the fill still runs when
// reduced motion removes the stylesheet's transitions.
export const HoldButton = forwardRef<HTMLButtonElement, HoldButtonProps>(function HoldButton({
  onConfirm, duration = 1200, variant = 'secondary', tone = 'danger', size = 'md', hint, disabled, className, children,
  'aria-describedby': describedBy, onClick, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, onContextMenu,
  ...rest
}, ref) {
  const { messages, announce } = useSlant()
  const node = useRef<HTMLButtonElement>(null)
  const merged = useMergedRefs(ref, node)
  const hintId = safeId(useId(), 'hint')
  const hintText = hint ?? messages.holdToConfirm
  const [holding, setHolding] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  // The newest callbacks and settings, read by the frame loop.
  const latest = useRef({ onConfirm, duration, announce, confirmedText: messages.confirmed })
  latest.current = { onConfirm, duration, announce, confirmedText: messages.confirmed }

  // The hold itself lives in a ref: frames update it without rendering.
  const hold = useRef({ phase: 'idle' as Phase, source: null as Source | null, progress: 0, from: 0, start: 0, frame: 0 })

  const write = (value: number) => {
    hold.current.progress = value
    node.current?.style.setProperty('--sl-hold-progress', String(Math.round(value * 1e4) / 1e4))
  }

  const schedule = () => {
    if (!hold.current.frame) hold.current.frame = requestAnimationFrame(step)
  }

  // One frame: fill towards 1 while held, drain towards 0 after an early release.
  function step() {
    const state = hold.current
    state.frame = 0
    const elapsed = Math.max(0, performance.now() - state.start)
    if (state.phase === 'holding') {
      const total = latest.current.duration
      const value = total > 0 ? Math.min(1, state.from + elapsed / total) : 1
      write(value)
      if (value >= 1) { confirm(); return }
    } else if (state.phase === 'draining') {
      const value = Math.max(0, state.from * (1 - elapsed / drain))
      write(value)
      if (value <= 0) { state.phase = 'idle'; return }
    } else return
    schedule()
  }

  function confirm() {
    hold.current.phase = 'confirmed'
    setConfirmed(true)
    const { onConfirm: done, announce: say, confirmedText } = latest.current
    done()
    say(confirmedText, 'polite')
  }

  const start = (source: Source) => {
    const element = node.current
    const state = hold.current
    if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return
    if (state.phase === 'holding' || state.phase === 'confirmed') return
    // A press during a drain picks up from where the fill has got to.
    state.phase = 'holding'
    state.source = source
    state.from = state.progress
    state.start = performance.now()
    setHolding(true)
    schedule()
  }

  // Lets go of the hold. A source given releases only a hold it started, so
  // the pointer leaving does not end a keyboard hold. After a confirm the fill
  // resets at once; before one it drains.
  const release = (source?: Source) => {
    const state = hold.current
    if (state.phase !== 'holding' && state.phase !== 'confirmed') return
    if (source && state.source !== source) return
    const done = state.phase === 'confirmed'
    state.source = null
    setHolding(false)
    if (done) {
      state.phase = 'idle'
      setConfirmed(false)
      write(0)
      return
    }
    state.phase = 'draining'
    state.from = state.progress
    state.start = performance.now()
    schedule()
  }

  // Disabling the button mid-hold drops the hold and empties the fill.
  useEffect(() => {
    if (!disabled) return
    const state = hold.current
    cancelAnimationFrame(state.frame)
    state.frame = 0
    state.phase = 'idle'
    state.source = null
    state.progress = 0
    node.current?.style.setProperty('--sl-hold-progress', '0')
    setHolding(false)
    setConfirmed(false)
  }, [disabled])

  useEffect(() => () => cancelAnimationFrame(hold.current.frame), [])

  return <Button ref={merged} className={cx('sl-hold', className)} variant={variant} tone={tone} size={size} disabled={disabled}
    aria-describedby={cx(describedBy, hintText && hintId) || undefined}
    {...rest}
    data-holding={holding ? '' : undefined}
    data-confirmed={confirmed ? '' : undefined}
    onClick={(event: MouseEvent<HTMLButtonElement>) => { event.preventDefault(); onClick?.(event) }}
    onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(event)
      if (event.defaultPrevented || event.button !== 0 || !event.isPrimary) return
      // A touch captures the pointer; letting it go means sliding off the button ends the hold, as with a mouse.
      const target = event.currentTarget
      if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId)
      start('pointer')
    }}
    onPointerUp={(event: PointerEvent<HTMLButtonElement>) => { onPointerUp?.(event); release('pointer') }}
    onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => { onPointerLeave?.(event); release('pointer') }}
    onPointerCancel={(event: PointerEvent<HTMLButtonElement>) => { onPointerCancel?.(event); release('pointer') }}
    // A long press on a touch screen would open the context menu.
    onContextMenu={(event: MouseEvent<HTMLButtonElement>) => { onContextMenu?.(event); if (hold.current.source === 'pointer') event.preventDefault() }}
    // Space and Enter hold instead of clicking: preventing their default stops the native click.
    onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event)
      if (event.defaultPrevented || !isActivationKey(event.key)) return
      event.preventDefault()
      if (!event.repeat) start('key')
    }}
    onKeyUp={(event: KeyboardEvent<HTMLButtonElement>) => {
      onKeyUp?.(event)
      if (!isActivationKey(event.key)) return
      event.preventDefault()
      release('key')
    }}
    onBlur={(event: FocusEvent<HTMLButtonElement>) => { onBlur?.(event); release() }}
  >
    <span className="sl-hold-fill" aria-hidden />
    <span className="sl-hold-label">{children}</span>
    {hintText && <span id={hintId} className="sl-hold-hint" hidden>{hintText}</span>}
  </Button>
})
