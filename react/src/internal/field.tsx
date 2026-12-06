import { createContext, useContext, type ReactNode } from 'react'
import { useIsomorphicLayoutEffect } from './context'

// What a <Field> hands the control inside it: the ids that tie the label,
// description and error to the control, which of those parts are mounted (so
// aria-describedby names only elements that exist), and the field's states.
export type FieldContextValue = {
  // The control's id: the one the control brings, else the field's generated one.
  id: string
  labelId: string
  descriptionId: string
  errorId: string
  hasLabel: boolean
  hasDescription: boolean
  hasError: boolean
  invalid: boolean
  disabled: boolean
  required: boolean
  readOnly: boolean
  // True once a group control (a radiogroup, a group of checkboxes) has
  // registered: Field.Label then drops `for`, which only labelable elements
  // take, and the group names itself with aria-labelledby instead.
  group: boolean
  // The control's own `disabled`, when it was given one (it wins over the
  // field's), so the label dims with the control rather than with the field.
  controlDisabled: boolean | undefined
  // `id` is the part's own id, when it was given one: the field then hands
  // that out instead of the generated one, as it does a control's own id.
  setPart: (part: FieldPart, present: boolean, id?: string) => void
  setControlId: (id: string | undefined) => void
  setControlDisabled: (disabled: boolean | undefined) => void
}
export type FieldPart = 'label' | 'description' | 'error' | 'group'

export const FieldContext = createContext<FieldContextValue | null>(null)

// The nearest Field, or null outside one.
export const useField = () => useContext(FieldContext)

// Marks a part as mounted for as long as the calling component is, with its
// own id if it was given one (so the control's aria-describedby names it).
export function useFieldPart(field: FieldContextValue | null, part: FieldPart, present = true, id?: string) {
  const setPart = field?.setPart
  useIsomorphicLayoutEffect(() => {
    if (!setPart || !present) return
    setPart(part, true, id)
    return () => setPart(part, false)
  }, [setPart, part, present, id])
}

// Hides the Field from a group control's items: a CheckboxGroup or RadioGroup
// takes the field's label, description and error itself, so the checkboxes and
// radios inside it must not each claim the field's id.
export const FieldReset = ({ children }: { children?: ReactNode }) =>
  <FieldContext.Provider value={null}>{children}</FieldContext.Provider>

export type FieldControlOwn = {
  id?: string
  disabled?: boolean
  required?: boolean
  readOnly?: boolean
  invalid?: boolean
  'aria-describedby'?: string
  'aria-labelledby'?: string
}

export type FieldControl = {
  // The control's id: its own, else the field's; undefined outside a field
  // when the control was given none.
  id: string | undefined
  disabled: boolean | undefined
  required: boolean | undefined
  readOnly: boolean | undefined
  invalid: boolean
  // The description, the error while the field is invalid, then the control's own.
  describedBy: string | undefined
  // Group controls only: the field's label, then the control's own.
  labelledBy: string | undefined
}

const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

// The attributes a form control takes from the Field around it, merged with
// its own props. A prop the control is given wins over the field's (an
// explicit `disabled={false}` stays enabled); describedby lists are joined.
// A control with its own `id` registers it, so Field.Label points at it, and
// one with its own `disabled` registers that, so the label dims with it.
// Group controls pass `{ group: true }`: they are named by the label through
// aria-labelledby and should wrap their items in <FieldReset>.
export function useFieldControl(own: FieldControlOwn, { group = false }: { group?: boolean } = {}): FieldControl {
  const field = useField()
  const setControlId = field?.setControlId
  const ownId = own.id
  useIsomorphicLayoutEffect(() => {
    if (!setControlId || group || ownId === undefined) return
    setControlId(ownId)
    return () => setControlId(undefined)
  }, [setControlId, group, ownId])
  const setControlDisabled = field?.setControlDisabled
  const ownDisabled = own.disabled
  useIsomorphicLayoutEffect(() => {
    if (!setControlDisabled || ownDisabled === undefined) return
    setControlDisabled(ownDisabled)
    return () => setControlDisabled(undefined)
  }, [setControlDisabled, ownDisabled])
  useFieldPart(field, 'group', group)

  const invalid = own.invalid ?? field?.invalid ?? false
  return {
    id: group ? ownId : ownId ?? field?.id,
    disabled: own.disabled ?? (field?.disabled || undefined),
    required: own.required ?? (field?.required || undefined),
    readOnly: own.readOnly ?? (field?.readOnly || undefined),
    invalid,
    describedBy: join(
      field?.hasDescription && field.descriptionId,
      invalid && field?.hasError && field.errorId,
      own['aria-describedby'],
    ),
    labelledBy: group ? join(field?.hasLabel && field.labelId, own['aria-labelledby']) : own['aria-labelledby'],
  }
}

// InputGroup's context: the controls inside it (Input, the inner inputs of
// NumberInput and SearchField) drop their own border and take the group's size.
export type InputGroupContextValue = { size: 'sm' | 'md' | 'lg' }
export const InputGroupContext = createContext<InputGroupContextValue | null>(null)
export const useInputGroup = () => useContext(InputGroupContext)

// ButtonGroup's context, which ToggleGroup also provides: the buttons inside
// take the group's size and variant unless they set their own, and join into
// one bar when it is attached.
export type ButtonGroupContextValue = {
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'secondary' | 'ghost'
  attached: boolean
  orientation: 'horizontal' | 'vertical'
}
export const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null)
export const useButtonGroup = () => useContext(ButtonGroupContext)
