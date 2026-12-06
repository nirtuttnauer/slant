import {
  createContext, forwardRef, useContext, useId, useMemo, useRef, useState,
  type DialogHTMLAttributes, type HTMLAttributes, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode, type RefObject, type SyntheticEvent,
} from 'react'
import { cx } from '../cx'
// Straight from its file, so the overlays and forms indexes never import each other.
import { Checkbox } from '../forms/Checkbox'
import {
  FieldReset, PortalContainer, Slot, safeId, tabbables, useControllableState, useDismiss, useFocusTrap, useIsomorphicLayoutEffect, useMergedRefs, useScrollLock,
} from '../internal'
import { Button, type ButtonProps } from '../primitives'

// The modal behind Dialog and Drawer: a native <dialog> opened with
// showModal(), so the browser puts it in the top layer and makes the rest of
// the page inert. Not exported from the package; Dialog and Drawer are this
// with their own class names.

export type DialogProps = Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'role'> & {
  /** Whether it is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. */
  open?: boolean
  /**
   * Whether it starts open, when uncontrolled.
   * @default false
   */
  defaultOpen?: boolean
  /** Called with the new state whenever it opens or closes: the trigger, Escape, the backdrop, a Close part. */
  onOpenChange?: (open: boolean) => void
  /**
   * `alertdialog` for a question that must be answered: a press on the backdrop leaves it open, its Body
   * becomes its description, and the Footer's answers sit side by side in equal columns.
   * @default 'dialog'
   */
  role?: 'dialog' | 'alertdialog'
  /** The accessible name, when no Title names it. */
  label?: string
  /** The element to focus on opening. By default the first focusable element inside, else the panel itself. */
  initialFocus?: RefObject<HTMLElement | null>
  /**
   * An element that opens it when clicked (a Button, say), rendered just before it with
   * `aria-haspopup="dialog"`. Its own handlers run first. Without it, open it through `open`.
   */
  trigger?: ReactElement
  /** The content: Title, Body and Footer parts, or anything else. */
  children?: ReactNode
  /**
   * What the reader must tick before `Dialog.Confirm` answers, such as “I understand this deletes 14 files
   * for good”. The Footer shows it as a checkbox in its own row above the answers, and Confirm stays
   * unavailable until it is ticked. Meant for `role="alertdialog"`; it works on a plain dialog too.
   */
  acknowledge?: ReactNode
  /**
   * Whether the acknowledgement is ticked. Pass it with onAcknowledgedChange to control it; leave it out
   * and it keeps its own state, which goes back to `defaultAcknowledged` each time the dialog opens.
   */
  acknowledged?: boolean
  /**
   * Whether the acknowledgement is ticked on opening, when uncontrolled.
   * @default false
   */
  defaultAcknowledged?: boolean
  /** Called with the new state when the acknowledgement is ticked or unticked, and when opening resets it. */
  onAcknowledgedChange?: (acknowledged: boolean) => void
}

export type DialogTitleProps = HTMLAttributes<HTMLHeadingElement>
export type DialogBodyProps = HTMLAttributes<HTMLDivElement>
export type DialogFooterProps = HTMLAttributes<HTMLDivElement>
export type DialogCloseProps = ButtonProps
export type DialogConfirmProps = ButtonProps

type ModalContextValue = {
  element: HTMLDialogElement | null
  close: () => void
  setTitle: (id: string | undefined) => void
  setBody: (id: string | undefined) => void
  // The acknowledgement the Footer shows and Confirm waits for, when there is one.
  acknowledge: ReactNode
  acknowledged: boolean
  setAcknowledged: (acknowledged: boolean) => void
  // The id of the acknowledgement's text, which describes Confirm while it waits.
  acknowledgeId: string
}

const present = (node: ReactNode) => node !== undefined && node !== null && node !== false
const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined
export const ModalContext = createContext<ModalContextValue | null>(null)

// A point outside the element's border box: a press there landed on its ::backdrop.
const outside = (element: Element, x: number, y: number) => {
  const box = element.getBoundingClientRect()
  return x < box.left || x > box.right || y < box.top || y > box.bottom
}

export const Modal = forwardRef<HTMLDialogElement, DialogProps>(function Modal({
  open: openProp, defaultOpen = false, onOpenChange, role = 'dialog', label, initialFocus, trigger, children,
  acknowledge, acknowledged: acknowledgedProp, defaultAcknowledged = false, onAcknowledgedChange,
  onCancel, onClose, onPointerDown, onClick, ...rest
}, ref) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [acknowledged, setAcknowledged] = useControllableState({ value: acknowledgedProp, defaultValue: defaultAcknowledged, onChange: onAcknowledgedChange })
  const acknowledgeId = safeId(useId(), 'acknowledge')
  // Uncontrolled, each opening asks afresh: the box goes back to its default.
  const resetAcknowledged = useRef(() => {})
  resetAcknowledged.current = () => { if (acknowledgedProp === undefined) setAcknowledged(defaultAcknowledged) }
  useIsomorphicLayoutEffect(() => { if (open) resetAcknowledged.current() }, [open])
  const dialog = useRef<HTMLDialogElement>(null)
  // The element in state too, so the PortalContainer below updates once it mounts.
  const [element, setElement] = useState<HTMLDialogElement | null>(null)
  const dialogRef = useMergedRefs(ref, dialog, setElement)
  const opener = useRef<HTMLElement>(null)
  const initial = useRef(initialFocus)
  initial.current = initialFocus
  const pressed = useRef(false)
  const [titleId, setTitle] = useState<string>()
  const [bodyId, setBody] = useState<string>()
  // Bumped when the browser closed the dialog by itself, to bring it back in line with `open`.
  const [resync, setResync] = useState(0)

  // Opening: remember where focus was, show it modally, and move focus in.
  // Closing: hide it, and put focus back if that element is still in the page.
  // `resync` is a dependency only to run it again after a close the browser made.
  useIsomorphicLayoutEffect(() => {
    const node = dialog.current
    if (!open || !node) return
    const active = node.ownerDocument.activeElement as HTMLElement | null
    // Safari doesn't focus a button it clicks, so focus may still be on the body: return to the trigger then.
    const back = active && active !== node.ownerDocument.body ? active : opener.current
    if (!node.open) node.showModal()
    ;(initial.current?.current ?? tabbables(node)[0] ?? node).focus()
    return () => {
      if (node.open) node.close()
      if (back?.isConnected) back.focus()
    }
  }, [open, resync])

  // Focus is already inside when the trap starts, so it only keeps Tab there.
  useFocusTrap(dialog, { enabled: open, returnFocus: false })
  useScrollLock(open)
  // Escape is handled on keydown, whose default it prevents, so the browser
  // never sends its own `cancel`: dispatch that request ourselves, so the
  // caller can refuse it and the dialog stays open until `open` changes
  // (Chrome closes a dialog outright on a second Escape if `cancel` was
  // refused), and a menu or tooltip open inside answers Escape first.
  useDismiss({ open, inside: [dialog], escape: true, outsidePress: false, focusOut: false,
    onDismiss: () => dialog.current?.dispatchEvent(new Event('cancel', { cancelable: true })),
  })

  // Any other close request (a back gesture, an Escape that skipped the
  // document): the state decides, not the browser. The caller's onCancel runs
  // first and can refuse it with preventDefault.
  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    // React propagates cancel from nested dialogs even when the native event doesn't bubble.
    if (event.target !== event.currentTarget) return
    onCancel?.(event)
    const refused = event.defaultPrevented
    event.preventDefault()
    if (!refused) setOpen(false)
  }
  // Closed by the browser rather than through `open` (a <form method="dialog">,
  // a close() call): report it, and re-sync, which shows it again if a
  // controlling parent keeps it open.
  const closed = (event: SyntheticEvent<HTMLDialogElement>) => {
    onClose?.(event)
    if (!open || event.currentTarget.open) return
    setOpen(false)
    setResync(count => count + 1)
  }
  // The backdrop belongs to the dialog element, so a press on it targets the
  // dialog itself, outside its box. It must start and end there: a text
  // selection dragged out of the panel doesn't close it.
  const press = (event: PointerEvent<HTMLDialogElement>) => {
    onPointerDown?.(event)
    pressed.current = role === 'dialog' && event.target === event.currentTarget && outside(event.currentTarget, event.clientX, event.clientY)
  }
  const click = (event: MouseEvent<HTMLDialogElement>) => {
    onClick?.(event)
    const started = pressed.current
    pressed.current = false
    if (started && !event.defaultPrevented && event.target === event.currentTarget && outside(event.currentTarget, event.clientX, event.clientY)) setOpen(false)
  }

  const context = useMemo<ModalContextValue>(() => ({
    element, close: () => setOpen(false), setTitle, setBody, acknowledge, acknowledged, setAcknowledged, acknowledgeId,
  }), [element, setOpen, acknowledge, acknowledged, setAcknowledged, acknowledgeId])

  return <>
    {trigger && <Slot ref={opener} aria-haspopup="dialog" onClick={() => setOpen(true)}>{trigger}</Slot>}
    {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click is a press on the backdrop, whose keyboard path is Escape */}
    <dialog ref={dialogRef} tabIndex={-1} role={role === 'alertdialog' ? role : undefined}
      aria-label={label} aria-labelledby={label ? undefined : titleId} aria-describedby={role === 'alertdialog' ? bodyId : undefined}
      {...rest} onCancel={cancel} onClose={closed} onPointerDown={press} onClick={click}>
      <ModalContext.Provider value={context}>
        {/* Menus, popovers and tooltips inside render in here, in the top layer, not behind the inert page. */}
        <PortalContainer.Provider value={element}>{children}</PortalContainer.Provider>
      </ModalContext.Provider>
    </dialog>
  </>
})

// Registers a part's id with its modal while it is mounted.
function useRegister(register: ((id: string | undefined) => void) | undefined, id: string) {
  useIsomorphicLayoutEffect(() => {
    if (!register) return
    register(id)
    return () => register(undefined)
  }, [register, id])
}

// The heading that names the dialog (aria-labelledby).
export const Title = forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle({ id, className, ...rest }, ref) {
  const generated = safeId(useId(), 'title')
  useRegister(useContext(ModalContext)?.setTitle, id ?? generated)
  return <h2 ref={ref} id={id ?? generated} className={cx('sl-dialog-title', className)} {...rest} />
})

// The content, which scrolls when it is taller than the room left; an
// alertdialog's description (aria-describedby). While it scrolls with nothing
// focusable inside, it joins the tab order itself, so the keyboard can reach
// and scroll it.
export const Body = forwardRef<HTMLDivElement, DialogBodyProps>(function DialogBody({ id, className, ...rest }, ref) {
  const generated = safeId(useId(), 'body')
  useRegister(useContext(ModalContext)?.setBody, id ?? generated)
  const local = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(ref, local)
  const [scrollStop, setScrollStop] = useState(false)
  // After every render, as the content may have changed; a resize of the Body
  // or of anything in it (the dialog opening, text wrapping) measures again.
  useIsomorphicLayoutEffect(() => {
    const element = local.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () => setScrollStop(element.scrollHeight > element.clientHeight && tabbables(element).length === 0)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of Array.from(element.children)) observer.observe(child)
    return () => observer.disconnect()
  })
  return <div ref={merged} id={id ?? generated} className={cx('sl-dialog-body', className)} tabIndex={scrollStop ? 0 : undefined} {...rest} />
})

// The actions, at the inline end; an alertdialog's answers side by side.
// With an acknowledgement, its checkbox takes a row of its own above them,
// and the answers move into a row that keeps the footer's layout.
export const Footer = forwardRef<HTMLDivElement, DialogFooterProps>(function DialogFooter({ className, children, ...rest }, ref) {
  const modal = useContext(ModalContext)
  if (!modal || !present(modal.acknowledge)) return <div ref={ref} className={cx('sl-dialog-footer', className)} {...rest}>{children}</div>
  return <div ref={ref} className={cx('sl-dialog-footer', className)} data-acknowledge="" {...rest}>
    <div className="sl-dialog-acknowledge">
      {/* A Field around the dialog is not this box's. */}
      <FieldReset>
        <Checkbox checked={modal.acknowledged} onCheckedChange={modal.setAcknowledged}>
          <span id={modal.acknowledgeId}>{modal.acknowledge}</span>
        </Checkbox>
      </FieldReset>
    </div>
    <div className="sl-dialog-answers">{children}</div>
  </div>
})

// A Button that closes the dialog. The caller's onClick runs first and can
// keep it open with preventDefault.
export const Close = forwardRef<HTMLButtonElement, DialogCloseProps>(function DialogClose({ onClick, ...rest }, ref) {
  const modal = useContext(ModalContext)
  if (!modal) throw new Error('Dialog.Close renders inside a <Dialog> or <Drawer>.')
  return <Button ref={ref} {...rest} onClick={event => {
    onClick?.(event)
    if (!event.defaultPrevented) modal.close()
  }} />
})

// The answer that goes ahead: a primary Button that runs its onClick, then
// closes the dialog unless that prevented it. While an acknowledgement waits
// to be ticked it is aria-disabled, so it keeps its place in the tab order and
// says why (the acknowledgement describes it), but a press does nothing, not
// even submit a form.
export const Confirm = forwardRef<HTMLButtonElement, DialogConfirmProps>(function DialogConfirm(
  { variant = 'primary', onClick, 'aria-describedby': describedBy, ...rest }, ref,
) {
  const modal = useContext(ModalContext)
  if (!modal) throw new Error('Dialog.Confirm renders inside a <Dialog> or <Drawer>.')
  const waiting = present(modal.acknowledge) && !modal.acknowledged
  // Only while waiting: an explicit undefined would override a loading Button's own aria-disabled.
  const unavailable = waiting ? { 'aria-disabled': true } : undefined
  return <Button ref={ref} variant={variant} {...rest} {...unavailable} aria-describedby={join(waiting && modal.acknowledgeId, describedBy)} onClick={event => {
    if (waiting) { event.preventDefault(); return }
    onClick?.(event)
    if (!event.defaultPrevented) modal.close()
  }} />
})
