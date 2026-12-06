import {
  Children, createContext, forwardRef, isValidElement, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type CSSProperties, type FocusEvent, type ForwardRefExoticComponent, type HTMLAttributes, type KeyboardEvent,
  type LiHTMLAttributes, type MouseEvent, type ReactNode, type RefAttributes,
} from 'react'
import { cx } from '../cx'
import { ChevronRightIcon } from '../icons'
import { isRtl, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus, useSlant } from '../internal'
// Straight from its file, not the feedback index, so the two groups' index
// modules never import each other.
import { Spinner } from '../feedback/Spinner'

export type TreeNode = {
  /** The node's id, unique in the tree: what `value`, `expanded` and the callbacks carry. */
  id: string
  /** The row's visible content. */
  label: ReactNode
  /** The node's children. Present, even empty, it makes the node a parent that opens and closes. */
  children?: TreeNode[]
  /**
   * A parent whose children aren't loaded yet: it opens and closes, and the tree's `loadChildren` fetches them the
   * first time it opens. Leave `children` out until they arrive; `children: []` is a loaded, empty parent instead.
   */
  hasChildren?: boolean
  /** A leading glyph, such as a folder or a file. Decorative: the label names the item. */
  icon?: ReactNode
  /** A short status after the label, such as a badge, a count or a state word. It is part of the item's name. */
  status?: ReactNode
  /**
   * Controls at the row's inline end, shown while the row is hovered or the item has focus. A pointer shortcut: they
   * stay out of the tab order and are hidden from screen readers, so give the same actions a keyboard path too.
   */
  actions?: ReactNode
  /** Skipped by the arrow keys and typeahead, and can't be selected, opened or acted on. It stays visible. */
  disabled?: boolean
  /** The text typeahead matches, when the label is not plain text. */
  textValue?: string
}

export type TreeProps = Omit<HTMLAttributes<HTMLUListElement>, 'onSelect' | 'defaultValue'> & {
  /** The nodes as data, for a uniform tree. Leave it out and compose `Tree.Item`s as children instead. */
  items?: TreeNode[]
  /** The compound form, used when there are no `items`: `Tree.Item`s, nested for children. */
  children?: ReactNode
  /** The tree's accessible name. Required, unless `aria-labelledby` names the tree instead. */
  label?: string
  /** The selected node's id, or `null` for none. Pass it with onValueChange to control the selection. */
  value?: string | null
  /** The node selected at first, when uncontrolled. */
  defaultValue?: string | null
  /** Called with a node's id when the user selects it: a click, Enter, Space, or a move with `selectionFollowsFocus`. */
  onValueChange?: (id: string) => void
  /** The ids of the open parents. Pass it with onExpandedChange to control which are open. */
  expanded?: string[]
  /** The parents open at first, when uncontrolled. */
  defaultExpanded?: string[]
  /** Called with the ids of every open parent whenever one opens or closes. */
  onExpandedChange?: (ids: string[]) => void
  /** The arrow keys, Home, End and typeahead select the item they move to, as well as focusing it. */
  selectionFollowsFocus?: boolean
  /** Called with a node's id on Enter or a double click: open a file, say. Enter also selects the node. */
  onAction?: (id: string) => void
  /**
   * Fetches a parent's children the first time it opens, by any path: a click, Right, `*`, or an `expanded` that
   * lists it at mount. It waits on data nodes with `hasChildren` and no `children`, and on `Tree.Item`s marked
   * `parent` with no nested items. Supply the children by updating `items` (or the nested items). Return a promise
   * to show the parent busy until it settles and, if it rejects, a row that retries; a function that returns nothing
   * is done at once. The tree never asks twice for an id that loaded.
   */
  loadChildren?: (id: string) => Promise<unknown> | void
  /** The row height, on the control scale. `sm` is the dense row of a desktop sidebar. */
  size?: 'sm' | 'md'
}

export type TreeItemProps = Omit<LiHTMLAttributes<HTMLLIElement>, 'id'> & {
  /** The node's id, unique in the tree: what the tree's `value`, `expanded` and callbacks carry. */
  id: string
  /** The row's visible content. */
  label: ReactNode
  /** A leading glyph, such as a folder or a file. Decorative: the label names the item. */
  icon?: ReactNode
  /** A short status after the label, such as a badge, a count or a state word. It is part of the item's name. */
  status?: ReactNode
  /**
   * Controls at the row's inline end, shown while the row is hovered or the item has focus. A pointer shortcut: they
   * stay out of the tab order and are hidden from screen readers, so give the same actions a keyboard path too.
   */
  actions?: ReactNode
  /** Skipped by the arrow keys and typeahead, and can't be selected, opened or acted on. It stays visible. */
  disabled?: boolean
  /** The text typeahead matches, when the label is not plain text. */
  textValue?: string
  /**
   * Makes the item a parent without children, such as an empty folder: it still opens and closes. Nested items make
   * it a parent anyway. With the tree's `loadChildren`, a parent with no nested items is one whose children are still
   * to load.
   */
  parent?: boolean
  /** Nested `Tree.Item`s: the item's children, rendered only while it's open. */
  children?: ReactNode
}

// Where a parent's children are, once something asked for them.
type LoadState = 'loading' | 'loaded' | 'failed'

type TreeContextValue = {
  selected: string | null
  open: ReadonlySet<string>
  // The one item in the tab order.
  stop: string | null
  select: (id: string) => void
  toggle: (id: string) => void
  action: (id: string) => void
  // An item unmounting while it has focus reports itself, so focus can move to an item still there.
  lost: (item: HTMLElement) => void
  // Whether the tree has loadChildren, so an unloaded parent loads as it opens.
  lazy: boolean
  loads: ReadonlyMap<string, LoadState>
  // Asks for a parent's children: once, or `again` after a failure.
  load: (id: string, again?: boolean) => void
}

const TreeContext = createContext<TreeContextValue | null>(null)
// The aria-level of the items rendered here: 1 at the top, one more inside each group.
const LevelContext = createContext(1)

const itemSelector = '[role="treeitem"]'
const containerSelector = '[role="tree"], [role="group"]'
// What could take focus inside a row's actions, to take it out of the tab order.
const focusableSelector = 'a[href], button, input, select, textarea, iframe, summary, [tabindex], [contenteditable]:not([contenteditable="false"])'
const isDisabled = (item: Element) => item.getAttribute('aria-disabled') === 'true'
const isParent = (item: Element) => item.hasAttribute('aria-expanded')
// The row standing in for children that failed to load carries its parent's
// id as data-retry. It is no node, so focus and the tab stop track it under
// a key of its own, and it is never selected.
const retryOf = (item: Element) => (item as HTMLElement).dataset.retry
const retryKey = (parent: string) => `\u0000retry\u0000${parent}`
const idOf = (item: Element) => {
  const parent = retryOf(item)
  return parent === undefined ? (item as HTMLElement).dataset.value ?? '' : retryKey(parent)
}
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''

// The items in `container` (the tree or a group) at its own level, skipping the
// items of any nested group.
const itemsIn = (container: Element) => Array.from(container.querySelectorAll<HTMLElement>(itemSelector))
  .filter(item => item.parentElement?.closest(containerSelector) === container)
// Every rendered item of the tree, in order. A collapsed parent's children are
// not rendered, so these are exactly the visible items.
const shownItems = (tree: Element) => Array.from(tree.querySelectorAll<HTMLElement>(itemSelector))
  .filter(item => item.closest('[role="tree"]') === tree)
const parentItem = (item: Element, tree: Element) => {
  const parent = item.parentElement?.closest<HTMLElement>(itemSelector)
  return parent && tree.contains(parent) ? parent : null
}

// The data form's visible nodes, in order: the children of open parents only.
function visibleNodes(nodes: TreeNode[], open: ReadonlySet<string>, into: TreeNode[] = []) {
  for (const node of nodes) {
    into.push(node)
    if (node.children && open.has(node.id)) visibleNodes(node.children, open, into)
  }
  return into
}

// Tells the tree, while the item is still in the document, that it is
// unmounting with focus: a parent closed from outside, its node went away, or
// a retry row gave way to the load it started.
function useReportLost(item: { current: HTMLElement | null }, lost: (item: HTMLElement) => void) {
  useIsomorphicLayoutEffect(() => {
    const element = item.current
    return () => { if (element && element === element.ownerDocument.activeElement) lost(element) }
  }, [lost])
}

// The data form also says whether a parent's children are still to load,
// which the compound form infers from `parent` without nested items.
type TreeItemOwnProps = TreeItemProps & { unloaded?: boolean }

// One node: a row (twisty, icon, label, status, actions) and, while open, a
// group of its children, the busy line while they load, or the retry row if
// they failed. The tree owns the keys; each item answers clicks on its own row.
const TreeItem = forwardRef<HTMLLIElement, TreeItemOwnProps>(function TreeItem(
  { id, label, icon, status, actions, disabled, textValue, parent, unloaded: unloadedProp, className, children, onClick, onDoubleClick, onMouseDown, ...rest }, ref,
) {
  const tree = useContext(TreeContext)
  if (!tree) throw new Error('<Tree.Item> must be rendered inside <Tree>.')
  const { lost, load } = tree
  const level = useContext(LevelContext)
  const item = useRef<HTMLLIElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const actionsRef = useRef<HTMLSpanElement>(null)
  const itemRef = useMergedRefs(ref, item)
  const nested = Children.toArray(children).length > 0
  const expandable = !!parent || nested
  const open = expandable && tree.open.has(id)
  const selected = tree.selected === id
  const unloaded = tree.lazy && expandable && (unloadedProp ?? !nested)
  const loadState = unloaded ? tree.loads.get(id) : undefined
  const busy = loadState === 'loading'
  // Typeahead reads data-label: textValue, a plain label, or (below) the rendered text of a rich one.
  const text = textValue ?? (typeof label === 'string' || typeof label === 'number' ? String(label) : undefined)

  useIsomorphicLayoutEffect(() => {
    if (text === undefined && item.current) item.current.dataset.label = labelRef.current?.textContent ?? ''
  })
  // The actions are a pointer shortcut, so their controls leave the tab order
  // and the tree keeps its one stop. Checked after every render, as they change.
  useIsomorphicLayoutEffect(() => {
    for (const control of Array.from(actionsRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])) {
      if (control.getAttribute('tabindex') !== '-1') control.tabIndex = -1
    }
  })
  useReportLost(item, lost)
  // An unloaded parent that opens, by any path (a click, a key, `expanded`
  // from outside), asks for its children; the tree asks once per id.
  useEffect(() => { if (open && unloaded) load(id) }, [open, unloaded, load, id])

  // Pointer events bubble up through every ancestor item; each item answers
  // only those aimed at its own row (or itself), never its actions', and a
  // caller's handler that prevents the default turns its own response off.
  const mine = (event: MouseEvent<HTMLLIElement>) => {
    const target = event.target as Element
    return !event.defaultPrevented && target.closest(itemSelector) === event.currentTarget && !target.closest('.sl-tree-actions')
  }
  const onTwisty = (event: MouseEvent) => expandable && !!(event.target as Element).closest('.sl-tree-twisty')
  const click = (event: MouseEvent<HTMLLIElement>) => {
    onClick?.(event)
    if (!mine(event) || disabled) return
    item.current?.focus()
    if (onTwisty(event)) tree.toggle(id)
    else tree.select(id)
  }
  const doubleClick = (event: MouseEvent<HTMLLIElement>) => {
    onDoubleClick?.(event)
    if (mine(event) && !disabled && !onTwisty(event)) tree.action(id)
  }
  // A press on a disabled row leaves focus where it was.
  const mouseDown = (event: MouseEvent<HTMLLIElement>) => {
    onMouseDown?.(event)
    if (mine(event) && disabled) event.preventDefault()
  }

  // Named from its content: browsers leave a nested group out of a treeitem's
  // name, so an open parent still reads as its own label (and status). The
  // actions are aria-hidden, so they stay out of it.
  return <li {...rest} ref={itemRef} className={cx('sl-tree-item', className)}
    role="treeitem" aria-level={level} aria-expanded={expandable ? open : undefined} aria-selected={selected}
    aria-disabled={disabled || undefined} aria-busy={busy || undefined} tabIndex={tree.stop === id ? 0 : -1} data-value={id} data-label={text}
    data-selected={selected ? '' : undefined} data-open={open ? '' : undefined} data-disabled={disabled ? '' : undefined}
    onClick={click} onDoubleClick={doubleClick} onMouseDown={mouseDown}>
    <div className="sl-tree-row" style={{ '--sl-tree-level': level - 1 } as CSSProperties}>
      <span className="sl-tree-twisty" aria-hidden="true">{expandable && <ChevronRightIcon className="sl-tree-chevron" size={14} />}</span>
      {icon && <span className="sl-tree-icon" aria-hidden="true">{icon}</span>}
      <span ref={labelRef} className="sl-tree-label">{label}</span>
      {present(status) && <span className="sl-tree-status">{status}</span>}
      {present(actions) && <span ref={actionsRef} className="sl-tree-actions" aria-hidden="true">{actions}</span>}
    </div>
    {open && busy && <div className="sl-tree-loading" style={{ '--sl-tree-level': level } as CSSProperties} aria-hidden="true">
      <span className="sl-tree-loading-mark"><Spinner size="sm" /></span>
    </div>}
    {open && loadState === 'failed' && <ul className="sl-tree-group" role="group">
      <LevelContext.Provider value={level + 1}><TreeRetry parent={id} /></LevelContext.Provider>
    </ul>}
    {open && nested && <ul className="sl-tree-group" role="group">
      <LevelContext.Provider value={level + 1}>{children}</LevelContext.Provider>
    </ul>}
  </li>
})

// The one child of a parent whose children failed to load: it reads the
// failure and the way out, and Enter, Space or a click asks again. A treeitem
// one level down, so Right and Down reach it like any child; Left climbs
// back. It can't be selected, opened or acted on.
function TreeRetry({ parent }: { parent: string }) {
  const tree = useContext(TreeContext) as TreeContextValue
  const { messages } = useSlant()
  const level = useContext(LevelContext)
  const item = useRef<HTMLLIElement>(null)
  useReportLost(item, tree.lost)
  const click = (event: MouseEvent<HTMLLIElement>) => {
    if (event.defaultPrevented) return
    item.current?.focus()
    tree.load(parent, true)
  }
  // Its own Enter and Space, handled before the tree's keys, which skip a
  // prevented event; the arrows and typeahead bubble on to the tree.
  const keyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    tree.load(parent, true)
  }
  return <li ref={item} className="sl-tree-item" role="treeitem" aria-level={level} tabIndex={tree.stop === retryKey(parent) ? 0 : -1}
    data-retry={parent} data-status="error" data-label={messages.loadFailed} onClick={click} onKeyDown={keyDown}>
    <div className="sl-tree-row" style={{ '--sl-tree-level': level - 1 } as CSSProperties}>
      <span className="sl-tree-twisty" aria-hidden="true" />
      <span className="sl-tree-error">{messages.loadFailed}</span>
      <span className="sl-tree-retry">{messages.retry}</span>
    </div>
  </li>
}

// The data form as parts. Children are only built while their parent is open.
function renderNodes(nodes: TreeNode[], open: ReadonlySet<string>): ReactNode {
  return nodes.map(node => <TreeItem key={node.id} id={node.id} label={node.label} icon={node.icon} status={node.status}
    actions={node.actions} disabled={node.disabled} textValue={node.textValue}
    parent={node.children !== undefined || !!node.hasChildren} unloaded={!!node.hasChildren && node.children === undefined}>
    {node.children && open.has(node.id) ? renderNodes(node.children, open) : null}
  </TreeItem>)
}

// The tab stop before the DOM can be read, so the first render (and the
// server's) has one: the selected node if shown, else the first enabled one.
// The compound form can only guess from its top-level children.
function firstStop(items: TreeNode[] | undefined, children: ReactNode, selected: string | null, open: ReadonlySet<string>) {
  if (items) {
    const shown = visibleNodes(items, open)
    return (shown.find(node => node.id === selected) ?? shown.find(node => !node.disabled))?.id ?? null
  }
  if (selected !== null) return selected
  const first = Children.toArray(children).find(child => isValidElement<TreeItemProps>(child) && child.type === TreeItem && !child.props.disabled)
  return isValidElement<TreeItemProps>(first) ? first.props.id : null
}

// The APG tree view, single selection. Up and Down walk the visible items,
// Home and End jump, Right opens a parent then enters it, Left closes it then
// climbs to the parent (the two swap under RTL), `*` opens every sibling,
// typing jumps to an item, Enter selects and acts, Space selects. One item is
// in the tab order: the focused one, else the selected one while it's shown,
// else the first. With loadChildren, a parent's children can arrive later.
// The ref and other attributes go on the `role="tree"` list.
export const Tree = Object.assign(forwardRef<HTMLUListElement, TreeProps>(function Tree({
  items, children, label, value: valueProp, defaultValue = null, onValueChange, expanded: expandedProp, defaultExpanded = [],
  onExpandedChange, selectionFollowsFocus = false, onAction, loadChildren, size = 'sm', className, onKeyDown, onFocus, onBlur, ...rest
}, ref) {
  const tree = useRef<HTMLUListElement>(null)
  const treeRef = useMergedRefs(ref, tree)
  const { messages, announce } = useSlant()
  const [selected, select] = useControllableState<string | null>({
    value: valueProp, defaultValue, onChange: onValueChange as ((id: string | null) => void) | undefined,
  })
  const [expanded, setExpanded] = useControllableState<string[]>({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange })
  const open = useMemo(() => new Set(expanded), [expanded])
  const latest = useRef({ selectionFollowsFocus, onAction, loadChildren, messages, announce })
  latest.current = { selectionFollowsFocus, onAction, loadChildren, messages, announce }

  // The item holding DOM focus, while focus is in the tree. While it's
  // elsewhere, Tab comes back to `resting`: the selected item if shown, else
  // the first enabled one, read from the DOM after every render.
  const [focused, setFocused] = useState<string | null>(null)
  const [resting, setResting] = useState(() => firstStop(items, children, selected, open))
  const stop = focused ?? resting
  useIsomorphicLayoutEffect(() => {
    if (!tree.current) return
    const shown = shownItems(tree.current)
    const has = (id: string | null) => id !== null && shown.some(item => idOf(item) === id)
    const first = shown.find(item => !isDisabled(item))
    const next = has(selected) ? selected : first ? idOf(first) : null
    if (next !== resting) setResting(next)
    if (focused !== null && !has(focused)) setFocused(null)
  })

  // A focused item unmounted (its parent closed from outside, or its node
  // removed): focus moves to the nearest ancestor still shown, so it isn't
  // dropped on the body. Ancestors are collected while the item is still in place.
  const [lostFrom, setLostFrom] = useState<HTMLElement[] | null>(null)
  const lost = useCallback((item: HTMLElement) => {
    const root = tree.current
    if (!root) return
    const ancestors: HTMLElement[] = []
    for (let node = parentItem(item, root); node; node = parentItem(node, root)) ancestors.push(node)
    setLostFrom(ancestors)
  }, [])
  useIsomorphicLayoutEffect(() => {
    const element = tree.current
    if (!lostFrom || !element) return
    setLostFrom(null)
    const active = element.ownerDocument.activeElement
    if (active && active !== element.ownerDocument.body) return
    const target = lostFrom.find(node => node.isConnected && element.contains(node)) ?? shownItems(element).find(item => !isDisabled(item))
    target?.focus()
  }, [lostFrom])

  // Each parent's children, by id, once asked for: loading, loaded or failed,
  // for as long as the tree is mounted. The ref is the truth, so two opens in
  // one commit (or Strict Mode's second effect) still ask once; the state
  // renders it. A failure is announced, and only a retry asks again.
  const loadsRef = useRef(new Map<string, LoadState>())
  const [loads, setLoads] = useState<ReadonlyMap<string, LoadState>>(() => new Map())
  // True from the start: the items' effects, which ask at mount, run before the tree's.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const load = useCallback((id: string, again = false) => {
    const loader = latest.current.loadChildren
    const state = loadsRef.current.get(id)
    if (!loader || (state !== undefined && !(again && state === 'failed'))) return
    const settle = (next: LoadState) => {
      loadsRef.current.set(id, next)
      if (mounted.current) setLoads(new Map(loadsRef.current))
    }
    const fail = () => {
      settle('failed')
      if (mounted.current) latest.current.announce(latest.current.messages.loadFailed)
    }
    settle('loading')
    let result: PromiseLike<unknown> | undefined
    try {
      result = loader(id) as PromiseLike<unknown> | undefined
    } catch {
      fail()
      return
    }
    if (result && typeof result.then === 'function') result.then(() => settle('loaded'), fail)
    else settle('loaded')
  }, [])

  const toggle = useCallback((id: string) => setExpanded(previous =>
    previous.includes(id) ? previous.filter(other => other !== id) : [...previous, id]), [setExpanded])
  const setOpen = (ids: string[], next: boolean) => setExpanded(previous => {
    if (!next) return previous.some(id => ids.includes(id)) ? previous.filter(id => !ids.includes(id)) : previous
    const added = ids.filter(id => !previous.includes(id))
    return added.length ? [...previous, ...added] : previous
  })
  const action = useCallback((id: string) => latest.current.onAction?.(id), [])

  const roving = useRovingFocus({
    orientation: 'vertical', wrap: false, typeahead: true, selector: itemSelector,
    onMove: item => {
      if (latest.current.selectionFollowsFocus && !isDisabled(item) && retryOf(item) === undefined) select(idOf(item))
    },
  })

  const keys = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const root = event.currentTarget
    const item = event.target as HTMLElement
    // Keys pressed inside a row's own control (a link in a label) are its own.
    if (item.getAttribute('role') !== 'treeitem' || item.closest('[role="tree"]') !== root) return
    const id = idOf(item), off = isDisabled(item), opened = item.getAttribute('aria-expanded') === 'true'
    const moveTo = (next: HTMLElement | null | undefined) => {
      if (!next) return
      next.focus()
      if (latest.current.selectionFollowsFocus && retryOf(next) === undefined) select(idOf(next))
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      // Right goes in (open, then the first child) and Left goes out (close, then the parent), mirrored under RTL.
      const inward = (event.key === 'ArrowRight') !== isRtl(root)
      if (inward) {
        if (!isParent(item) || off) return
        if (!opened) setOpen([id], true)
        else {
          const group = item.querySelector(':scope > [role="group"]')
          moveTo(group ? itemsIn(group).find(child => !isDisabled(child)) : null)
        }
      } else if (opened && !off) setOpen([id], false)
      else moveTo(parentItem(item, root))
      return
    }
    if (event.key === '*') {
      event.preventDefault()
      const container = item.parentElement?.closest(containerSelector)
      if (container) setOpen(itemsIn(container).filter(sibling => isParent(sibling) && !isDisabled(sibling)).map(idOf), true)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (off) return
      select(id)
      latest.current.onAction?.(id)
      return
    }

    // Up, Down, Home, End and typeahead. useRovingFocus takes the first item
    // that is or contains the target as the current one, and an open parent
    // contains its children; aimed at the tree, it starts from the tab stop,
    // which is the focused item.
    const fromStop: KeyboardEvent<HTMLUListElement> = Object.create(event, { target: { value: root } })
    roving.onKeyDown(fromStop)
    if (fromStop.defaultPrevented) { event.preventDefault(); return }
    if (event.key === ' ') {
      event.preventDefault()
      if (!off) select(id)
    }
  }

  const focusIn = (event: FocusEvent<HTMLUListElement>) => {
    onFocus?.(event)
    const target = event.target as HTMLElement
    if (target.getAttribute('role') === 'treeitem' && target.closest('[role="tree"]') === event.currentTarget) setFocused(idOf(target))
  }
  const focusOut = (event: FocusEvent<HTMLUListElement>) => {
    onBlur?.(event)
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(null)
  }

  const lazy = loadChildren !== undefined
  const context = useMemo<TreeContextValue>(() => ({ selected, open, stop, select, toggle, action, lost, lazy, loads, load }),
    [selected, open, stop, select, toggle, action, lost, lazy, loads, load])

  return <TreeContext.Provider value={context}>
    <LevelContext.Provider value={1}>
      <ul aria-label={label} {...rest} ref={treeRef} className={cx('sl-tree', className)} role="tree" data-size={size}
        onKeyDown={keys} onFocus={focusIn} onBlur={focusOut}>
        {items ? renderNodes(items, open) : children}
      </ul>
    </LevelContext.Provider>
  </TreeContext.Provider>
}), { Item: TreeItem as ForwardRefExoticComponent<TreeItemProps & RefAttributes<HTMLLIElement>> })
