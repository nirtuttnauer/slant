import { forwardRef, useId, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { cx } from '../cx'
import { ChevronDownIcon } from '../icons'
import {
  Listbox, ListboxPopup, clamp, firstOption, lastOption, optionId, safeId, stepOption, useControllableState, useDismiss, useField,
  useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useSlant, useTypeahead, type ListOption, type Placement,
} from '../internal'

export type SelectOption = ListOption

export type SelectProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'name' | 'form' | 'disabled'> & {
  /**
   * The options, in order: `{ value, label, textValue?, description?, disabled?, reason? }`. The closed select shows the
   * chosen option's `textValue`, else its label; typeahead matches `textValue`, else a string label.
   */
  options: readonly SelectOption[]
  /** The chosen option's value, or null for none. Pass it with onValueChange to control the select; leave it out to let it keep its own. */
  value?: string | null
  /** The value an uncontrolled select starts with. Without one nothing is chosen and the placeholder shows. */
  defaultValue?: string
  /** Called with the option's value when the reader chooses a different one. */
  onValueChange?: (value: string) => void
  /** Whether the list is open. Pass it with onOpenChange to control it; leave it out and the select keeps its own state. */
  open?: boolean
  /** Whether the list starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state whenever the list opens or closes. */
  onOpenChange?: (open: boolean) => void
  /**
   * What the button shows while nothing is chosen. From the root's `messages.selectPlaceholder`.
   * @default 'Choose…'
   */
  placeholder?: string
  /** The accessible name, unless a Field's label or `aria-labelledby` names the select. The button's text is its value, never its name. */
  label?: string
  /** Submits the select with a form: a hidden input with this name carries the chosen value (`''` while none is). */
  name?: string
  /** The id of the form the hidden input belongs to, when the select sits outside it. */
  form?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** Focusable and showing its value, but never opens. Inside a Field, the field's `readOnly` does this. */
  readOnly?: boolean
  /** Sets aria-required. Inside a Field, the field's `required` does this. */
  required?: boolean
  /** Dims the select and ignores input; a disabled select is not submitted. Inside a Field, the field's `disabled` does this. */
  disabled?: boolean
  /**
   * The side of the button the list hangs from, and the edge it lines up with. Start and end follow the text direction,
   * and the list flips to the other side when this one lacks room.
   * @default 'bottom-start'
   */
  placement?: Placement
}

// Presses inside the list keep focus on the button.
const keepFocus = (event: MouseEvent) => event.preventDefault()

// A select-only combobox: a button showing the chosen option that opens a
// listbox in a popup, as a native select does. Focus never leaves the button,
// which points at the active option through aria-activedescendant. The ref,
// className, style and other attributes reach the button.
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select({
  options, value: valueProp, defaultValue, onValueChange, open: openProp, defaultOpen = false, onOpenChange,
  placeholder, label, name, form, size = 'md', invalid, readOnly, required, disabled, placement = 'bottom-start',
  className, onClick, onKeyDown, onPointerDown, ...rest
}, ref) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp, defaultValue: defaultValue ?? null, onChange: next => { if (next !== null) onValueChange?.(next) },
  })
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  // The option the pointer or the keys last lit, for this opening only.
  const [active, setActive] = useState<string>()
  if (!open && active !== undefined) setActive(undefined)

  // Inside a Field: its id, description, error and states. Its label (through
  // `for`) or aria-labelledby names the button; aria-label would override
  // either, so it is left off then.
  const field = useFieldControl({ ...rest, invalid, disabled, required, readOnly })
  const fieldLabel = useField()
  const labelledBy = rest['aria-labelledby'] ?? (fieldLabel?.hasLabel ? fieldLabel.labelId : undefined)
  const ariaLabel = labelledBy ? undefined : label ?? rest['aria-label']

  const listId = safeId(useId(), 'select-list')
  const button = useRef<HTMLButtonElement>(null)
  const merged = useMergedRefs(ref, button)
  const popup = useRef<HTMLDivElement>(null)
  const typeahead = useTypeahead()
  // Until when a typeahead search is under way (so a Space extends it rather than choosing).
  const searching = useRef(0)
  // Whether the click on its way began as a press on the button itself: one
  // that comes from the Field's label only focuses it, as a native select's does.
  const pressed = useRef(false)

  const enabled = (index: number) => index >= 0 && index < options.length && !options[index].disabled
  const chosenIndex = options.findIndex(option => option.value === value)
  const chosen = chosenIndex >= 0 ? options[chosenIndex] : undefined
  // Where an opening lands: the chosen option, else the first (or the last) enabled one.
  const landing = (end: 'first' | 'last') => enabled(chosenIndex) ? chosenIndex : end === 'first' ? firstOption(options) : lastOption(options)
  const litIndex = options.findIndex(option => option.value === active)
  const activeIndex = !open ? -1 : enabled(litIndex) ? litIndex : landing('first')
  const activeValue = activeIndex >= 0 ? options[activeIndex].value : undefined
  const hasList = options.length > 0

  const show = (index: number) => {
    setActive(index >= 0 ? options[index].value : undefined)
    setOpen(true)
  }
  const choose = (index: number) => {
    if (enabled(index)) setValue(options[index].value)
    setOpen(false)
  }
  // Ten options on from `from`, or the nearest enabled one short of that.
  const page = (from: number, step: 1 | -1) => {
    const target = clamp(from + step * 10, 0, options.length - 1)
    for (let index = target; index >= 0 && index < options.length; index += step) if (!options[index].disabled) return index
    for (let index = target - step; index >= 0 && index < options.length; index -= step) if (!options[index].disabled) return index
    return from
  }
  // The typeahead match for a key (−1 for none), or null when the key isn't
  // one: printable without Ctrl, Alt or Meta, and a Space only mid-search.
  const match = (event: KeyboardEvent, from: number) => {
    const { key } = event
    if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return null
    if (key === ' ' && performance.now() > searching.current) return null
    searching.current = performance.now() + 500
    return typeahead(key, options, from)
  }

  // Escape, a press outside and focus leaving close it. Escape is left to
  // useDismiss, so only the topmost layer answers it.
  useDismiss({ open, inside: [popup, button], onDismiss: () => setOpen(false) })

  // The list mounts before its portal joins the page, so it can't scroll its
  // active option into view itself on the first frame; once the popup is
  // placed, bring the chosen option into view.
  useIsomorphicLayoutEffect(() => {
    if (open) popup.current?.querySelector<HTMLElement>('[data-active]')?.scrollIntoView?.({ block: 'nearest' })
  }, [open])

  const keys = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing || field.readOnly) return
    const { key, altKey } = event
    if (!open) {
      let index: number
      if (key === 'ArrowDown' || key === 'Enter' || key === ' ') index = landing('first')
      else if (key === 'ArrowUp' && !altKey) index = landing('last')
      else if (key === 'Home') index = firstOption(options)
      else if (key === 'End') index = lastOption(options)
      else {
        const found = match(event, chosenIndex)
        if (found === null) return
        index = found >= 0 ? found : landing('first')
      }
      event.preventDefault()
      show(index)
      return
    }
    // Tab closes without choosing and lets focus move on.
    if (key === 'Tab') { setOpen(false); return }
    let index: number
    if (key === 'ArrowDown') index = altKey ? activeIndex : stepOption(options, activeIndex, 1)
    else if (key === 'ArrowUp' && altKey) { event.preventDefault(); choose(activeIndex); return }
    else if (key === 'ArrowUp') index = stepOption(options, activeIndex, -1)
    else if (key === 'Home') index = firstOption(options)
    else if (key === 'End') index = lastOption(options)
    else if (key === 'PageDown') index = page(activeIndex, 1)
    else if (key === 'PageUp') index = page(activeIndex, -1)
    else if (key === 'Enter') { event.preventDefault(); choose(activeIndex); return }
    else {
      const found = match(event, activeIndex)
      if (found === null) {
        if (key === ' ') { event.preventDefault(); choose(activeIndex) }
        return
      }
      index = found >= 0 ? found : activeIndex
    }
    event.preventDefault()
    if (index >= 0) setActive(options[index].value)
  }

  const shown = chosen ? chosen.textValue ?? chosen.label : placeholder ?? messages.selectPlaceholder

  return <>
    <button type="button" role="combobox" {...rest} ref={merged} id={field.id} className={cx('sl-select', className)} data-size={size}
      aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={open && hasList ? listId : undefined}
      aria-activedescendant={activeValue === undefined ? undefined : optionId(listId, activeValue)}
      aria-required={field.required || undefined} aria-readonly={field.readOnly || undefined} aria-invalid={field.invalid || undefined}
      aria-describedby={field.describedBy} disabled={field.disabled}
      onKeyDown={keys}
      onPointerDown={event => {
        onPointerDown?.(event)
        if (event.button !== 0) return
        pressed.current = true
        // A press that ends off the button never clicks it: forget it once its click would have come.
        document.addEventListener('pointerup', () => window.setTimeout(() => { pressed.current = false }), { once: true, capture: true })
      }}
      onClick={event => {
        onClick?.(event)
        const fromPress = pressed.current
        pressed.current = false
        if (event.defaultPrevented || field.disabled) return
        button.current?.focus()
        if (!fromPress || field.readOnly) return
        if (open) setOpen(false)
        else show(landing('first'))
      }}>
      <span className="sl-select-value" data-placeholder={chosen ? undefined : ''}>{shown}</span>
      <ChevronDownIcon className="sl-select-chevron" size={14} />
    </button>
    {name !== undefined && <input type="hidden" name={name} form={form} value={value ?? ''} disabled={field.disabled} />}
    {open && <ListboxPopup ref={popup} anchor={button} placement={placement} onMouseDown={keepFocus}>
      {hasList
        ? <Listbox id={listId} options={options} active={activeValue} isSelected={option => option === value}
          onActiveChange={setActive}
          onPick={picked => { setValue(picked); setOpen(false); button.current?.focus() }}
          aria-labelledby={labelledBy} aria-label={ariaLabel} />
        : <p className="sl-listbox-empty">{messages.noResults('')}</p>}
    </ListboxPopup>}
  </>
})
