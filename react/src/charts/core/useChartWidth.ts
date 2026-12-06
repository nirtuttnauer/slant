import { useRef, useState, type RefObject } from 'react'
import { useIsomorphicLayoutEffect } from '../../internal'

// The plot's width in pixels, measured and kept current with a
// ResizeObserver, so the SVG draws at 1 unit = 1 pixel: crisp hairlines and
// text at its real size. Before the first measurement (and on the server)
// it is `fallback`.
export function useChartWidth<T extends HTMLElement>(fallback = 320): [RefObject<T>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const next = Math.round(element.getBoundingClientRect().width)
      if (next > 0) setWidth(next)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
