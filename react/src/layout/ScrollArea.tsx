import { forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { useIsomorphicLayoutEffect, useMergedRefs } from '../internal'

export type ScrollAreaProps = HTMLAttributes<HTMLDivElement> & {
  /** The direction the content scrolls in; the other axis is clipped. */
  orientation?: 'vertical' | 'horizontal' | 'both'
  /** Fades the edges where content is hidden past them. */
  fade?: boolean
  /** How far the fade reaches in from an edge, in pixels. */
  fadeSize?: number
  /** The region's accessible name. With it, the area is a `role="region"` landmark named by it. */
  label?: string
}

type Edges = { top: boolean; bottom: boolean; start: boolean; end: boolean }
const none: Edges = { top: false, bottom: false, start: false, end: false }
const same = (a: Edges, b: Edges) => a.top === b.top && a.bottom === b.bottom && a.start === b.start && a.end === b.end

// A scrolling div whose edges fade only where more content is hidden past
// them. It marks those edges with data-overflow-top/bottom/start/end (start
// and end are logical, so they follow the text direction), and the stylesheet
// turns them into a mask. While its content overflows it takes focus, so the
// keyboard can scroll it. The ref, className, style and other attributes go on
// the scrolling div itself.
export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { orientation = 'vertical', fade = true, fadeSize = 24, label, tabIndex, className, style, children, ...rest }, ref,
) {
  const viewport = useRef<HTMLDivElement>(null)
  const viewportRef = useMergedRefs(ref, viewport)
  const [edges, setEdges] = useState<Edges>(none)

  const measure = useCallback(() => {
    const element = viewport.current
    if (!element) return
    const vertical = orientation !== 'horizontal', horizontal = orientation !== 'vertical'
    // Under RTL scrollLeft is 0 at the start and negative toward the end, so
    // the distance from the start is its absolute value either way. A pixel of
    // slack absorbs fractional scroll positions.
    const x = Math.abs(element.scrollLeft)
    const next: Edges = {
      top: vertical && element.scrollTop >= 1,
      bottom: vertical && element.scrollTop + element.clientHeight < element.scrollHeight - 1,
      start: horizontal && x >= 1,
      end: horizontal && x + element.clientWidth < element.scrollWidth - 1,
    }
    setEdges(previous => same(previous, next) ? previous : next)
  }, [orientation])

  // The size observer and the content element it watches besides the viewport.
  const watched = useRef<{ observer?: ResizeObserver; child: Element | null }>({ child: null })

  // After every render, since the content may have changed with it: measure,
  // and watch the first child if it's a new element.
  useIsomorphicLayoutEffect(() => {
    const { observer, child } = watched.current
    const first = viewport.current?.firstElementChild ?? null
    if (observer && first !== child) {
      if (child) observer.unobserve(child)
      if (first) observer.observe(first)
      watched.current.child = first
    }
    measure()
  })

  // Scrolling, and the viewport or its content changing size, measure again
  // once a frame.
  useEffect(() => {
    const element = viewport.current
    if (!element) return
    let frame = 0
    const schedule = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure() }) }
    element.addEventListener('scroll', schedule, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule)
    const child = element.firstElementChild
    observer?.observe(element)
    if (child) observer?.observe(child)
    watched.current = { observer, child }
    return () => {
      element.removeEventListener('scroll', schedule)
      observer?.disconnect()
      watched.current = { child: null }
      cancelAnimationFrame(frame)
    }
  }, [measure])

  const overflows = edges.top || edges.bottom || edges.start || edges.end
  const region = label ? { role: 'region' as const, 'aria-label': label } : undefined
  return <div ref={viewportRef} className={cx('sl-scroll-area', className)} data-orientation={orientation} data-fade={fade ? '' : undefined}
    data-overflow-top={edges.top ? '' : undefined} data-overflow-bottom={edges.bottom ? '' : undefined}
    data-overflow-start={edges.start ? '' : undefined} data-overflow-end={edges.end ? '' : undefined}
    {...region} tabIndex={tabIndex ?? (overflows ? 0 : undefined)}
    style={{ '--sl-scroll-fade': `${fadeSize}px`, ...style } as CSSProperties} {...rest}>
    {children}
  </div>
})
