import { useCallback, useRef, type KeyboardEvent } from 'react'
import { isRtl } from './utils'

export type RovingOptions = {
  // Which arrows move: left/right, up/down, or all four (default horizontal).
  orientation?: 'horizontal' | 'vertical' | 'both'
  // Past the last item, go round to the first (default true).
  wrap?: boolean
  // Home and End jump to the first and last enabled item (default true).
  homeEnd?: boolean
  // Typing letters jumps to the next item whose label starts with them (default false).
  typeahead?: boolean
  // Finds the items inside the element that receives the key events
  // (default `[data-roving-item]`). Items with `disabled`, `aria-disabled="true"`
  // or `data-disabled` are skipped.
  selector?: string
  // Moves DOM focus to the item (default true). Turn it off for
  // aria-activedescendant widgets, where focus stays in the input.
  focus?: boolean
  // Called with the item moved to and its index among all items.
  onMove?: (item: HTMLElement, index: number) => void
}

const disabled = (item: HTMLElement) =>
  item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true' || item.hasAttribute('data-disabled')
const labelOf = (item: HTMLElement) => (item.dataset.label ?? item.textContent ?? '').trim().toLowerCase()

// Arrow-key movement among a group's items, read from the DOM at key time, so
// it works the same for data arrays and compound children. Left and right swap
// under right-to-left text. Spread the returned onKeyDown on the container and
// keep exactly one item at tabIndex 0 yourself (the selected or active one).
export function useRovingFocus({
  orientation = 'horizontal', wrap = true, homeEnd = true, typeahead = false, selector = '[data-roving-item]', focus = true, onMove,
}: RovingOptions = {}) {
  const search = useRef({ text: '', timer: 0 })
  const latest = useRef(onMove)
  latest.current = onMove

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const container = event.currentTarget
    const items = Array.from(container.querySelectorAll<HTMLElement>(selector))
    if (!items.length) return
    const target = event.target as HTMLElement
    const from = items.findIndex(item => item === target || item.contains(target))
    const active = from >= 0 ? from : items.findIndex(item => item.tabIndex === 0)
    const go = (index: number) => {
      event.preventDefault()
      const item = items[index]
      if (focus) item.focus()
      latest.current?.(item, index)
    }
    // The next enabled item `step` away from `start`, or -1.
    const seek = (start: number, step: number) => {
      for (let n = 1; n <= items.length; n++) {
        let index = start + step * n
        if (index < 0 || index >= items.length) {
          if (!wrap) return -1
          index = (index + items.length) % items.length
        }
        if (!disabled(items[index])) return index
      }
      return -1
    }

    const rtl = isRtl(container)
    const horizontal = orientation !== 'vertical', vertical = orientation !== 'horizontal'
    const steps: Record<string, number | undefined> = {
      ArrowRight: horizontal ? (rtl ? -1 : 1) : undefined,
      ArrowLeft: horizontal ? (rtl ? 1 : -1) : undefined,
      ArrowDown: vertical ? 1 : undefined,
      ArrowUp: vertical ? -1 : undefined,
    }
    const step = steps[event.key]
    if (step !== undefined) {
      const next = seek(active < 0 ? (step > 0 ? -1 : items.length) : active, step)
      if (next >= 0) go(next)
      else event.preventDefault()
      return
    }
    if (homeEnd && (event.key === 'Home' || event.key === 'End')) {
      const next = event.key === 'Home' ? seek(-1, 1) : seek(items.length, -1)
      if (next >= 0) go(next)
      return
    }
    // Typeahead: printable keys build a search for half a second; a Space
    // only counts once a search has started, so it still activates the item.
    if (typeahead && event.key.length === 1 && (event.key !== ' ' || search.current.text)) {
      window.clearTimeout(search.current.timer)
      const text = search.current.text + event.key.toLowerCase()
      search.current = { text, timer: window.setTimeout(() => { search.current.text = '' }, 500) }
      // A repeated single letter cycles through the matches.
      const repeat = text.length > 1 && text.split('').every(letter => letter === text[0])
      const needle = repeat ? text[0] : text
      const start = text.length === 1 || repeat ? active : active - 1
      for (let n = 1; n <= items.length; n++) {
        const index = (start + n + items.length) % items.length
        if (!disabled(items[index]) && labelOf(items[index]).startsWith(needle)) { go(index); return }
      }
    }
  }, [orientation, wrap, homeEnd, typeahead, selector, focus])

  return { onKeyDown }
}
