import { useCallback, useSyncExternalStore } from 'react'

// One clock per step for the whole page, so a hundred "12s ago" labels share
// a single timer and change in the same frame. Each clock ticks on the step's
// boundaries (every whole second, every whole minute) and stops while the
// page is hidden; showing the page again ticks at once.
type Clock = { now: number; listeners: Set<() => void>; timer: ReturnType<typeof setTimeout> | undefined }
const clocks = new Map<number, Clock>()

function clockFor(step: number) {
  let clock = clocks.get(step)
  if (!clock) {
    clock = { now: Date.now(), listeners: new Set(), timer: undefined }
    clocks.set(step, clock)
  }
  return clock
}

const hidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden'

function schedule(step: number, clock: Clock) {
  clearTimeout(clock.timer)
  clock.timer = undefined
  if (!clock.listeners.size || hidden()) return
  clock.timer = setTimeout(() => tick(step, clock), step - (Date.now() % step) + 5)
}

function tick(step: number, clock: Clock) {
  clock.now = Date.now()
  for (const listener of clock.listeners) listener()
  schedule(step, clock)
}

let watchingVisibility = false
function watchVisibility() {
  if (watchingVisibility || typeof document === 'undefined') return
  watchingVisibility = true
  document.addEventListener('visibilitychange', () => {
    for (const [step, clock] of clocks) {
      if (hidden()) schedule(step, clock)
      else if (clock.listeners.size) tick(step, clock)
    }
  })
}

const serverSnapshot = () => null

// The current time in milliseconds, updated every `step` ms (1000 by
// default), or null on the server and during hydration, so the first client
// render matches the server's; render a fixed fallback then, such as the
// absolute date. Pass `now` to read the time from your own clock (tests, a
// frozen demo): the shared clock still decides when to re-render, and each
// render returns `now()`.
export function useNow(step = 1000, now?: () => number): number | null {
  const subscribe = useCallback((listener: () => void) => {
    const clock = clockFor(step)
    watchVisibility()
    clock.listeners.add(listener)
    if (clock.listeners.size === 1) {
      // The clock slept with no one listening: bring it up to date first.
      clock.now = Date.now()
      listener()
      schedule(step, clock)
    }
    return () => {
      clock.listeners.delete(listener)
      if (!clock.listeners.size) schedule(step, clock)
    }
  }, [step])
  const snapshot = useCallback(() => clockFor(step).now, [step])
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot)
  return value === null ? null : now ? now() : value
}
