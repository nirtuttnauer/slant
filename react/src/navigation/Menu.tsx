import {
  createContext, forwardRef, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type MouseEventHandler, type MutableRefObject, type ReactNode, type RefObject,
} from 'react'
import { cx } from '../cx'
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from '../icons'
import {
  Portal, isRtl, safeId, tabbables, useAnchor, useControllableState, useDismiss, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus,
  type Placement,
} from '../internal'
import { Button, type ButtonProps } from '../primitives'

export type MenuPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'

export type MenuEntry = {
  /** Passed to onSelect when the entry is chosen. */
  id: string
  /** The entry's content. */
  label: ReactNode
  /** `radio` and `checkbox` entries show their `checked` state. */
  kind?: 'item' | 'radio' | 'checkbox'
  /** Whether a radio or checkbox entry is on. */
  checked?: boolean
  /** Skipped by the arrow keys and typeahead; clicks are ignored. */
  disabled?: boolean
  /** Consecutive entries sharing a group are wrapped in a group with this accessible name. */
  group?: string
  /**
   * Makes the entry's group sticky, as Menu.Group's `sticky` does: its name shows as a heading that stays at the top of
   * a scrolling menu while the group's entries pass under it. Set it on any entry of the run; the whole group follows.
   */
  stickyGroup?: boolean
  /** The text typeahead matches, when the label is not plain text. */
  textValue?: string
  /** A shortcut shown at the entry's end (`⌘D`). Only a hint: hidden from assistive technology, it binds nothing. */
  shortcut?: string
  /** The shortcut you bind yourself, as `aria-keyshortcuts` spells it (`"Control+D"`). */
  keyshortcuts?: string
  /** Makes the entry a submenu: its label is the parent item, and these entries open beside it. */
  items?: MenuItem[]
}
export type MenuItem = MenuEntry | { separator: true }

type Kind = 'item' | 'radio' | 'checkbox'
// Where focus lands when the menu opens: the first enabled item, the last, or
// the checked radio item (falling back to the first). A submenu opened by
// hover leaves focus on its parent item.
export type OpenFocus = 'first' | 'last' | 'checked' | 'none'

// One list's state: its roving item, and choosing, which reaches the root.
export type MenuContextValue = {
  active: string | null
  activate: (id: string) => void
  choose: (id: string, kind: Kind) => void
}
export const MenuContext = createContext<MenuContextValue | null>(null)

// What a submenu shares with the menu it opens from: every element inside the
// tree (it adds its own list while open), and Tab, which closes the whole tree
// and moves on from the root's trigger.
type MenuTreeValue = { inside: RefObject<HTMLElement | null>[]; tabAway: (event: KeyboardEvent) => void }
const MenuTree = createContext<MenuTreeValue | null>(null)

const itemSelector = '.sl-menu-item'
const isEntry = (item: MenuItem): item is MenuEntry => !('separator' in item)

export function openingItem(list: HTMLElement, focus: OpenFocus) {
  const items = Array.from(list.querySelectorAll<HTMLElement>(itemSelector)).filter(item => item.getAttribute('aria-disabled') !== 'true')
  if (focus === 'last') return items[items.length - 1]
  const checked = focus === 'checked' ? items.find(item => item.getAttribute('role') === 'menuitemradio' && item.getAttribute('aria-checked') === 'true') : undefined
  return checked ?? items[0]
}

type ItemProps = Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> & {
  /** Passed to the menu's onSelect when the item is chosen. */
  id: string
  /** Skipped by the arrow keys and typeahead; clicks are ignored. */
  disabled?: boolean
  /** The text typeahead matches, when the item's content is not plain text. */
  textValue?: string
  /** A shortcut shown at the item's end (`⌘D`). Only a hint: hidden from assistive technology, it binds nothing. */
  shortcut?: string
  /** The shortcut you bind yourself, as `aria-keyshortcuts` spells it (`"Control+D"`). */
  keyshortcuts?: string
}
export type MenuItemProps = ItemProps
export type MenuCheckboxItemProps = ItemProps & {
  /** Whether the item is on. Choosing it calls onSelect and leaves the menu open. */
  checked?: boolean
}
export type MenuRadioItemProps = ItemProps & {
  /** Whether this is the chosen item of its group. Opening the menu lands on it. */
  checked?: boolean
}
export type MenuGroupProps = HTMLAttributes<HTMLDivElement> & {
  /** The group's accessible name. */
  label: string
  /**
   * Shows the label as a heading above the group's items that stays pinned to the top of a scrolling menu while they
   * pass under it, until the group's end pushes it out. Without it the label only names the group.
   */
  sticky?: boolean
}
export type MenuSeparatorProps = HTMLAttributes<HTMLDivElement>
export type MenuSubProps = Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> & {
  /** The parent item's content, which also names the submenu. */
  label: ReactNode
  /** The submenu's parts: Menu.Item, Menu.CheckboxItem, Menu.RadioItem, Menu.Group, Menu.Separator, or another Menu.Sub. */
  children?: ReactNode
  /** Skipped by the arrow keys and typeahead; the submenu never opens. */
  disabled?: boolean
  /** The text typeahead matches, when the label is not plain text. */
  textValue?: string
}

// Every item kind: the role, the check mark, the roving tab stop, and choosing.
// `elementId` is the element's id, for the one item that needs it (a submenu's parent).
const ItemBase = forwardRef<HTMLDivElement, ItemProps & { kind: Kind; checked?: boolean; elementId?: string }>(function MenuItemBase(
  { kind, id, checked, disabled, textValue, shortcut, keyshortcuts, elementId, className, children, onClick, onFocus, onPointerEnter, ...rest }, ref,
) {
  const menu = useContext(MenuContext)
  if (!menu) throw new Error('Menu items render inside a <Menu>.')
  const active = menu.active === id
  return <div ref={ref} id={elementId} className={cx('sl-menu-item', className)} {...rest}
    role={kind === 'radio' ? 'menuitemradio' : kind === 'checkbox' ? 'menuitemcheckbox' : 'menuitem'}
    aria-checked={kind === 'item' ? undefined : !!checked} aria-disabled={disabled || undefined} aria-keyshortcuts={keyshortcuts}
    tabIndex={active ? 0 : -1} data-active={active ? '' : undefined} data-label={textValue}
    onClick={event => { onClick?.(event); if (!disabled && !event.defaultPrevented) menu.choose(id, kind) }}
    onFocus={event => { onFocus?.(event); if (!disabled) menu.activate(id) }}
    onPointerEnter={event => { onPointerEnter?.(event); if (!disabled) event.currentTarget.focus() }}>
    {kind === 'radio' && <span className="sl-menu-check">{checked && <CheckIcon size={13} />}</span>}
    {kind === 'checkbox' && <span className="sl-menu-box">{checked && <CheckIcon size={11} />}</span>}
    {children}
    {shortcut && <span className="sl-menu-shortcut" aria-hidden>{shortcut}</span>}
  </div>
})

const Item = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(props, ref) {
  return <ItemBase ref={ref} {...props} kind="item" />
})
const CheckboxItem = forwardRef<HTMLDivElement, MenuCheckboxItemProps>(function MenuCheckboxItem(props, ref) {
  return <ItemBase ref={ref} {...props} kind="checkbox" />
})
const RadioItem = forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(props, ref) {
  return <ItemBase ref={ref} {...props} kind="radio" />
})
// A sticky group draws its label as a heading. The group keeps its name from
// aria-label, so the heading is hidden from assistive technology rather than
// read twice; it is never an item, so the arrows and typeahead pass it by.
const Group = forwardRef<HTMLDivElement, MenuGroupProps>(function MenuGroup({ label, sticky = false, className, children, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-menu-group', className)} role="group" aria-label={label} data-sticky={sticky ? '' : undefined} {...rest}>
    {sticky && <div className="sl-menu-group-label" aria-hidden>{label}</div>}
    {children}
  </div>
})
const Separator = forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator({ className, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-menu-separator', className)} role="separator" {...rest} />
})

// The `items` shorthand as parts: a run of entries sharing a group name goes
// into one labelled group (sticky when any of them says so), and an entry
// with items of its own is a submenu.
export function renderItems(items: MenuItem[]): ReactNode[] {
  const part = (entry: MenuEntry) => entry.items
    ? <Sub key={entry.id} label={entry.label} disabled={entry.disabled} textValue={entry.textValue}>{renderItems(entry.items)}</Sub>
    : <ItemBase key={entry.id} kind={entry.kind ?? 'item'} id={entry.id} checked={entry.checked} disabled={entry.disabled}
      textValue={entry.textValue} shortcut={entry.shortcut} keyshortcuts={entry.keyshortcuts}>{entry.label}</ItemBase>
  const nodes: ReactNode[] = []
  let index = 0
  while (index < items.length) {
    const item = items[index]
    if (!isEntry(item)) { nodes.push(<Separator key={`separator-${index}`} />); index++; continue }
    if (!item.group) { nodes.push(part(item)); index++; continue }
    const start = index, run: ReactNode[] = []
    let sticky = false
    while (index < items.length) {
      const next = items[index]
      if (!isEntry(next) || next.group !== item.group) break
      sticky = sticky || Boolean(next.stickyGroup)
      run.push(part(next))
      index++
    }
    nodes.push(<Group key={`group-${start}`} label={item.group} sticky={sticky}>{run}</Group>)
  }
  return nodes
}

type PopupProps = {
  id: string
  // The list's accessible name, or the id of the element that names it.
  label?: string
  labelledBy?: string
  placement: Placement
  // Where focus returns and Tab moves on from: Menu's button, ContextMenu's
  // remembered element, a submenu's parent item.
  trigger: RefObject<HTMLElement | null>
  // What the list hangs from (default the trigger), and how far away (useAnchor's default when left out).
  anchor?: RefObject<HTMLElement | null>
  offset?: number
  // What counts as inside the menu when it opens (default the list and the trigger).
  inside?: RefObject<HTMLElement | null>[]
  // Given to a submenu's popup: the tree it joins.
  tree?: MenuTreeValue
  // The list's tallest, in pixels: past it, the list scrolls (default no cap).
  maxHeight?: number
  list: RefObject<HTMLDivElement>
  intent: MutableRefObject<OpenFocus>
  onClose: (focusTrigger: boolean) => void
  onContextMenu?: MouseEventHandler<HTMLDivElement>
  children: ReactNode
}

// The open list: portaled to the body, anchored to the trigger, dismissed by
// Escape, a press outside or focus leaving. Mounted only while open, so its
// mount and unmount are the moments focus moves in and back out. A submenu's
// list is one too, inside the root's tree: it answers Escape and the arrow
// back, and leaves presses, focus and Tab to the root.
export function MenuPopup({
  id, label, labelledBy, placement, trigger, anchor = trigger, offset, inside, tree, maxHeight, list, intent, onClose, onContextMenu, children,
}: PopupProps) {
  const roving = useRovingFocus({ orientation: 'vertical', typeahead: true, selector: itemSelector })
  // Everything inside the menu: the list, the trigger (or what `inside`
  // names), and each open submenu's list. One live array that useDismiss
  // reads at event time, because a submenu opens without re-rendering this.
  const [own] = useState<RefObject<HTMLElement | null>[]>(() => [...(inside ?? [list, trigger])])
  useAnchor({ open: true, anchor, floating: list, placement, offset })
  // As the top layer, a submenu takes Escape; the root still owns the rest.
  useDismiss({ open: true, inside: tree?.inside ?? own, outsidePress: !tree, focusOut: !tree, onDismiss: reason => onClose(reason === 'escape') })

  // A submenu's list joins the tree before it takes focus, so the root
  // doesn't see focus leave.
  useIsomorphicLayoutEffect(() => {
    if (!tree) return
    tree.inside.push(list)
    return () => { tree.inside.splice(tree.inside.indexOf(list), 1) }
  }, [tree, list])

  // After useAnchor has placed the list, focus the item the opening asked
  // for. Closing with focus still inside (a controlled `open` turned off, a
  // press outside an open submenu) hands it to the trigger rather than
  // dropping it on the body.
  useIsomorphicLayoutEffect(() => {
    const element = list.current
    if (element && intent.current !== 'none') openingItem(element, intent.current)?.focus()
    intent.current = 'first'
    return () => {
      if ((tree ? [list] : own).some(ref => ref.current?.contains(document.activeElement))) trigger.current?.focus()
    }
  }, [list, trigger, intent, tree, own])

  // Tab closes the menu and carries on from the trigger, as if the list were
  // not there: to the next tabbable element, or the previous with Shift.
  const tabAway = (event: KeyboardEvent) => {
    const from = trigger.current
    if (!from) return
    const order = tabbables(from.ownerDocument.body).filter(element => element === from || !own.some(ref => ref.current?.contains(element)))
    const index = order.indexOf(from)
    const next = index < 0 ? undefined : order[index + (event.shiftKey ? -1 : 1)]
    // With nothing beyond the trigger, focus it and let the browser's own Tab go on from there.
    if (next) { event.preventDefault(); next.focus() } else from.focus()
    onClose(false)
  }
  const away = useRef(tabAway)
  away.current = tabAway
  const [shared] = useState<MenuTreeValue>(() => ({ inside: own, tabAway: event => away.current(event) }))

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    // A submenu's keys bubble here through React's tree; they are its own.
    if (!event.currentTarget.contains(event.target as Node)) return
    if (event.key === 'Tab') { (tree?.tabAway ?? tabAway)(event); return }
    // In a submenu, the arrow back towards the parent item closes it.
    if (tree && event.key === (isRtl(event.currentTarget) ? 'ArrowRight' : 'ArrowLeft')) { event.preventDefault(); onClose(true); return }
    roving.onKeyDown(event)
    if (event.defaultPrevented || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    ;(event.target as HTMLElement).closest<HTMLElement>(itemSelector)?.click()
  }

  const content = <div ref={list} id={id} className="sl-menu-list" role="menu" aria-label={label} aria-labelledby={labelledBy}
    tabIndex={-1} onKeyDown={keys} onContextMenu={onContextMenu}
    data-scroll={maxHeight === undefined ? undefined : ''} style={maxHeight === undefined ? undefined : { maxBlockSize: maxHeight }}>
    {children}
  </div>
  return <Portal>{tree ? content : <MenuTree.Provider value={shared}>{content}</MenuTree.Provider>}</Portal>
}

// An item that opens a nested menu beside it: ArrowRight (ArrowLeft in
// right-to-left), Enter, Space or a click opens it on its first item, and a
// short hover opens it with focus left on the item. Escape or the arrow back
// closes only it; another item of the parent list taking focus closes it too.
const Sub = forwardRef<HTMLDivElement, MenuSubProps>(function MenuSub(
  { label, disabled, textValue, children, onClick, onKeyDown, onPointerEnter, onPointerLeave, ...rest }, ref,
) {
  const parent = useContext(MenuContext)
  const tree = useContext(MenuTree)
  if (!parent || !tree) throw new Error('Menu items render inside a <Menu>.')
  const key = safeId(useId(), 'submenu')
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<Placement>('right-start')
  const [active, setActive] = useState<string | null>(null)
  const item = useRef<HTMLDivElement>(null)
  const itemRef = useMergedRefs(ref, item)
  const list = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('first')
  const hover = useRef(0)
  useEffect(() => () => window.clearTimeout(hover.current), [])

  // Another item of the parent list taking focus closes it.
  if (open && parent.active !== key) setOpen(false)

  const show = (focus: OpenFocus) => {
    window.clearTimeout(hover.current)
    if (disabled) return
    if (open) { if (focus !== 'none' && list.current) openingItem(list.current, focus)?.focus(); return }
    intent.current = focus
    // useAnchor's left and right are physical: the inline end is the left in right-to-left.
    setPlacement(isRtl(item.current) ? 'left-start' : 'right-start')
    setOpen(true)
  }
  const close = useCallback((focusItem: boolean) => {
    setOpen(false)
    if (focusItem) item.current?.focus()
  }, [])
  const context = useMemo<MenuContextValue>(() => ({ active, activate: setActive, choose: parent.choose }), [active, parent.choose])

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.key !== (isRtl(event.currentTarget) ? 'ArrowLeft' : 'ArrowRight')) return
    event.preventDefault()
    show('first')
  }
  // Enter and Space reach here too: the list clicks the active item. A
  // parent item opens its submenu and is never chosen, so the click is
  // always prevented before ItemBase sees it.
  const click = (event: MouseEvent<HTMLDivElement>) => {
    onClick?.(event)
    if (!event.defaultPrevented) show('first')
    event.preventDefault()
  }

  return <>
    <ItemBase ref={itemRef} {...rest} kind="item" id={key} elementId={key} disabled={disabled} textValue={textValue}
      aria-haspopup="menu" aria-expanded={open} aria-controls={open ? `${key}-list` : undefined} onKeyDown={keys} onClick={click}
      onPointerEnter={event => {
        onPointerEnter?.(event)
        if (!disabled && !open) hover.current = window.setTimeout(() => show('none'), 100)
      }}
      onPointerLeave={event => { onPointerLeave?.(event); window.clearTimeout(hover.current) }}>
      {label}
      <ChevronRightIcon size={14} className="sl-menu-chevron" />
    </ItemBase>
    {open && <MenuContext.Provider value={context}>
      <MenuPopup id={`${key}-list`} labelledBy={key} placement={placement} offset={2} trigger={item} list={list} intent={intent} tree={tree} onClose={close}>
        {children}
      </MenuPopup>
    </MenuContext.Provider>}
  </>
})

export type MenuProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> & {
  /** The menu's accessible name. */
  label: string
  /** Rendered inside the trigger button, before the chevron. */
  trigger: ReactNode
  /**
   * The entries as data, shorthand for the parts: `{ id, label, kind?, checked?, disabled?, group?, stickyGroup?, textValue?,
   * shortcut?, keyshortcuts?, items? }` or `{ separator: true }`. A run of entries sharing a `group` is wrapped in a group
   * with that name, sticky when one of them sets `stickyGroup`; an entry with `items` is a submenu.
   */
  items?: MenuItem[]
  /** The compound form, after any `items`: Menu.Item, Menu.CheckboxItem, Menu.RadioItem, Menu.Group, Menu.Sub and Menu.Separator. */
  children?: ReactNode
  /** Called with the chosen item's id. Checkbox items keep the menu open; the rest close it. */
  onSelect: (id: string) => void
  /** Whether the list is open. Pass it with onOpenChange to control the menu; leave it out and the menu keeps its own state. */
  open?: boolean
  /** Whether the list starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /**
   * The side of the trigger the list hangs from, and the edge it lines up with. Start and end follow
   * the text direction, and the list flips to the other side when this one lacks room.
   */
  placement?: MenuPlacement
  /**
   * The trigger button's look, as Button takes it: a quieter `variant="ghost"`, a smaller `size="sm"`.
   * @default secondary, md
   */
  triggerProps?: Pick<ButtonProps, 'variant' | 'size'>
  /**
   * The list's greatest height in pixels; past it, the list scrolls, and sticky group headings stay at its top.
   * @default no cap, except that a list with a sticky group stops at the viewport's height
   */
  maxHeight?: number
}

// A menu button and its dropdown of items, checkboxes, radio groups,
// submenus and separators, from `items` or from parts. The list renders in a portal, so no
// overflow or stacking context clips it. Arrows, Home and End move, typing
// jumps to an item, Enter or Space chooses, Escape closes and returns focus,
// and Tab closes and moves on. The ref and other attributes go on the wrapper.
export const Menu = Object.assign(forwardRef<HTMLDivElement, MenuProps>(function Menu({
  label, trigger, items, children, onSelect, open: openProp, defaultOpen = false, onOpenChange, placement = 'bottom-start', triggerProps, maxHeight,
  className, ...rest
}, ref) {
  const listId = safeId(useId(), 'menu')
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [active, setActive] = useState<string | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('first')
  const select = useRef(onSelect)
  select.current = onSelect

  const close = useCallback((focusTrigger: boolean) => {
    setOpen(false)
    if (focusTrigger) button.current?.focus()
  }, [setOpen])
  const show = (focus: OpenFocus) => {
    if (open && list.current) { openingItem(list.current, focus)?.focus(); return }
    intent.current = focus
    setOpen(true)
  }
  const context = useMemo<MenuContextValue>(() => ({
    active,
    activate: setActive,
    choose: (id, kind) => {
      select.current(id)
      if (kind !== 'checkbox') close(true)
    },
  }), [active, close])

  const buttonKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    show(event.key === 'ArrowDown' ? 'checked' : 'last')
  }

  return <div ref={ref} className={cx('sl-menu', className)} {...rest}>
    <Button ref={button} {...triggerProps} className="sl-menu-trigger" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? listId : undefined}
      onClick={() => open ? close(true) : show('checked')} onKeyDown={buttonKeys}>
      {trigger}<ChevronDownIcon size={14} />
    </Button>
    {open && <MenuContext.Provider value={context}>
      <MenuPopup id={listId} label={label} placement={placement} trigger={button} maxHeight={maxHeight} list={list} intent={intent} onClose={close}>
        {items && renderItems(items)}
        {children}
      </MenuPopup>
    </MenuContext.Provider>}
  </div>
}), { Item, CheckboxItem, RadioItem, Group, Separator, Sub })
