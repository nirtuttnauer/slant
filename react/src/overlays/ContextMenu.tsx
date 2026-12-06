import {
  forwardRef, useCallback, useId, useMemo, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject,
} from 'react'
import { cx } from '../cx'
import { Portal, Slot, safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs } from '../internal'
import { Menu, MenuContext, MenuPopup, renderItems, type MenuContextValue, type MenuItem, type OpenFocus } from '../navigation/Menu'

export type ContextMenuProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> & {
  /** The menu's accessible name. */
  label: string
  /**
   * The entries as data, as Menu takes them: `{ id, label, kind?, checked?, disabled?, group?, textValue?, shortcut?,
   * keyshortcuts?, items? }` or `{ separator: true }`. An entry with `items` is a submenu.
   */
  items?: MenuItem[]
  /**
   * The compound form, after any `items`: ContextMenu.Item, ContextMenu.CheckboxItem, ContextMenu.RadioItem,
   * ContextMenu.Group, ContextMenu.Sub and ContextMenu.Separator.
   */
  menu?: ReactNode
  /** Called with the chosen item's id. Checkbox items keep the menu open; the rest close it. */
  onSelect: (id: string) => void
  /** Whether the menu is open. Pass it with onOpenChange to control it; leave it out and the menu keeps its own state. */
  open?: boolean
  /** Whether the menu starts open, when uncontrolled. Opened without a pointer, it hangs from the region. */
  defaultOpen?: boolean
  /** Called with the new state whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Leaves right-clicks and the menu keys to the browser, so its own context menu shows. `open` still opens this one. */
  disabled?: boolean
  /** Makes the single child the region, with the handlers, ref, className and other attributes merged onto it, instead of wrapping it in a div. */
  asChild?: boolean
  /** The region: a right-click anywhere in it, or Shift+F10 or the menu key on a focused element inside it, opens the menu. */
  children: ReactNode
}

type Point = { x: number; y: number }
// How the menu last opened: at a pointer's point, from an element (the key's
// target, or the element under the pointer that the point moves with), or
// from neither, when `open` turned on by itself. `count` remounts the list
// when a second right-click moves an open menu.
type Opening = { point?: Point; target?: HTMLElement; count: number }

// The element that has focus now, or `fallback` when nothing does.
function focused(fallback: HTMLElement | null) {
  const element = typeof document === 'undefined' ? null : document.activeElement
  return element instanceof HTMLElement && element !== element.ownerDocument.body ? element : fallback
}

// The open list is the browser's menu now: a right-click on it, or the menu
// key's own contextmenu event once focus is inside, shouldn't open the
// native one on top.
const swallow = (event: MouseEvent) => event.preventDefault()

// The 0×0 point a right-click opened the menu at, for the list to hang from.
// It sits in a portal at `position: fixed`, so a transformed ancestor can't
// move it, and it moves with the element under the pointer when a container
// scrolls, so the menu stays with what was clicked. Rendered before the list,
// so it is in place when useAnchor measures.
function PointerMark({ mark, point, target }: { mark: RefObject<HTMLSpanElement>; point: Point; target?: HTMLElement }) {
  useIsomorphicLayoutEffect(() => {
    const element = mark.current
    if (!element) return
    const from = target?.getBoundingClientRect()
    const place = () => {
      const to = target?.isConnected ? target.getBoundingClientRect() : from
      element.style.left = `${point.x + (to && from ? to.left - from.left : 0)}px`
      element.style.top = `${point.y + (to && from ? to.top - from.top : 0)}px`
    }
    place()
    window.addEventListener('scroll', place, true)
    return () => window.removeEventListener('scroll', place, true)
  }, [mark, point, target])
  return <Portal><span ref={mark} className="sl-context-menu-point" aria-hidden /></Portal>
}

// Menu's list, opened from a region instead of a button: by a right-click (or
// a long press) at the pointer, or by Shift+F10 or the menu key below the
// focused element. The items, keys, submenus and portal are Menu's own; focus
// returns to the element that had it before the menu opened.
export const ContextMenu = Object.assign(forwardRef<HTMLDivElement, ContextMenuProps>(function ContextMenu({
  label, items, menu, onSelect, open: openProp, defaultOpen = false, onOpenChange, disabled = false, asChild = false,
  children, className, onContextMenu, onKeyDown, ...rest
}, ref) {
  const listId = safeId(useId(), 'context-menu')
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [active, setActive] = useState<string | null>(null)
  const [opening, setOpening] = useState<Opening>({ count: 0 })
  const region = useRef<HTMLElement>(null)
  const regionRef = useMergedRefs<HTMLElement>(ref, region)
  const mark = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('first')
  // The element focused before the menu opened: Escape and choosing return
  // focus to it, and Tab moves on from it.
  const origin = useRef<HTMLElement | null>(null)
  // When a key last opened the menu, to drop the contextmenu event some platforms send after it.
  const keyed = useRef(Number.NEGATIVE_INFINITY)
  const select = useRef(onSelect)
  select.current = onSelect

  // `open` turning on by itself hangs the menu from the region and returns
  // focus to whatever had it; turning off forgets the last opening.
  const [shown, setShown] = useState(false)
  if (open !== shown) {
    setShown(open)
    if (!open) setOpening(previous => ({ count: previous.count }))
    else if (!opening.target) origin.current = focused(region.current)
  }

  const close = useCallback((focusOrigin: boolean) => {
    setOpen(false)
    if (focusOrigin) origin.current?.focus()
  }, [setOpen])
  const context = useMemo<MenuContextValue>(() => ({
    active,
    activate: setActive,
    choose: (id, kind) => {
      select.current(id)
      if (kind !== 'checkbox') close(true)
    },
  }), [active, close])

  // Opening from an event remembers what has focus now: after a right-click,
  // that is whatever the press focused.
  const show = (target: HTMLElement | null, point?: Point) => {
    origin.current = focused(region.current)
    setOpening(previous => ({ point, target: target ?? undefined, count: previous.count + 1 }))
    setOpen(true)
  }
  const pointerOpen = (event: MouseEvent<HTMLDivElement>) => {
    onContextMenu?.(event)
    if (disabled || event.defaultPrevented) return
    event.preventDefault()
    if (event.timeStamp - keyed.current < 500) return
    show(event.target instanceof HTMLElement ? event.target : region.current, { x: event.clientX, y: event.clientY })
  }
  const keyOpen = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (disabled || event.defaultPrevented || !(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) return
    event.preventDefault()
    keyed.current = event.timeStamp
    show(event.target instanceof HTMLElement ? event.target : region.current)
  }

  // What the list hangs from: the pointer's point, the key's target, or the region.
  const target = useMemo(() => ({ current: opening.target ?? null }), [opening.target])
  const anchor = opening.point ? mark : opening.target ? target : region
  const regionProps = { ...rest, onContextMenu: pointerOpen, onKeyDown: keyOpen, 'data-open': open ? '' : undefined }

  return <>
    {asChild
      ? <Slot ref={regionRef} className={className} {...regionProps}>{children}</Slot>
      : <div ref={regionRef} className={cx('sl-context-menu', className)} {...regionProps}>{children}</div>}
    {open && <MenuContext.Provider value={context}>
      {opening.point && <PointerMark mark={mark} point={opening.point} target={opening.target} />}
      <MenuPopup key={opening.count} id={listId} label={label} placement="bottom-start" offset={opening.point ? 0 : undefined}
        trigger={origin} anchor={anchor} inside={[list]} list={list} intent={intent} onClose={close} onContextMenu={swallow}>
        {items && renderItems(items)}
        {menu}
      </MenuPopup>
    </MenuContext.Provider>}
  </>
}), { Item: Menu.Item, CheckboxItem: Menu.CheckboxItem, RadioItem: Menu.RadioItem, Group: Menu.Group, Separator: Menu.Separator, Sub: Menu.Sub })
