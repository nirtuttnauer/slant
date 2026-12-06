import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { useSlant } from '../internal'

export type ReceiptItem = {
  /** A stable key for this line. */
  id: string
  label: ReactNode
  value?: ReactNode
}

export type ReceiptProps = Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> & {
  /** The receipt's heading and default accessible name. */
  title: ReactNode
  /** A short reference, date or category above the heading. */
  caption?: ReactNode
  description?: ReactNode
  /** Numbered lines, with optional values aligned at the end. */
  items: readonly ReceiptItem[]
  /** A summary value beneath the lines. */
  total?: ReactNode
  /**
   * Names the summary value.
   * @default messages.receiptTotal
   */
  totalLabel?: ReactNode
  /** Actions or a note below the summary. */
  footer?: ReactNode
}

// Only the paper layer is masked, so links and their focus rings stay intact.
export const Receipt = forwardRef<HTMLElement, ReceiptProps>(function Receipt(
  { title, caption, description, items, total, totalLabel, footer, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const titleId = useId()
  return <article ref={ref} className={cx('sl-receipt', className)} aria-labelledby={titleId} {...rest}>
    <header className="sl-receipt-header">
      <span className="sl-receipt-pixel" aria-hidden="true" />
      {caption !== undefined && <p className="sl-receipt-caption">{caption}</p>}
      <h3 id={titleId} className="sl-receipt-title">{title}</h3>
      {description !== undefined && <p className="sl-receipt-description">{description}</p>}
    </header>
    <ol className="sl-receipt-items">
      {items.map((item, index) => <li key={item.id} className="sl-receipt-item">
        <span className="sl-receipt-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <span className="sl-receipt-label">{item.label}</span>
        {item.value !== undefined && <>
          <span className="sl-receipt-leader" aria-hidden="true" />
          <span className="sl-receipt-value">{item.value}</span>
        </>}
      </li>)}
    </ol>
    {total !== undefined && <dl className="sl-receipt-total">
      <dt>{totalLabel ?? messages.receiptTotal}</dt><dd>{total}</dd>
    </dl>}
    {footer !== undefined && <div className="sl-receipt-footer">{footer}</div>}
  </article>
})
