import { createContext, forwardRef, useContext, useId, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon } from '../icons'
import { FieldReset, safeId, useControllableState, useFieldControl } from '../internal'

export type RadioOption = {
  /** What choosing the option sets the group's value to, and the value it submits. */
  value: string
  /** The option's visible label, which names its radio. */
  label: ReactNode
  /** Hint text under the label, read as the radio's description. */
  description?: ReactNode
  /** Content at the inline end of a card, such as a price; read after the description. */
  aside?: ReactNode
  /** A picture or illustration across the top of a card. Decorative unless it carries its own alt text. */
  media?: ReactNode
  /** Greys the option out; the arrow keys pass over it. */
  disabled?: boolean
}

export type RadioGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The chosen value. Pass it to control the group; leave it out to let the group keep its own. */
  value?: string
  /**
   * The value an uncontrolled group starts with.
   * @default none chosen
   */
  defaultValue?: string
  /** Called with the option's value when a click or an arrow key chooses it. */
  onValueChange?: (value: string) => void
  /** The radios, for uniform content. Leave it out and pass `<RadioGroup.Item>` children instead. */
  options?: readonly RadioOption[]
  /** The group's accessible name. Inside a Field, the field's label names it instead. */
  label?: string
  /**
   * The radios' shared name, which ties them into one group and which a form
   * submits the chosen value under.
   * @default generated
   */
  name?: string
  /** The id of the form the radios belong to, when the group sits outside it. */
  form?: string
  /**
   * `default` is a mark and a label per option; `card` is a bordered card per
   * option that fills with the accent and shows a check while chosen, with
   * room for `media` on top and an `aside` at the end.
   */
  variant?: 'default' | 'card'
  /** A column of options, or a row that wraps (cards share it in equal columns). */
  orientation?: 'vertical' | 'horizontal'
  /** `md` is a 14px mark with 13px text; `sm` a 12px mark with 12px text. */
  size?: 'sm' | 'md'
  /** Disables every radio. A disabled group is not submitted with its form. */
  disabled?: boolean
  /** Requires a choice: aria-required on the group, and `required` on the radios for the form's own validation. */
  required?: boolean
  /** Sets aria-invalid on the group and a danger border on its unchosen marks. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

export type RadioGroupItemProps = Omit<InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'defaultChecked' | 'onChange' | 'name' | 'value' | 'size' | 'children' | 'form'> & {
  /** What choosing this radio sets the group's value to, and the value it submits. */
  value: string
  /** The visible label, which names the radio. */
  children?: ReactNode
  /** Hint text under the label, read as the radio's description. */
  description?: ReactNode
  /** Content at the inline end of a card, such as a price; read after the description. */
  aside?: ReactNode
  /** A picture or illustration across the top of a card. Decorative unless it carries its own alt text; the radio's name stays the label. */
  media?: ReactNode
  /** Greys the radio out; the arrow keys pass over it. */
  disabled?: boolean
}

type RadioGroupContextValue = {
  name: string
  form?: string
  value: string | undefined
  select: (value: string) => void
  variant: 'default' | 'card'
  size: 'sm' | 'md'
  disabled: boolean
  required: boolean
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null)

const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined
const present = (node: ReactNode) => node !== undefined && node !== null && node !== false

// One radio: a visually hidden native radio inside a <label>, with the
// slanted-pixel mark, the label, a description and, on a card, media and an
// aside. Its label alone names it; the description and aside describe it. The
// ref and other input attributes reach the radio; className and style the label.
const RadioGroupItem = forwardRef<HTMLInputElement, RadioGroupItemProps>(function RadioGroupItem({
  value, children, description, aside, media, disabled, className, style,
  'aria-describedby': ownDescribedBy, 'aria-labelledby': ownLabelledBy, ...rest
}, ref) {
  const base = safeId('sl-radio', useId())
  const group = useContext(RadioGroupContext)
  if (!group) throw new Error('<RadioGroup.Item> must be rendered inside <RadioGroup>.')
  const checked = group.value === value
  const off = group.disabled || disabled
  const card = group.variant === 'card'
  const hasLabel = present(children)
  const hasDescription = present(description)
  const hasAside = present(aside)
  // Media is a card's: the default variant has no room for a picture.
  const hasMedia = card && present(media)

  return <label className={cx('sl-radio', className)} style={style} data-variant={group.variant} data-size={group.size}
    data-checked={checked ? '' : undefined} data-disabled={off ? '' : undefined} data-media={hasMedia ? '' : undefined}>
    <input type="radio" className="sl-radio-input" {...rest} ref={ref} name={group.name} form={group.form} value={value}
      checked={checked} disabled={off || undefined} required={group.required || undefined}
      aria-labelledby={ownLabelledBy ?? (hasLabel && rest['aria-label'] === undefined ? `${base}-label` : undefined)}
      aria-describedby={join(hasDescription && `${base}-description`, hasAside && `${base}-aside`, ownDescribedBy)}
      onChange={event => { if (event.currentTarget.checked) group.select(value) }} />
    <span className="sl-radio-mark" aria-hidden="true">
      {card && checked && <CheckIcon className="sl-radio-check" upright />}
    </span>
    {hasMedia && <span className="sl-radio-media">{media}</span>}
    {(hasLabel || hasDescription) && <span className="sl-radio-body">
      {hasLabel && <span className="sl-radio-label" id={`${base}-label`}>{children}</span>}
      {hasDescription && <span className="sl-radio-description" id={`${base}-description`}>{description}</span>}
    </span>}
    {hasAside && <span className="sl-radio-aside" id={`${base}-aside`}>{aside}</span>}
  </label>
})

// A radio group on native radios: the arrow keys move and choose (skipping
// disabled radios), Tab enters at the chosen one, and a form submits the chosen
// value under `name`, all from the browser. Pass `options`, or compose
// `RadioGroup.Item`s. A group control: inside a Field the field's label names
// it (aria-labelledby) and its description and error describe it.
export const RadioGroup = Object.assign(forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup({
  value: valueProp, defaultValue, onValueChange, options, label, name, form, variant = 'default', orientation = 'vertical', size = 'md',
  disabled, required, invalid, className, children, ...rest
}, ref) {
  const generated = safeId('sl-radio-group', useId())
  const [value, setValue] = useControllableState<string | undefined>({
    value: valueProp, defaultValue, onChange: next => { if (next !== undefined) onValueChange?.(next) },
  })
  const field = useFieldControl({ ...rest, disabled, required, invalid }, { group: true })
  const context: RadioGroupContextValue = {
    name: name ?? generated, form, value, select: setValue, variant, size,
    disabled: field.disabled ?? false, required: field.required ?? false,
  }
  return <div role="radiogroup" aria-label={label} {...rest} ref={ref} className={cx('sl-radio-group', className)}
    data-orientation={orientation} data-variant={variant} data-size={size} data-disabled={field.disabled ? '' : undefined}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
    aria-required={field.required || undefined} aria-invalid={field.invalid || undefined}>
    <RadioGroupContext.Provider value={context}>
      <FieldReset>
        {options
          ? options.map(option => <RadioGroupItem key={option.value} value={option.value} description={option.description}
            aside={option.aside} media={option.media} disabled={option.disabled}>{option.label}</RadioGroupItem>)
          : children}
      </FieldReset>
    </RadioGroupContext.Provider>
  </div>
}), { Item: RadioGroupItem })
