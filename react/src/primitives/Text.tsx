import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export type TextProps = HTMLAttributes<HTMLElement> & {
  /** body: 13px copy · title: a 14px semibold heading · hint: 12px muted · label: uppercase mono · mono: 12px mono */
  variant?: 'body' | 'title' | 'hint' | 'label' | 'mono'
  /** The secondary text colour. */
  muted?: boolean
  /**
   * The element to render.
   * @default 'span' for label and mono, else 'p'
   */
  as?: 'p' | 'span' | 'div' | 'h2' | 'h3' | 'h4' | 'strong' | 'label' | 'time' | 'dt' | 'dd' | 'legend' | 'caption'
  /** The control a label names, with as="label". */
  htmlFor?: string
  /** The machine-readable date, with as="time". */
  dateTime?: string
}

// The kit's text styles. Inline variants (label, mono) default to a span, the rest to a paragraph.
export const Text = forwardRef<HTMLElement, TextProps>(function Text({ variant = 'body', muted, as, className, ...rest }, ref) {
  const Tag = as ?? (variant === 'label' || variant === 'mono' ? 'span' : 'p')
  return <Tag ref={ref as never} className={cx('sl-text', className)} data-variant={variant} data-muted={muted ? '' : undefined} {...rest} />
})
