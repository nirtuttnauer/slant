import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { useSlant } from './context'
import { isRtl } from './utils'

export type ReorderOptions = {
  /** The list's element. Its items carry `data-reorder-index` (itemProps sets it), which a drag reads to find where it is. */
  container: RefObject<HTMLElement | null>
  /** How many items there are. */
  count: number
  /**
   * Moves the item at `from` to `to`, both indexes in the list as it stands. Called once per step: each
   * arrow press, and each time a drag crosses an item, so the list reorders live under the pointer.
   */
  onMove: (from: number, to: number) => void
  /** The direction the items run in. Horizontal lists follow the text direction. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal'
  /**
   * The item's name, read in the announcement after a move: "Design, moved to 2 of 5". The index is the
   * item's in the list as the caller last rendered it (a key move asks before the move).
   */
  itemName?: (index: number) => string
  /** No moving, by key or pointer. */
  disabled?: boolean
}

// Reordering a list by keyboard and pointer, for any list whose order the
// caller owns (DocumentTabs, Repeater, a sortable list):
// - Alt+Arrow keys move the focused item one place, Alt+Home and Alt+End to
//   either end, and the new place is announced. Focus stays on the item, which
//   keeps its React key.
// - A drag from a handle moves the item live as the pointer crosses the
//   midpoint of a neighbour; Escape during the drag puts it back.
// Spread `itemProps(index)` on each item and `handleProps(index)` on the
// element a drag starts from (the item itself, or a grip inside it).
export function useReorder({ container, count, onMove, orientation = 'vertical', itemName, disabled = false }: ReorderOptions) {
  const { messages, announce } = useSlant()
  const [dragging, setDragging] = useState<number | null>(null)
  const drag = useRef<{ pointer: number; origin: number; at: number } | null>(null)
  const latest = useRef({ count, onMove, orientation, itemName, disabled, messages, announce })
  latest.current = { count, onMove, orientation, itemName, disabled, messages, announce }

  // `name` is read before a move that the owner hasn't rendered yet: until it
  // re-renders, itemName still sees the list as it stood.
  const speakMove = useCallback((index: number, name?: string) => {
    const { itemName, messages: strings, announce: say, count: total } = latest.current
    say(strings.movedTo(name ?? itemName?.(index) ?? '', index + 1, total))
  }, [])

  const move = useCallback((from: number, to: number) => {
    const { count: total, onMove: report } = latest.current
    const target = Math.max(0, Math.min(total - 1, to))
    if (target === from) return from
    report(from, target)
    return target
  }, [])

  // Handles the move keys on an item; returns whether it did, so a caller
  // with its own keys can skip them.
  const keyDown = useCallback((event: KeyboardEvent<HTMLElement>, index: number) => {
    const { disabled: off, orientation: axis, count: total } = latest.current
    if (off || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false
    const rtl = axis === 'horizontal' && isRtl(event.currentTarget)
    const back = axis === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
    const forward = axis === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
    let to: number | null = null
    if (event.key === back) to = index - 1
    else if (event.key === forward) to = index + 1
    else if (event.key === 'Home') to = 0
    else if (event.key === 'End') to = total - 1
    if (to === null) return false
    event.preventDefault()
    const name = latest.current.itemName?.(index)
    const landed = move(index, to)
    if (landed !== index) speakMove(landed, name)
    return true
  }, [move, speakMove])

  // The item a pointer at (x, y) should move to: the first item whose
  // midpoint lies beyond the pointer, counting from the dragged item.
  const targetAt = useCallback((x: number, y: number, from: number) => {
    const list = container.current
    if (!list) return from
    const axis = latest.current.orientation
    const rtl = axis === 'horizontal' && isRtl(list)
    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-reorder-index]'))
      .filter(item => item.closest('[data-reorder-list]') === list || !item.closest('[data-reorder-list]'))
      .sort((a, b) => Number(a.dataset.reorderIndex) - Number(b.dataset.reorderIndex))
    let to = from
    for (const item of items) {
      const index = Number(item.dataset.reorderIndex)
      if (index === from) continue
      const box = item.getBoundingClientRect()
      const middle = axis === 'vertical' ? box.top + box.height / 2 : box.left + box.width / 2
      const position = axis === 'vertical' ? y : x
      const past = rtl ? position < middle : position > middle
      if (index > from && past) to = Math.max(to, index)
      if (index < from && !past) to = Math.min(to, index)
    }
    return to
  }, [container])

  const handleProps = useCallback((index: number) => ({
    'data-reorder-handle': '',
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (latest.current.disabled || event.button !== 0 || drag.current) return
      drag.current = { pointer: event.pointerId, origin: index, at: index }
      event.currentTarget.setPointerCapture?.(event.pointerId)
      setDragging(index)
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const state = drag.current
      if (!state || state.pointer !== event.pointerId) return
      const to = targetAt(event.clientX, event.clientY, state.at)
      if (to !== state.at) {
        state.at = move(state.at, to)
        setDragging(state.at)
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const state = drag.current
      if (!state || state.pointer !== event.pointerId) return
      drag.current = null
      setDragging(null)
      if (state.at !== state.origin) speakMove(state.at)
    },
    onPointerCancel: () => {
      const state = drag.current
      if (!state) return
      drag.current = null
      setDragging(null)
      if (state.at !== state.origin) move(state.at, state.origin)
    },
  }), [move, speakMove, targetAt])

  // Escape during a drag puts the item back where the drag began, wherever focus is.
  useEffect(() => {
    if (dragging === null) return
    const keydown = (event: globalThis.KeyboardEvent) => {
      const state = drag.current
      if (!state || event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      drag.current = null
      setDragging(null)
      if (state.at === state.origin) return
      const { itemName: name, messages: strings, announce: say } = latest.current
      const moved = name?.(state.at) ?? ''
      move(state.at, state.origin)
      say(strings.moveCancelled(moved))
    }
    document.addEventListener('keydown', keydown, true)
    return () => document.removeEventListener('keydown', keydown, true)
  }, [dragging, move])

  const itemProps = useCallback((index: number) => ({
    'data-reorder-index': index,
    'data-dragging': dragging === index ? '' : undefined,
  }), [dragging])

  return {
    /** The props for the list element, so a drag inside a nested list stays in its own list. */
    listProps: { 'data-reorder-list': '' },
    /** The props for each item: its index, read by a drag, and `data-dragging` while it is the one dragged. */
    itemProps,
    /** The props for the element a drag starts from. */
    handleProps,
    /** Handles Alt+Arrow, Alt+Home and Alt+End on an item; returns true when it moved it. */
    keyDown,
    /** The index of the item being dragged, or null. */
    dragging,
  }
}
