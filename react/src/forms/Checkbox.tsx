import {
  createContext, forwardRef, useContext, useId, useRef, type HTMLAttributes, type InputHTMLAttributes, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { CheckIcon } from '../icons'
import { FieldReset, safeId, useControllableState, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs } from '../internal'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'defaultChecked' | 'onChange' | 'size' | 'children'> & {
  /**
   * Whether the box is checked, or `'indeterminate'` for a parent box whose
   * children are partly checked. Pass it to control the box; leave it out to
   * let the box keep its own state. Inside a CheckboxGroup the group's value decides.
   */
  checked?: boolean | 'indeterminate'
  /**
   * The state an uncontrolled box starts in.
   * @default false
   */
  defaultChecked?: boolean | 'indeterminate'
  /** Called with the next state when a click or Space toggles the box. An indeterminate box reports `true`. */
  onCheckedChange?: (checked: boolean) => void
  /** The visible label beside the box, which names it. */
  children?: ReactNode
  /** A line of hint text under the label, read as the box's description. */
  description?: ReactNode
  /**
   * `default` is a box and a label; `card` is a bordered row that is one big
   * click target and fills with the accent while checked.
   * @default 'default', or the group's
   */
  variant?: 'default' | 'card'
  /**
   * `md` is a 16px box with 13px text; `sm` a 14px box with 12px text.
   * @default 'md', or the group's
   */
  size?: 'sm' | 'md'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

export type CheckboxOption = {
  /** What checking the option adds to the group's value, and the value it submits. */
  value: string
  /** The option's visible label. */
  label: ReactNode
  /** Hint text under the label. */
  description?: ReactNode
  /** Greys the option out; it can't be toggled and isn't submitted. */
  disabled?: boolean
}

export type CheckboxGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The checked values. Pass it to control the group; leave it out to let the group keep its own. */
  value?: string[]
  /** The values an uncontrolled group starts with. */
  defaultValue?: string[]
  /**
   * Called with the new list when a box is toggled. It keeps the boxes'
   * order on the page (the options' order), not the order they were clicked in.
   */
  onValueChange?: (value: string[]) => void
  /** The boxes, for uniform content. Leave it out and pass `<Checkbox value="…">` children instead. */
  options?: readonly CheckboxOption[]
  /** The group's accessible name. Inside a Field, the field's label names it instead. */
  label?: string
  /** The name every box submits its value under, so `FormData.getAll(name)` lists the checked ones. */
  name?: string
  /** The id of the form the boxes belong to, when the group sits outside it. */
  form?: string
  /** The boxes' look: see Checkbox's `variant`. */
  variant?: 'default' | 'card'
  /** A column of boxes, or a row that wraps (cards share the row in equal columns). */
  orientation?: 'vertical' | 'horizontal'
  /** The boxes' size: see Checkbox's `size`. */
  size?: 'sm' | 'md'
  /** Disables every box. */
  disabled?: boolean
  /**
   * Marks the group required (`data-required`, and the Field label's mark).
   * No single box becomes required: checking at least one is your validation.
   */
  required?: boolean
  /** Marks the group (`data-invalid`) and its boxes invalid. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

type CheckboxGroupContextValue = {
  value: readonly string[]
  toggle: (value: string, checked: boolean) => void
  name?: string
  form?: string
  variant: 'default' | 'card'
  size: 'sm' | 'md'
  disabled: boolean
  invalid: boolean
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null)

const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false

// A checkbox: a visually hidden native input inside a <label>, drawn as the
// slanted square, with its label and description beside it. The ref and every
// input attribute (name, value, form, required, aria-*) reach the input;
// className and style go on the label. Inside a Field it takes the field's id,
// description, error and states; inside a CheckboxGroup, its checked state.
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({
  checked: checkedProp, defaultChecked = false, onCheckedChange, children, description, variant, size, invalid, disabled,
  name, form, className, style, 'aria-describedby': ownDescribedBy, 'aria-labelledby': ownLabelledBy, ...rest
}, ref) {
  const group = useContext(CheckboxGroupContext)
  // `value` stays in rest: React 18 writes an empty value attribute for a
  // `value` key that is present but undefined, which would submit "" for "on".
  const item = rest.value === undefined ? undefined : String(rest.value)
  const grouped = group !== null && item !== undefined
  const [own, setOwn] = useControllableState<boolean | 'indeterminate'>({
    value: checkedProp, defaultValue: defaultChecked, onChange: next => onCheckedChange?.(next === true),
  })
  const state = grouped ? group.value.includes(item) : own

  const base = safeId('sl-checkbox', useId())
  const labelId = `${base}-label`
  const descriptionId = `${base}-description`
  const hasLabel = present(children)
  const hasDescription = present(description)
  const field = useFieldControl({
    ...rest,
    disabled: group?.disabled ? true : disabled,
    invalid: invalid ?? (group?.invalid || undefined),
    'aria-describedby': join(hasDescription && descriptionId, ownDescribedBy),
    // Its own text names the box, even inside a Field whose label also points at it.
    'aria-labelledby': ownLabelledBy ?? (hasLabel && rest['aria-label'] === undefined ? labelId : undefined),
  })

  // `indeterminate` is a property, not an attribute: set it after every render.
  const input = useRef<HTMLInputElement>(null)
  const inputRef = useMergedRefs(ref, input)
  useIsomorphicLayoutEffect(() => {
    if (input.current) input.current.indeterminate = state === 'indeterminate'
  })

  return <label className={cx('sl-checkbox', className)} style={style}
    data-variant={variant ?? group?.variant ?? 'default'} data-size={size ?? group?.size ?? 'md'}
    data-checked={state === true ? '' : undefined} data-indeterminate={state === 'indeterminate' ? '' : undefined}
    data-disabled={field.disabled ? '' : undefined} data-invalid={field.invalid ? '' : undefined}>
    <input type="checkbox" className="sl-checkbox-input" {...rest} ref={inputRef}
      name={name ?? group?.name} form={form ?? group?.form} checked={state === true}
      id={field.id} disabled={field.disabled} required={field.required}
      aria-invalid={field.invalid || undefined} aria-describedby={field.describedBy} aria-labelledby={field.labelledBy}
      onChange={event => {
        const target = event.currentTarget
        if (grouped) {
          group.toggle(item, target.checked)
          onCheckedChange?.(target.checked)
          return
        }
        setOwn(target.checked)
        // The browser clears `indeterminate` on click; a controlled box whose
        // caller keeps it indeterminate gets the flag back.
        if (checkedProp !== undefined) target.indeterminate = checkedProp === 'indeterminate'
      }} />
    <span className="sl-checkbox-box" aria-hidden="true">
      {state === true && <CheckIcon className="sl-checkbox-check" upright />}
      {state === 'indeterminate' && <span className="sl-checkbox-dash" />}
    </span>
    {(hasLabel || hasDescription) && <span className="sl-checkbox-body">
      {hasLabel && <span className="sl-checkbox-label" id={labelId}>{children}</span>}
      {hasDescription && <span className="sl-checkbox-description" id={descriptionId}>{description}</span>}
    </span>}
  </label>
})

// A group of checkboxes whose value is the list of checked values. Pass
// `options`, or `<Checkbox value="…">` children, which take their checked
// state, name, look and disabled state from the group. A group control: inside
// a Field the field's label names it (aria-labelledby) and its description and
// error describe it, while the boxes inside leave the field alone.
export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup({
  value: valueProp, defaultValue = [], onValueChange, options, label, name, form, variant = 'default', orientation = 'vertical',
  size = 'md', disabled, required, invalid, className, children, ...rest
}, ref) {
  const [value, setValue] = useControllableState<string[]>({ value: valueProp, defaultValue, onChange: onValueChange })
  const field = useFieldControl({ ...rest, disabled, required, invalid }, { group: true })
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)

  // The new list in the boxes' order on the page; values that name no box
  // (a controlled value can hold any) keep their place after them.
  const toggle = (item: string, on: boolean) => setValue(previous => {
    const chosen = new Set(previous)
    if (on) chosen.add(item)
    else chosen.delete(item)
    const element = root.current
    const order = element
      ? Array.from(element.querySelectorAll<HTMLInputElement>('.sl-checkbox-input'))
        .filter(input => input.closest('.sl-checkbox-group') === element).map(input => input.value)
      : []
    return [...new Set([...order.filter(entry => chosen.has(entry)), ...[...chosen].filter(entry => !order.includes(entry))])]
  })

  const context: CheckboxGroupContextValue = {
    value, toggle, name, form, variant, size, disabled: field.disabled ?? false, invalid: field.invalid,
  }
  return <div role="group" aria-label={label} {...rest} ref={rootRef} className={cx('sl-checkbox-group', className)}
    data-orientation={orientation} data-variant={variant} data-size={size}
    data-disabled={field.disabled ? '' : undefined} data-required={field.required ? '' : undefined} data-invalid={field.invalid ? '' : undefined}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}>
    <CheckboxGroupContext.Provider value={context}>
      <FieldReset>
        {options
          ? options.map(option => <Checkbox key={option.value} value={option.value} description={option.description} disabled={option.disabled}>
            {option.label}
          </Checkbox>)
          : children}
      </FieldReset>
    </CheckboxGroupContext.Provider>
  </div>
})
