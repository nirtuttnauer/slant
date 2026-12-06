import { forwardRef, useCallback, useRef, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import { cx } from '../cx'
import { CheckIcon } from '../icons'
import { useIsomorphicLayoutEffect } from './context'
import { Portal } from './Portal'
import { useAnchor, type Placement } from './useAnchor'
import { useMergedRefs } from './useMergedRefs'
import { safeId } from './utils'

// The list of options that Select opens, and that Combobox and TagInput
// filter as the reader types: an ARIA listbox whose options are never
// focused. Focus stays on the control that owns the list (Select's button,
// Combobox's input), which points at the active option through
// aria-activedescendant, so these helpers keep the active option as a value
// and leave the keys to the control.

export type ListOption = {
  /** The value reported and submitted; unique within its list. */
  value: string
  /** What the option shows. */
  label: ReactNode
  /** The text that typeahead and filtering match and a closed Select shows. By default the label when it is a string, else the value. */
  textValue?: string
  /** A second, muted line under the label. */
  description?: ReactNode
  /** Shown but not choosable; the arrow keys skip it. */
  disabled?: boolean
  /** Why a disabled option can't be chosen: a muted line under the label (after any description), kept readable while the rest of the option dims, and the option's accessible description. Ignored while the option is enabled. */
  reason?: ReactNode
}

// The plain text of an option, for matching and for showing it closed.
export const optionText = (option: ListOption) =>
  option.textValue ?? (typeof option.label === 'string' || typeof option.label === 'number' ? String(option.label) : option.value)

// The id of an option's element inside the list `listId`.
export const optionId = (listId: string, value: string) => safeId(listId, 'option', value)

// The id of the line that says why an option is disabled: from the same list
// id and value as optionId, under its own word, so no option's value can
// collide with it. CommandBar names its reasons with it too.
export const optionReasonId = (listId: string, value: string) => safeId(listId, 'reason', value)

// Whether a node renders anything, so an empty reason adds no description.
const shows = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''

// The index of the enabled option `step` places past `from` (−1 and the
// length are the ends), or −1 when there is none. Without `wrap` it stops at
// the ends, staying on `from` when that is enabled.
export function stepOption(options: readonly ListOption[], from: number, step: number, wrap = false) {
  const count = options.length
  for (let n = 1; n <= count; n++) {
    let index = from + step * n
    if (index < 0 || index >= count) {
      if (!wrap) return from >= 0 && from < count && !options[from].disabled ? from : -1
      index = (index + count) % count
    }
    if (!options[index].disabled) return index
  }
  return -1
}
export const firstOption = (options: readonly ListOption[]) => stepOption(options, -1, 1)
export const lastOption = (options: readonly ListOption[]) => stepOption(options, options.length, -1)

// Typeahead over a list's options, with useRovingFocus's rules: printable
// keys build a search for half a second, and a repeated single letter cycles
// through the options that start with it. Call the returned function with a
// key and the active index; it returns the index to move to, or −1 (no match,
// or not a typeahead key: a Space only counts once a search has started).
export function useTypeahead() {
  const search = useRef({ text: '', timer: 0 })
  return useCallback((key: string, options: readonly ListOption[], from: number) => {
    if (key.length !== 1 || (key === ' ' && !search.current.text)) return -1
    window.clearTimeout(search.current.timer)
    const text = search.current.text + key.toLowerCase()
    search.current = { text, timer: window.setTimeout(() => { search.current.text = '' }, 500) }
    const repeat = text.length > 1 && text.split('').every(letter => letter === text[0])
    const needle = repeat ? text[0] : text
    const start = text.length === 1 || repeat ? from : from - 1
    for (let n = 1; n <= options.length; n++) {
      const index = (((start + n) % options.length) + options.length) % options.length
      if (!options[index].disabled && optionText(options[index]).trim().toLowerCase().startsWith(needle)) return index
    }
    return -1
  }, [])
}

// The matcher useTypeahead returns.
export type Typeahead = ReturnType<typeof useTypeahead>

export type ListboxProps = Omit<HTMLAttributes<HTMLUListElement>, 'onSelect'> & {
  // The list's id; each option's is optionId(id, value).
  id: string
  options: readonly ListOption[]
  // The value of the active option (the one aria-activedescendant names), if any.
  active: string | undefined
  isSelected: (value: string) => boolean
  // The pointer moved onto an enabled option.
  onActiveChange: (value: string) => void
  // An enabled option was clicked.
  onPick: (value: string) => void
  // Several options can be selected at once (aria-multiselectable).
  multiple?: boolean
}

// The listbox: one row per option, with a check on the selected ones and the
// active one lit. A press on an option keeps focus where it was (the button
// or input that owns the list), and the active option scrolls into view.
export const Listbox = forwardRef<HTMLUListElement, ListboxProps>(function Listbox({
  id, options, active, isSelected, onActiveChange, onPick, multiple, className, ...rest
}, ref) {
  const list = useRef<HTMLUListElement>(null)
  const merged = useMergedRefs(ref, list)
  useIsomorphicLayoutEffect(() => {
    if (active === undefined) return
    list.current?.querySelector<HTMLElement>('[data-active]')?.scrollIntoView?.({ block: 'nearest' })
  }, [active])
  return <ul ref={merged} id={id} className={cx('sl-listbox', className)} role="listbox" tabIndex={-1}
    aria-multiselectable={multiple || undefined} {...rest}>
    {options.map(option => {
      const selected = isSelected(option.value)
      // A disabled option's reason describes it. The line is hidden from the
      // option's name, which its content gives, so it is read once, as the
      // description (aria-describedby still reads a hidden element).
      const reasonId = option.disabled && shows(option.reason) ? optionReasonId(id, option.value) : undefined
      return <li key={option.value} id={optionId(id, option.value)} className="sl-listbox-option" role="option"
        aria-selected={selected} aria-disabled={option.disabled || undefined} aria-describedby={reasonId}
        data-active={option.value === active ? '' : undefined} data-selected={selected ? '' : undefined}
        data-reason={reasonId ? '' : undefined}
        onPointerMove={() => { if (!option.disabled && option.value !== active) onActiveChange(option.value) }}
        onMouseDown={event => event.preventDefault()}
        onClick={() => { if (!option.disabled) onPick(option.value) }}>
        <span className="sl-listbox-check" aria-hidden="true">{selected && <CheckIcon size={14} />}</span>
        <span className="sl-listbox-text">
          <span className="sl-listbox-label">{option.label}</span>
          {option.description !== undefined && <span className="sl-listbox-description">{option.description}</span>}
          {reasonId && <span id={reasonId} className="sl-listbox-reason" aria-hidden="true">{option.reason}</span>}
        </span>
      </li>
    })}
  </ul>
})

export type ListboxPopupProps = HTMLAttributes<HTMLDivElement> & {
  // What the popup sits against: the Select's button, the Combobox's field.
  anchor: RefObject<HTMLElement | null>
  // Default bottom-start; it flips above when there is no room below.
  placement?: Placement
}

// The surface a listbox opens in: portaled (into the nearest PortalContainer,
// so it works inside a Dialog or a Popover), anchored under its control, at
// least as wide as it, and flipping above when there is no room below.
// Render it only while open. Hold its ref for useDismiss's `inside`.
export const ListboxPopup = forwardRef<HTMLDivElement, ListboxPopupProps>(function ListboxPopup({
  anchor, placement = 'bottom-start', className, ...rest
}, ref) {
  const popup = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(ref, popup)
  useAnchor({ open: true, anchor, floating: popup, placement, offset: 4, matchWidth: true })
  // Opening on an option far down the list shows it. The Listbox's own
  // scroll runs before the portal is on the page; this runs after, once placed.
  useIsomorphicLayoutEffect(() => {
    popup.current?.querySelector<HTMLElement>('[data-active]')?.scrollIntoView?.({ block: 'nearest' })
  }, [])
  return <Portal>
    <div ref={merged} className={cx('sl-listbox-popup', className)} {...rest} />
  </Portal>
})
