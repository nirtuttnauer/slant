import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type TicketProps = HTMLAttributes<HTMLDivElement> & {
  /** The visual at the inline start. It moves above the content in narrow containers. */
  media?: ReactNode
  /** An optional row below the content, for a code, metadata, barcode or actions. */
  footer?: ReactNode
}

// Two paper panels share a perforated seam with genuinely transparent notches.
export const Ticket = forwardRef<HTMLDivElement, TicketProps>(function Ticket(
  { media, footer, className, children, ...rest }, ref,
) {
  const hasMedia = media !== undefined && media !== null && media !== false
  const hasFooter = footer !== undefined && footer !== null && footer !== false
  return <div ref={ref} className={cx('sl-ticket', className)} data-media={hasMedia ? '' : undefined} {...rest}>
    <div className="sl-ticket-layout">
      {hasMedia && <div className="sl-ticket-media">{media}</div>}
      <div className="sl-ticket-body">
        <div className="sl-ticket-content">{children}</div>
        {hasFooter && <div className="sl-ticket-footer">{footer}</div>}
      </div>
    </div>
  </div>
})
