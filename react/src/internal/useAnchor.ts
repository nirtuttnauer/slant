import { useRef, useState, type RefObject } from 'react'
import { useIsomorphicLayoutEffect } from './context'
import { clamp, isRtl } from './utils'

export type Side = 'top' | 'bottom' | 'left' | 'right'
export type Align = 'start' | 'center' | 'end'
export type Placement = Side | `${Side}-${Exclude<Align, 'center'>}`

export type AnchorOptions = {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  floating: RefObject<HTMLElement | null>
  // The side of the anchor to sit on, and how to line up along it. `start` and
  // `end` follow the text direction on top and bottom (default bottom-start).
  placement?: Placement
  // Gap between anchor and floating element, in pixels (default 6).
  offset?: number
  // Move to the opposite side when this one lacks room (default true).
  flip?: boolean
  // Slide along the side to stay inside the viewport (default true).
  shift?: boolean
  // Room kept from the viewport's edges, in pixels (default 8).
  padding?: number
  // At least as wide as the anchor (default false).
  matchWidth?: boolean
  // An arrow inside the floating element, pointed at the anchor's centre.
  arrow?: RefObject<HTMLElement | null>
}

const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

// Positions a floating element against an anchor with `position: fixed`, so
// it escapes overflow and scroll containers (render it in a Portal). It
// follows scrolling in any ancestor, resizes of either element and of the
// window, and writes `data-side` on the floating element. Returns the side
// it settled on.
export function useAnchor({
  open, anchor, floating, placement = 'bottom-start', offset = 6, flip = true, shift = true, padding = 8, matchWidth = false, arrow,
}: AnchorOptions) {
  const [settled, setSettled] = useState<Side>(placement.split('-')[0] as Side)
  const frame = useRef(0)

  useIsomorphicLayoutEffect(() => {
    const target = anchor.current, element = floating.current
    if (!open || !target || !element) return
    const [preferred, alignment = 'center'] = placement.split('-') as [Side, Align | undefined]

    const update = () => {
      const a = target.getBoundingClientRect()
      if (matchWidth) element.style.minWidth = `${a.width}px`
      // Measure it as it will sit: fixed (a static block in the portal spans
      // the body), from the left edge so its last spot can't squeeze its width.
      element.style.position = 'fixed'
      element.style.left = '0px'
      const f = element.getBoundingClientRect()
      const width = window.innerWidth, height = window.innerHeight
      const room: Record<Side, number> = { top: a.top, bottom: height - a.bottom, left: a.left, right: width - a.right }
      const need = (side: Side) => (side === 'top' || side === 'bottom' ? f.height : f.width) + offset + padding
      let side = preferred
      if (flip && room[side] < need(side) && room[opposite[side]] > room[side]) side = opposite[side]

      let x: number, y: number
      if (side === 'top' || side === 'bottom') {
        y = side === 'bottom' ? a.bottom + offset : a.top - f.height - offset
        const align = isRtl(target) && alignment !== 'center' ? (alignment === 'start' ? 'end' : 'start') : alignment
        x = align === 'start' ? a.left : align === 'end' ? a.right - f.width : a.left + (a.width - f.width) / 2
        if (shift) x = clamp(x, padding, Math.max(padding, width - f.width - padding))
      } else {
        x = side === 'right' ? a.right + offset : a.left - f.width - offset
        y = alignment === 'start' ? a.top : alignment === 'end' ? a.bottom - f.height : a.top + (a.height - f.height) / 2
        if (shift) y = clamp(y, padding, Math.max(padding, height - f.height - padding))
      }
      element.style.top = `${Math.round(y)}px`
      element.style.left = `${Math.round(x)}px`
      element.dataset.side = side
      if (arrow?.current) {
        const across = side === 'top' || side === 'bottom'
        const centre = across ? a.left + a.width / 2 - x : a.top + a.height / 2 - y
        arrow.current.style.setProperty('--sl-arrow', `${Math.round(clamp(centre, 8, (across ? f.width : f.height) - 8))}px`)
      }
      setSettled(side)
    }
    const schedule = () => {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(update)
    }

    update()
    const observer = new ResizeObserver(schedule)
    observer.observe(target)
    observer.observe(element)
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame.current)
      observer.disconnect()
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
    }
  }, [open, anchor, floating, placement, offset, flip, shift, padding, matchWidth, arrow])

  return { side: settled }
}
