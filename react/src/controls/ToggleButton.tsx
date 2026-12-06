import { createContext, forwardRef, useContext, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import {
  ButtonGroupContext, FieldReset, useButtonGroup, useControllableState, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus,
} from '../internal'
import { Button, type ButtonProps } from '../primitives/Button'

export type ToggleButtonProps = Omit<ButtonProps, 'asChild' | 'loading' | 'value'> & {
  /**
   * Whether the button is pressed. Pass it to control the button; leave it out
   * to let the button keep its own state. Inside a ToggleGroup the group's
   * value decides instead.
   */
  pressed?: boolean
  /** The state an uncontrolled button starts in. */
  defaultPressed?: boolean
  /** Called with the next state when a click, Space or Enter toggles a button outside a ToggleGroup. */
  onPressedChange?: (pressed: boolean) => void
  /** Inside a ToggleGroup: what pressing the button puts in the group's value. Required there. */
  value?: string
  /**
   * Emphasis. A primary toggle fills with its tone only while pressed.
   * @default 'ghost', or the group's inside a ButtonGroup or ToggleGroup
   */
  variant?: 'primary' | 'secondary' | 'ghost'
}

export type ToggleGroupItem = {
  /** What pressing the item puts in the group's value. */
  value: string
  /** The item's visible content. */
  label: ReactNode
  /** The item's accessible name, for an item whose label is only an icon. */
  'aria-label'?: string
  /** Greys the item out; clicks and the arrow keys pass over it. */
  disabled?: boolean
}

export type ToggleGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** `single` keeps at most one item pressed (pressing another replaces it); `multiple` toggles each on its own. */
  type?: 'single' | 'multiple'
  /** The pressed items' values, in document order. Pass it to control the group; leave it out to let the group keep its own. */
  value?: string[]
  /** The values an uncontrolled group starts with. */
  defaultValue?: string[]
  /** Called with the pressed values, in the items' document order, whenever an item is pressed or released. */
  onValueChange?: (value: string[]) => void
  /** The items, for uniform content. Leave it out and pass `<ToggleButton value="…">` children instead. */
  items?: readonly ToggleGroupItem[]
  /** The group's accessible name. A Field's label names it instead, through aria-labelledby. */
  label?: string
  /** A row (left and right arrows, swapped under RTL) or a column (up and down). */
  orientation?: 'horizontal' | 'vertical'
  /** The size every item takes, unless it sets its own. */
  size?: 'sm' | 'md' | 'lg'
  /**
   * The variant every item takes, unless it sets its own.
   * @default 'secondary' (Button's)
   */
  variant?: 'primary' | 'secondary' | 'ghost'
  /** Joins the items into one bar with shared borders, as an attached ButtonGroup does. */
  attached?: boolean
  /** Disables every item and leaves no tab stop. A disabled group is not submitted with its form. */
  disabled?: boolean
  /** Submits the group with a form: one hidden input with this name per pressed value. */
  name?: string
  /** The id of the form the hidden inputs belong to, when the group sits outside it. */
  form?: string
}

type ToggleGroupContextValue = {
  isPressed: (value: string) => boolean
  toggle: (value: string) => void
  disabled: boolean
  // The value of the one item in the tab order.
  tabStop: string | undefined
}

const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null)

const itemSelector = '[data-roving-item]'

// A button that stays pressed: aria-pressed and data-pressed carry the state.
// Inside a ToggleGroup it takes its pressed state, disabled and tab stop from
// the group, and needs a `value`.
export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton({
  pressed: pressedProp, defaultPressed = false, onPressedChange, value, variant, disabled, tabIndex, className, onClick, ...rest
}, ref) {
  const toggles = useContext(ToggleGroupContext)
  const buttons = useButtonGroup()
  const [own, setOwn] = useControllableState({ value: pressedProp, defaultValue: defaultPressed, onChange: onPressedChange })
  const group = value !== undefined ? toggles : null
  const pressed = group && value !== undefined ? group.isPressed(value) : own
  return <Button {...rest} ref={ref} variant={variant ?? (buttons ? undefined : 'ghost')} className={cx('sl-toggle', className)}
    aria-pressed={pressed} data-pressed={pressed ? '' : undefined} data-value={value}
    data-roving-item={group ? '' : undefined}
    disabled={group ? disabled || group.disabled : disabled}
    tabIndex={group ? (group.tabStop === value ? 0 : -1) : tabIndex}
    onClick={event => {
      onClick?.(event)
      if (event.defaultPrevented) return
      if (group && value !== undefined) group.toggle(value)
      else setOwn(!pressed)
    }} />
})

// A set of ToggleButtons with one tab stop: the arrows move focus between them
// (they don't press), Home and End jump, Space and Enter press. `single` acts
// like a radio group that can be emptied, `multiple` like checkboxes. The
// value is always an array, in the items' document order.
export const ToggleGroup = forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup({
  type = 'single', value: valueProp, defaultValue = [], onValueChange, items, label, orientation = 'horizontal', size, variant,
  attached = true, disabled, name, form, className, children, onKeyDown, onFocus, onBlur, ...rest
}, ref) {
  const [value, setValue] = useControllableState<string[]>({ value: valueProp, defaultValue, onChange: onValueChange })
  // Inside a Field: the field's label names the group and its description and error describe it.
  const field = useFieldControl({ ...rest, disabled }, { group: true })
  const off = Boolean(field.disabled)
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const roving = useRovingFocus({ orientation })

  // The tab stop follows focus while it is inside the group; otherwise it is
  // the first pressed enabled item, else the first enabled one. Items come
  // from the DOM, so children and `items` work alike.
  const focused = useRef<string>()
  const [tabStop, setTabStop] = useState<string>()
  useIsomorphicLayoutEffect(() => {
    const enabled = Array.from(root.current?.querySelectorAll<HTMLButtonElement>(itemSelector) ?? []).filter(item => !item.disabled)
    const known = focused.current !== undefined && enabled.some(item => item.dataset.value === focused.current)
    const next = known ? focused.current : (enabled.find(item => item.getAttribute('aria-pressed') === 'true') ?? enabled[0])?.dataset.value
    setTabStop(previous => previous === next ? previous : next)
  })

  // The pressed values in the items' document order; values that name no item stay, at the end.
  const ordered = (values: string[]) => {
    const wanted = new Set(values)
    const result = new Set<string>()
    for (const item of root.current?.querySelectorAll<HTMLElement>(itemSelector) ?? []) {
      const itemValue = item.dataset.value
      if (itemValue !== undefined && wanted.has(itemValue)) result.add(itemValue)
    }
    for (const itemValue of values) result.add(itemValue)
    return [...result]
  }

  const context: ToggleGroupContextValue = {
    isPressed: item => value.includes(item),
    toggle: item => setValue(current => {
      const pressed = current.includes(item)
      if (type === 'single') return pressed ? [] : [item]
      return ordered(pressed ? current.filter(other => other !== item) : [...current, item])
    }),
    disabled: off,
    tabStop,
  }
  const buttonGroup = useMemo(() => ({ size, variant, attached, orientation }), [size, variant, attached, orientation])

  return <ToggleGroupContext.Provider value={context}>
    <ButtonGroupContext.Provider value={buttonGroup}>
      <div aria-label={label} {...rest} ref={rootRef} id={field.id} role="group" className={cx('sl-toggle-group', className)}
        aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
        data-orientation={orientation} data-attached={attached ? '' : undefined}
        data-disabled={off ? '' : undefined} data-invalid={field.invalid ? '' : undefined}
        onKeyDown={event => { onKeyDown?.(event); roving.onKeyDown(event) }}
        onFocus={event => {
          onFocus?.(event)
          const item = (event.target as HTMLElement).closest<HTMLElement>(itemSelector)
          if (item?.dataset.value === undefined) return
          focused.current = item.dataset.value
          setTabStop(item.dataset.value)
        }}
        onBlur={event => {
          onBlur?.(event)
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
          // Focus left the group: the tab stop goes back to the pressed item.
          focused.current = undefined
          setTabStop(undefined)
        }}>
        <FieldReset>
          {items
            ? items.map(item => <ToggleButton key={item.value} value={item.value} disabled={item.disabled} aria-label={item['aria-label']}>{item.label}</ToggleButton>)
            : children}
        </FieldReset>
      </div>
    </ButtonGroupContext.Provider>
    {/* After the group, so the last item stays its :last-child and keeps the bar's corners. */}
    {name !== undefined && value.map(item => <input key={item} type="hidden" name={name} value={item} form={form} disabled={off} />)}
  </ToggleGroupContext.Provider>
})
