import {
  cloneElement, forwardRef, useCallback, useEffect, useId, useRef,
  type FocusEvent, type HTMLAttributes, type PointerEvent, type ReactElement, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { Portal, Slot, safeId, useAnchor, useControllableState, useDismiss, useMergedRefs, type Placement } from '../internal'

export type TooltipProps = Omit<HTMLAttributes<HTMLDivElement>, 'content' | 'children'> & {
  /** What the tooltip says: a short description of the trigger. It is added to the trigger's description, never used as its name. */
  content: ReactNode
  /**
   * The trigger: one element that takes a ref and pointer and focus handlers, such as a Button. It keeps
   * its own accessible name, so an icon-only trigger needs its own aria-label.
   */
  children: ReactElement
  /** The side of the trigger the tooltip sits on. It flips to the other side when this one lacks room. */
  placement?: Placement
  /**
   * How long the pointer or keyboard focus rests on the trigger before the tooltip shows, in
   * milliseconds. Skipped while another tooltip shows or just after one hid.
   */
  delay?: number
  /** Whether the tooltip shows. Pass it with onOpenChange to control it; leave it out and the tooltip keeps its own state. */
  open?: boolean
  /** Whether the tooltip starts shown, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the tooltip asks to show or hide. */
  onOpenChange?: (open: boolean) => void
  /** Never shows the tooltip. The trigger keeps its handlers and its description. */
  disabled?: boolean
}

// Shared by every tooltip, so a pointer moving along a toolbar never waits
// twice or sees two at once: the hide of the tooltip showing now, which the
// next one to show calls, and when a tooltip last hid. While one shows, or
// for `warm` ms after one hid, the next shows without its delay.
let showing: (() => void) | null = null
let hiddenAt = Number.NEGATIVE_INFINITY
const warm = 300
// Time the pointer has to cross from the trigger onto the tooltip, which stays
// while hovered (WCAG 1.4.13).
const grace = 100

// A short description of its trigger, shown on hover and on keyboard focus
// after a delay, and hidden on leave, blur, a press of the trigger or Escape.
// The tooltip element is always rendered (hidden while closed), so the
// trigger's aria-describedby always resolves. The ref, className, style and
// other attributes go on the tooltip element, not the trigger.
export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip({
  content, children, placement = 'top', delay = 500, open: openProp, defaultOpen = false, onOpenChange, disabled = false,
  id, className, onPointerEnter, onPointerLeave, ...rest
}, ref) {
  const generated = safeId(useId(), 'tooltip')
  const tooltipId = id ?? generated
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const shown = open && !disabled
  const trigger = useRef<HTMLElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const tipRef = useMergedRefs(ref, tip)
  const timer = useRef(0)

  const hide = useCallback(() => {
    window.clearTimeout(timer.current)
    setOpen(false)
  }, [setOpen])
  const after = (ms: number, action: () => void) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(action, ms)
  }
  const show = () => {
    window.clearTimeout(timer.current)
    if (disabled || open) return
    const reveal = () => {
      if (showing && showing !== hide) showing()
      setOpen(true)
    }
    if (showing || performance.now() - hiddenAt < warm) reveal()
    else after(delay, reveal)
  }

  useEffect(() => {
    if (!shown) return
    showing = hide
    return () => {
      if (showing === hide) showing = null
      hiddenAt = performance.now()
    }
  }, [shown, hide])
  // A pending show or hide goes with the tooltip.
  useEffect(() => () => window.clearTimeout(timer.current), [])

  useAnchor({ open: shown, anchor: trigger, floating: tip, placement })
  // Escape only, and only for the topmost layer: on a tooltip inside a menu
  // or dialog, Escape hides the tooltip and leaves the rest open.
  useDismiss({ open: shown, inside: [trigger, tip], escape: true, outsidePress: false, focusOut: false, onDismiss: hide })

  const described = cx((children.props as { 'aria-describedby'?: string })['aria-describedby'], tooltipId)
  return <>
    <Slot ref={trigger}
      // A touch has no hover; a long press is the platform's own gesture.
      onPointerEnter={(event: PointerEvent) => { if (event.pointerType !== 'touch') show() }}
      onPointerLeave={() => after(grace, hide)}
      // Only keyboard focus: focus from a click is not a request for help.
      onFocus={(event: FocusEvent) => { if ((event.target as Element).matches(':focus-visible')) show() }}
      onBlur={hide} onPointerDown={hide} onClick={hide}>
      {cloneElement(children, { 'aria-describedby': described })}
    </Slot>
    <Portal className="sl-tooltip-layer">
      <div ref={tipRef} id={tooltipId} role="tooltip" className={cx('sl-tooltip', className)} {...rest} hidden={!shown}
        onPointerEnter={event => { onPointerEnter?.(event); window.clearTimeout(timer.current) }}
        onPointerLeave={event => { onPointerLeave?.(event); after(grace, hide) }}>
        {content}
      </div>
    </Portal>
  </>
})
