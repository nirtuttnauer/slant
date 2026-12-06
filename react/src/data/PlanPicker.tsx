import { forwardRef, type ReactNode } from 'react'
import { cx } from '../cx'
import { RadioGroup, type RadioGroupProps } from '../forms'

export type Plan = {
  id: string
  name: ReactNode
  note?: ReactNode
  price: ReactNode
  // Shown small after the price, e.g. "/mo".
  period?: ReactNode
}

export type PlanPickerProps = Omit<RadioGroupProps, 'options' | 'variant' | 'children' | 'value' | 'defaultValue' | 'onValueChange' | 'label' | 'name'> & {
  /** The plans, one radio card each: the name is the radio's label, the note and the price describe it. */
  plans: readonly Plan[]
  /** The chosen plan's id, controlled. Omit it and the picker keeps its own, starting from `defaultValue`. */
  value?: string
  /**
   * The plan an uncontrolled picker starts on.
   * @default none chosen
   */
  defaultValue?: string
  /** Called with the plan's id when the reader picks one. */
  onValueChange?: (id: string) => void
  /** The group's accessible name. */
  label: string
  /**
   * The radios' name, which a form submits the chosen id under.
   * @default generated
   */
  name?: string
}

// A list of plans as radio cards: a RadioGroup with variant="card", each plan
// an item with its note as the description and its price at the inline end.
// Native radios, so arrow keys move between plans and forms submit the chosen
// id out of the box. The ref and other attributes reach the radiogroup.
export const PlanPicker = forwardRef<HTMLDivElement, PlanPickerProps>(function PlanPicker({ plans, className, ...rest }, ref) {
  return <RadioGroup ref={ref} {...rest} variant="card" className={cx('sl-plan-picker', className)}>
    {plans.map(plan => <RadioGroup.Item key={plan.id} value={plan.id} description={plan.note}
      aside={<span className="sl-plan-price">{plan.price}{plan.period !== undefined && <small className="sl-plan-period">{plan.period}</small>}</span>}>
      {plan.name}
    </RadioGroup.Item>)}
  </RadioGroup>
})
