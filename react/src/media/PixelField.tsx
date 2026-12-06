import { forwardRef, useEffect, useMemo, useRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel, useIsomorphicLayoutEffect, useMergedRefs, useMotionGate } from '../internal'

export type PixelFieldProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * Cells across.
   * @default 12
   */
  columns?: number
  /**
   * Cells down.
   * @default 12
   */
  rows?: number
  /**
   * The mark in each cell, all leaning back 9°: `pixel` is the slanted
   * rounded square, `line` a short slanted stroke, `cross` a small plus.
   * @default 'pixel'
   */
  shape?: 'pixel' | 'line' | 'cross'
  /**
   * `plane` lays the field on a plane tilted away from the viewer, as on
   * TUTN's home page; `flat` faces the viewer.
   * @default 'plane'
   */
  variant?: 'plane' | 'flat'
  /**
   * The pointer light's radius, as a fraction of the field's width. Cells
   * inside it lift and take the accent, the nearest the most; 0 turns the
   * light off.
   * @default 0.22
   */
  reach?: number
  /**
   * A press sends a ripple out across the field from where it lands.
   * @default true
   */
  ripple?: boolean
  /**
   * False holds the field still: the wave pauses where it is and the pointer
   * light and ripple stop. The field also pauses by itself off screen and in
   * a hidden tab.
   * @default true
   */
  running?: boolean
  /**
   * Names the field for screen readers (`role="img"` with this label).
   * Omitted, the field is decorative and `aria-hidden`.
   */
  label?: string
}

// A whole number of cells, at least one.
const cellCount = (value: number) => (Number.isFinite(value) ? Math.max(1, Math.round(value)) : 1)

// Rounded to three places, so unchanged cells are not written again.
const round = (value: number) => Math.round(value * 1000) / 1000

// A field of slanted pixels. A slow wave runs through it (CSS, delayed by each
// cell's --sl-wave, its column plus its row); cells near the pointer lift and
// take the accent (--sl-lift, written here, rAF-throttled); a press sends a
// ripple outward (--sl-ripple-delay grows with distance). The cells never
// move themselves, only their marks do, so their measured centres stay true
// until the page scrolls or resizes.
export const PixelField = forwardRef<HTMLDivElement, PixelFieldProps>(function PixelField(
  { columns = 12, rows = 12, shape = 'pixel', variant = 'plane', reach = 0.22, ripple = true, running = true, label, className, style, ...rest }, ref,
) {
  const root = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, root)
  const { running: live, reduced } = useMotionGate(root, { paused: !running })
  const across = cellCount(columns), down = cellCount(rows)
  const cells = useMemo(() => Array.from({ length: across * down }, (_, index) => index), [across, down])

  // Each cell's place in the wave, its column plus its row, is written once
  // the field mounts rather than inlined, which keeps a style attribute per
  // cell out of the server's HTML. Until then the field holds still. (A plain
  // effect: the layout-effect helper lives with the context and its strings,
  // which the home page's entry chunk would then carry.)
  useEffect(() => {
    const plane = root.current?.firstElementChild
    if (!plane) return
    Array.from(plane.children as HTMLCollectionOf<HTMLElement>).forEach((cell, index) => {
      cell.style.setProperty('--sl-wave', String((index % across) + Math.floor(index / across)))
    })
  }, [across, cells])

  // The painter reads whether the field is live from here, so pausing it
  // doesn't tear the listeners down (a pointer that arrives just before the
  // field starts is painted once it does).
  const liveRef = useRef(live)
  const repaint = useRef<() => void>(() => {})

  useEffect(() => {
    const field = root.current
    const plane = field?.firstElementChild
    // Under reduced motion nothing follows the pointer: the stylesheet draws the resting frame.
    if (!field || !plane || reduced) return
    const marks = Array.from(plane.children) as HTMLElement[]
    const lifts = marks.map(() => 0)
    let centres: { x: number; y: number }[] | null = null
    let width = 0
    let pointer: { x: number; y: number } | null = null
    let frame = 0

    // Screen positions include the plane's 3D tilt, so distances are what the eye sees.
    const measure = () => {
      width = field.getBoundingClientRect().width
      centres = marks.map(cell => {
        const box = cell.getBoundingClientRect()
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      })
      return centres
    }
    const paint = () => {
      frame = 0
      const lit = liveRef.current && pointer && reach > 0
      const points = lit ? centres ?? measure() : null
      const radius = Math.max(1, width * reach)
      marks.forEach((cell, index) => {
        let lift = 0
        if (points && pointer) {
          // A smoothstep falloff: a round, soft hill of light rather than a cone.
          const near = 1 - Math.hypot(points[index].x - pointer.x, points[index].y - pointer.y) / radius
          if (near > 0) lift = round(near * near * (3 - 2 * near))
        }
        if (lift === lifts[index]) return
        lifts[index] = lift
        cell.style.setProperty('--sl-lift', String(lift))
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }
    repaint.current = schedule

    // Entering, scrolling or resizing drops the measured centres; the next paint measures again.
    const reset = () => { centres = null }
    const move = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      schedule()
    }
    const leave = () => { pointer = null; schedule() }
    const press = (event: PointerEvent) => {
      move(event)
      if (!ripple || !liveRef.current || event.button > 0) return
      const points = centres ?? measure()
      const span = Math.max(1, width)
      marks.forEach((cell, index) => {
        const distance = Math.hypot(points[index].x - event.clientX, points[index].y - event.clientY)
        // About 0.84s to cross the whole field, whatever its size.
        cell.style.setProperty('--sl-ripple-delay', `${Math.round((distance / span) * 840)}ms`)
        cell.removeAttribute('data-ripple')
      })
      // Reading layout here flushes the removal, so the ripple starts over on every press.
      if (field.offsetWidth >= 0) for (const cell of marks) cell.setAttribute('data-ripple', '')
    }

    // One signal removes every listener below.
    const listeners = new AbortController()
    const { signal } = listeners
    field.addEventListener('pointerenter', reset, { signal })
    field.addEventListener('pointermove', move, { signal })
    field.addEventListener('pointerdown', press, { signal })
    field.addEventListener('pointerleave', leave, { signal })
    field.addEventListener('pointercancel', leave, { signal })
    window.addEventListener('scroll', reset, { capture: true, passive: true, signal })
    window.addEventListener('resize', reset, { signal })
    return () => {
      cancelAnimationFrame(frame)
      repaint.current = () => {}
      listeners.abort()
      for (const cell of marks) {
        cell.style.removeProperty('--sl-lift')
        cell.removeAttribute('data-ripple')
      }
    }
  }, [reduced, reach, ripple, cells])

  // The handlers read liveRef, so it changes in the same commit that writes
  // data-running: a press or move that follows the attribute is never dropped.
  useIsomorphicLayoutEffect(() => { liveRef.current = live }, [live])
  // Starting or pausing repaints: the light comes on under a waiting pointer,
  // or eases out when the field stops.
  useEffect(() => {
    repaint.current()
  }, [live])

  return <div ref={mergedRef} className={cx('sl-pixel-field', className)} data-variant={variant} data-shape={shape} data-running={live ? '' : undefined}
    style={{ '--sl-pixel-field-columns': across, '--sl-pixel-field-rows': down, ...style } as CSSProperties} {...a11yLabel(label)} {...rest}>
    <div className="sl-pixel-field-plane">
      {cells.map(cell => <span key={cell} className="sl-pixel-field-cell" />)}
    </div>
  </div>
})
