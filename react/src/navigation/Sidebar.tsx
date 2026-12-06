import {
  Children, cloneElement, createContext, forwardRef, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type HTMLAttributes, type MouseEvent, type ReactElement, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { MenuIcon } from '../icons'
import { Slot, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useMediaQuery, useMergedRefs, useSlant } from '../internal'
import { Drawer } from '../overlays/Drawer'
import { Tooltip } from '../overlays/Tooltip'
import { Button } from '../primitives/Button'

export type SidebarMode = 'open' | 'icons' | 'hidden'

export type SidebarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * The navigation's accessible name, on its `<nav>`, and the drawer's title unless `drawerTitle` is set.
   * @default messages.navigation ("Navigation")
   */
  label?: string
  /**
   * How the column shows at wide widths: `open` (icons, labels and counts), `icons` (a rail of icons,
   * each label in a tooltip) or `hidden`. Pass it with onModeChange to control it; leave it out and
   * the column stays at `defaultMode`. Ignored while collapsed.
   */
  mode?: SidebarMode
  /**
   * The mode it starts in, when uncontrolled.
   * @default 'open'
   */
  defaultMode?: SidebarMode
  /**
   * Called with the new mode when it changes. Sidebar has no control of its own that changes it: the
   * app's button does, by passing a new `mode`.
   */
  onModeChange?: (mode: SidebarMode) => void
  /**
   * The width at and below which the column gives way to a button that opens the same content in a
   * Drawer: `sm` 640px, `md` 900px, `lg` 1200px. `always` keeps it collapsed, `never` never collapses.
   * @default 'md'
   */
  collapse?: 'sm' | 'md' | 'lg' | 'always' | 'never'
  /** Whether the drawer is open, while collapsed. Pass it with onDrawerOpenChange to control it. */
  drawerOpen?: boolean
  /**
   * Whether the drawer starts open, when uncontrolled.
   * @default false
   */
  defaultDrawerOpen?: boolean
  /**
   * Called with the drawer's new state: the trigger, Escape, the backdrop, its close button, a choice of
   * item, or the window widening past the breakpoint.
   */
  onDrawerOpenChange?: (open: boolean) => void
  /**
   * The button that opens the drawer while collapsed, cloned with `aria-expanded`, `aria-haspopup` and
   * the open handler; its own onClick runs first.
   * @default a ghost Button with MenuIcon and messages.openNavigation ("Menu")
   */
  trigger?: ReactElement
  /**
   * The drawer's visible title, which names it.
   * @default label
   */
  drawerTitle?: string
  /** Sidebar.Header, Sidebar.Section and Sidebar.Footer parts, in any order. */
  children?: ReactNode
}

export type SidebarSectionProps = HTMLAttributes<HTMLDivElement> & {
  /** The section's visible heading, which names its list. Visually hidden in icons mode. */
  label?: ReactNode
}

export type SidebarItemProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** Makes the item a link to this URL. Without it (and without `asChild`), the item is a button. */
  href?: string
  /** Renders the single child (a router's Link) as the item, with the item's class, content and handlers. */
  asChild?: boolean
  /** A leading glyph. Decorative (aria-hidden): the label names the item. */
  icon?: ReactNode
  /** A number or short text at the inline end, read as part of the name. In icons mode it becomes a mark on the icon. */
  count?: ReactNode
  /** Marks the item as the current page: `aria-current="page"` and the accent marker. */
  current?: boolean
  /** A button gets `disabled`; a link gets `aria-disabled` and loses its `href`. Either way it leaves the tab order. */
  disabled?: boolean
  /** The label as plain text, for the icons-mode tooltip when the label isn't a string. */
  textValue?: string
  /** The label. */
  children: ReactNode
}

export type SidebarHeaderProps = HTMLAttributes<HTMLDivElement>
export type SidebarFooterProps = HTMLAttributes<HTMLDivElement>

// What an item needs from the Sidebar around it: where it renders (the
// column or the drawer), the mode there, the text direction for the
// tooltip's side, how to bring it into view, and what choosing it does.
type SidebarContextValue = {
  place: 'column' | 'drawer'
  mode: SidebarMode
  rtl: boolean
  reveal: (item: HTMLElement) => void
  choose: () => void
}
const SidebarContext = createContext<SidebarContextValue | null>(null)
const nothing = () => {}

const queries = { sm: '(max-width: 640px)', md: '(max-width: 900px)', lg: '(max-width: 1200px)' } as const
const disabledItem = '[aria-disabled="true"], :disabled'
const preventDefault = (event: MouseEvent) => event.preventDefault()

// A group of items under an optional label, which names its list.
const Section = forwardRef<HTMLDivElement, SidebarSectionProps>(function SidebarSection({ label, className, children, ...rest }, ref) {
  const labelId = safeId(useId(), 'label')
  const labelled = label !== undefined && label !== null && label !== false && label !== ''
  return <div ref={ref} className={cx('sl-sidebar-section', className)} {...rest}>
    {labelled && <div id={labelId} className="sl-sidebar-section-label">{label}</div>}
    <ul className="sl-sidebar-list" aria-labelledby={labelled ? labelId : undefined}>{children}</ul>
  </div>
})

// One destination: an icon, the label and a count in a link, a router's Link
// (asChild) or a button. The ref and other attributes go on that element.
const Item = forwardRef<HTMLElement, SidebarItemProps>(function SidebarItem({
  href, asChild = false, icon, count, current = false, disabled = false, textValue, children, className, onClick, onClickCapture, ...rest
}, ref) {
  const context = useContext(SidebarContext)
  const local = useRef<HTMLElement>(null)
  const merged = useMergedRefs(ref, local)
  const reveal = context?.reveal
  // Into view inside the column when it mounts current or becomes current.
  useEffect(() => {
    if (current && local.current) reveal?.(local.current)
  }, [current, reveal])

  const child = asChild ? Children.only(children) as ReactElement<{ children?: ReactNode }> : null
  const label = child ? child.props.children : children
  const counted = count !== undefined && count !== null && count !== false && count !== ''
  const content = <>
    {icon !== undefined && icon !== null && icon !== false && <span className="sl-sidebar-icon" aria-hidden="true">{icon}</span>}
    <span className="sl-sidebar-label">{label}</span>
    {counted && <span className="sl-sidebar-count">{count}</span>}
  </>
  const own = {
    ...rest,
    ref: merged,
    className: cx('sl-sidebar-item', className),
    'aria-current': current ? 'page' as const : undefined,
    'data-count': counted ? '' : undefined,
    // In the capture phase, so a click closes the drawer even when a router's
    // handler prevents the default to navigate on its own.
    onClickCapture: (event: MouseEvent<HTMLElement>) => {
      onClickCapture?.(event)
      if (!disabled) context?.choose()
    },
  }

  let element: ReactElement
  if (child) {
    element = <Slot {...own} aria-disabled={disabled || undefined} onClick={disabled ? preventDefault : onClick}>
      {cloneElement(child, undefined, content)}
    </Slot>
  } else if (href !== undefined && !disabled) element = <a {...own} href={href} onClick={onClick}>{content}</a>
  // A link without its href is no link to the browser, so the role says it still is one.
  // Disabled, it runs no onClick, as a disabled button doesn't.
  else if (href !== undefined) element = <a {...own} role="link" aria-disabled="true">{content}</a>
  else element = <button {...own} type="button" disabled={disabled} onClick={onClick}>{content}</button>

  // On the rail the label is hidden, so a tooltip at the inline end shows it.
  const tip = textValue ?? (typeof label === 'string' || typeof label === 'number' ? String(label) : undefined)
  const railed = context?.place === 'column' && context.mode === 'icons' && tip
  return <li>{railed ? <Tooltip content={tip} placement={context.rtl ? 'left' : 'right'}>{element}</Tooltip> : element}</li>
})

// The brand or workspace switch above the nav, and the account below it.
// Sidebar places them wherever they're written.
const Header = forwardRef<HTMLDivElement, SidebarHeaderProps>(function SidebarHeader({ className, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-sidebar-header', className)} {...rest} />
})
const Footer = forwardRef<HTMLDivElement, SidebarFooterProps>(function SidebarFooter({ className, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-sidebar-footer', className)} {...rest} />
})

// An app's main navigation: a column of sections, open, as a rail of icons
// or hidden, that gives way below a breakpoint to a button opening the same
// content in a Drawer from the start edge. The CSS decides what shows before
// hydration; after it, a media query decides where the content renders (the
// column or the drawer, never both), and the drawer's content mounts on its
// first opening, so the page's HTML carries the links once. The ref, className,
// style and other attributes go on the root div.
export const Sidebar = Object.assign(forwardRef<HTMLDivElement, SidebarProps>(function Sidebar({
  label, mode: modeProp, defaultMode = 'open', onModeChange, collapse = 'md',
  drawerOpen: drawerOpenProp, defaultDrawerOpen = false, onDrawerOpenChange, trigger, drawerTitle, className, children, ...rest
}, ref) {
  const { messages, dir } = useSlant()
  const name = label ?? messages.navigation
  const [mode] = useControllableState({ value: modeProp, defaultValue: defaultMode, onChange: onModeChange })
  const [drawerOpen, setDrawerOpen] = useControllableState({ value: drawerOpenProp, defaultValue: defaultDrawerOpen, onChange: onDrawerOpenChange })
  const narrow = useMediaQuery(collapse === 'sm' || collapse === 'md' || collapse === 'lg' ? queries[collapse] : 'not all')
  const collapsed = collapse === 'always' || (collapse !== 'never' && narrow)
  const showing = collapsed && drawerOpen
  // The drawer's content mounts on its first opening and stays.
  const [opened, setOpened] = useState(showing)
  if (showing && !opened) setOpened(true)

  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const body = useRef<HTMLDivElement>(null)
  const drawerNav = useRef<HTMLElement>(null)

  // The tooltips' side: the inline end, read from the element's direction.
  const [rtl, setRtl] = useState(false)
  useIsomorphicLayoutEffect(() => {
    if (mode === 'icons') setRtl(isRtl(root.current))
  }, [mode, dir])

  // The window widened past the breakpoint: the drawer closes, the column takes over.
  const wasCollapsed = useRef(collapsed)
  useEffect(() => {
    if (wasCollapsed.current && !collapsed) setDrawerOpen(false)
    wasCollapsed.current = collapsed
  }, [collapsed, setDrawerOpen])

  // Scrolls the column's body, never the page, so the item is in view:
  // centred in the part of the body the window shows (the column may be
  // sticky and taller than the window) when any of it was out of sight.
  // The body's scroll-padding is the margin it must clear.
  const reveal = useCallback((item: HTMLElement) => {
    const list = body.current
    if (!list?.contains(item) || list.scrollHeight <= list.clientHeight) return
    const style = getComputedStyle(list)
    const before = Number.parseFloat(style.scrollPaddingTop) || 0
    const after = Number.parseFloat(style.scrollPaddingBottom) || 0
    const box = list.getBoundingClientRect()
    const target = item.getBoundingClientRect()
    let top = Math.max(box.top, 0)
    let bottom = Math.min(box.bottom, window.innerHeight)
    if (bottom - top < target.height) { top = box.top; bottom = box.bottom }
    if (target.top >= top + before && target.bottom <= bottom - after) return
    list.scrollTop += target.top - top - (bottom - top - target.height) / 2
  }, [])
  // Again when the column comes back from hidden or collapsed, or changes width.
  // biome-ignore lint/correctness/useExhaustiveDependencies: mode and collapsed are when to look again, not inputs
  useEffect(() => {
    const item = body.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (item) reveal(item)
  }, [mode, collapsed, reveal])

  const close = useCallback(() => setDrawerOpen(false), [setDrawerOpen])
  const columnContext = useMemo<SidebarContextValue>(() => ({ place: 'column', mode, rtl, reveal, choose: nothing }), [mode, rtl, reveal])
  const drawerContext = useMemo<SidebarContextValue>(() => ({ place: 'drawer', mode: 'open', rtl, reveal: nothing, choose: close }), [rtl, close])
  // The drawer opens on its current item, if it can take focus.
  const initialFocus = useMemo(() => ({
    get current() {
      const item = drawerNav.current?.querySelector<HTMLElement>('.sl-sidebar-item[aria-current="page"]')
      return item && !item.matches(disabledItem) ? item : null
    },
  }), [])

  // Header and Footer parts sit outside the <nav>, wherever they're written.
  const header: ReactNode[] = [], footer: ReactNode[] = [], entries: ReactNode[] = []
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === Header) header.push(child)
    else if (isValidElement(child) && child.type === Footer) footer.push(child)
    else entries.push(child)
  }

  const source = (trigger ?? <Button variant="ghost"><MenuIcon />{messages.openNavigation}</Button>) as ReactElement<{ className?: string; 'aria-expanded'?: boolean }>
  const opener = cloneElement(source, { className: cx('sl-sidebar-trigger', source.props.className), 'aria-expanded': showing })

  return <div ref={rootRef} className={cx('sl-sidebar', className)} data-mode={collapsed ? 'open' : mode} data-collapse={collapse}
    data-collapsed={collapsed ? '' : undefined} {...rest}>
    {collapse !== 'never' && <Drawer side="start" variant="floating" open={showing} onOpenChange={setDrawerOpen} trigger={opener}
      initialFocus={initialFocus} className="sl-sidebar-drawer">
      <Drawer.Title>{drawerTitle ?? name}</Drawer.Title>
      {collapsed && opened && <SidebarContext.Provider value={drawerContext}>
        {header}
        <Drawer.Body className="sl-sidebar-drawer-body">
          <nav ref={drawerNav} className="sl-sidebar-nav" aria-label={name}><div className="sl-sidebar-body">{entries}</div></nav>
        </Drawer.Body>
        {footer}
      </SidebarContext.Provider>}
    </Drawer>}
    <div className="sl-sidebar-column" hidden={mode === 'hidden' || undefined}>
      {!collapsed && <SidebarContext.Provider value={columnContext}>
        {header}
        <nav className="sl-sidebar-nav" aria-label={name}><div ref={body} className="sl-sidebar-body">{entries}</div></nav>
        {footer}
      </SidebarContext.Provider>}
    </div>
  </div>
}), { Section, Item, Header, Footer })
