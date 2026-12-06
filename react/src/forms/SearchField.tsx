import { forwardRef, useEffect, useRef, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { cx } from '../cx'
import { SearchIcon, XIcon } from '../icons'
import { FieldReset, useControllableState, useField, useFieldControl, useMergedRefs, useSlant } from '../internal'
import { Input } from '../primitives/Input'
import { Kbd } from '../primitives/Kbd'
import { InputGroup } from './InputGroup'

export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'size'> & {
  /** The query. Pass it to control the field; leave it out to let the field keep its own. */
  value?: string
  /**
   * The query an uncontrolled field starts with.
   * @default ''
   */
  defaultValue?: string
  /** Called with the new query as the reader types, and with `''` when the clear button or Escape empties it. */
  onValueChange?: (value: string) => void
  /** Called with the query when the reader presses Enter. */
  onSearch?: (value: string) => void
  /**
   * The accessible name, unless a Field's label or `aria-labelledby` names the
   * field. From the root's `messages.search`.
   * @default 'Search'
   */
  label?: string
  /**
   * The clear button's accessible name. From the root's `messages.clearSearch`.
   * @default 'Clear search'
   */
  clearLabel?: string
  /** A single character, such as `/`, that focuses the field from anywhere on the page. Shown as a key hint while the field is empty. */
  shortcut?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

// Where a typed character belongs to the element, not to a page shortcut.
const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))

const keepFocus = (event: MouseEvent) => event.preventDefault()

// A search box: a search icon, the query, and a clear button while there is
// one. Escape clears too, Enter calls onSearch, and a `shortcut` key focuses
// it from anywhere on the page. It is an InputGroup: the ref and other
// attributes reach the <input type="search">, className and style the group.
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField({
  value: valueProp, defaultValue = '', onValueChange, onSearch, label, clearLabel, shortcut, size, invalid,
  className, style, onKeyDown, ...rest
}, ref) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const inputRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergedRefs(ref, inputRef)
  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Input below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  // A Field's label (through `for`) or aria-labelledby names the input;
  // aria-label would override either, so it is left off then.
  const fieldLabel = useField()?.hasLabel
  const named = Boolean(rest['aria-labelledby'] || fieldLabel)

  // The page-wide shortcut: the key alone, with no Ctrl, Alt or Meta, and not
  // while the reader is typing somewhere else.
  useEffect(() => {
    if (!shortcut) return
    const listener = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== shortcut || event.ctrlKey || event.metaKey || event.altKey) return
      const input = inputRef.current
      if (!input || input.disabled || editable(event.target)) return
      // Kept from typing the key into the field it just focused.
      event.preventDefault()
      input.focus()
    }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [shortcut])

  const clear = () => {
    setValue('')
    inputRef.current?.focus()
  }
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && value && !field.readOnly) {
      // Clearing is all Escape does here: it doesn't also close a dialog around the field.
      event.preventDefault()
      event.stopPropagation()
      setValue('')
    } else if (event.key === 'Enter') {
      onSearch?.(value)
    }
  }

  const trailing = value
    ? <button type="button" className="sl-search-field-clear" tabIndex={-1} aria-label={clearLabel ?? messages.clearSearch}
      disabled={field.disabled || field.readOnly} onMouseDown={keepFocus} onClick={clear}>
      <XIcon size={14} />
    </button>
    : shortcut ? <Kbd aria-hidden="true">{shortcut}</Kbd> : null

  return <InputGroup className={cx('sl-search-field', className)} style={style} size={size}
    leading={<SearchIcon className="sl-search-field-icon" size={15} />} trailing={trailing}>
    <FieldReset>
      <Input aria-keyshortcuts={shortcut} {...rest} ref={mergedRef} type="search" className="sl-search-field-input"
        aria-label={named ? undefined : label ?? rest['aria-label'] ?? messages.search}
        id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={field.invalid}
        aria-describedby={field.describedBy}
        value={value} onChange={event => setValue(event.target.value)} onKeyDown={keys} />
    </FieldReset>
  </InputGroup>
})
