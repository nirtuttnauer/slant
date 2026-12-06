import { useEffect, useState, type RefObject } from 'react'

// A media query's live answer. The first render (on the server, and the
// client's hydration pass) uses `initial`; the browser's value arrives in the
// effect, so server and client HTML agree.
export function useMediaQuery(query: string, initial = false) {
  const [matches, setMatches] = useState(initial)
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const media = matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

// True while the visitor asks for reduced motion.
export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)')

// True for a mouse or trackpad: a precise pointer that can hover. Touch
// screens and pens without hover answer false.
export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)')

export type MotionGateOptions = {
  // Holds the animation, whatever else is true (a pause button, a `running={false}` prop).
  paused?: boolean
  // How far outside the viewport the element still counts as on screen (default 120px).
  rootMargin?: string
}

// Whether an element's animation should run: it is on screen, the tab is
// visible, it is not paused, and reduced motion is off. Every motion component
// reads this, so animation stops off screen and in a hidden tab, and under
// reduced motion the component draws its resting frame instead. The first
// render reports "not running" on the server and the client alike.
export function useMotionGate(element: RefObject<Element | null>, { paused = false, rootMargin = '120px' }: MotionGateOptions = {}) {
  const reduced = useReducedMotion()
  const [inView, setInView] = useState(false)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const target = element.current
    const visibility = () => setVisible(document.visibilityState === 'visible')
    visibility()
    document.addEventListener('visibilitychange', visibility)
    // Without IntersectionObserver (old browsers, some test DOMs), treat the element as on screen.
    let observer: IntersectionObserver | undefined
    if (target && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin })
      observer.observe(target)
    } else setInView(true)
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', visibility) }
  }, [element, rootMargin])
  return { running: inView && visible && !paused && !reduced, inView, visible, reduced }
}
