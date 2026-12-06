import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '../cx'
import { useControllableState, useFieldControl } from '../internal'

export type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'defaultChecked' | 'name' | 'form' | 'disabled'> & {
  /** Whether the switch is on. Pass it to control the switch; leave it out to let the switch keep its own state. */
  checked?: boolean
  /** The state an uncontrolled switch starts in. */
  defaultChecked?: boolean
  /** Called with the next state when a click, Space or Enter flips the switch. */
  onCheckedChange?: (checked: boolean) => void
  /** Dims the switch and ignores input. A disabled switch is not submitted with its form. */
  disabled?: boolean
  /** `md` is 40×22px; `sm` is a 32×18px switch for dense rows. */
  size?: 'sm' | 'md'
  /** Submits the switch with a form: while it is on, a hidden input with this name carries `value`. */
  name?: string
  /** The value submitted under `name` while the switch is on. */
  value?: string
  /** The id of the form the hidden input belongs to, when the switch sits outside it. */
  form?: string
}

// An on/off switch with a slanted pixel knob. Name it with aria-label or
// aria-labelledby. Given a `name`, it submits like a checkbox: only while on.
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch({
  checked: checkedProp, defaultChecked = false, onCheckedChange, disabled, size = 'md', name, value = 'on', form,
  className, onClick, ...rest
}, ref) {
  const [checked, setChecked] = useControllableState({ value: checkedProp, defaultValue: defaultChecked, onChange: onCheckedChange })
  // Inside a Field: the label names the switch, and the description and error describe it.
  const field = useFieldControl({ ...rest, disabled })
  return <>
    <button type="button" role="switch" {...rest} ref={ref} id={field.id} aria-checked={checked} disabled={field.disabled} data-size={size}
      aria-describedby={field.describedBy} aria-invalid={field.invalid || undefined}
      className={cx('sl-switch', className)}
      onClick={event => { onClick?.(event); if (!event.defaultPrevented) setChecked(!checked) }}>
      <span className="sl-switch-knob" />
    </button>
    {name !== undefined && checked && <input type="hidden" name={name} value={value} form={form} disabled={field.disabled} />}
  </>
})
