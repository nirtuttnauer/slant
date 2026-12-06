import { useCallback, useEffect, useRef, type FocusEvent, type PointerEvent } from 'react'

// Shared by every hover layer (HoverCard, a row's hover actions), so a
// pointer moving down a list never waits twice or leaves two open: the close
// of the layer open now, which the next one to open calls, and when one last
// closed. While one is open, or for `warm` ms after one closed, the next
// opens without its delay. Tooltip keeps its own copy of this rule.
let current: (() => void) | null = null
let closedAt = Number.NEGATIVE_INFINITY
const warm = 300

export type HoverIntentOptions = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** How long the pointer or keyboard focus rests before opening, in milliseconds. */
  openDelay?: number
  /** How long after the pointer leaves before closing, so it can cross a gap onto the layer. */
  closeDelay?: number
  /** Opens on keyboard focus too (focus-visible), with the same delay. */
  focus?: boolean
  /** Never opens. An open layer closes. */
  disabled?: boolean
}

// Opens a layer when the pointer rests on its trigger or keyboard focus
// lands on it, and closes it once the pointer has left both the trigger and
// the layer for `closeDelay` ms, or focus leaves both. Touch is ignored: a
// tap is a press, not a hover. Spread `trigger` on the trigger element and
// `layer` on the layer; `cancel()` drops a pending open or close (call it on
// a press, Escape, or anything else that settles the state).
export function useHoverIntent({ open, onOpenChange, openDelay = 500, closeDelay = 300, focus = true, disabled = false }: HoverIntentOptions) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef({ open, onOpenChange, openDelay, closeDelay, disabled })
  latest.current = { open, onOpenChange, openDelay, closeDelay, disabled }
  // Where the pointer and focus rest: focus on the trigger, `within` the layer.
  const hovering = useRef({ trigger: false, layer: false, focus: false, within: false })

  const cancel = useCallback(() => { clearTimeout(timer.current); timer.current = undefined }, [])
  const close = useCallback(() => {
    cancel()
    if (!latest.current.open) return
    closedAt = Date.now()
    if (current === close) current = null
    latest.current.onOpenChange(false)
  }, [cancel])
  const show = useCallback(() => {
    cancel()
    if (latest.current.disabled || latest.current.open) return
    if (current && current !== close) current()
    current = close
    latest.current.onOpenChange(true)
  }, [cancel, close])

  const requestOpen = useCallback(() => {
    if (latest.current.disabled) return
    cancel()
    if (latest.current.open) return
    const instant = current !== null || Date.now() - closedAt < warm
    if (instant) show()
    else timer.current = setTimeout(show, latest.current.openDelay)
  }, [cancel, show])
  const requestClose = useCallback(() => {
    const { trigger, layer, focus: focused, within } = hovering.current
    if (trigger || layer || focused || within) return
    cancel()
    if (!latest.current.open) return
    timer.current = setTimeout(close, latest.current.closeDelay)
  }, [cancel, close])

  // An open layer that becomes disabled closes; an unmounted one gives up its place.
  useEffect(() => { if (disabled && open) close() }, [disabled, open, close])
  useEffect(() => () => { cancel(); if (current === close) current = null }, [cancel, close])
  // A closed layer takes the pointer and focus that rested in it along: a
  // removed element sends no pointerleave or blur, and a stale flag would keep
  // the next opening from ever closing. Closed by its owner rather than
  // `close`, it gives up its place too, or the next layer would skip its delay.
  useEffect(() => {
    if (open) return
    hovering.current.layer = false
    hovering.current.within = false
    if (current === close) current = null
  }, [open, close])

  const enter = (part: 'trigger' | 'layer') => (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    hovering.current[part] = true
    requestOpen()
  }
  const leave = (part: 'trigger' | 'layer') => (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    hovering.current[part] = false
    requestClose()
  }
  const focusIn = (event: FocusEvent<HTMLElement>) => {
    if (!focus) return
    const target = event.target as HTMLElement
    if (!target.matches?.(':focus-visible')) return
    hovering.current.focus = true
    requestOpen()
  }
  const focusOut = (part: 'focus' | 'within') => (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null
    if (next && (event.currentTarget.contains(next))) return
    hovering.current[part] = false
    requestClose()
  }

  return {
    cancel,
    /** Closes now, skipping the delay. */
    close,
    /** Opens now, skipping the delay. */
    show,
    trigger: { onPointerEnter: enter('trigger'), onPointerLeave: leave('trigger'), onFocus: focusIn, onBlur: focusOut('focus') },
    layer: { onPointerEnter: enter('layer'), onPointerLeave: leave('layer'), onFocus: () => { hovering.current.within = true; cancel() }, onBlur: focusOut('within') },
  }
}
