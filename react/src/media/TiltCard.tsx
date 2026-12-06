import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { clamp, useFinePointer, useMergedRefs, useReducedMotion } from '../internal'

export type TiltCardProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * How far the card leans at its edges, in degrees, on each axis.
   * @default 8
   */
  max?: number
  /**
   * A soft light on the surface that follows the pointer.
   * @default true
   */
  glare?: boolean
  /**
   * How much the card grows while it leans; 1 keeps its size.
   * @default 1.02
   */
  scale?: number
  /** Keeps the card flat and still, whatever the pointer does. */
  disabled?: boolean
}

export type TiltCardLayerProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * How far the layer lifts off the card while it leans, in pixels. About 6 to 36 reads well; text is best at 12 or under.
   * @default 20
   */
  depth?: number
}

const tiltProperties = ['--sl-tilt-x', '--sl-tilt-y'] as const
const glareProperties = ['--sl-glare-x', '--sl-glare-y'] as const

// Content that floats in front of a TiltCard while it leans, `depth` pixels
// forward, shifting a little against the tilt. Flat while the card is.
const TiltCardLayer = forwardRef<HTMLDivElement, TiltCardLayerProps>(function TiltCardLayer({ depth = 20, className, style, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-tilt-card-layer', className)} style={{ '--sl-tilt-depth': `${depth}px`, ...style } as CSSProperties} {...rest} />
})

// A card that leans toward a mouse or trackpad pointer: the side under it
// lifts, a soft light follows it, and TiltCard.Layer children float off the
// surface by their depth. It eases back flat when the pointer leaves. On a
// touch screen, under reduced motion or when disabled it is a plain, flat
// card, and keyboard focus never moves it: keep what matters in the content.
export const TiltCard = Object.assign(forwardRef<HTMLDivElement, TiltCardProps>(function TiltCard(
  { max = 8, glare = true, scale = 1.02, disabled = false, className, style, children, ...rest }, ref,
) {
  const root = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, root)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  const enabled = fine && !reduced && !disabled
  const [active, setActive] = useState(false)
  const limit = useRef(max)
  limit.current = max

  useEffect(() => {
    const element = root.current
    if (!element || !enabled) return
    let frame = 0
    let pointer: { x: number; y: number } | null = null
    // One measurement and one write per frame. The centre of the box holds
    // still while the card turns about it; the untransformed size scales the
    // pointer to -1…1 on each axis.
    const paint = () => {
      frame = 0
      if (!pointer) return
      const box = element.getBoundingClientRect()
      const x = clamp((pointer.x - (box.left + box.width / 2)) / (element.offsetWidth / 2 || 1), -1, 1)
      const y = clamp((pointer.y - (box.top + box.height / 2)) / (element.offsetHeight / 2 || 1), -1, 1)
      const tilt = Math.max(0, limit.current)
      // The side under the pointer comes forward: rotateX lifts the top for a
      // pointer above the centre, rotateY lifts the right for one to its right.
      element.style.setProperty('--sl-tilt-x', `${(y * tilt).toFixed(2)}deg`)
      element.style.setProperty('--sl-tilt-y', `${(-x * tilt).toFixed(2)}deg`)
      element.style.setProperty('--sl-glare-x', `${((x + 1) * 50).toFixed(1)}%`)
      element.style.setProperty('--sl-glare-y', `${((y + 1) * 50).toFixed(1)}%`)
      setActive(true)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointer = { x: event.clientX, y: event.clientY }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    // Back to flat; the light fades where it was.
    const leave = () => {
      pointer = null
      cancelAnimationFrame(frame)
      frame = 0
      for (const property of tiltProperties) element.style.removeProperty(property)
      setActive(false)
    }
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerleave', leave)
    return () => {
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerleave', leave)
      leave()
      for (const property of glareProperties) element.style.removeProperty(property)
    }
  }, [enabled])

  return <div ref={mergedRef} className={cx('sl-tilt-card', className)} data-active={enabled && active ? '' : undefined}
    style={{ '--sl-tilt-scale': String(scale), ...style } as CSSProperties} {...rest}>
    {children}
    {glare && <span className="sl-tilt-card-glare" aria-hidden="true" />}
  </div>
}), {
  /** Content lifted `depth` pixels off the card while it leans. */
  Layer: TiltCardLayer,
})
