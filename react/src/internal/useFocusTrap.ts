import { useEffect, useRef, type RefObject } from 'react'
import { tabbables } from './utils'

// While enabled, Tab and Shift+Tab cycle inside the container, and focus
// starts on `initialFocus`, the first tabbable element, or the container
// itself. When it turns off, focus goes back to where it was before.
export function useFocusTrap(container: RefObject<HTMLElement | null>, { enabled, initialFocus, returnFocus = true }: {
  enabled: boolean
  initialFocus?: RefObject<HTMLElement | null>
  returnFocus?: boolean
}) {
  const initial = useRef(initialFocus)
  initial.current = initialFocus

  useEffect(() => {
    const element = container.current
    if (!enabled || !element) return
    const previous = document.activeElement as HTMLElement | null
    if (!element.contains(document.activeElement)) {
      const first = initial.current?.current ?? tabbables(element)[0] ?? element
      if (first === element && !element.hasAttribute('tabindex')) element.tabIndex = -1
      first.focus()
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const items = tabbables(element)
      if (!items.length) { event.preventDefault(); return }
      const first = items[0], last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || !element.contains(active))) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && (active === last || !element.contains(active))) { event.preventDefault(); first.focus() }
    }
    element.addEventListener('keydown', keydown)
    return () => {
      element.removeEventListener('keydown', keydown)
      if (returnFocus && previous?.isConnected) previous.focus()
    }
  }, [container, enabled, returnFocus])
}
