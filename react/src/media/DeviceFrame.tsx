import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { ScrollArea } from '../layout/ScrollArea'

export type DeviceFrameProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * A compact phone shell or a full-width browser window.
   * @default 'phone'
   */
  variant?: 'phone' | 'browser'
  /** A visible title in the decorative chrome. Name meaningful regions with aria-label and role. */
  title?: string
}

// The shell is decoration; the content stays live, focusable and readable.
export const DeviceFrame = forwardRef<HTMLDivElement, DeviceFrameProps>(function DeviceFrame(
  { variant = 'phone', title, className, children, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-device-frame', className)} data-variant={variant} {...rest}>
    <div className="sl-device-frame-chrome" aria-hidden="true">
      {variant === 'phone'
        ? <span className="sl-device-frame-speaker" />
        : <span className="sl-device-frame-dots"><span /><span /><span /></span>}
      {title && <span className="sl-device-frame-title">{title}</span>}
    </div>
    <ScrollArea className="sl-device-frame-viewport" orientation="both" fade={false}>{children}</ScrollArea>
  </div>
})
