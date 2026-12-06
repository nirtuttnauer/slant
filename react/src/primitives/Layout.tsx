import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export type StackProps = HTMLAttributes<HTMLElement> & {
  /**
   * Space between children, in pixels.
   * @default 10
   */
  gap?: number
  /** The element to render. */
  as?: 'div' | 'section' | 'form' | 'nav' | 'header' | 'footer' | 'ul' | 'li'
}

// Children in a column with a gap (10px by default).
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack({ gap, as: Element = 'div', className, style, ...rest }, ref) {
  return <Element ref={ref as never} className={cx('sl-stack', className)} style={gap === undefined ? style : { gap, ...style }} {...rest} />
})

export type RowProps = HTMLAttributes<HTMLElement> & {
  /**
   * Space between children, in pixels.
   * @default 8
   */
  gap?: number
  /**
   * Cross-axis alignment of the children.
   * @default 'center'
   */
  align?: 'start' | 'center' | 'end' | 'stretch'
  /**
   * How the children spread along the row.
   * @default 'start'
   */
  justify?: 'start' | 'center' | 'between' | 'end'
  /** Wraps onto more lines when the row runs out of room; `false` keeps one line. */
  wrap?: boolean
  /** The element to render. */
  as?: 'div' | 'section' | 'form' | 'nav' | 'header' | 'footer' | 'ul' | 'li'
}

// Children in a wrapping row, vertically centred, with a gap (8px by default).
export const Row = forwardRef<HTMLElement, RowProps>(function Row(
  { gap, align, justify, wrap = true, as: Element = 'div', className, style, ...rest }, ref,
) {
  return <Element ref={ref as never} className={cx('sl-row', className)} data-align={align} data-justify={justify} data-wrap={wrap ? undefined : 'nowrap'}
    style={gap === undefined ? style : { gap, ...style }} {...rest} />
})
