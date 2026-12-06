import { forwardRef, useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { cx } from '../cx'
import { ChevronDownIcon } from '../icons'
import {
  FieldReset, Listbox, ListboxPopup, firstOption, lastOption, optionId, optionText, safeId, stepOption,
  useAnnouncer, useControllableState, useDismiss, useField, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useSlant,
  type ListOption, type Placement,
} from '../internal'
import { Input } from '../primitives/Input'
import { InputGroup } from './InputGroup'

export type ComboboxOption = ListOption

export type ComboboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'type'> & {
  /** The options to choose from. Each `value` is unique; `textValue` (else a string `label`) is what the filter matches and what the input shows once the option is chosen. */
  options: readonly ComboboxOption[]
  /** The chosen option's value, or null for none. Pass it to control the choice; leave it out and the combobox keeps its own. */
  value?: string | null
  /** The value an uncontrolled combobox starts with. */
  defaultValue?: string
  /** Called with the chosen option's value, and with null when the text is cleared (or, with `allowCustom`, left matching no option). */
  onValueChange?: (value: string | null) => void
  /** The text in the input. Pass it to control the text; leave it out and the combobox keeps its own. */
  inputValue?: string
  /**
   * The text an uncontrolled input starts with.
   * @default the chosen option's text, else ''
   */
  defaultInputValue?: string
  /** Called with the new text as the reader types, and when choosing, leaving or clearing the field rewrites it. The hook for an async source: search with it, then pass the results as `options`. */
  onInputValueChange?: (text: string) => void
  /**
   * Which options the typed text keeps. `false` shows `options` as given, for a
   * source that filters them itself (a server search, say).
   * @default a case-insensitive "contains" on each option's text
   */
  filter?: false | ((option: ComboboxOption, query: string) => boolean)
  /**
   * The options are being fetched: the list is marked busy and shows
   * `messages.loadingResults` under whatever options it has.
   * @default false
   */
  loading?: boolean
  /**
   * What the list shows when no option matches. From the root's `messages.noResults`.
   * @default query => `No results for “${query}”`
   */
  emptyText?: (query: string) => ReactNode
  /**
   * Accept text that matches no option: it stays in the input, `onValueChange`
   * gets null, and a form submits the text. Without it, leaving the field puts
   * the chosen option's text back.
   * @default false
   */
  allowCustom?: boolean
  /** Whether the list is open. Pass it with onOpenChange to control it; leave it out and the combobox keeps its own. */
  open?: boolean
  /**
   * Whether the list starts open, when uncontrolled.
   * @default false
   */
  defaultOpen?: boolean
  /** Called with the new state whenever the list opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** The accessible name of the input and its list, unless a Field's label or `aria-labelledby` names them. */
  label?: string
  /** Submits the chosen value (with `allowCustom`, else the typed text) through a hidden input; empty while nothing is chosen. */
  name?: string
  /** The id of the form the hidden input belongs to, when it sits outside it. */
  form?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /**
   * Where the list opens against the field. It flips to the other side when this one lacks room.
   * @default 'bottom-start'
   */
  placement?: Placement
}

// The default filter: the option's text contains the query, ignoring case.
const contains = (option: ComboboxOption, query: string) => optionText(option).toLowerCase().includes(query.trim().toLowerCase())

const keepFocus = (event: MouseEvent) => event.preventDefault()

// An editable combobox with list autocomplete: typing filters a list of
// options under the field, the arrows move through it while focus stays in
// the input (aria-activedescendant), and Enter or a click chooses. It is an
// InputGroup: the ref and other attributes reach the <input>, className and
// style the group, and a `name` submits the chosen value through a hidden input.
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox({
  options, value: valueProp, defaultValue, onValueChange, inputValue, defaultInputValue, onInputValueChange,
  filter, loading = false, emptyText, allowCustom = false, open: openProp, defaultOpen = false, onOpenChange,
  label, name, form, size, invalid, placement = 'bottom-start', className, style, onKeyDown, onBlur, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const listId = safeId(useId(), 'listbox')
  const group = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const inputRef = useMergedRefs(ref, input)
  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Input below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  const fieldContext = useField()
  const named = Boolean(rest['aria-labelledby'] || fieldContext?.hasLabel)
  const locked = Boolean(field.disabled || field.readOnly)

  const [value, setValue] = useControllableState<string | null>({ value: valueProp, defaultValue: defaultValue ?? null, onChange: onValueChange })
  const find = (of: string | null) => of === null ? undefined : options.find(option => option.value === of)
  // The chosen value and the text it was shown with, so the text can be put
  // back after the option has left `options` (an async source's next results).
  const [initial] = useState(() => {
    const option = find(value)
    return { value, text: option ? optionText(option) : value === null ? '' : inputValue ?? defaultInputValue ?? '' }
  })
  const known = useRef(initial)
  const textOf = (of: string | null) => {
    if (of === null) return ''
    const option = find(of)
    if (option) return optionText(option)
    return known.current.value === of ? known.current.text : ''
  }
  const [text, setText] = useControllableState({ value: inputValue, defaultValue: () => defaultInputValue ?? known.current.text, onChange: onInputValueChange })
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  // True once the reader types: the list then keeps only what matches the
  // text. Choosing, leaving the field or opening from the button shows every option.
  const [filtering, setFiltering] = useState(false)
  // The active option's value, and whether the first match stands in when
  // that one isn't in the list (after typing, or once the arrows have moved).
  const [active, setActive] = useState<string>()
  const [autoActive, setAutoActive] = useState(false)

  const query = filtering ? text : ''
  const visible = filter === false ? options : options.filter(option => (filter ?? contains)(option, query))
  const shown = open && !locked
  // With nothing to list (and nothing on the way), the popup holds only the
  // empty line: no listbox, so the input reports itself collapsed.
  const listed = shown && (loading || visible.length > 0)
  const explicit = visible.findIndex(option => option.value === active && !option.disabled)
  const activeIndex = explicit >= 0 ? explicit : autoActive ? firstOption(visible) : -1
  const activeOption = listed && activeIndex >= 0 ? visible[activeIndex] : undefined

  // The value as the combobox last set it. A value that differs came from the
  // parent (or the parent turned a change down): the text follows it.
  const seen = useRef(value)
  const choose = (next: string | null, nextText: string) => {
    known.current = { value: next, text: nextText }
    seen.current = next
    setValue(next)
  }
  useIsomorphicLayoutEffect(() => {
    if (Object.is(seen.current, value)) return
    seen.current = value
    const next = textOf(value)
    known.current = { value, text: next }
    setText(next)
    setFiltering(false)
  })

  const openOn = (index: number, auto: boolean) => {
    if (locked) return
    setActive(index >= 0 ? visible[index]?.value : undefined)
    setAutoActive(auto)
    setOpen(true)
  }
  const close = () => setOpen(false)
  const pick = (option: ComboboxOption) => {
    const next = optionText(option)
    choose(option.value, next)
    setText(next)
    setFiltering(false)
    close()
  }
  const clear = () => {
    choose(null, '')
    setText('')
    setFiltering(false)
  }
  // Leaving the field (blur, Tab, Enter with nothing active): without
  // allowCustom the chosen option's text comes back; with it, text naming an
  // option chooses it, and any other text stays, with no option chosen.
  const commit = () => {
    setFiltering(false)
    close()
    if (!allowCustom) {
      setText(textOf(value))
      return
    }
    const needle = text.trim().toLowerCase()
    const match = needle ? options.find(option => !option.disabled && optionText(option).toLowerCase() === needle) : undefined
    if (match) pick(match)
    else choose(null, text)
  }
  const type = (next: string) => {
    setText(next)
    setFiltering(true)
    setActive(undefined)
    setAutoActive(true)
    if (!next) choose(null, '')
    if (!locked) setOpen(true)
  }
  const toggle = () => {
    input.current?.focus()
    if (shown) close()
    else {
      setFiltering(false)
      openOn(-1, false)
    }
  }

  // The chosen option's index in the list, for opening on it.
  const chosenIndex = () => visible.findIndex(option => option.value === value && !option.disabled)
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const down = event.key === 'ArrowDown'
    if (down || event.key === 'ArrowUp') {
      if (locked) return
      event.preventDefault()
      if (event.altKey) {
        if (down && !shown) openOn(-1, false)
        else if (!down && shown) close()
        return
      }
      // From no active option: down to the chosen one, else the first; up to the last.
      if (!shown || activeIndex < 0) {
        const chosen = down ? chosenIndex() : -1
        openOn(chosen >= 0 ? chosen : down ? firstOption(visible) : lastOption(visible), true)
        return
      }
      const next = stepOption(visible, activeIndex, down ? 1 : -1, true)
      setActive(next >= 0 ? visible[next].value : undefined)
      setAutoActive(true)
    } else if (event.key === 'Enter') {
      if (activeOption) {
        // Choosing is all this Enter does: a form around the field isn't submitted.
        event.preventDefault()
        pick(activeOption)
      } else {
        // Committed before the browser's own Enter handling, so a form
        // submitted by it carries the result.
        flushSync(commit)
      }
    } else if (event.key === 'Escape') {
      // Closing the list, or clearing the text, is all Escape does here: it
      // doesn't also close a dialog around the field. With the list closed
      // and the field empty, it goes on as usual.
      if (shown) close()
      else if (text && !field.readOnly) clear()
      else return
      event.preventDefault()
      event.stopPropagation()
    }
  }

  // Escape is the input's (above); a press outside or focus leaving closes
  // the list, and the blur that comes with them commits the text.
  useDismiss({ open: shown, inside: [group, popup], onDismiss: close })

  // The number of results, read out politely once the list settles.
  const count = visible.length
  // biome-ignore lint/correctness/useExhaustiveDependencies: each change of the query restarts the wait, so the count is read once typing pauses
  useEffect(() => {
    if (!shown || loading) return
    const timer = window.setTimeout(() => announce(messages.results(count)), 400)
    return () => window.clearTimeout(timer)
  }, [shown, loading, count, query, announce, messages])

  // The list is named like the input: aria-labelledby, else the Field's label, else `label`.
  const listName = rest['aria-labelledby'] ? { 'aria-labelledby': rest['aria-labelledby'] }
    : fieldContext?.hasLabel ? { 'aria-labelledby': fieldContext.labelId }
    : { 'aria-label': label ?? rest['aria-label'] }

  const toggleButton = <button type="button" className="sl-combobox-toggle" tabIndex={-1} aria-label={messages.showOptions}
    aria-expanded={listed} aria-controls={listed ? listId : undefined} disabled={locked} onMouseDown={keepFocus} onClick={toggle}>
    <ChevronDownIcon className="sl-combobox-chevron" size={14} />
  </button>

  return <InputGroup ref={group} className={cx('sl-combobox', className)} style={style} size={size} trailing={toggleButton}
    data-open={shown ? '' : undefined}>
    <FieldReset>
      <Input autoComplete="off" {...rest} ref={inputRef} type="text" role="combobox" className="sl-combobox-input"
        aria-label={named ? undefined : label ?? rest['aria-label']}
        aria-autocomplete="list" aria-expanded={listed} aria-controls={listed ? listId : undefined}
        aria-activedescendant={activeOption ? optionId(listId, activeOption.value) : undefined}
        id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={field.invalid}
        aria-describedby={field.describedBy}
        value={text} onChange={event => type(event.target.value)} onKeyDown={keys}
        onBlur={event => { onBlur?.(event); commit() }} />
    </FieldReset>
    {name !== undefined && <input type="hidden" name={name} form={form} value={value ?? (allowCustom ? text : '')} disabled={field.disabled} />}
    {/* A press anywhere in the popup (its padding, the empty line, the scrollbar) keeps focus in the input. */}
    {shown && <ListboxPopup ref={popup} anchor={group} placement={placement} onMouseDown={keepFocus}>
      {listed && <Listbox id={listId} options={visible} active={activeOption?.value} isSelected={option => option === value}
        aria-busy={loading || undefined} {...listName}
        onActiveChange={next => { setActive(next); setAutoActive(true) }}
        onPick={picked => { const option = visible.find(item => item.value === picked); if (option) pick(option) }} />}
      {loading ? <p className="sl-listbox-empty">{messages.loadingResults}</p>
        : !visible.length && <p className="sl-listbox-empty">{emptyText ? emptyText(query) : messages.noResults(query)}</p>}
    </ListboxPopup>}
  </InputGroup>
})
