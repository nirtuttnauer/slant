import {
  forwardRef, useCallback, useId, useMemo, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { MoreIcon } from '../icons'
import { safeId, useClipboard, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
// Straight from their files, not the group indexes, so the groups never import each other.
import { MenuContext, MenuPopup, renderItems, type MenuContextValue, type MenuItem, type OpenFocus } from '../navigation/Menu'
import { Tree } from '../navigation/Tree'
import { Button } from '../primitives/Button'

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

type CopyKind = 'value' | 'path' | 'json'

export type JsonTreeProps = Omit<HTMLAttributes<HTMLUListElement>, 'children' | 'onCopy' | 'onSelect' | 'defaultValue'> & {
  /**
   * The value to show: parsed JSON, or anything JSON.stringify could write. A `toJSON` method is
   * used as JSON.stringify uses it, so a Date shows as its ISO string.
   */
  data: unknown
  /** The tree's accessible name. Required, unless `aria-labelledby` names the tree instead. */
  label?: string
  /**
   * How many levels start open, when uncontrolled and without `defaultExpanded`: 0 shows the root
   * row alone, 1 the root's children, 2 their children too. Only the first page of each opens.
   */
  defaultExpandDepth?: number
  /** The paths of the open objects and arrays (`$`, `$.user`, `$.items[2]`). Pass it with onExpandedChange to control them. */
  expanded?: string[]
  /** The paths open at first, when uncontrolled. Given, it replaces `defaultExpandDepth`. */
  defaultExpanded?: string[]
  /** Called with the path of every open object and array whenever one opens or closes. */
  onExpandedChange?: (paths: string[]) => void
  /** How many children an object or array shows at a time. A last row after them shows the next page. */
  pageSize?: number
  /** A menu on every row, from its ⋯ button, Shift+F10, the menu key or a right-click: Copy value, Copy path and Copy JSON. */
  copyable?: boolean
  /** Called after a copy from the row menu succeeds, with which copy it was and the text written. */
  onCopy?: (kind: 'value' | 'path' | 'json', text: string) => void
  /** The row height, on the control scale, with the type to match. */
  size?: 'sm' | 'md'
}

type Kind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | 'undefined' | 'other'
// What each rendered row is, by its id: a value (with whether it opens) or a
// "show more" row (the container it pages, how many it shows, and the path of
// the first child it will add).
type RowInfo = { type: 'value'; value: unknown; parent: boolean } | { type: 'more'; owner: string; shown: number; first: string }

// A "show more" row's id is its container's path and this. No path ends with
// it: a key with a `#` is written in brackets and quotes.
const moreSuffix = '#more'
const identifier = /^[A-Za-z_$][\w$]*$/
// The characters of a long string drawn in its row, which cuts it to one line anyway.
const longest = 400
const keyed = (event: KeyboardEvent) => event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)
const swallow = (event: MouseEvent) => event.preventDefault()
const idOf = (row: HTMLElement) => row.dataset.value ?? ''

// The value as JSON.stringify sees it: what its toJSON method returns, if it has one.
function resolve(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  const toJSON = (value as { toJSON?: unknown }).toJSON
  if (typeof toJSON !== 'function') return value
  try { return toJSON.call(value) } catch { return value }
}

function kindOf(value: unknown): Kind {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  switch (typeof value) {
    case 'object': return 'object'
    case 'string': return 'string'
    case 'number': case 'bigint': return 'number'
    case 'boolean': return 'boolean'
    case 'undefined': return 'undefined'
    default: return 'other'
  }
}

// A child's path: `.name` for a key that is an identifier, `["first name"]` for any other, `[2]` for an index.
const childPath = (path: string, key: string | number) =>
  typeof key === 'number' ? `${path}[${key}]` : identifier.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`

// An object's or array's children, at most `limit` of them; how many it has;
// and the key of the first one left out.
function membersOf(value: unknown, kind: Kind, limit: number) {
  if (kind === 'array') {
    const array = value as unknown[]
    const count = Math.min(limit, array.length)
    return {
      total: array.length,
      entries: Array.from({ length: count }, (_, index): [number, unknown] => [index, array[index]]),
      next: count < array.length ? count : undefined,
    }
  }
  if (kind === 'object') {
    const keys = Object.keys(value as object)
    const record = value as Record<string, unknown>
    return { total: keys.length, entries: keys.slice(0, limit).map((key): [string, unknown] => [key, record[key]]), next: keys[limit] as string | undefined }
  }
  return { total: 0, entries: [] as [string | number, unknown][], next: undefined }
}

// The paths open to `depth` levels, on the first page of each container.
function openToDepth(raw: unknown, depth: number, pageSize: number, path = '$', into: string[] = []) {
  if (depth < 1) return into
  const value = resolve(raw)
  const { total, entries } = membersOf(value, kindOf(value), pageSize)
  if (total === 0) return into
  into.push(path)
  for (const [key, child] of entries) openToDepth(child, depth - 1, pageSize, childPath(path, key), into)
  return into
}

// A primitive as JSON spells it: a string keeps its quotes and escapes, so it stays on one line.
function primitiveText(value: unknown, kind: Kind) {
  if (kind === 'string') {
    const text = value as string
    if (text.length <= longest) return JSON.stringify(text)
    // Cut before a surrogate pair rather than through it.
    const high = text.charCodeAt(longest - 1)
    const end = high >= 0xd800 && high <= 0xdbff ? longest - 1 : longest
    return JSON.stringify(`${text.slice(0, end)}…`)
  }
  if (typeof value === 'bigint') return `${value}n`
  if (typeof value === 'function') return `ƒ ${value.name}()`
  return String(value)
}

const tokens: Partial<Record<Kind, string>> = { string: 'string', number: 'number', boolean: 'keyword', null: 'keyword', undefined: 'keyword', other: 'comment' }

// JSON.stringify, falling back to String for what it can't write (undefined, a bigint, a cycle).
function stringify(value: unknown, indent?: number) {
  try { return JSON.stringify(value, null, indent) ?? String(value) } catch { return String(value) }
}
function copyText(kind: CopyKind, path: string, raw: unknown) {
  if (kind === 'path') return path
  if (kind === 'json') return stringify(raw, 2)
  const value = resolve(raw)
  return typeof value === 'string' ? value : stringify(raw)
}

// JSON as Slant's Tree: a row per value, keyed by its path from the root
// (`$`, `$.user.tags[2]`), its children rendered only while it is open, and
// long containers shown a page at a time. Every row has a menu of copies. The
// tree owns the keys, focus and typeahead; Enter, Space and a click open or
// close a row, or show the next page from a "show more" row. JSON reads left
// to right, so the tree is `dir="ltr"` on any page; the menu follows the page.
// The ref and other attributes go on the `role="tree"` list.
export const JsonTree = forwardRef<HTMLUListElement, JsonTreeProps>(function JsonTree({
  data, label, defaultExpandDepth = 1, expanded: expandedProp, defaultExpanded, onExpandedChange, pageSize: pageSizeProp = 100,
  copyable = true, onCopy, size = 'sm', className, onKeyDown, onContextMenu, ...rest
}, ref) {
  const { messages } = useSlant()
  const pageSize = Math.max(1, Math.floor(pageSizeProp))
  const tree = useRef<HTMLUListElement>(null)
  const treeRef = useMergedRefs(ref, tree)
  const [expanded, setExpanded] = useControllableState<string[]>({
    value: expandedProp,
    defaultValue: () => defaultExpanded ?? openToDepth(data, defaultExpandDepth, pageSize),
    onChange: onExpandedChange,
  })
  const open = useMemo(() => new Set(expanded), [expanded])
  // How many children each paged container shows, by its path.
  const [pages, setPages] = useState<Record<string, number>>({})
  // A path to focus after the next render: the first row a page added.
  const focusNext = useRef<string | null>(null)

  // The row menu: which row it is for (and a count that remounts the list
  // when it moves to another row), the row focus returns to, and the ⋯ button
  // it hangs from.
  const listId = safeId(useId(), 'json-menu')
  const [menu, setMenu] = useState<{ path: string; count: number } | null>(null)
  const [active, setActive] = useState<string | null>(null)
  const menuRow = useRef<HTMLElement | null>(null)
  const menuAnchor = useRef<HTMLElement | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const intent = useRef<OpenFocus>('first')
  const opened = useRef(0)
  // When a key last opened the menu, to drop the contextmenu event some platforms send after it.
  const keyedAt = useRef(Number.NEGATIVE_INFINITY)
  const { copy } = useClipboard()

  const rows = new Map<string, RowInfo>()
  const latest = useRef({ rows, menu, onCopy })
  latest.current = { rows, menu, onCopy }

  const close = useCallback((focusRow: boolean) => {
    setMenu(null)
    if (focusRow) menuRow.current?.focus()
  }, [])
  const context = useMemo<MenuContextValue>(() => ({
    active,
    activate: setActive,
    choose: id => {
      const { menu: current, rows: shown } = latest.current
      const row = current && shown.get(current.path)
      if (current && row?.type === 'value') {
        const kind = id as CopyKind
        const text = copyText(kind, current.path, row.value)
        void copy(text).then(result => { if (result === 'copied') latest.current.onCopy?.(kind, text) })
      }
      close(true)
    },
  }), [active, close, copy])

  // A value row of this tree (not a "show more" row), or null.
  const valueRow = (element: Element | null, root: Element) => {
    const row = element?.closest<HTMLElement>('[role="treeitem"]')
    return row && row.closest('[role="tree"]') === root && latest.current.rows.get(idOf(row))?.type === 'value' ? row : null
  }
  const openMenu = (row: HTMLElement) => {
    menuRow.current = row
    menuAnchor.current = row.querySelector<HTMLElement>(':scope > .sl-tree-row .sl-json-actions') ?? row.querySelector<HTMLElement>(':scope > .sl-tree-row')
    row.focus()
    intent.current = 'first'
    opened.current += 1
    setMenu({ path: idOf(row), count: opened.current })
  }

  // Enter, Space and a click reach Tree's selection, which this tree keeps
  // empty: on a parent they open or close it, on a "show more" row they show
  // the next page and move focus to its first row.
  const activate = (id: string) => {
    const row = latest.current.rows.get(id)
    if (row?.type === 'more') {
      setPages(previous => ({ ...previous, [row.owner]: row.shown + pageSize }))
      focusNext.current = row.first
    } else if (row?.parent) {
      setExpanded(previous => previous.includes(id) ? previous.filter(path => path !== id) : [...previous, id])
    }
  }
  useIsomorphicLayoutEffect(() => {
    const path = focusNext.current
    if (path === null || !tree.current) return
    focusNext.current = null
    Array.from(tree.current.querySelectorAll<HTMLElement>('[role="treeitem"]')).find(item => idOf(item) === path)?.focus()
  })

  const keys = (event: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !copyable || !keyed(event)) return
    const target = event.target as HTMLElement
    const row = target.getAttribute('role') === 'treeitem' ? valueRow(target, event.currentTarget) : null
    if (!row) return
    event.preventDefault()
    keyedAt.current = event.timeStamp
    openMenu(row)
  }
  const pointerMenu = (event: MouseEvent<HTMLUListElement>) => {
    onContextMenu?.(event)
    if (event.defaultPrevented || !copyable) return
    const row = valueRow(event.target as Element, event.currentTarget)
    if (!row) return
    event.preventDefault()
    if (event.timeStamp - keyedAt.current < 500) return
    openMenu(row)
  }
  // The ⋯ button: a press leaves focus alone, and the click (kept from the
  // row, which would open or close) opens the menu, or closes it when it is
  // already open for this row.
  const actionsDown = (event: MouseEvent) => event.preventDefault()
  const actionsClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    const row = event.currentTarget.closest<HTMLElement>('[role="treeitem"]')
    if (!row) return
    if (latest.current.menu?.path === idOf(row)) close(true)
    else openMenu(row)
  }

  // One row and, while it is open, its children. `key` is the row's name in
  // its parent: a key, an index, or none for the root.
  const renderRow = (raw: unknown, path: string, key?: string | number): ReactNode => {
    const value = resolve(raw)
    const kind = kindOf(value)
    const container = kind === 'object' || kind === 'array'
    const isOpen = container && open.has(path)
    const { total, entries, next } = membersOf(value, kind, isOpen ? (pages[path] ?? pageSize) : 0)
    const parent = container && total > 0
    rows.set(path, { type: 'value', value: raw, parent })

    const keyText = key === undefined ? undefined : typeof key === 'number' || identifier.test(key) ? String(key) : JSON.stringify(key)
    const count = container ? (kind === 'array' ? messages.jsonItems(total) : messages.jsonKeys(total)) : undefined
    const text = container ? undefined : primitiveText(value, kind)
    const brackets = kind === 'array' ? (total ? '[…]' : '[]') : total ? '{…}' : '{}'
    const menuHere = menu?.path === path

    let children: ReactNode = null
    if (isOpen && parent) {
      const items = entries.map(([childKey, child]) => renderRow(child, childPath(path, childKey), childKey))
      if (next !== undefined) {
        const id = `${path}${moreSuffix}`
        const remaining = total - entries.length
        const more = messages.jsonShowMore(Math.min(pageSize, remaining), remaining)
        rows.set(id, { type: 'more', owner: path, shown: entries.length, first: childPath(path, next) })
        items.push(<Tree.Item key={id} id={id} className="sl-json-more" textValue={more}
          label={<span className="sl-json-more-label" dir="auto">{more}</span>} />)
      }
      children = items
    }

    // Named from its content (an author name would leave out the visible text
    // of an open row's children): the key, the value or the size, and the
    // ⋯ button's name; the brackets are left out, as the size says the same.
    return <Tree.Item key={path} id={path} className="sl-json-item" data-type={kind} parent={parent}
      textValue={key === undefined ? '' : String(key)}
      label={<span className="sl-json-row">
        {keyText !== undefined && <>
          <span className="sl-json-key" data-index={typeof key === 'number' ? '' : undefined}>{keyText}</span>
          <span className="sl-json-colon">:</span>
        </>}
        {container
          ? <span className="sl-json-brackets" aria-hidden="true">{brackets}</span>
          : <span className="sl-json-value sl-code-token" data-token={tokens[kind]}>{text}</span>}
        {count && <span className="sl-json-count" dir="auto">{count}</span>}
        {copyable && <Button variant="ghost" size="sm" icon tabIndex={-1} className="sl-json-actions"
          aria-label={messages.jsonRowActions} aria-haspopup="menu" aria-expanded={menuHere} aria-controls={menuHere ? listId : undefined}
          onMouseDown={actionsDown} onClick={actionsClick}>
          <MoreIcon size={14} />
        </Button>}
      </span>}>
      {children}
    </Tree.Item>
  }

  const items: MenuItem[] = [
    { id: 'value', label: messages.jsonCopyValue },
    { id: 'path', label: messages.jsonCopyPath },
    { id: 'json', label: messages.jsonCopyJson },
  ]

  return <>
    <Tree dir="ltr" {...rest} ref={treeRef} className={cx('sl-json-tree', className)} label={label} size={size}
      value={null} onValueChange={activate} expanded={expanded} onExpandedChange={setExpanded}
      onKeyDown={keys} onContextMenu={pointerMenu}>
      {renderRow(data, '$')}
    </Tree>
    {menu && <MenuContext.Provider value={context}>
      <MenuPopup key={menu.count} id={listId} label={messages.jsonRowActions} placement="bottom-end" trigger={menuRow} anchor={menuAnchor}
        inside={[list, menuAnchor]} list={list} intent={intent} onClose={close} onContextMenu={swallow}>
        {renderItems(items)}
      </MenuPopup>
    </MenuContext.Provider>}
  </>
})
