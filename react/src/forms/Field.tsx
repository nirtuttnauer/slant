import { forwardRef, useCallback, useId, useMemo, useState, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { FieldContext, safeId, useField, useFieldPart, type FieldContextValue, type FieldPart } from '../internal'
import { Label, type LabelProps } from './Label'

export type FieldProps = HTMLAttributes<HTMLDivElement> & {
  /** Marks the control invalid (aria-invalid) and shows `Field.Error`. */
  invalid?: boolean
  /** Disables the control and dims the label. */
  disabled?: boolean
  /** Makes the control required, and marks the label. */
  required?: boolean
  /** Makes the control read-only. */
  readOnly?: boolean
  /** The label above the control, or beside it (for a switch or a short input). */
  orientation?: 'vertical' | 'horizontal'
}

export type FieldLabelProps = Omit<LabelProps, 'htmlFor' | 'required' | 'disabled'>
export type FieldDescriptionProps = HTMLAttributes<HTMLParagraphElement>
export type FieldErrorProps = HTMLAttributes<HTMLParagraphElement>

function useFieldPartContext(part: string) {
  const field = useField()
  if (!field) throw new Error(`<Field.${part}> must be rendered inside <Field>.`)
  return field
}

// The label: `for` the control, or, for a group control, the element the
// group names itself by. It shows the required mark when the field is
// required, and dims when the control is disabled (by the field or itself).
// Each part keeps an id it is given and registers it, so the control's
// aria-describedby (or a group's aria-labelledby) still names it.
const FieldLabel = forwardRef<HTMLLabelElement, FieldLabelProps>(function FieldLabel({ className, id, ...rest }, ref) {
  const field = useFieldPartContext('Label')
  useFieldPart(field, 'label', true, id)
  return <Label ref={ref} className={cx('sl-field-label', className)} id={id ?? field.labelId} htmlFor={field.group ? undefined : field.id}
    required={field.required} disabled={field.controlDisabled ?? field.disabled} {...rest} />
})

// Hint text under the control, read after its name.
const FieldDescription = forwardRef<HTMLParagraphElement, FieldDescriptionProps>(function FieldDescription({ className, id, ...rest }, ref) {
  const field = useFieldPartContext('Description')
  useFieldPart(field, 'description', true, id)
  return <p ref={ref} className={cx('sl-field-description', className)} id={id ?? field.descriptionId} {...rest} />
})

// The error message: rendered only while the field is invalid, and then read
// after the description.
const FieldError = forwardRef<HTMLParagraphElement, FieldErrorProps>(function FieldError({ className, id, children, ...rest }, ref) {
  const field = useFieldPartContext('Error')
  useFieldPart(field, 'error', field.invalid, id)
  if (!field.invalid) return null
  return <p ref={ref} className={cx('sl-field-error', className)} id={id ?? field.errorId} {...rest}>
    <span className="sl-field-error-mark" aria-hidden="true" />
    {children}
  </p>
})

// A form field: a label, a control, a description and an error, wired
// together. Any Slant control inside it (Input, Textarea, Checkbox,
// RadioGroup, Switch and the rest) takes the field's id, aria-describedby,
// aria-invalid, disabled and required, so the parts need no ids from you.
export const Field = Object.assign(forwardRef<HTMLDivElement, FieldProps>(function Field({
  invalid = false, disabled = false, required = false, readOnly = false, orientation = 'vertical', className, children, ...rest
}, ref) {
  const base = safeId('sl-field', useId())
  const [controlId, setControlId] = useState<string | undefined>()
  const [controlDisabled, setControlDisabled] = useState<boolean | undefined>()
  // The mounted parts: each maps to its own id, or '' when it uses the generated one.
  const [parts, setParts] = useState<Partial<Record<FieldPart, string>>>({})
  const setPart = useCallback((part: FieldPart, present: boolean, id = '') =>
    setParts(current => {
      const next = present ? id : undefined
      return current[part] === next ? current : { ...current, [part]: next }
    }), [])
  const value = useMemo<FieldContextValue>(() => ({
    id: controlId ?? `${base}-control`,
    labelId: parts.label || `${base}-label`,
    descriptionId: parts.description || `${base}-description`,
    errorId: parts.error || `${base}-error`,
    hasLabel: parts.label !== undefined,
    hasDescription: parts.description !== undefined,
    hasError: parts.error !== undefined,
    group: parts.group !== undefined,
    invalid, disabled, required, readOnly, controlDisabled,
    setPart, setControlId, setControlDisabled,
  }), [base, controlId, controlDisabled, parts, invalid, disabled, required, readOnly, setPart])

  return <FieldContext.Provider value={value}>
    <div ref={ref} className={cx('sl-field', className)} data-orientation={orientation}
      data-invalid={invalid ? '' : undefined} data-disabled={disabled ? '' : undefined} {...rest}>
      {children}
    </div>
  </FieldContext.Provider>
}), { Label: FieldLabel, Description: FieldDescription, Error: FieldError })
