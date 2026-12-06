import { forwardRef, Fragment, useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { useIsomorphicLayoutEffect, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Size } from '../theme'

export type CountdownProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * The moment it counts down to: a Date, a timestamp in milliseconds, or a string `new Date()` reads, such as an ISO
   * date. Required unless `from` is given, and it wins when both are. With neither, or an invalid date, it shows the
   * placeholder and never completes.
   */
  to?: Date | number | string
  /**
   * The moment it counts up from, as an elapsed-time clock (a build running, a call in progress), in the same forms
   * as `to`. Used only when there is no `to`. Before that moment it holds at zero. Counting up never completes, so
   * `onComplete` and `announce` don't apply.
   */
  from?: Date | number | string
  /** The timer's accessible name: what the time is until, e.g. "Sale ends in", or, counting up, what it measures, e.g. "Build running for". */
  label: string
  /**
   * Called once when the time left reaches zero, including on mount when `to`
   * has already passed. It is called again only after `to` moves into the
   * future and that time runs out too. Counting down only.
   */
  onComplete?: () => void
  /**
   * Stops the ticking and holds the time shown. `to` and `from` are fixed
   * moments, so on resume the display catches up with the clock; to pause a
   * duration instead, move the moment on by the time spent paused when you
   * resume: a later `to`, or a later `from`.
   */
  paused?: boolean
  /**
   * The groups shown. `auto` shows days only while the time is a day or more
   * and hours only while it is an hour or more. The others always show their
   * groups, the largest carrying the rest: `ms` reads 90:00 for an hour and a half.
   */
  units?: 'auto' | 'dhms' | 'hms' | 'ms'
  /** The digits: sm sits beside a line of text, md matches a StatCard's value, lg leads a panel. */
  size?: Size
  /**
   * Says "Time is up" (`messages.timeUp`) through the root's polite live
   * region when the countdown reaches zero while it is on screen. A countdown
   * that mounts already at zero stays quiet. Counting down only.
   */
  announce?: boolean
  /** The clock, in milliseconds since the epoch. Pass your own to drive it in tests or to sync with a server's time. */
  now?: () => number
}

// The time a moment reads as, in milliseconds; NaN for a string Date can't read.
const timeOf = (to: Date | number | string) => to instanceof Date ? to.getTime() : typeof to === 'number' ? to : new Date(to).getTime()

// Whole seconds as days, hours, minutes and seconds.
const partsOf = (seconds: number): [number, number, number, number] =>
  [Math.floor(seconds / 86_400), Math.floor(seconds % 86_400 / 3_600), Math.floor(seconds % 3_600 / 60), seconds % 60]

// The digit groups for a number of whole seconds, largest first.
function groupsOf(seconds: number, units: NonNullable<CountdownProps['units']>) {
  const [days, hours, minutes, rest] = partsOf(seconds)
  if (units === 'dhms') return [days, hours, minutes, rest]
  if (units === 'hms') return [Math.floor(seconds / 3_600), minutes, rest]
  if (units === 'ms') return [Math.floor(seconds / 60), rest]
  return days > 0 ? [days, hours, minutes, rest] : hours > 0 ? [hours, minutes, rest] : [minutes, rest]
}

const placeholderGroups = { auto: 2, dhms: 4, hms: 3, ms: 2 }

// A timer counting down to a moment, or, given only `from`, up from one. The
// digits are mono, two to a group, separated by a colon of two slanted pixels,
// and hidden from screen readers; a hidden line says the time in words ("2
// minutes, 5 seconds left", or "2 minutes, 5 seconds" counting up). Before it
// mounts it renders a stable placeholder (--:--), so a server render and
// hydration agree; then it ticks on each second boundary, and a countdown
// stops at zero. The digits keep their left-to-right order under RTL, as times
// do in RTL scripts; the timer itself sits at the inline start like any inline
// content.
export const Countdown = forwardRef<HTMLDivElement, CountdownProps>(function Countdown(
  { to, from, label, onComplete, paused = false, units = 'auto', size = 'md', announce = true, now = Date.now, className, ...rest }, ref,
) {
  const { messages, announce: speak } = useSlant()
  // Counting up: from a moment, when there is no moment to count down to.
  const up = to === undefined && from !== undefined
  const moment = to !== undefined ? timeOf(to) : from !== undefined ? timeOf(from) : Number.NaN
  // The whole seconds shown: left, rounded up so zero arrives at the moment
  // itself; or elapsed, rounded down so each second shows once it has passed.
  // Null until mounted, and for an invalid or missing moment.
  const [seconds, setSeconds] = useState<number | null>(null)

  // The latest clock and callback, so a new function each render does not
  // restart the timer.
  const clock = useRef(now)
  const complete = useRef(onComplete)
  useIsomorphicLayoutEffect(() => {
    clock.current = now
    complete.current = onComplete
  })

  // Read the clock now, then again just after each second boundary (until
  // zero, counting down). A layout effect, so the first painted frame already
  // shows the time.
  useIsomorphicLayoutEffect(() => {
    if (!Number.isFinite(moment)) { setSeconds(null); return }
    let timer: number | undefined
    const tick = () => {
      if (up) {
        const ms = clock.current() - moment
        setSeconds(Math.max(0, Math.floor(ms / 1000)))
        if (!paused) timer = window.setTimeout(tick, 1000 - ((ms % 1000) + 1000) % 1000)
        return
      }
      const ms = moment - clock.current()
      const left = Math.max(0, Math.ceil(ms / 1000))
      setSeconds(left)
      if (left > 0 && !paused) timer = window.setTimeout(tick, ms % 1000 || 1000)
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [moment, paused, up])

  // At zero, counting down: onComplete once per run, and the announcement only
  // when this countdown was seen above zero, so a deadline long past stays quiet.
  const running = useRef(false)
  const completed = useRef(false)
  useEffect(() => {
    if (seconds === null || up) return
    if (seconds > 0) { running.current = true; completed.current = false; return }
    if (completed.current) return
    completed.current = true
    complete.current?.()
    if (announce && running.current) speak(messages.timeUp)
    running.current = false
  }, [seconds, up, announce, speak, messages])

  const done = !up && seconds === 0
  const groups = seconds === null ? Array.from({ length: placeholderGroups[units] }, () => '--')
    : groupsOf(seconds, units).map(value => String(value).padStart(2, '0'))
  const said = seconds === null ? '' : up ? messages.timeElapsed(...partsOf(seconds))
    : done ? messages.timeUp : messages.timeLeft(...partsOf(seconds))

  return <div ref={ref} role="timer" aria-label={label} className={cx('sl-countdown', className)} data-size={size}
    data-done={done ? '' : undefined} data-paused={paused ? '' : undefined} {...rest}>
    <span className="sl-countdown-digits" aria-hidden="true">
      {groups.map((group, index) => <Fragment key={`${groups.length}-${index}`}>
        {index > 0 && <span className="sl-countdown-separator"><span className="sl-countdown-pixel" /><span className="sl-countdown-pixel" /></span>}
        {/* Keyed by its value, so a group that changes re-enters with a short tick. */}
        <span key={group} className="sl-countdown-group">{group}</span>
      </Fragment>)}
    </span>
    <VisuallyHidden>{said}</VisuallyHidden>
  </div>
})
