import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel } from '../internal'

export type BrandFieldProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * Faint construction lines extending from the centre mark.
   * @default true
   */
  guides?: boolean
  /** Names the artwork as an image; omitted, it is hidden decoration. */
  label?: string
}

// A still embossed pixel: no client measurement or animation is needed.
export const BrandField = forwardRef<HTMLDivElement, BrandFieldProps>(function BrandField(
  { guides = true, label, className, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-brand-field', className)} {...a11yLabel(label)} {...rest}>
    {guides && <svg className="sl-brand-field-guides" viewBox="-432 -288 864 576" fill="none" aria-hidden="true">
      <path d="M-432-36H432M-432 36H432M-36-288V288M36-288V288M-324-288 252 288M-252-288 324 288M-324 288 252-288M-252 288 324-288" />
    </svg>}
    <span className="sl-brand-field-mark" aria-hidden="true" />
  </div>
})
