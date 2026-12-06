import { forwardRef, useEffect, useRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel, useMergedRefs, useMotionGate, useSlant } from '../internal'
import { createRibbonRenderer, type RibbonRenderer } from './ribbon'

export type GradientProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * Stepped columns, a soft pool of light, a bright edge, or a curved ribbon.
   * @default 'columns'
   */
  variant?: 'columns' | 'glow' | 'horizon' | 'ribbon'
  /**
   * A fine grain over the colour.
   * @default true
   */
  grain?: boolean
  /**
   * Dotted dividers between columns; ignored by other variants.
   * @default true
   */
  guides?: boolean
  /**
   * False holds the current frame. Motion also pauses off screen and in a
   * hidden tab; reduced motion shows the still artwork.
   * @default true
   */
  running?: boolean
  /** Names the artwork as an image; omitted, it is hidden decoration. */
  label?: string
}

// CSS draws the basic fields; the ribbon adds a shaded surface when available.
export const Gradient = forwardRef<HTMLDivElement, GradientProps>(function Gradient(
  { variant = 'columns', grain = true, guides = true, running = true, label, className, style, ...rest }, ref,
) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const ribbon = useRef<RibbonRenderer | null>(null)
  const mergedRef = useMergedRefs(ref, root)
  const { theme } = useSlant()
  const { running: live, reduced } = useMotionGate(root, { paused: !running, rootMargin: '0px' })
  useEffect(() => {
    if (variant !== 'ribbon' || reduced || !root.current || !canvas.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const painter = createRibbonRenderer(canvas.current, root.current)
    ribbon.current = painter
    return () => { painter?.dispose(); ribbon.current = null }
  }, [variant, reduced])
  useEffect(() => {
    ribbon.current?.update(grain)
    ribbon.current?.setRunning(live)
  }, [live, grain, theme, className, style, variant, reduced])
  return <div ref={mergedRef} className={cx('sl-gradient', className)} data-variant={variant}
    data-grain={grain ? '' : undefined} data-guides={guides ? '' : undefined}
    data-running={live ? '' : undefined} style={style} {...a11yLabel(label)} {...rest}>
    <div className="sl-gradient-field">
      {variant === 'columns' && Array.from({ length: 7 }, (_, index) => <span className="sl-gradient-column" key={index} />)}
    </div>
    {variant === 'ribbon' && <canvas ref={canvas} className="sl-gradient-canvas" aria-hidden="true" />}
  </div>
})
