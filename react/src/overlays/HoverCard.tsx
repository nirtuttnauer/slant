import {
  createContext, forwardRef, useCallback, useContext, useId, useRef, useState,
  type ForwardedRef, type HTMLAttributes, type KeyboardEvent, type MutableRefObject, type ReactNode, type RefObject, type SyntheticEvent,
} from 'react'
import { cx } from '../cx'
import {
  Portal, PortalContainer, Slot, safeId, tabbables, useAnchor, useControllableState, useDismiss, useHoverIntent, useIsomorphicLayoutEffect,
  useMergedRefs, type Placement,
} from '../internal'

export type HoverCardProps = {
  /** Whether the card is open. Pass it with onOpenChange to control the card; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the card starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the card asks to open or close. */
  onOpenChange?: (open: boolean) => void
  /**
   * How long the pointer or keyboard focus rests on the trigger before the card opens, in milliseconds.
   * Skipped while another hover card is open or just after one closed.
   */
  openDelay?: number
  /** How long the card stays after the pointer leaves the trigger and the card, in milliseconds: time to cross the gap between them. */
  closeDelay?: number
  /**
   * The side of the trigger the card sits on, and the edge it lines up with. Start and end follow the
   * text direction. The card flips to the other side when this one lacks room, and slides along it to stay in view.
   */
  placement?: Placement
  /** The gap between the trigger and the card, in pixels. */
  offset?: number
  /** Never opens the card, and closes an open one. The trigger keeps working as itself. */
  disabled?: boolean
  /** HoverCard.Trigger and HoverCard.Content, at any depth. The hover card renders no element of its own. */
  children?: ReactNode
}
export type HoverCardTriggerProps = HTMLAttributes<HTMLElement> & {
  /**
   * Renders its single child (a link, a button) with the trigger's handlers, id and ref merged in, in place
   * of the span. The child keeps its own look and focus.
   */
  asChild?: boolean
}
export type HoverCardContentProps = HTMLAttributes<HTMLDivElement> & {
  /** The card's accessible name. Without it the card is named by its trigger's text. */
  label?: string
}

type HoverIntent = ReturnType<typeof useHoverIntent>
type HoverCardContextValue = {
  open: boolean
  hover: HoverIntent
  trigger: RefObject<HTMLElement>
  content: RefObject<HTMLDivElement>
  triggerId: string | undefined
  setTriggerId: (id: string | undefined) => void
  // Set while focus moves to the trigger on the card's own account (Escape,
  // a close with focus inside), so the move doesn't ask the card to open again.
  quiet: MutableRefObject<boolean>
  placement: Placement
  offset: number
}
const HoverCardContext = createContext<HoverCardContextValue | null>(null)

function useHoverCard(part: string) {
  const card = useContext(HoverCardContext)
  if (!card) throw new Error(`${part} renders inside a <HoverCard>.`)
  return card
}

// The caller's handler first; a preventDefault in it skips the card's own.
function chain<E extends SyntheticEvent>(theirs: ((event: E) => void) | undefined, ours: (event: E) => void) {
  return (event: E) => {
    theirs?.(event)
    if (!event.defaultPrevented) ours(event)
  }
}

// Focus on the trigger, without the move counting as a request to open.
function focusTrigger(trigger: HTMLElement | null, quiet: MutableRefObject<boolean>) {
  quiet.current = true
  try {
    trigger?.focus()
  } finally {
    quiet.current = false
  }
}

// What the pointer rests on, or keyboard focus lands on: a span by default,
// or its child with asChild. It is the anchor and where focus returns. Your
// handlers run first, and a preventDefault in one skips the card's own.
const Trigger = forwardRef<HTMLElement, HoverCardTriggerProps>(function HoverCardTrigger({
  asChild = false, id, className, tabIndex, onPointerEnter, onPointerLeave, onFocus, onBlur, onPointerDownCapture, onClickCapture, onKeyDown, ...rest
}, ref) {
  const { open, hover, trigger, content, quiet, setTriggerId } = useHoverCard('HoverCard.Trigger')
  const generated = safeId(useId(), 'hover-card')
  const merged = useMergedRefs(ref, trigger)
  // The id the element ended up with (with asChild, the child's own wins), so
  // the card can be named by it.
  useIsomorphicLayoutEffect(() => { setTriggerId(trigger.current?.id || undefined) })
  useIsomorphicLayoutEffect(() => () => setTriggerId(undefined), [setTriggerId])

  // A press settles it: following the link closes the card and drops a pending
  // open. Captured, so a router link's preventDefault on click can't skip it.
  const press = () => hover.close()
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    // Escape before the card shows drops the pending open; once it shows, the card answers Escape itself.
    if (event.key === 'Escape' && !open) hover.cancel()
    // The open card sits right after its trigger in the tab order, though it
    // renders at the end of the page: Tab moves into it.
    if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || !open || !content.current) return
    const first = tabbables(content.current)[0]
    if (!first) return
    event.preventDefault()
    first.focus()
  }

  const Element = asChild ? Slot : 'span'
  return <Element ref={merged} {...rest} id={id ?? generated}
    // A bare span takes focus itself; a child keeps its own look and tab stop.
    className={asChild ? className : cx('sl-hover-card-trigger', className)}
    tabIndex={asChild ? tabIndex : (tabIndex ?? 0)}
    onPointerEnter={chain(onPointerEnter, hover.trigger.onPointerEnter)}
    onPointerLeave={chain(onPointerLeave, hover.trigger.onPointerLeave)}
    onFocus={chain(onFocus, event => { if (!quiet.current) hover.trigger.onFocus(event) })}
    onBlur={chain(onBlur, hover.trigger.onBlur)}
    onPointerDownCapture={chain(onPointerDownCapture, press)}
    onClickCapture={chain(onClickCapture, press)}
    onKeyDown={keys} />
})

type PanelProps = HoverCardContentProps & { forwarded: ForwardedRef<HTMLDivElement> }

// The open card: portaled, anchored to the trigger, closed by Escape or a
// press outside. Focus stays where it is when it opens; Tab from the trigger
// moves in, and Tab past the last stop moves on to what follows the trigger.
function HoverCardPanel({
  forwarded, label, className, onKeyDown, onPointerEnter, onPointerLeave, onFocus, onBlur, children, ...rest
}: PanelProps) {
  const { hover, trigger, content, triggerId, quiet, placement, offset } = useHoverCard('HoverCard.Content')
  const container = useContext(PortalContainer)
  const panel = useRef<HTMLDivElement>(null)
  // Layers opened inside the card (a Tooltip, a Menu) portal into the card's
  // own host, so a press or focus in one counts as inside. The host, not the
  // card: the card rises in with a transform, which would make it the
  // containing block of their fixed boxes.
  const host = useRef<HTMLElement | null>(null)
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const hold = useCallback((node: HTMLDivElement | null) => {
    host.current = node?.parentElement ?? null
    setLayer(host.current)
  }, [])
  const ref = useMergedRefs(forwarded, panel, content, hold)
  useAnchor({ open: true, anchor: trigger, floating: panel, placement, offset })
  // Escape closes it and leaves focus on the trigger (bringing it back from
  // inside the card). A press outside closes it too. Focus leaving closes it
  // through the hover intent, and only once it has left both the trigger and
  // the card, with the pointer on neither.
  useDismiss({
    open: true, inside: [panel, host, trigger], focusOut: false,
    onDismiss: reason => {
      if (reason === 'escape' && host.current?.contains(document.activeElement)) focusTrigger(trigger.current, quiet)
      hover.close()
    },
  })
  // Closing with focus still inside (a controlled `open` turned off) hands it
  // to the trigger rather than dropping it on the body. The trigger as it was
  // on opening: in the commit that closes the card, an asChild trigger's ref
  // can be between its old callback and its new one.
  useIsomorphicLayoutEffect(() => {
    const element = host.current, opener = trigger.current
    return () => {
      if (!element?.contains(document.activeElement)) return
      const target = trigger.current ?? opener
      if (target?.isConnected) focusTrigger(target, quiet)
    }
  }, [trigger, quiet])

  // Shift+Tab before the first stop goes back to the trigger, the card still
  // open. Tab past the last (or either with none) closes it and carries on
  // from the trigger, to the next tabbable element after it.
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    const element = panel.current, from = trigger.current
    if (event.defaultPrevented || event.key !== 'Tab' || !element || !from) return
    const items = tabbables(element), target = event.target as Node
    const edge = event.shiftKey ? items[0] : items[items.length - 1]
    const past = edge ? edge.compareDocumentPosition(target) & (event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING) : 0
    if (edge && target !== edge && !past) return
    if (event.shiftKey) {
      event.preventDefault()
      from.focus()
      return
    }
    // Inside a modal, the order is the modal's: the page around it is inert.
    const outside = host.current ?? element
    const order = tabbables(container ?? from.ownerDocument.body).filter(item => !outside.contains(item))
    const index = order.indexOf(from)
    const next = index < 0 ? undefined : order[index + 1]
    // With nothing beyond the trigger, focus it and let the browser's own Tab go on from there.
    if (next) {
      event.preventDefault()
      next.focus()
    } else focusTrigger(from, quiet)
    hover.close()
  }

  return <Portal>
    <div ref={ref} className={cx('sl-hover-card', className)} role="dialog" aria-label={label}
      aria-labelledby={label ? undefined : triggerId} {...rest} onKeyDown={keys}
      onPointerEnter={chain(onPointerEnter, hover.layer.onPointerEnter)}
      onPointerLeave={chain(onPointerLeave, hover.layer.onPointerLeave)}
      onFocus={chain(onFocus, hover.layer.onFocus)}
      onBlur={chain(onBlur, hover.layer.onBlur)}>
      <PortalContainer.Provider value={layer}>{children}</PortalContainer.Provider>
    </div>
  </Portal>
}

// The card. Rendered only while open; the ref, className, style and other
// attributes go on the card element (role="dialog").
const Content = forwardRef<HTMLDivElement, HoverCardContentProps>(function HoverCardContent(props, ref) {
  const { open } = useHoverCard('HoverCard.Content')
  return open ? <HoverCardPanel {...props} forwarded={ref} /> : null
})

// A rich preview of what its trigger points at, a person on a name, a commit
// on a hash, a page on a link, shown when the pointer rests on the trigger or
// keyboard focus lands on it. It stays while the pointer is on the trigger or
// the card, and the card can be hovered, selected and tabbed into. Touch never
// opens it, so it must only repeat what the trigger leads to. The root is a
// context provider and renders no element.
export const HoverCard = Object.assign(function HoverCard({
  open: openProp, defaultOpen = false, onOpenChange, openDelay = 500, closeDelay = 300, placement = 'bottom-start', offset = 6, disabled = false, children,
}: HoverCardProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const hover = useHoverIntent({ open, onOpenChange: setOpen, openDelay, closeDelay, disabled })
  const [triggerId, setTriggerId] = useState<string>()
  const trigger = useRef<HTMLElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const quiet = useRef(false)
  const context: HoverCardContextValue = {
    open: open && !disabled, hover, trigger, content, triggerId, setTriggerId, quiet, placement, offset,
  }
  return <HoverCardContext.Provider value={context}>{children}</HoverCardContext.Provider>
}, { Trigger, Content })
