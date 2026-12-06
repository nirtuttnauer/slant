import { forwardRef } from 'react'
import { cx } from '../cx'
import { Body, Close, Confirm, Footer, Modal, Title, type DialogProps } from './modal'

export type { DialogProps, DialogTitleProps, DialogBodyProps, DialogFooterProps, DialogCloseProps, DialogConfirmProps } from './modal'

// A modal dialog on the native <dialog> element: in the top layer above
// everything, with the rest of the page inert. Focus moves in on opening,
// Tab stays inside, and focus goes back where it was on closing; Escape and a
// press on the backdrop close it, and the page doesn't scroll behind it. It is
// always rendered (closed, the browser hides it), so its content keeps its
// state. With `acknowledge`, Confirm waits until the reader ticks the
// Footer's checkbox. The ref and other attributes go on the <dialog>.
export const Dialog = Object.assign(forwardRef<HTMLDialogElement, DialogProps>(function Dialog({ className, ...rest }, ref) {
  return <Modal ref={ref} className={cx('sl-dialog', className)} {...rest} />
}), { Title, Body, Footer, Close, Confirm })
