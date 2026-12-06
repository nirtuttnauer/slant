import { useEffect } from 'react'

// How many overlays hold the lock, and the page's own styles to put back.
let holders = 0
let saved: { overflow: string; paddingInlineEnd: string } | null = null

// Stops the page scrolling while enabled (a modal is open), keeping the
// scrollbar's width as padding so the layout does not jump. Nested locks
// count, and the last one to release restores the page.
export function useScrollLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    if (holders++ === 0) {
      saved = { overflow: root.style.overflow, paddingInlineEnd: root.style.paddingInlineEnd }
      const scrollbar = window.innerWidth - root.clientWidth
      root.style.overflow = 'hidden'
      if (scrollbar > 0) root.style.paddingInlineEnd = `${scrollbar}px`
    }
    return () => {
      if (--holders === 0 && saved) {
        root.style.overflow = saved.overflow
        root.style.paddingInlineEnd = saved.paddingInlineEnd
        saved = null
      }
    }
  }, [enabled])
}
