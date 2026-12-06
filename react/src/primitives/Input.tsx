import { forwardRef, type InputHTMLAttributes } from 'react'
import { cx } from '../cx'
import { useButtonGroup, useFieldControl, useInputGroup } from '../internal'

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this and points the input at its error. */
  invalid?: boolean
  /** Monospace text, for tokens, ids and codes. */
  mono?: boolean
  /**
   * Height on the control scale: 28, 34 or 40px at regular density. Inside an
   * InputGroup or a ButtonGroup, the group's size.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** The native `size` attribute: the input's width in characters. */
  htmlSize?: number
}

// A single-line text field. Pair it with a visible label: inside a Field it
// takes the field's id, description, error, disabled and required states.
// Inside an InputGroup it is the bare field between the addons; inside an
// attached ButtonGroup it joins the bar, sharing borders with the buttons.
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ invalid, mono, size, htmlSize, className, ...rest }, ref) {
  const inputGroup = useInputGroup()
  const buttonGroup = useButtonGroup()
  const field = useFieldControl({ ...rest, invalid })
  // An InputGroup draws the input's border, so only a bare input joins an attached bar.
  const attached = !inputGroup && buttonGroup?.attached ? buttonGroup.orientation : undefined
  return <input ref={ref} className={cx('sl-input', className)} data-size={size ?? inputGroup?.size ?? buttonGroup?.size ?? 'md'}
    data-grouped={inputGroup ? '' : undefined} data-attached={attached} data-mono={mono ? '' : undefined} size={htmlSize} {...rest}
    id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly}
    aria-invalid={field.invalid || undefined} aria-describedby={field.describedBy} />
})
