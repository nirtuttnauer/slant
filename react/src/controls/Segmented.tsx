import { forwardRef, type ForwardedRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefAttributes } from 'react'
import { cx } from '../cx'
import { useControllableState, useRovingFocus } from '../internal'

export type SegmentedOption<T extends string> = {
  /** What choosing the option sets the group's value to. */
  value: T
  /** The option's visible text. */
  label: ReactNode
  /** Greys the option out; clicks and the arrow keys pass over it. */
  disabled?: boolean
}

export type SegmentedProps<T extends string> = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** The choices, in order. `T` is inferred from their values. */
  options: readonly SegmentedOption<T>[]
  /** The chosen value. Pass it to control the group; leave it out to let the group keep its own. */
  value?: T
  /**
   * The value an uncontrolled group starts with.
   * @default the first enabled option
   */
  defaultValue?: T
  /** Called with the new value when a click or an arrow key chooses an option. */
  onValueChange?: (value: T) => void
  /** The group's accessible name. */
  label: string
  /** `md` fills its row; `sm` is the compact mono variant that hugs its options. */
  size?: 'sm' | 'md'
  /** Disables every option. A disabled group is not submitted with its form. */
  disabled?: boolean
  /** Submits the group with a form: a hidden input with this name carries the chosen value. */
  name?: string
  /** The id of the form the hidden input belongs to, when the group sits outside it. */
  form?: string
}

// A radiogroup of options: a click or the arrow keys choose (selection follows
// focus, and Left and Right swap under RTL), and Tab reaches only the chosen one.
export const Segmented = forwardRef(function Segmented<T extends string>({
  options, value: valueProp, defaultValue, onValueChange, label, size = 'md', disabled = false, name, form, className, onKeyDown, ...rest
}: SegmentedProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const [value, setValue] = useControllableState<T | undefined>({
    value: valueProp,
    defaultValue: () => defaultValue ?? options.find(option => !option.disabled)?.value,
    onChange: onValueChange as ((value: T | undefined) => void) | undefined,
  })
  const roving = useRovingFocus({ orientation: 'both', onMove: (_, index) => setValue(options[index].value) })
  const enabled = (option: SegmentedOption<T>) => !disabled && !option.disabled
  // The one tab stop: the chosen option, or the first enabled one when the
  // chosen option is disabled (or nothing is chosen).
  const chosen = options.find(option => option.value === value && enabled(option))
  const tabStop = chosen ?? options.find(enabled)

  return <div ref={ref} className={cx('sl-segmented', className)} data-size={size} role="radiogroup" aria-label={label}
    aria-disabled={disabled || undefined} {...rest}
    onKeyDown={event => { onKeyDown?.(event); roving.onKeyDown(event) }}>
    {options.map(option => <button key={option.value} type="button" className="sl-segmented-option" role="radio" data-roving-item=""
      aria-checked={option.value === value} tabIndex={option === tabStop ? 0 : -1} disabled={!enabled(option)}
      onClick={() => setValue(option.value)}>{option.label}</button>)}
    {name !== undefined && <input type="hidden" name={name} value={value ?? ''} form={form} disabled={disabled} />}
  </div>
}) as <T extends string>(props: SegmentedProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null
