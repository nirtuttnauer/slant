import { useCallback, useRef, useState } from 'react'

// One piece of state that a component either owns (uncontrolled, starting
// from `defaultValue`) or mirrors from a prop (controlled, whenever `value` is
// not undefined). The setter calls `onChange` only when the value changes, and
// in controlled mode it leaves the state to the caller. Every stateful Slant
// component goes through this, so they all switch modes the same way.
export function useControllableState<T>({ value, defaultValue, onChange }: {
  value: T | undefined
  defaultValue: T | (() => T)
  onChange?: (value: T) => void
}): [T, (next: T | ((previous: T) => T)) => void] {
  const [inner, setInner] = useState(defaultValue)
  const controlled = value !== undefined
  const current = controlled ? value : inner
  // The latest value and callback, so the setter stays stable across renders.
  const latest = useRef({ current, controlled, onChange })
  latest.current = { current, controlled, onChange }

  const set = useCallback((next: T | ((previous: T) => T)) => {
    const { current: previous, controlled: isControlled, onChange: notify } = latest.current
    const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next
    if (Object.is(resolved, previous)) return
    // Uncontrolled, the new value counts at once, so a second call in the same
    // event builds on it. Controlled, the value stays the prop until the parent
    // re-renders with a new one: a parent that turns a change down hears the
    // same request again next time.
    if (!isControlled) {
      setInner(resolved)
      latest.current.current = resolved
    }
    notify?.(resolved)
  }, [])

  return [current, set]
}
