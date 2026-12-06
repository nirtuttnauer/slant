import {
  createContext, forwardRef, useContext, useId, useRef, type ForwardedRef, type HTMLAttributes, type KeyboardEvent, type ReactElement,
  type ReactNode, type RefAttributes,
} from 'react'
import { cx } from '../cx'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '../icons'
import {
  FieldReset, safeId, tabbables, useControllableState, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useReorder, useSlant,
} from '../internal'
import { Button } from '../primitives/Button'

export type RepeaterRow<T> = {
  /** The row's place in the list, counting from 0. */
  index: number
  /** How many rows there are. */
  count: number
  /** An id that stays with the row while it moves, to build the ids of the fields inside it from (`${row.id}-url`). */
  id: string
  /** The row's name, from `itemLabel`: its group's accessible name, and the name its buttons and announcements use. */
  label: string
  /** Replaces the row's item, or maps it with a function of the current one. */
  update: (next: T | ((item: T) => T)) => void
  /** Removes the row as its Remove button does: announced, focus moved on, and never below `min`. */
  remove: () => void
  /** Moves the row to another index as its move buttons do, announcing where it landed. */
  move: (to: number) => void
}

export type RepeaterProps<T> = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> & {
  /** The items, one row each. Pass it with onValueChange to control the list; leave it out to let the list keep its own. */
  value?: T[]
  /**
   * The items an uncontrolled list starts with.
   * @default []
   */
  defaultValue?: T[]
  /** Called with the new list after every add, remove, move and row update. */
  onValueChange?: (value: T[]) => void
  /** Makes the item a press on Add appends. */
  newItem: () => T
  /**
   * Renders a row's fields from its item. `row` carries its index, a stable `id`, its `label`, and `update`, `remove` and `move`.
   * Pass `disabled` and `readOnly` to the fields yourself: the list can't reach them.
   */
  children: (item: T, row: RepeaterRow<T>) => ReactNode
  /**
   * A stable key for each item, such as its database id. Without one, the list keeps its own ids beside the items, moved with each
   * move and dropped with each remove; a controlled value changed from outside keeps them by position.
   */
  getKey?: (item: T, index: number) => string | number
  /**
   * Names each row: its group's accessible name, and the name in its buttons and announcements ("Remove Site").
   * @default messages.itemName(index + 1), 'Item 2'
   */
  itemLabel?: (item: T, index: number) => string
  /** The fewest rows: at this count Remove is unavailable, and says why. */
  min?: number
  /** The most rows: at this count Add is unavailable, and says why. */
  max?: number
  /**
   * The Add button's text. From the root's `messages.addItem`.
   * @default 'Add'
   */
  addLabel?: ReactNode
  /** Shows the drag grip and the Move up and Move down buttons, which also answer Alt+Arrow keys. */
  reorderable?: boolean
  /**
   * What shows while there are no rows. From the root's `messages.noItems`.
   * @default 'Nothing here yet.'
   */
  empty?: ReactNode
  /** The group's accessible name, unless a Field's label or `aria-labelledby` names it. */
  label?: string
  /** Disables the list's own buttons and grip, and marks the group (`aria-disabled`). Inside a Field, the field's `disabled` does this. */
  disabled?: boolean
  /** Leaves out Add, the move and remove buttons and the grip. Inside a Field, the field's `readOnly` does this. */
  readOnly?: boolean
  /** Marks the group invalid (`data-invalid`, a danger border round the rows). Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** The size of the row buttons and Add: 28 or 34px at regular density. */
  size?: 'sm' | 'md'
}

// What KeyValueEditor adds to the Repeater it is built on: column heads over
// the rows and its hidden input. Not part of the package's API; a Repeater
// hands its rows a null one, so a list nested in a row never picks it up.
export type RepeaterSlots = { head?: ReactNode; after?: ReactNode }
export const RepeaterSlotsContext = createContext<RepeaterSlots | null>(null)

type Change<T> = { items: T[]; ids: string[] }
// Where focus goes once a change has rendered: back to the element a move
// took it from, into a row (an added one, or the one after a removed one),
// or to Add. `from` is the list the change was made on.
type Intent<T> = { from: readonly T[] } & ({ focus: 'keep'; element: HTMLElement } | { focus: 'row'; id: string } | { focus: 'add' })

function moved<V>(list: readonly V[], from: number, to: number) {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// Rows of fields the reader adds, removes and reorders. The caller renders
// each row's fields; the list owns their order and limits. Each row is a
// group named by `itemLabel`, with a drag grip and Move up, Move down and
// Remove buttons; Add follows the rows. A group control: inside a Field the
// field's label names it, and the fields inside leave the field alone. The
// ref, className, style and other attributes reach the root.
export const Repeater = forwardRef(function Repeater<T>({
  value: valueProp, defaultValue = [], onValueChange, newItem, children, getKey, itemLabel, min = 0, max, addLabel, reorderable = true,
  empty, label, disabled, readOnly, invalid, size = 'md', className, ...rest
}: RepeaterProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const { messages, announce } = useSlant()
  const slots = useContext(RepeaterSlotsContext)
  const [items, setItems] = useControllableState<T[]>({ value: valueProp, defaultValue, onChange: onValueChange })
  // Inside a Field the group is named by the field's label and described by
  // its description and error; the caller's fields inside leave the field alone.
  const field = useFieldControl({ ...rest, invalid, disabled, readOnly }, { group: true })
  const base = safeId('sl-repeater', useId())
  const rootRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, rootRef)
  const listRef = useRef<HTMLOListElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const rowRefs = useRef(new Map<string, HTMLLIElement>())
  const intent = useRef<Intent<T> | null>(null)

  // The rows' ids. Without getKey, each list the component has seen maps to
  // its ids: a change records the new list's, so a controlled parent that
  // accepts it (or turns it down) renders with ids that still follow the
  // items. A list from outside takes the last ids by position.
  const counter = useRef(0)
  const known = useRef<WeakMap<readonly T[], string[]>>()
  known.current ??= new WeakMap()
  const lastIds = useRef<string[]>([])
  const fresh = () => `${base}-row-${counter.current++}`
  const idsOf = (list: readonly T[]): string[] => {
    if (getKey) return list.map((item, index) => safeId(base, 'key', getKey(item, index)))
    const map = known.current as WeakMap<readonly T[], string[]>
    let ids = map.get(list)
    if (!ids) {
      const previous = lastIds.current
      ids = list.map((_, index) => previous[index] ?? fresh())
      map.set(list, ids)
    }
    return ids
  }
  const ids = idsOf(items)
  lastIds.current = ids

  const labelOf = (item: T | undefined, index: number) =>
    (item !== undefined && itemLabel?.(item, index)) || messages.itemName(index + 1)
  // The list as the last change left it, so a move's announcement names the
  // item that landed there before the list renders again.
  const latestItems = useRef(items)
  latestItems.current = items

  const off = Boolean(field.disabled)
  const fixed = Boolean(field.readOnly)
  const movable = reorderable && !fixed
  const count = items.length
  const atMin = count <= min
  const atMax = max !== undefined && count >= max
  const minId = `${base}-min`
  const maxId = `${base}-max`

  // Applies a change to the latest list (the one a change earlier in the same
  // event left, when uncontrolled) and reports it; returns what the change
  // returned, and the list it was made on.
  const change = <R extends Change<T>>(op: (list: readonly T[], rowIds: string[]) => R | null) => {
    const out: { result: R | null; before: readonly T[] } = { result: null, before: items }
    setItems(previous => {
      out.before = previous
      out.result = op(previous, idsOf(previous))
      if (!out.result) return previous
      known.current?.set(out.result.items, out.result.ids)
      latestItems.current = out.result.items
      return out.result.items
    })
    return out
  }
  const focusInside = () => {
    const root = rootRef.current
    const active = root?.ownerDocument.activeElement
    return root && active instanceof HTMLElement && root.contains(active) ? active : null
  }

  // Moves the row at `find(ids)` to `to`. Focus stays on the element that had
  // it (React moves a row's node to reorder it, which drops its focus).
  const relocate = (find: (rowIds: string[]) => number, to: number, speak: boolean) => {
    const active = focusInside()
    const { result, before } = change((list, rowIds) => {
      const from = find(rowIds)
      const target = Math.max(0, Math.min(list.length - 1, to))
      if (from < 0 || target === from) return null
      return { items: moved(list, from, target), ids: moved(rowIds, from, target), at: target }
    })
    if (!result) return
    if (active) intent.current = { from: before, focus: 'keep', element: active }
    if (speak) announce(messages.movedTo(labelOf(result.items[result.at], result.at), result.at + 1, result.items.length))
  }
  const moveRow = (id: string, to: number) => relocate(rowIds => rowIds.indexOf(id), to, true)

  const removeRow = (id: string) => {
    const active = focusInside()
    const { result, before } = change((list, rowIds) => {
      const index = rowIds.indexOf(id)
      if (index < 0 || list.length <= min) return null
      return {
        items: list.filter((_, at) => at !== index), ids: rowIds.filter((_, at) => at !== index),
        label: labelOf(list[index], index), next: rowIds[index + 1] ?? rowIds[index - 1],
      }
    })
    if (!result) return
    announce(messages.itemRemoved(result.label))
    if (active) intent.current = result.next ? { from: before, focus: 'row', id: result.next } : { from: before, focus: 'add' }
  }

  const updateRow = (id: string, next: T | ((item: T) => T)) => {
    change((list, rowIds) => {
      const index = rowIds.indexOf(id)
      if (index < 0) return null
      const current = list[index]
      const resolved = typeof next === 'function' ? (next as (item: T) => T)(current) : next
      if (Object.is(resolved, current)) return null
      const nextItems = list.slice()
      nextItems[index] = resolved
      return { items: nextItems, ids: getKey ? idsOf(nextItems) : rowIds }
    })
  }

  const addRow = () => {
    if (off || fixed || atMax) return
    const item = newItem()
    const { result, before } = change((list, rowIds) => {
      if (max !== undefined && list.length >= max) return null
      const nextItems = [...list, item]
      const nextIds = getKey ? idsOf(nextItems) : [...rowIds, fresh()]
      return { items: nextItems, ids: nextIds, id: nextIds[nextIds.length - 1], label: labelOf(item, list.length) }
    })
    if (!result) return
    announce(messages.itemAdded(result.label))
    intent.current = { from: before, focus: 'row', id: result.id }
  }

  const reorder = useReorder({
    container: listRef,
    count,
    onMove: (from, to) => relocate(() => from, to, false),
    itemName: index => labelOf(latestItems.current[index], index),
    disabled: off || !movable,
  })
  // The move buttons answer Alt+Arrow Up and Down, Alt+Home and Alt+End
  // (useReorder announces those). Not the whole row: a Select or DatePicker
  // in it opens on Alt+ArrowDown.
  const moveKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!off) reorder.keyDown(event, index)
  }

  // Once a change has rendered, focus goes where it asked, unless the reader
  // has already moved on elsewhere. A controlled parent that turned the
  // change down renders the old list: then nothing happens.
  useIsomorphicLayoutEffect(() => {
    const want = intent.current
    if (!want) return
    intent.current = null
    const root = rootRef.current
    if (!root || want.from === items) return
    const active = root.ownerDocument.activeElement
    if (active && active !== root.ownerDocument.body && !root.contains(active)) return
    if (want.focus === 'keep') {
      if (want.element.isConnected && active !== want.element) want.element.focus()
    } else if (want.focus === 'row') {
      const row = rowRefs.current.get(want.id)
      if (row) tabbables(row)[0]?.focus()
    } else {
      addRef.current?.focus()
    }
  })

  const iconSize = size === 'sm' ? 14 : 16
  const labelled = Boolean(field.labelledBy)
  return <div {...rest} ref={mergedRef} id={field.id} role="group" className={cx('sl-repeater', className)} data-size={size}
    aria-label={labelled ? undefined : label ?? rest['aria-label']}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-disabled={off || undefined}
    data-invalid={field.invalid ? '' : undefined} data-disabled={off ? '' : undefined} data-readonly={fixed ? '' : undefined}
    data-dragging={reorder.dragging !== null ? '' : undefined}>
    {count > 0 && slots?.head}
    {count > 0
      ? <ol ref={listRef} className="sl-repeater-list" {...reorder.listProps}>
        {items.map((item, index) => {
          const id = ids[index]
          const rowLabel = labelOf(item, index)
          const first = index === 0
          const last = index === count - 1
          const row: RepeaterRow<T> = {
            index, count, id, label: rowLabel,
            update: next => updateRow(id, next),
            remove: () => removeRow(id),
            move: to => moveRow(id, to),
          }
          return <li key={getKey ? getKey(item, index) : id} className="sl-repeater-row" {...reorder.itemProps(index)}
            ref={element => { if (element) rowRefs.current.set(id, element); else rowRefs.current.delete(id) }}>
            <div role="group" aria-label={rowLabel} className="sl-repeater-item">
              {movable && <span className="sl-repeater-handle" aria-hidden="true" {...reorder.handleProps(index)} />}
              <div className="sl-repeater-content">
                <FieldReset>
                  <RepeaterSlotsContext.Provider value={null}>{children(item, row)}</RepeaterSlotsContext.Provider>
                </FieldReset>
              </div>
              {!fixed && <div className="sl-repeater-actions">
                {reorderable && <>
                  <Button variant="ghost" size={size} icon className="sl-repeater-action" aria-label={messages.moveItemUp(rowLabel)}
                    disabled={off} aria-disabled={first || undefined}
                    onClick={() => { if (!first) moveRow(id, index - 1) }} onKeyDown={event => moveKeys(event, index)}>
                    <ArrowUpIcon size={iconSize} />
                  </Button>
                  <Button variant="ghost" size={size} icon className="sl-repeater-action" aria-label={messages.moveItemDown(rowLabel)}
                    disabled={off} aria-disabled={last || undefined}
                    onClick={() => { if (!last) moveRow(id, index + 1) }} onKeyDown={event => moveKeys(event, index)}>
                    <ArrowDownIcon size={iconSize} />
                  </Button>
                </>}
                <Button variant="ghost" size={size} icon className="sl-repeater-action" aria-label={messages.removeItem(rowLabel)}
                  disabled={off} aria-disabled={atMin || undefined} aria-describedby={atMin && min > 0 ? minId : undefined}
                  onClick={() => { if (!atMin) removeRow(id) }}>
                  <TrashIcon size={iconSize} />
                </Button>
              </div>}
            </div>
          </li>
        })}
      </ol>
      : <p className="sl-repeater-empty">{empty ?? messages.noItems}</p>}
    {!fixed && <Button ref={addRef} variant="secondary" size={size} className="sl-repeater-add" disabled={off}
      aria-disabled={atMax || undefined} aria-describedby={atMax ? maxId : undefined} onClick={addRow}>
      <PlusIcon size={iconSize} />{addLabel ?? messages.addItem}
    </Button>}
    {atMin && min > 0 && !fixed && <span id={minId} hidden>{messages.minItems(min)}</span>}
    {max !== undefined && atMax && !fixed && <span id={maxId} hidden>{messages.maxItems(max)}</span>}
    {slots?.after}
  </div>
}) as <T>(props: RepeaterProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null
