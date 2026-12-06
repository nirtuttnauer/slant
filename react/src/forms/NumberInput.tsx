import { forwardRef, useMemo, useState, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { cx } from '../cx'
import { ChevronDownIcon, ChevronUpIcon } from '../icons'
import { FieldReset, useControllableState, useFieldControl, useSlant } from '../internal'
import { Input } from '../primitives/Input'
import { InputGroup } from './InputGroup'

export type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'size' | 'min' | 'max' | 'step'> & {
  /** The number, or null when the field is empty. Pass it to control the field; leave it out to let the field keep its own. */
  value?: number | null
  /**
   * The number an uncontrolled field starts with.
   * @default null
   */
  defaultValue?: number | null
  /** Called with the committed number (or null) after Enter, blur, an arrow key or a stepper button. Typing alone doesn't call it. */
  onValueChange?: (value: number | null) => void
  /** The lowest value. Commits clamp to it, and Home jumps to it. */
  min?: number
  /** The highest value. Commits clamp to it, and End jumps to it. */
  max?: number
  /**
   * What the arrow keys and the stepper buttons add or take away. Committed
   * values snap to multiples of it, counted from `min` (or 0).
   * @default 1
   */
  step?: number
  /**
   * What Page Up and Page Down add or take away.
   * @default step × 10
   */
  largeStep?: number
  /** How the number reads while the field isn't focused (currency, percent, units, fraction digits), and its `aria-valuetext`. While focused, the field shows the plain number. */
  formatOptions?: Intl.NumberFormatOptions
  /**
   * The locale the number is formatted and parsed in.
   * @default the browser's
   */
  locale?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /**
   * The increment button's accessible name. From the root's `messages.increment`.
   * @default 'Increase'
   */
  incrementLabel?: string
  /**
   * The decrement button's accessible name. From the root's `messages.decrement`.
   * @default 'Decrease'
   */
  decrementLabel?: string
}

// Digits after the point, so stepping can round away float noise: 0.1 + 0.2
// is 0.30000000000000004 until it is rounded back to one place.
function decimals(value: number) {
  if (!Number.isFinite(value)) return 0
  const [mantissa, exponent] = String(value).toLowerCase().split('e')
  const places = mantissa.split('.')[1]?.length ?? 0
  return Math.max(0, places - Number(exponent ?? 0))
}

// Reads what the reader typed in the locale's own way: group separators and
// spaces dropped, the decimal sign and the minus sign normalised. Empty text
// is null; anything else that isn't a number is NaN.
function parser(locale: string | undefined) {
  const parts = new Intl.NumberFormat(locale).formatToParts(-12345.6)
  const group = parts.find(part => part.type === 'group')?.value
  const decimal = parts.find(part => part.type === 'decimal')?.value ?? '.'
  const minus = parts.find(part => part.type === 'minusSign')?.value ?? '-'
  return (text: string): number | null => {
    let clean = text.trim()
    if (!clean) return null
    if (group) clean = clean.split(group).join('')
    clean = clean.replace(/\s/g, '').split(minus).join('-').replace(/−/g, '-')
    if (decimal !== '.') clean = clean.split(decimal).join('.')
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean) ? Number(clean) : Number.NaN
  }
}

const keepFocus = (event: MouseEvent) => event.preventDefault()

// A number field: type a number, or step it with the arrow keys, Page Up and
// Down, Home and End, or the stepper buttons. What is typed is a draft until
// Enter or blur commits it: parsed, clamped to the limits and snapped to the
// step. Blurred, it shows the number formatted. It is an InputGroup: the ref
// and other attributes reach the input, className and style the group, and a
// `name` submits the committed number through a hidden input.
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput({
  value: valueProp, defaultValue = null, onValueChange, min, max, step = 1, largeStep, formatOptions, locale, size, invalid,
  incrementLabel, decrementLabel, name, form, className, style, onKeyDown, onFocus, onBlur, ...rest
}, ref) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState<number | null>({ value: valueProp, defaultValue, onChange: onValueChange })
  // What the reader has typed since the field took focus or last committed;
  // null while they haven't, so the field shows the value itself.
  const [draft, setDraft] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Input below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  const locked = Boolean(field.disabled || field.readOnly)

  const { formatted, raw, parse } = useMemo(() => {
    const shown = new Intl.NumberFormat(locale, formatOptions ?? { maximumFractionDigits: Math.max(3, decimals(step)) })
    const plain = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 })
    return { formatted: (number: number) => shown.format(number), raw: (number: number) => plain.format(number), parse: parser(locale) }
  }, [locale, formatOptions, step])

  // Clamps to the limits, then snaps to the step counted from `min` (or 0),
  // staying inside the limits when the top one is off the step.
  const constrain = (number: number) => {
    if (!(step > 0)) return Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, number))
    const origin = min ?? 0
    const places = Math.max(decimals(step), decimals(origin))
    const round = (n: number) => Number(n.toFixed(places))
    const clamped = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, number))
    let snapped = round(origin + Math.round((clamped - origin) / step) * step)
    if (max !== undefined && snapped > max) snapped = round(snapped - step)
    return snapped
  }
  // The number a draft commits to: null when it is empty, the last value when
  // it doesn't parse, else the constrained number.
  const resolve = (text: string | null) => {
    if (text === null) return value
    const parsed = parse(text)
    if (parsed === null) return null
    return Number.isNaN(parsed) ? value : constrain(parsed)
  }
  const commit = () => {
    const next = resolve(draft)
    setValue(next)
    setDraft(null)
    return next
  }
  // From an empty field the first step lands on 0, or the nearest limit.
  const stepped = (from: number | null, delta: number) => from === null ? constrain(0) : constrain(from + delta)
  const stepBy = (delta: number) => {
    if (locked) return
    setValue(stepped(resolve(draft), delta))
    setDraft(null)
  }
  const canStep = (delta: number) => !locked && (value === null || stepped(value, delta) !== value)

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const large = largeStep ?? step * 10
    const moves: Record<string, (() => void) | undefined> = {
      ArrowUp: () => stepBy(step),
      ArrowDown: () => stepBy(-step),
      PageUp: () => stepBy(large),
      PageDown: () => stepBy(-large),
      Home: min === undefined ? undefined : () => { if (!locked) { setValue(constrain(min)); setDraft(null) } },
      End: max === undefined ? undefined : () => { if (!locked) { setValue(constrain(max)); setDraft(null) } },
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      move()
    } else if (event.key === 'Enter') {
      // Committed before the browser's own Enter handling, so a form
      // submitted by it carries the new number.
      flushSync(commit)
    }
  }

  const text = draft ?? (value === null ? '' : focused ? raw(value) : formatted(value))
  const steppers = <span className="sl-number-input-steppers">
    <button type="button" className="sl-number-input-step" data-direction="up" tabIndex={-1} aria-label={incrementLabel ?? messages.increment}
      disabled={!canStep(step)} onMouseDown={keepFocus} onClick={() => stepBy(step)}>
      <ChevronUpIcon size={14} />
    </button>
    <button type="button" className="sl-number-input-step" data-direction="down" tabIndex={-1} aria-label={decrementLabel ?? messages.decrement}
      disabled={!canStep(-step)} onMouseDown={keepFocus} onClick={() => stepBy(-step)}>
      <ChevronDownIcon size={14} />
    </button>
  </span>

  return <InputGroup className={cx('sl-number-input', className)} style={style} size={size} trailing={steppers}>
    <FieldReset>
      <Input autoComplete="off" spellCheck={false} {...rest} ref={ref} type="text" inputMode="decimal" role="spinbutton" className="sl-number-input-field"
        id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={field.invalid}
        aria-describedby={field.describedBy}
        aria-valuenow={value ?? undefined} aria-valuemin={min} aria-valuemax={max}
        aria-valuetext={formatOptions && value !== null ? formatted(value) : undefined}
        value={text}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={keys}
        onFocus={event => { onFocus?.(event); setFocused(true) }}
        onBlur={event => { onBlur?.(event); setFocused(false); commit() }} />
    </FieldReset>
    {name !== undefined && <input type="hidden" name={name} form={form} value={value ?? ''} disabled={field.disabled} />}
  </InputGroup>
})
