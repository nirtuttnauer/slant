import {
  createContext, forwardRef, isValidElement, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type CSSProperties, type HTMLAttributes, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { useAnnouncer, useMergedRefs, useSlant } from '../internal'
import { DismissButton } from '../internal/DismissButton'
import { Button, Pixel, Text } from '../primitives'
import type { Tone } from '../theme'

export type ToastInput = {
  /** The pixel's colour, and how the toast is announced: danger assertively, every other tone politely. @default 'neutral' */
  tone?: Tone
  /** The headline. */
  title: ReactNode
  /** A line or two under the title. */
  body?: ReactNode
  /**
   * Milliseconds before it leaves by itself; 0 keeps it until dismissed.
   * @default the provider's `lifetime`, or twice it for a toast with an `action`
   */
  lifetime?: number
  /**
   * One thing to do about the news, such as Undo: a small button after the body. Pressing it calls `onAction` and
   * dismisses the toast. The announcement ends with `altText`, else `label` ("Message deleted. Undo"). A toast with an
   * action stays twice the provider's `lifetime` unless it sets its own. It can leave before the reader gets to it,
   * so offer the same action somewhere that stays.
   */
  action?: { label: string; onAction: () => void; altText?: string }
}
export type ToastRecord = { id: string; tone: Tone; title: ReactNode; body?: ReactNode; lifetime: number; action?: ToastInput['action'] }
export type ToastContextValue = {
  /** The queue, newest first. */
  toasts: ToastRecord[]
  /** Queues a toast, announces it through the root's announcer, and returns its id. */
  push: (input: ToastInput) => string
  /** Removes one toast. */
  dismiss: (id: string) => void
  /** Removes every toast. */
  clear: () => void
  /** Holds every toast's timer, keeping the time each has left. Each pause() needs its own resume(). */
  pause: () => void
  /** Lets go of one pause(); once none is held, the timers run on with the time they had left. */
  resume: () => void
  /** Whether the timers are held. */
  paused: boolean
}

const ToastContext = createContext<ToastContextValue | null>(null)

export type ToastProviderProps = {
  /** The app, a <Toaster> among it. */
  children?: ReactNode
  /** Milliseconds before a toast dismisses itself; 0 keeps toasts until dismissed. */
  lifetime?: number
  /** Older toasts drop off the queue beyond this many. */
  max?: number
}

// A toast's timer: the time it has left, from when it last started running.
type Timer = { left: number; since: number; handle?: number }

// Stops a running timer and books the time it ran.
function stop(timer: Timer) {
  if (timer.handle === undefined) return
  clearTimeout(timer.handle)
  timer.handle = undefined
  timer.left -= performance.now() - timer.since
}

// The text in a React node: strings and numbers, through arrays and elements' children.
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

// What a toast says, for the announcer and its dismiss button's name: the
// title's text, then the body's and the action's, each as a sentence of its own.
function spoken(...parts: ReactNode[]) {
  return parts.map(part => textOf(part).replace(/\s+/g, ' ').trim()).filter(Boolean)
    .reduce((said, next) => !said ? next : /[.!?…:]$/.test(said) ? `${said} ${next}` : `${said}. ${next}`, '')
}

// Holds the toast queue and its timers, and announces each toast it is given
// through the nearest <Slant> root's live regions (so keep it inside the root).
// Render a <Toaster> somewhere inside to show the queue.
export function ToastProvider({ children, lifetime = 4000, max = 3 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const [paused, setPaused] = useState(false)
  const timers = useRef(new Map<string, Timer>())
  const holds = useRef(0)
  const counter = useRef(0)
  const announce = useAnnouncer()

  const forget = useCallback((id: string) => { clearTimeout(timers.current.get(id)?.handle); timers.current.delete(id) }, [])
  const dismiss = useCallback((id: string) => { forget(id); setToasts(list => list.filter(toast => toast.id !== id)) }, [forget])
  // Starts a timer on the time it has left.
  const run = useCallback((id: string, timer: Timer) => {
    timer.since = performance.now()
    timer.handle = window.setTimeout(() => dismiss(id), Math.max(0, timer.left))
  }, [dismiss])

  useEffect(() => () => { for (const timer of timers.current.values()) clearTimeout(timer.handle); timers.current.clear() }, [])
  // Timers of toasts pushed off the end of the queue go with them.
  useEffect(() => { for (const id of timers.current.keys()) if (!toasts.some(toast => toast.id === id)) forget(id) }, [toasts, forget])

  const clear = useCallback(() => { for (const id of [...timers.current.keys()]) forget(id); setToasts([]) }, [forget])
  const push = useCallback((input: ToastInput) => {
    const id = `sl-toast-${++counter.current}`
    const tone = input.tone ?? 'neutral'
    // A toast with something to do in it waits longer for the reader to get there.
    const life = input.lifetime ?? (input.action ? lifetime * 2 : lifetime)
    setToasts(list => [{ id, tone, title: input.title, body: input.body, lifetime: life, action: input.action }, ...list].slice(0, max))
    if (life > 0) {
      const timer: Timer = { left: life, since: 0 }
      timers.current.set(id, timer)
      // Pushed while paused, it waits with the rest.
      if (!holds.current) run(id, timer)
    }
    const text = spoken(input.title, input.body, input.action && (input.action.altText || input.action.label))
    if (text) announce(text, tone === 'danger' ? 'assertive' : 'polite')
    return id
  }, [lifetime, max, run, announce])
  const pause = useCallback(() => {
    if (holds.current++ > 0) return
    for (const timer of timers.current.values()) stop(timer)
    setPaused(true)
  }, [])
  const resume = useCallback(() => {
    if (!holds.current || --holds.current > 0) return
    for (const [id, timer] of timers.current) run(id, timer)
    setPaused(false)
  }, [run])

  const value = useMemo(() => ({ toasts, push, dismiss, clear, pause, resume, paused }), [toasts, push, dismiss, clear, pause, resume, paused])
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

// The queue and its actions; must be used inside a <ToastProvider>.
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast() needs a <ToastProvider> above it in the tree.')
  return context
}

export type ToasterProps = HTMLAttributes<HTMLDivElement> & {
  /** `inline` stacks the toasts in place; `fixed` pins them to a corner of the viewport, above everything but tooltips. */
  position?: 'inline' | 'fixed'
  /** The corner a fixed Toaster sits in. `start` and `end` follow the text direction: `bottom-end` is the bottom right of a left-to-right page. Ignored inline. */
  placement?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
  /**
   * The region's accessible name.
   * @default messages.notifications ('Notifications')
   */
  label?: string
  /** Shown while the queue is empty. */
  empty?: ReactNode
}

// Renders the provider's queue, newest first. While the pointer is over it or
// focus is inside it, every timer and timer bar holds, and they run on with the
// time they had left once both have gone (WCAG 2.2.1).
export const Toaster = forwardRef<HTMLDivElement, ToasterProps>(function Toaster(
  { position = 'inline', placement = 'bottom-end', label, empty, className, onPointerEnter, onPointerLeave, onFocus, onBlur, ...rest }, ref,
) {
  const { toasts, paused, dismiss, pause, resume } = useToast()
  const { messages } = useSlant()
  const own = useRef<HTMLDivElement>(null)
  const refs = useMergedRefs(own, ref)
  // Why the timers are held: the pointer is over the region, focus is inside it.
  const hold = useRef({ pointer: false, focus: false, held: false })
  const sync = useCallback(() => {
    const state = hold.current
    const next = state.pointer || state.focus
    if (next === state.held) return
    state.held = next
    if (next) pause()
    else resume()
  }, [pause, resume])

  // A toast holding focus can leave without a blur reaching React (dismissed,
  // dropped off the queue, cleared), so the focus hold is checked when the queue changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-checked whenever the queue changes
  useEffect(() => {
    if (hold.current.focus && !own.current?.contains(document.activeElement)) { hold.current.focus = false; sync() }
  }, [toasts, sync])
  // Unmounting lets go of the hold, so the provider's timers run on.
  useEffect(() => () => { if (hold.current.held) { hold.current.held = false; resume() } }, [resume])

  return <div ref={refs} className={cx('sl-toasts', className)} data-position={position}
    data-placement={position === 'fixed' ? placement : undefined} role="region" aria-label={label ?? messages.notifications}
    onPointerEnter={event => { onPointerEnter?.(event); hold.current.pointer = true; sync() }}
    onPointerLeave={event => { onPointerLeave?.(event); hold.current.pointer = false; sync() }}
    onFocus={event => { onFocus?.(event); hold.current.focus = true; sync() }}
    onBlur={event => {
      onBlur?.(event)
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
      hold.current.focus = false
      sync()
    }}
    {...rest}>
    {!toasts.length && empty}
    {toasts.map(toast => {
      const name = spoken(toast.title)
      return <Toast key={toast.id} tone={toast.tone} title={toast.title} body={toast.body} lifetime={toast.lifetime} paused={paused}
        action={toast.action} dismissLabel={name ? messages.dismissNamed(name) : undefined} onDismiss={() => dismiss(toast.id)} />
    })}
  </div>
})

export type ToastProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The pixel's colour. */
  tone?: Tone
  /** The headline. */
  title: ReactNode
  /** A line or two under the title. */
  body?: ReactNode
  /** Called by the dismiss button, which shows only when this is given. */
  onDismiss?: () => void
  /**
   * The dismiss button's accessible name. A Toaster names it after the toast.
   * @default messages.dismiss ('Dismiss')
   */
  dismissLabel?: string
  /** Milliseconds the timer bar takes to run out; omitted or 0 hides the bar. */
  lifetime?: number
  /** Freezes the timer bar where it is. A Toaster sets it while its provider's timers are paused. */
  paused?: boolean
  /**
   * One thing to do about the news, such as Undo: a small button after the body, named by `label`. Pressing it calls
   * `onAction`, then `onDismiss`. `altText` is what a provider's announcement says for it; a toast you show yourself
   * is not announced.
   */
  action?: { label: string; onAction: () => void; altText?: string }
}

// One toast: a tone pixel, a title and body, an optional action, a dismiss
// button and a timer bar.
// It has no live role: the provider announces what it pushes through the
// root's announcer, and a role here would say it twice. A toast you show
// yourself, outside a provider, can take role="status" or role="alert".
export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { tone = 'neutral', title, body, onDismiss, dismissLabel, lifetime, paused, action, className, style, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-toast', className)} data-tone={tone} data-paused={paused ? '' : undefined}
    data-action={action ? '' : undefined}
    style={lifetime ? { '--sl-toast-life': `${lifetime}ms`, ...style } as CSSProperties : style} {...rest}>
    <Pixel className="sl-toast-pixel" tone={tone} />
    <div className="sl-toast-body">
      <Text variant="title">{title}</Text>
      {body && <Text muted>{body}</Text>}
    </div>
    {action && <Button className="sl-toast-action" size="sm" onClick={() => { action.onAction(); onDismiss?.() }}>{action.label}</Button>}
    {onDismiss && <DismissButton label={dismissLabel} onClick={onDismiss} />}
    {lifetime ? <span className="sl-toast-timer" aria-hidden="true" /> : null}
  </div>
})
