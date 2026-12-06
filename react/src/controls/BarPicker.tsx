import { forwardRef, type CSSProperties, type ForwardedRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefAttributes } from 'react'
import { cx } from '../cx'
import { clamp, useControllableState, useRovingFocus } from '../internal'
import type { Tone } from '../theme'

export type BarPickerOption<T extends string> = {
  /** What choosing the column sets the group's value to. */
  value: T
  /** The visible text under the column, e.g. "Mon". It names the radio unless `aria-label` is given. */
  label: ReactNode
  /**
   * How much of the column is lit, from 0 (dark) to 1 (every light), counted
   * from the bottom. Outside that range it is clamped, and a level above 0
   * always lights at least one light.
   */
  level: number
  /** The radio's accessible name when the visible label is too short to carry the figure, e.g. "Monday, 17 deploys". */
  'aria-label'?: string
  /** Greys the column out; clicks and the arrow keys pass over it. */
  disabled?: boolean
}

export type BarPickerProps<T extends string> = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** The columns, in order from the inline start. `T` is inferred from their values. */
  options: readonly BarPickerOption<T>[]
  /** The chosen column's value. Pass it to control the picker; leave it out to let the picker keep its own. */
  value?: T
  /**
   * The value an uncontrolled picker starts with.
   * @default the first enabled option
   */
  defaultValue?: T
  /** Called with the new value when a click or an arrow key chooses a column. */
  onValueChange?: (value: T) => void
  /** The group's accessible name, e.g. "Deploys by day". */
  label: string
  /**
   * The number of lights in each column.
   * @default 8
   */
  lights?: number
  /**
   * The colour of the chosen column's lights.
   * @default 'accent'
   */
  tone?: Tone
  /**
   * `md` spreads its columns across the row; `sm` is the compact variant with smaller lights that hugs its columns.
   * @default 'md'
   */
  size?: 'sm' | 'md'
  /** Disables every column. A disabled picker is not submitted with its form. */
  disabled?: boolean
  /** Submits the picker with a form: a hidden input with this name carries the chosen value. */
  name?: string
  /** The id of the form the hidden input belongs to, when the picker sits outside it. */
  form?: string
}

// How many of `lights` a level lights: its share rounded to the nearest light,
// and never none for a level above 0, so a quiet column still reads as "some".
const litCount = (level: number, lights: number) => {
  const share = Number.isFinite(level) ? clamp(level, 0, 1) : 0
  return share > 0 ? Math.max(1, Math.round(share * lights)) : 0
}

// A row of columns of slanted-pixel lights, each lit from the bottom up to its
// level, one of them chosen: a radiogroup over a histogram. It works like
// Segmented: a click or the arrow keys choose (selection follows focus, Left
// and Right swap under RTL), Home and End jump to the ends, and Tab reaches
// only the chosen column.
export const BarPicker = forwardRef(function BarPicker<T extends string>({
  options, value: valueProp, defaultValue, onValueChange, label, lights = 8, tone = 'accent', size = 'md', disabled = false, name, form,
  className, onKeyDown, ...rest
}: BarPickerProps<T>, ref: ForwardedRef<HTMLDivElement>) {
  const [value, setValue] = useControllableState<T | undefined>({
    value: valueProp,
    defaultValue: () => defaultValue ?? options.find(option => !option.disabled)?.value,
    onChange: onValueChange as ((value: T | undefined) => void) | undefined,
  })
  const roving = useRovingFocus({ orientation: 'both', onMove: (_, index) => setValue(options[index].value) })
  const enabled = (option: BarPickerOption<T>) => !disabled && !option.disabled
  // The one tab stop: the chosen column, or the first enabled one when the
  // chosen column is disabled (or nothing is chosen).
  const chosen = options.find(option => option.value === value && enabled(option))
  const tabStop = chosen ?? options.find(enabled)
  const count = Math.max(1, Math.round(Number.isFinite(lights) ? lights : 8))

  return <div ref={ref} className={cx('sl-bar-picker', className)} data-size={size} data-tone={tone} role="radiogroup" aria-label={label}
    aria-disabled={disabled || undefined} {...rest}
    onKeyDown={event => { onKeyDown?.(event); roving.onKeyDown(event) }}>
    {options.map(option => {
      const lit = litCount(option.level, count)
      return <button key={option.value} type="button" className="sl-bar-picker-option" role="radio" data-roving-item=""
        aria-checked={option.value === value} aria-label={option['aria-label']} tabIndex={option === tabStop ? 0 : -1}
        disabled={!enabled(option)} onClick={() => setValue(option.value)}>
        {/* Top light first; `step` counts from the bottom (0), so the lit ones
            are the last `lit`, and the stylesheet staggers them upward. */}
        <span className="sl-bar-picker-lights" aria-hidden="true">
          {Array.from({ length: count }, (_, index) => {
            const step = count - 1 - index
            return <span key={step} className="sl-bar-picker-light" data-lit={step < lit ? '' : undefined}
              style={{ '--sl-bar-picker-step': step } as CSSProperties} />
          })}
        </span>
        <span className="sl-bar-picker-label">{option.label}</span>
      </button>
    })}
    {name !== undefined && <input type="hidden" name={name} value={value ?? ''} form={form} disabled={disabled} />}
  </div>
}) as <T extends string>(props: BarPickerProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null
