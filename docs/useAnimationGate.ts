import type { RefObject } from 'react'
import { useMotionGate } from '../react/src/internal/useMotion'

// Whether an element's animation should run: it is on screen, the tab is
// visible, the visitor has not paused it, and reduced motion is off. The
// initial state is the same on the server and the client (nothing on screen,
// motion allowed); the browser's real values arrive in the effect. It is
// Slant's own gate (the one PixelField and the loaders' pages use), imported
// from the package source so the entry chunk carries one copy.
export function useAnimationGate(element: RefObject<Element | null>, paused: boolean) {
  const { running, inView, reduced } = useMotionGate(element, { paused })
  return { running, inView, reduced }
}
