import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import type { Tone } from '../theme'

export type PixelProps = HTMLAttributes<HTMLSpanElement> & {
  /** The colour; `current` paints it in the surrounding text colour. */
  tone?: Tone | 'current'
  /**
   * Width and height, in pixels.
   * @default 8
   */
  size?: number
}

// The slanted pixel, the kit's signature shape: a 9° backslant matching the
// TUTN logo. Decorative unless you pass aria attributes of your own.
export const Pixel = forwardRef<HTMLSpanElement, PixelProps>(function Pixel({ tone = 'accent', size, className, style, ...rest }, ref) {
  return <span ref={ref} className={cx('sl-pixel', className)} data-tone={tone} aria-hidden="true"
    style={size ? { width: size, height: size, ...style } : style} {...rest} />
})
