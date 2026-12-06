import { forwardRef, useRef, type InputHTMLAttributes, type MouseEvent } from 'react'
// Straight from its file, not the controls index, so the groups never import each other.
import { CopyButton } from '../controls/CopyButton'
import { cx } from '../cx'
import { EyeIcon, EyeOffIcon } from '../icons'
import { FieldReset, useControllableState, useField, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { Button } from '../primitives/Button'
import { Input } from '../primitives/Input'
import { InputGroup } from './InputGroup'

export type SecretInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> & {
  /** Whether the value shows as text. Pass it with onRevealedChange to control it; leave it out and the field keeps its own. */
  revealed?: boolean
  /**
   * Whether an uncontrolled field starts with its value showing.
   * @default false
   */
  defaultRevealed?: boolean
  /** Called with the new state when the reveal toggle is pressed. */
  onRevealedChange?: (revealed: boolean) => void
  /** Adds a copy button after the reveal toggle, which copies the current value, hidden or not. */
  copyable?: boolean
  /** The accessible name, unless a Field's label or `aria-labelledby` names the field. */
  label?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

// Where a press on a trailing button leaves focus: where it was.
const keepFocus = (event: MouseEvent) => event.preventDefault()

type Caret = { to: boolean; start: number | null; end: number | null; direction: 'forward' | 'backward' | 'none' | null }

// A field for a token, key or password: masked until the reveal toggle shows
// it, in monospace, with an optional copy button. It is an InputGroup: the ref
// and other attributes reach the <input>, className and style the group.
export const SecretInput = forwardRef<HTMLInputElement, SecretInputProps>(function SecretInput({
  revealed: revealedProp, defaultRevealed = false, onRevealedChange, copyable = false, label, size, invalid,
  className, style, ...rest
}, ref) {
  const { messages } = useSlant()
  const [revealed, setRevealed] = useControllableState({ value: revealedProp, defaultValue: defaultRevealed, onChange: onRevealedChange })
  const inputRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergedRefs(ref, inputRef)
  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Input below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  // A Field's label (through `for`) or aria-labelledby names the input;
  // aria-label would override either, so it is left off then.
  const fieldLabel = useField()?.hasLabel
  const named = Boolean(rest['aria-labelledby'] || fieldLabel)

  // Swapping the input's type can move the caret, so a toggle pressed while
  // the reader is typing saves the selection and puts it back once the type
  // has changed (for the state it asked for, should a controlling parent wait).
  const caret = useRef<Caret | null>(null)
  const toggle = () => {
    const input = inputRef.current
    if (input && input.ownerDocument.activeElement === input) {
      caret.current = { to: !revealed, start: input.selectionStart, end: input.selectionEnd, direction: input.selectionDirection }
    }
    setRevealed(!revealed)
  }
  useIsomorphicLayoutEffect(() => {
    const input = inputRef.current, saved = caret.current
    if (!input || !saved || saved.to !== revealed) return
    caret.current = null
    if (saved.start !== null && saved.end !== null) input.setSelectionRange(saved.start, saved.end, saved.direction ?? undefined)
  }, [revealed])

  const trailing = <>
    <Button variant="ghost" size="sm" icon className="sl-secret-input-action sl-secret-input-reveal"
      aria-label={messages.showValue} aria-pressed={revealed} disabled={field.disabled} onMouseDown={keepFocus} onClick={toggle}>
      {revealed ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
    </Button>
    {/* Hidden, the value has no fallback: browsers never copy out of a
        password field, so selecting it wouldn't help the reader. Where the
        page has no clipboard, the copy button is aria-disabled until the
        value shows; then a press selects the input's text. */}
    {copyable && <CopyButton iconOnly variant="ghost" size="sm" className="sl-secret-input-action sl-secret-input-copy"
      getValue={() => inputRef.current?.value ?? ''} fallback={revealed ? inputRef : undefined}
      disabled={field.disabled} onMouseDown={keepFocus} />}
  </>

  return <InputGroup className={cx('sl-secret-input', className)} style={style} size={size} trailing={trailing}
    data-revealed={revealed ? '' : undefined}>
    <FieldReset>
      <Input mono autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} {...rest} ref={mergedRef}
        type={revealed ? 'text' : 'password'} className="sl-secret-input-field"
        aria-label={named ? undefined : label ?? rest['aria-label']}
        id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={field.invalid}
        aria-describedby={field.describedBy} />
    </FieldReset>
  </InputGroup>
})
