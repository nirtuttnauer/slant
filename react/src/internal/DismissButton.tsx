import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '../cx'
import { XIcon } from '../icons'
import { Button } from '../primitives/Button'
import { useSlant } from './context'

export type DismissButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  // The accessible name; the root's `messages.dismiss` when omitted.
  label?: string
  size?: 'sm' | 'md'
}

// The ghost × button that closes an Alert, a Toast and, later, dialogs and
// drawers: one look, one default label. Import it from this file, not from
// ./index, which Button itself imports from.
export const DismissButton = forwardRef<HTMLButtonElement, DismissButtonProps>(function DismissButton(
  { label, size = 'sm', className, ...rest }, ref,
) {
  const { messages } = useSlant()
  return <Button ref={ref} variant="ghost" size={size} icon aria-label={label ?? messages.dismiss} className={cx('sl-dismiss', className)} {...rest}>
    <XIcon size={14} />
  </Button>
})
