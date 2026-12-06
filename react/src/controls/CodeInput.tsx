import { forwardRef, useRef, type ClipboardEvent, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from 'react'
import { cx } from '../cx'
import { FieldReset, useControllableState, useFieldControl, useSlant } from '../internal'
import { Input } from '../primitives/Input'

export type CodeInputProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** Number of boxes. */
  length?: number
  /**
   * The code, one character per box: a space for an empty box inside the code,
   * and trailing empty boxes left off ('12 4' fills boxes 1, 2 and 4). Pass it
   * to control the input; leave it out and use `defaultValue` to let it keep its own.
   */
  value?: string
  /**
   * The starting code when uncontrolled, in the same form as `value`.
   * @default ''
   */
  defaultValue?: string
  /** Called with the new code on every edit or paste, in the same form as `value`. */
  onValueChange?: (value: string) => void
  /** Called with the joined code once every box holds a digit. */
  onComplete?: (code: string) => void
  /** Renders a hidden input with this name carrying the code, for a native form. */
  name?: string
  /** The id of the form the hidden input belongs to, when it sits outside that form. */
  form?: string
  /** Marks every box as invalid (aria-invalid), e.g. after a rejected code. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** Disables every box; a disabled code is not submitted with its form. */
  disabled?: boolean
  /**
   * The group's accessible name.
   * @default 'Verification code' (the root's `messages.verificationCode`)
   */
  label?: string
  /**
   * The accessible name of each box, from its zero-based index.
   * @default index => `Digit ${index + 1}` (the root's `messages.digit`)
   */
  digitLabel?: (index: number) => string
  /** Focuses the first empty box on mount. */
  autoFocus?: boolean
}

// The code string from the boxes: a space marks an empty box inside the code,
// and trailing empty boxes are trimmed.
const join = (digits: string[]) => digits.map(digit => digit || ' ').join('').trimEnd()

// One box per digit of a verification code: typing advances, Backspace steps
// back from an empty box, and pasting fills every box.
export const CodeInput = forwardRef<HTMLDivElement, CodeInputProps>(function CodeInput(
  { length = 6, value: valueProp, defaultValue = '', onValueChange, onComplete, name, form, invalid, disabled,
    label, digitLabel, autoFocus, className, style, ...rest }, ref,
) {
  const { messages } = useSlant()
  // Inside a Field the group is named by the field's label and described by its
  // description and error; the boxes inside leave the field alone.
  const field = useFieldControl({ ...rest, invalid, disabled }, { group: true })
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, index) => /^\d$/.test(value[index] ?? '') ? value[index] : '')
  const firstEmpty = Math.max(0, digits.findIndex(digit => !digit))
  const nameOf = digitLabel ?? messages.digit
  const commit = (next: string[]) => {
    setValue(join(next))
    if (next.every(Boolean)) onComplete?.(next.join(''))
  }
  const set = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1)
    commit(digits.map((item, i) => i === index ? digit : item))
    if (digit && index < length - 1) inputs.current[index + 1]?.focus()
  }
  const back = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) inputs.current[index - 1]?.focus()
  }
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    const code = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!code) return
    event.preventDefault()
    commit(Array.from({ length }, (_, index) => code[index] ?? ''))
    inputs.current[Math.min(code.length, length - 1)]?.focus()
  }
  return <div ref={ref} className={cx('sl-code', className)} role="group" aria-label={label ?? messages.verificationCode}
    style={{ '--sl-code-length': length, ...style } as CSSProperties} {...rest}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}>
    <FieldReset>
    {digits.map((digit, index) => <Input key={index} ref={element => { inputs.current[index] = element }} className="sl-code-digit" mono
      inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'} aria-label={nameOf(index)} value={digit}
      invalid={field.invalid} disabled={field.disabled} autoFocus={autoFocus && index === firstEmpty}
      onChange={event => set(index, event.target.value)} onKeyDown={event => back(event, index)} onPaste={paste} />)}
    </FieldReset>
    {name !== undefined && <input type="hidden" name={name} form={form} value={join(digits)} disabled={field.disabled} />}
  </div>
})
