import {
  forwardRef, useCallback, useId, useMemo, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { ChevronDownIcon, PlusIcon, XIcon } from '../icons'
import {
  safeId, tabbables, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useReorder, useRovingFocus, useSlant,
} from '../internal'
import { Tooltip } from '../overlays/Tooltip'
import { Button } from '../primitives/Button'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import { MenuContext, MenuPopup, renderItems, type MenuContextValue, type MenuItem, type OpenFocus } from './Menu'

export type DocumentTab = {
  /** The tab's id: what `value`, `onValueChange` and `onClose` carry. Unique among the tabs. */
  id: string
  /** The tab's visible label, such as a file name. It truncates at about 180px. */
  label: ReactNode
  /** The tab's name as plain text, for announcements and the open-tabs menu's typeahead, when the label is not a string. */
  textValue?: string
  /** A leading glyph, such as a file type's icon. Decorative: the label names the tab. */
  icon?: ReactNode
  /** The tab's tooltip and the open-tabs menu item's detail, such as the file's path. */
  description?: string
  /**
   * Whether the tab can close (with `onClose` set): its close control, Delete and a middle click.
   * @default true
   */
  closable?: boolean
  /** Marks unsaved changes: a dot where the close control sits, and "Unsaved changes" in the tab's name. */
  dirty?: boolean
  /** Can't be selected, closed or dragged, and the arrow keys skip it. It keeps its place. */
  disabled?: boolean
}

export type DocumentTabsProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The open documents, in order. The app owns them: DocumentTabs never adds or removes one itself. */
  items: readonly DocumentTab[]
  /** The selected tab's id, when controlled; `null` for none. An id that names no tab selects nothing. */
  value?: string | null
  /**
   * The tab selected first, when uncontrolled.
   * @default the first enabled tab
   */
  defaultValue?: string | null
  /** Called with a tab's id when the user selects it, and with the neighbour's id when the selected tab closes. */
  onValueChange?: (id: string) => void
  /**
   * The tablist's accessible name.
   * @default messages.openTabs
   */
  label?: string
  /**
   * Asks the app to close a tab: from its close control, Delete or a middle click. Remove it from `items` to
   * complete the close. Without it no tab shows a close control.
   */
  onClose?: (id: string) => void
  /** Adds a new-tab button after the tabs. The app adds the tab (and selects it, if it controls `value`). */
  onAdd?: () => void
  /**
   * The new-tab button's accessible name.
   * @default messages.newTab
   */
  addLabel?: string
  /**
   * Makes the tabs reorderable by drag and by Alt+Arrow keys. Called once per step with the moving tab's index
   * and its new one, both in `items` as it stands; reorder `items` to match.
   */
  onReorder?: (from: number, to: number) => void
  /**
   * When the open-tabs menu button shows: while the tabs don't fit (`auto`), whenever there are two or more
   * tabs (`always`), or never.
   */
  overflow?: 'auto' | 'always' | 'never'
  /** The bar's height: the tabs sit on the `sm` or `md` control height. */
  size?: 'sm' | 'md'
  /** The selected document's content, rendered in one tab panel under the bar and labelled by the selected tab. */
  children?: ReactNode
}

const tabSelector = '[role="tab"]'
const labelSelector = '.sl-document-tab-label'

const canClose = (item: DocumentTab, onClose: unknown) => Boolean(onClose) && item.closable !== false && !item.disabled

// The tab that takes a closing tab's place: the next enabled one, else the
// previous one, else none.
function neighbourOf(items: readonly DocumentTab[], index: number) {
  for (let next = index + 1; next < items.length; next++) if (!items[next].disabled) return items[next].id
  for (let previous = index - 1; previous >= 0; previous--) if (!items[previous].disabled) return items[previous].id
  return null
}

const plainText = (item: DocumentTab) =>
  item.textValue ?? (typeof item.label === 'string' || typeof item.label === 'number' ? String(item.label) : undefined)

const preventDefault = (event: MouseEvent) => event.preventDefault()

// Tabs for open documents, as in an editor. Manual activation: the arrows only
// move focus (a document can be slow to open), Enter or Space selects. Each
// tab closes from its close control (beside the tab, since a tab's children
// are presentational), Delete or a middle click; the tabs reorder by drag or
// Alt+Arrow keys; the ones that don't fit are reached from the open-tabs menu.
// The app owns `items`, so closing, adding and reordering are requests it carries out.
export const DocumentTabs = forwardRef<HTMLDivElement, DocumentTabsProps>(function DocumentTabs({
  items, value, defaultValue, onValueChange, label, onClose, onAdd, addLabel, onReorder, overflow = 'auto', size = 'md',
  className, children, ...rest
}, ref) {
  const { messages, announce } = useSlant()
  const base = safeId(useId(), 'document-tabs')
  const tabId = (id: string) => safeId(base, 'tab', id)
  const panelId = safeId(base, 'panel')
  const menuId = safeId(base, 'menu')
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const list = useRef<HTMLDivElement>(null)

  const firstEnabled = items.find(item => !item.disabled)?.id ?? null
  const [current, setCurrent] = useControllableState<string | null>({
    value, defaultValue: defaultValue === undefined ? firstEnabled : defaultValue,
    onChange: onValueChange as ((id: string | null) => void) | undefined,
  })
  const selectedItem = current === null ? undefined : items.find(item => item.id === current)
  const selected = selectedItem?.id ?? null
  // One tab stop: the selected tab, else the first enabled one.
  const stop = selectedItem && !selectedItem.disabled ? selectedItem.id : firstEnabled
  const select = (id: string) => { if (id !== selected) setCurrent(id) }
  const hasPanel = children !== undefined && children !== null && children !== false

  const tabElement = (id: string) => root.current?.ownerDocument.getElementById(tabId(id)) ?? null
  const nameOf = (item: DocumentTab) =>
    plainText(item) ?? tabElement(item.id)?.querySelector(labelSelector)?.textContent ?? item.id

  // Closes asked for and not yet carried out: once the app drops the tab, it
  // is announced, and focus moves to the tab that took its place if it was on
  // the closed one (never pulled back after the user moved on).
  const closing = useRef(new Map<string, { name: string; focus: boolean; next: string | null; origin: Element | null }>())
  // A tab to focus after the next render: the one chosen from the open-tabs menu.
  const focusAfter = useRef<string | null>(null)

  const requestClose = (item: DocumentTab, index: number) => {
    if (!onClose || !canClose(item, onClose)) return
    const active = root.current?.ownerDocument.activeElement ?? null
    const holder = tabElement(item.id)?.parentElement
    const next = neighbourOf(items, index)
    closing.current.set(item.id, { name: nameOf(item), focus: Boolean(active && holder?.contains(active)), next, origin: active })
    if (item.id === selected && next !== null) setCurrent(next)
    onClose(item.id)
  }

  useIsomorphicLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const page = element.ownerDocument
    for (const [id, request] of closing.current) {
      if (items.some(item => item.id === id)) continue
      closing.current.delete(id)
      announce(messages.tabClosed(request.name))
      if (!request.focus) continue
      const active = page.activeElement
      if (active && active !== page.body && active !== request.origin) continue
      const target = (request.next !== null ? tabElement(request.next) : null)
        ?? list.current?.querySelector<HTMLElement>(`${tabSelector}:not(:disabled)`) ?? tabbables(element)[0]
      target?.focus()
    }
    const pending = focusAfter.current
    if (pending !== null) {
      focusAfter.current = null
      tabElement(pending)?.focus()
    }
  })

  // Reordering. A press on a tab may become a drag; a drag that moved the tab
  // doesn't select it on release, so reordering never opens a document.
  const press = useRef<{ moved: boolean; down: boolean } | null>(null)
  const reorder = useReorder({
    container: list,
    count: items.length,
    orientation: 'horizontal',
    disabled: !onReorder,
    itemName: index => (items[index] ? nameOf(items[index]) : ''),
    onMove: (from, to) => {
      if (press.current?.down) press.current.moved = true
      onReorder?.(from, to)
    },
  })
  const roving = useRovingFocus({ orientation: 'horizontal', selector: tabSelector })

  const keys = (event: KeyboardEvent<HTMLButtonElement>, item: DocumentTab, index: number) => {
    if (reorder.keyDown(event, index)) return
    if (event.key !== 'Delete' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !canClose(item, onClose)) return
    event.preventDefault()
    requestClose(item, index)
  }

  // Whether the tabs overflow the list, and which labels are cut short (their
  // tooltip then shows the full text). Measured on any resize of the list or a label.
  const [crowded, setCrowded] = useState(false)
  const [cut, setCut] = useState('')
  useIsomorphicLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      setCrowded(element.scrollWidth > element.clientWidth + 1)
      const short = Array.from(element.querySelectorAll<HTMLElement>(labelSelector))
        .filter(text => text.scrollWidth > text.clientWidth + 1).map(text => text.dataset.id ?? '').join('\n')
      setCut(previous => previous === short ? previous : short)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const text of element.querySelectorAll(labelSelector)) observer.observe(text)
    return () => observer.disconnect()
  }, [items, size])
  const truncated = useMemo(() => new Set(cut ? cut.split('\n') : []), [cut])

  // The selected tab scrolls into view inside the list (never the page).
  useIsomorphicLayoutEffect(() => {
    const element = list.current
    const tab = selected === null ? null : tabElement(selected)?.parentElement
    if (!element || !tab) return
    const outer = element.getBoundingClientRect(), inner = tab.getBoundingClientRect()
    if (inner.left < outer.left) element.scrollLeft -= outer.left - inner.left
    else if (inner.right > outer.right) element.scrollLeft += inner.right - outer.right
  }, [selected, crowded])

  // The open-tabs menu: Menu's list, keys and dismissal, from its own button.
  const showOverflow = overflow === 'always' ? items.length >= 2 : overflow === 'auto' && crowded && items.length > 0
  const [menuOpen, setMenuOpen] = useState(false)
  if (menuOpen && !showOverflow) setMenuOpen(false)
  const [menuActive, setMenuActive] = useState<string | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menuList = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('checked')
  const closeMenu = useCallback((focusTrigger: boolean) => {
    setMenuOpen(false)
    if (focusTrigger) menuButton.current?.focus()
  }, [])
  const openMenu = (focus: OpenFocus) => {
    if (menuOpen) return
    intent.current = focus
    setMenuOpen(true)
  }
  const menuContext: MenuContextValue = {
    active: menuActive,
    activate: setMenuActive,
    choose: id => {
      focusAfter.current = id
      select(id)
      setMenuOpen(false)
    },
  }
  const entries: MenuItem[] = items.map(item => ({
    id: item.id,
    kind: 'radio',
    checked: item.id === selected,
    disabled: item.disabled,
    textValue: plainText(item),
    label: <span className="sl-document-tabs-entry">
      {item.icon && <span className="sl-document-tabs-entry-icon" aria-hidden="true">{item.icon}</span>}
      <span className="sl-document-tabs-entry-text">
        <span className="sl-document-tabs-entry-label">
          {item.label}{item.dirty && <VisuallyHidden>, {messages.unsavedChanges}</VisuallyHidden>}
        </span>
        {item.description && <span className="sl-document-tabs-entry-detail">{item.description}</span>}
      </span>
      {item.dirty && <span className="sl-document-tabs-entry-dirty" aria-hidden="true" />}
    </span>,
  }))

  const tabs = items.map((item, index) => {
    const isSelected = item.id === selected
    const closable = canClose(item, onClose)
    const tip = item.description ?? (truncated.has(item.id) ? nameOf(item) : undefined)
    const handle = onReorder && !item.disabled ? reorder.handleProps(index) : null
    const drag = handle && {
      'data-reorder-handle': handle['data-reorder-handle'],
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button === 0) press.current = { moved: false, down: true }
        handle.onPointerDown(event)
      },
      onPointerMove: handle.onPointerMove,
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        handle.onPointerUp(event)
        if (press.current) press.current.down = false
      },
      onPointerCancel: () => {
        handle.onPointerCancel()
        if (press.current) press.current.down = false
      },
    }
    return <div key={item.id} className="sl-document-tab" role="presentation" {...reorder.itemProps(index)}
      data-selected={isSelected ? '' : undefined} data-dirty={item.dirty ? '' : undefined}
      data-closable={closable ? '' : undefined} data-disabled={item.disabled ? '' : undefined}
      // A middle click closes; its mousedown is held back so the page doesn't start autoscrolling.
      onMouseDown={event => { if (event.button === 1) event.preventDefault() }}
      onAuxClick={event => {
        if (event.button !== 1 || !closable) return
        event.preventDefault()
        requestClose(item, index)
      }}>
      <Tooltip content={tip ?? ''} disabled={!tip} placement="bottom">
        <button type="button" role="tab" id={tabId(item.id)} className="sl-document-tab-button"
          aria-selected={isSelected} aria-controls={isSelected && hasPanel ? panelId : undefined}
          aria-keyshortcuts={closable ? 'Delete' : undefined} tabIndex={item.id === stop ? 0 : -1} disabled={item.disabled}
          {...drag}
          onClick={event => {
            const dragged = event.detail > 0 && press.current?.moved
            press.current = null
            if (!dragged) select(item.id)
          }}
          onKeyDown={event => keys(event, item, index)}>
          {item.icon && <span className="sl-document-tab-icon" aria-hidden="true">{item.icon}</span>}
          <span className="sl-document-tab-label" data-id={item.id}>{item.label}</span>
          {item.dirty && <VisuallyHidden>, {messages.unsavedChanges}</VisuallyHidden>}
        </button>
      </Tooltip>
      {/* Beside the tab, out of the tab order and hidden from assistive
          technology: Delete is the keyboard's close. Its mousedown is held
          back, so pressing it moves neither focus nor selection. */}
      {closable && <button type="button" className="sl-document-tab-close" aria-hidden="true" tabIndex={-1}
        onMouseDown={preventDefault} onClick={() => requestClose(item, index)}>
        <XIcon size={12} />
      </button>}
      {item.dirty && <span className="sl-document-tab-dirty" aria-hidden="true" />}
    </div>
  })

  return <div ref={rootRef} className={cx('sl-document-tabs', className)} data-size={size} {...rest}>
    <div className="sl-document-tabs-bar">
      <div ref={list} className="sl-document-tabs-list" role="tablist" aria-label={label ?? messages.openTabs}
        aria-orientation="horizontal" {...reorder.listProps} onKeyDown={roving.onKeyDown}>
        {tabs}
      </div>
      {showOverflow && <Button ref={menuButton} variant="ghost" tone="neutral" size="sm" icon className="sl-document-tabs-overflow"
        aria-label={messages.openTabs} aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuOpen ? menuId : undefined}
        onClick={() => menuOpen ? closeMenu(true) : openMenu('checked')}
        onKeyDown={event => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          event.preventDefault()
          openMenu(event.key === 'ArrowDown' ? 'checked' : 'last')
        }}>
        <ChevronDownIcon size={14} />
      </Button>}
      {onAdd && <Button variant="ghost" tone="neutral" size="sm" icon className="sl-document-tabs-add" aria-label={addLabel ?? messages.newTab} onClick={onAdd}>
        <PlusIcon size={14} />
      </Button>}
    </div>
    {hasPanel && <div className="sl-document-tabs-panel" id={panelId} role={selected === null ? undefined : 'tabpanel'}
      aria-labelledby={selected === null ? undefined : tabId(selected)} tabIndex={selected === null ? undefined : 0}>
      {children}
    </div>}
    {menuOpen && showOverflow && <MenuContext.Provider value={menuContext}>
      <MenuPopup id={menuId} label={messages.openTabs} placement="bottom-end" trigger={menuButton} list={menuList} intent={intent} onClose={closeMenu}>
        {renderItems(entries)}
      </MenuPopup>
    </MenuContext.Provider>}
  </div>
})
