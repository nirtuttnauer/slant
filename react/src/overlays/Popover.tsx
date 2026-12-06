import {
  createContext, forwardRef, useCallback, useContext, useId, useMemo, useRef, useState,
  type ForwardedRef, type HTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject,
} from 'react'
import { cx } from '../cx'
import {
  Portal, PortalContainer, safeId, tabbables, useAnchor, useControllableState, useDismiss, useIsomorphicLayoutEffect, useMergedRefs,
  type Placement,
} from '../internal'
import { Button, type ButtonProps } from '../primitives'

export type PopoverProps = {
  /** Whether the panel is open. Pass it with onOpenChange to control the popover; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the panel starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the popover opens or closes. */
  onOpenChange?: (open: boolean) => void
  /**
   * The side of the trigger the panel sits on, and the edge it lines up with. Start and end follow the
   * text direction. The panel flips to the other side when this one lacks room, and slides along it to stay in view.
   */
  placement?: Placement
  /** The gap between the trigger and the panel, in pixels. */
  offset?: number
  /** Popover.Trigger and Popover.Content, at any depth. The popover renders no element of its own. */
  children?: ReactNode
}
export type PopoverTriggerProps = ButtonProps
export type PopoverContentProps = HTMLAttributes<HTMLDivElement> & {
  /** The panel's accessible name. Without it the panel is named by its trigger's text. */
  label?: string
  /** The element to focus when the panel opens; by default the first tabbable element inside, else the panel itself. */
  initialFocus?: RefObject<HTMLElement | null>
}
export type PopoverCloseProps = ButtonProps

type PopoverContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  close: (focusTrigger: boolean) => void
  trigger: RefObject<HTMLButtonElement>
  triggerId: string | undefined
  setTriggerId: (id: string | undefined) => void
  contentId: string | undefined
  setContentId: (id: string | undefined) => void
  placement: Placement
  offset: number
}
const PopoverContext = createContext<PopoverContextValue | null>(null)

function usePopover(part: string) {
  const popover = useContext(PopoverContext)
  if (!popover) throw new Error(`${part} renders inside a <Popover>.`)
  return popover
}

// A part's id, the caller's or a generated one, reported to the root while the
// part is mounted, so the other part can point at it (the panel is named by
// the trigger, the trigger controls the panel).
function useReportedId(id: string | undefined, report: (id: string | undefined) => void) {
  const generated = safeId(useId(), 'popover')
  const resolved = id ?? generated
  useIsomorphicLayoutEffect(() => {
    report(resolved)
    return () => report(undefined)
  }, [resolved, report])
  return resolved
}

// The button that opens and closes the panel: a Slant Button, so every Button
// prop and asChild work. It is the anchor and where focus returns.
const Trigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(function PopoverTrigger({ id, onClick, ...rest }, ref) {
  const { open, setOpen, close, trigger, contentId, setTriggerId } = usePopover('Popover.Trigger')
  const triggerId = useReportedId(id, setTriggerId)
  const merged = useMergedRefs(ref, trigger)
  return <Button ref={merged} {...rest} id={triggerId} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? contentId : undefined}
    onClick={event => {
      onClick?.(event)
      if (event.defaultPrevented) return
      if (open) close(true)
      else setOpen(true)
    }} />
})

type PanelProps = PopoverContentProps & { forwarded: ForwardedRef<HTMLDivElement> }

// The open panel: portaled, anchored to the trigger, dismissed by Escape, a
// press outside or focus leaving. Mounted only while open, so its mount and
// unmount are the moments focus moves in and back out.
function PopoverPanel({ forwarded, label, initialFocus, id, className, onKeyDown, children, ...rest }: PanelProps) {
  const { close, trigger, triggerId, setContentId, placement, offset } = usePopover('Popover.Content')
  const container = useContext(PortalContainer)
  const panel = useRef<HTMLDivElement>(null)
  // Layers opened inside the panel (a Menu, a Tooltip, another Popover) portal
  // into the panel's own portal host, so a press or focus inside one of them
  // counts as inside. The host, not the panel: the panel rises in with a
  // transform, which would make it the containing block of their fixed boxes.
  const host = useRef<HTMLElement | null>(null)
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const hold = useCallback((node: HTMLDivElement | null) => {
    host.current = node?.parentElement ?? null
    setLayer(host.current)
  }, [])
  const ref = useMergedRefs(forwarded, panel, hold)
  const contentId = useReportedId(id, setContentId)
  useAnchor({ open: true, anchor: trigger, floating: panel, placement, offset })
  // Escape hands focus back to the trigger. A press outside leaves it where
  // the press put it, and focus leaving already went somewhere.
  useDismiss({ open: true, inside: [panel, host, trigger], onDismiss: reason => close(reason === 'escape') })

  // After useAnchor has placed the panel, focus moves in. Closing with focus
  // still inside (a press on nothing focusable, a controlled `open` turned
  // off) hands it to the trigger rather than dropping it on the body.
  useIsomorphicLayoutEffect(() => {
    const element = panel.current
    if (element) (initialFocus?.current ?? tabbables(element)[0] ?? element).focus()
    return () => { if (element?.contains(document.activeElement)) trigger.current?.focus() }
  }, [initialFocus, trigger])

  // Tab past the last tabbable element (Shift+Tab before the first, or either
  // with none) closes the panel and carries on from the trigger, as Menu does:
  // to the next tabbable element, or the previous with Shift. The portal then
  // costs nothing in the tab order. Inside, Tab moves as usual.
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    const element = panel.current, from = trigger.current
    if (event.defaultPrevented || event.key !== 'Tab' || !element || !from) return
    const items = tabbables(element), target = event.target as Node
    const edge = event.shiftKey ? items[0] : items[items.length - 1]
    const past = edge ? edge.compareDocumentPosition(target) & (event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING) : 0
    if (edge && target !== edge && !past) return
    // Inside a modal, the order is the modal's: the page around it is inert.
    const order = tabbables(container ?? from.ownerDocument.body).filter(item => !element.contains(item))
    const index = order.indexOf(from)
    const next = index < 0 ? undefined : order[index + (event.shiftKey ? -1 : 1)]
    // With nothing beyond the trigger, focus it and let the browser's own Tab go on from there.
    if (next) { event.preventDefault(); next.focus() } else from.focus()
    close(false)
  }

  return <Portal>
    <div ref={ref} id={contentId} className={cx('sl-popover', className)} role="dialog" aria-label={label}
      aria-labelledby={label ? undefined : triggerId} tabIndex={-1} {...rest} onKeyDown={keys}>
      <PortalContainer.Provider value={layer}>{children}</PortalContainer.Provider>
    </div>
  </Portal>
}

// The panel. Rendered only while the popover is open; the ref, className,
// style and other attributes go on the panel element.
const Content = forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(props, ref) {
  const { open } = usePopover('Popover.Content')
  return open ? <PopoverPanel {...props} forwarded={ref} /> : null
})

// A button inside the panel that closes it and returns focus to the trigger.
const Close = forwardRef<HTMLButtonElement, PopoverCloseProps>(function PopoverClose({ onClick, ...rest }, ref) {
  const { close } = usePopover('Popover.Close')
  return <Button ref={ref} {...rest} onClick={event => {
    onClick?.(event)
    if (!event.defaultPrevented) close(true)
  }} />
})

// A non-modal panel anchored to its trigger: filters, a share sheet, a short
// form. The panel renders in a portal, so no overflow or stacking context
// clips it, and it flips and slides to stay in view. Opening moves focus in;
// Escape, a press outside or focus leaving closes it, and Tab out of either
// end moves on as if the panel sat right after the trigger. The root is a
// context provider and renders no element.
export const Popover = Object.assign(function Popover({
  open: openProp, defaultOpen = false, onOpenChange, placement = 'bottom-start', offset = 6, children,
}: PopoverProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [triggerId, setTriggerId] = useState<string>()
  const [contentId, setContentId] = useState<string>()
  const trigger = useRef<HTMLButtonElement>(null)

  const close = useCallback((focusTrigger: boolean) => {
    setOpen(false)
    if (focusTrigger) trigger.current?.focus()
  }, [setOpen])
  const context = useMemo<PopoverContextValue>(() => ({
    open, setOpen, close, trigger, triggerId, setTriggerId, contentId, setContentId, placement, offset,
  }), [open, setOpen, close, triggerId, contentId, placement, offset])

  return <PopoverContext.Provider value={context}>{children}</PopoverContext.Provider>
}, { Trigger, Content, Close })
