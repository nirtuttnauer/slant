import { forwardRef, useId, useMemo, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { safeId, useFinePointer, useIsomorphicLayoutEffect, useMergedRefs, useMotionGate, useSlant } from '../internal'
import { Button, VisuallyHidden } from '../primitives'
import { pixelText } from './pixelFont'

export type NotFoundProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /**
   * The code drawn in slanted pixels, and read first in the heading. Digits
   * and the letters A–Z draw (lowercase as capitals); any other character
   * leaves a gap.
   * @default '404'
   */
  code?: string
  /**
   * The heading, after the code: screen readers hear "404: Page not found".
   * @default messages.notFound
   */
  title?: ReactNode
  /** A line under the heading: what happened, or what to try next. */
  description?: ReactNode
  /**
   * Replaces the default link: a router's Link inside a Button, or a row of
   * buttons. `null` leaves no action.
   */
  action?: ReactNode
  /**
   * Where the default action, a primary Button rendered as a link, goes.
   * @default '/'
   */
  href?: string
  /**
   * The default action's text.
   * @default messages.goHome
   */
  actionLabel?: string
  /**
   * The heading's level: 1 for a page of its own, 2 or 3 inside a page that
   * already has a heading above it.
   * @default 1
   */
  headingLevel?: 1 | 2 | 3
  /**
   * False holds the shimmer and stops pixels moving from the pointer. Off
   * screen, in a hidden tab and under reduced motion they stop on their own.
   * @default true
   */
  running?: boolean
}

// How far the pointer's push reaches, and how far it moves the nearest
// pixel, in pixel widths.
const reach = 5, strongest = 1.8

// An error page's heart: the code as a grid of slanted pixels, a heading that
// reads the code first, a line of help and a way out. With a mouse, pixels
// near the pointer move out of its way and settle back as it leaves; a soft
// band of light crosses the code now and then. Both stop off screen, and
// under reduced motion or on a touch screen the code stands still and whole.
export const NotFound = forwardRef<HTMLElement, NotFoundProps>(function NotFound({
  code = '404', title, description, action, href = '/', actionLabel, headingLevel = 1, running: runningProp = true, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const root = useRef<HTMLElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const grid = useRef<HTMLDivElement>(null)
  const { running } = useMotionGate(root, { paused: !runningProp })
  const fine = useFinePointer()
  const headingId = safeId('sl-not-found', useId())
  const text = useMemo(() => pixelText(code), [code])
  const pushes = running && fine
  const Heading = `h${headingLevel}` as const

  // The pointer's push: each lit pixel's offset away from the pointer, more
  // the closer it is, written as --sl-push-x/y for a CSS transition to follow.
  // Centres are measured once and forgotten on scroll and resize; the pixels'
  // boxes never move (only their drawn ::after does), so they stay true.
  // A layout effect, so the listeners are in place in the same commit that
  // writes data-running: a move that follows the attribute is never missed.
  useIsomorphicLayoutEffect(() => {
    // A new code redraws the grid, so the pixels are found again.
    const element = root.current, board = grid.current
    if (!pushes || !element || !board || !text.columns) return
    const pixels = Array.from(board.querySelectorAll<HTMLElement>('.sl-not-found-pixel[data-lit]'))
    const home = '0,0'
    const written = pixels.map(() => home)
    let centres: { x: number; y: number }[] | null = null
    let size = 0
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    const measure = () => {
      centres = pixels.map(pixel => {
        const box = pixel.getBoundingClientRect()
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      })
      size = pixels[0]?.getBoundingClientRect().width ?? 0
    }
    // Tenths of a pixel; `|| 0` turns -0 into 0.
    const tenths = (value: number) => Math.round(value * 10) / 10 || 0
    const write = (pixel: HTMLElement, index: number, x: number, y: number) => {
      const [px, py] = [tenths(x), tenths(y)]
      const key = `${px},${py}`
      if (written[index] === key) return
      written[index] = key
      if (key === home) {
        pixel.style.removeProperty('--sl-push-x')
        pixel.style.removeProperty('--sl-push-y')
      } else {
        pixel.style.setProperty('--sl-push-x', `${px}px`)
        pixel.style.setProperty('--sl-push-y', `${py}px`)
      }
    }
    const paint = () => {
      frame = 0
      if (pointer && !centres) measure()
      const radius = size * reach
      pixels.forEach((pixel, index) => {
        let x = 0, y = 0
        const centre = centres?.[index]
        if (pointer && centre && radius > 0) {
          const dx = centre.x - pointer.x, dy = centre.y - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < radius) {
            const push = (1 - distance / radius) ** 2 * strongest * size
            // Right under the pointer there is no "away": lift it straight up.
            if (distance < 0.5) y = -push
            else { x = (dx / distance) * push; y = (dy / distance) * push }
          }
        }
        write(pixel, index, x, y)
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }
    const move = (event: PointerEvent) => {
      // A touch on a hybrid screen is not a hovering pointer.
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      schedule()
    }
    const leave = () => { pointer = null; schedule() }
    const forget = () => { centres = null }
    const resized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(forget)
    resized?.observe(board)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', forget, { passive: true, capture: true })
    window.addEventListener('resize', forget)
    return () => {
      cancelAnimationFrame(frame)
      resized?.disconnect()
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', forget, { capture: true })
      window.removeEventListener('resize', forget)
      // Paused or redrawn: every pixel goes home.
      pixels.forEach((pixel, index) => { write(pixel, index, 0, 0) })
    }
  }, [pushes, text])

  const way = action === undefined
    ? <Button asChild variant="primary"><a href={href}>{actionLabel ?? messages.goHome}</a></Button>
    : action
  // One cell per grid position, the lit ones carrying their diagonal for the shimmer's delay.
  const cells = text.cells.map((lit, index) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its place in the grid
    <span key={index} className="sl-not-found-pixel" data-lit={lit ? '' : undefined}
      style={lit ? { '--sl-wave': (index % text.columns) + Math.floor(index / text.columns) } as CSSProperties : undefined} />)

  return <section ref={rootRef} className={cx('sl-not-found', className)} aria-labelledby={headingId}
    data-running={running ? '' : undefined} {...rest}>
    {text.columns > 0 && <div className="sl-not-found-code" aria-hidden="true">
      <div ref={grid} className="sl-not-found-grid" style={{ '--sl-not-found-columns': text.columns } as CSSProperties}>{cells}</div>
    </div>}
    <Heading id={headingId} className="sl-not-found-title">
      {code && <VisuallyHidden>{code}: </VisuallyHidden>}{title ?? messages.notFound}
    </Heading>
    {description != null && description !== false && <p className="sl-not-found-description">{description}</p>}
    {way != null && way !== false && <div className="sl-not-found-action">{way}</div>}
  </section>
})
