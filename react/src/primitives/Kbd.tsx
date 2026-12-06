import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'

export type KbdProps = HTMLAttributes<HTMLElement>

// A keyboard key or shortcut hint; the key goes in its children.
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd({ className, ...rest }, ref) {
  return <kbd ref={ref} className={cx('sl-kbd', className)} {...rest} />
})
