import { forwardRef, useState, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { FieldReset, useControllableState, useFieldControl, useRovingFocus, useSlant } from '../internal'

export type RatingProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The rating, from 0 (none) to `max`. Pass it to control the rating; leave it out to let it keep its own. */
  value?: number
  /** The rating an uncontrolled control starts at. */
  defaultValue?: number
  /** Called with the new rating when a click or an arrow key sets it; 0 when a click on the current mark clears it. */
  onValueChange?: (value: number) => void
  /** How many marks. */
  max?: number
  /** The radiogroup's accessible name. A Field's label names it instead, through aria-labelledby. */
  label?: string
  /** Shows the rating as a picture (role="img", read as "Rated 4 of 5") with no buttons. */
  readOnly?: boolean
  /** Dims the marks and ignores input. A disabled rating is not submitted with its form. */
  disabled?: boolean
  /** The marks' size: 10, 14 or 18px. */
  size?: 'sm' | 'md' | 'lg'
  /** Submits the rating with a form: a hidden input with this name carries the number. */
  name?: string
  /** The id of the form the hidden input belongs to, when the rating sits outside it. */
  form?: string
  /** Marks the radiogroup required (aria-required). */
  required?: boolean
  /** Marks the radiogroup invalid (aria-invalid). */
  invalid?: boolean
}

// A row of slanted pixels to rate with: a radiogroup whose arrows set the
// rating as they move (Left and Right swap under RTL), Home and End jump, and
// a click on the current mark clears it. Hovering previews a rating.
// Read-only, it is a picture of the rating with no buttons.
export const Rating = forwardRef<HTMLDivElement, RatingProps>(function Rating({
  value: valueProp, defaultValue = 0, onValueChange, max = 5, label, readOnly, disabled, size = 'md', name, form, required, invalid,
  className, onKeyDown, onPointerLeave, ...rest
}, ref) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  // Inside a Field: the field's label names the group and its description and error describe it.
  const field = useFieldControl({ ...rest, disabled, required, readOnly, invalid }, { group: true })
  const [hover, setHover] = useState<number | null>(null)
  const roving = useRovingFocus({ orientation: 'horizontal', onMove: (_, index) => setValue(index + 1) })
  const count = Math.max(0, Math.floor(max))
  const marks = Array.from({ length: count }, (_, index) => index + 1)
  const off = Boolean(field.disabled)
  const hidden = name !== undefined && <input type="hidden" name={name} value={value} form={form} disabled={off} />

  if (field.readOnly) {
    return <div {...rest} ref={ref} id={field.id} role="img" aria-label={messages.rated(value, count)} aria-describedby={field.describedBy}
      className={cx('sl-rating', className)} data-size={size} data-readonly="" onPointerLeave={onPointerLeave} onKeyDown={onKeyDown}>
      {marks.map(mark => <span key={mark} className="sl-rating-mark" data-filled={mark <= value ? '' : undefined} />)}
      {hidden}
    </div>
  }

  // The one tab stop: the chosen mark, or the first while nothing is chosen.
  const tabStop = Math.min(count, Math.max(1, Math.round(value)))
  const shown = off ? value : hover ?? value
  return <div aria-label={label} {...rest} ref={ref} id={field.id} role="radiogroup" className={cx('sl-rating', className)} data-size={size}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
    aria-required={field.required || undefined} aria-invalid={field.invalid || undefined}
    aria-disabled={off || undefined} data-disabled={off ? '' : undefined} data-previewing={hover !== null && !off ? '' : undefined}
    onKeyDown={event => { onKeyDown?.(event); roving.onKeyDown(event) }}
    onPointerLeave={event => { onPointerLeave?.(event); setHover(null) }}>
    <FieldReset>
      {marks.map(mark => <button key={mark} type="button" role="radio" className="sl-rating-item" data-roving-item=""
        aria-checked={mark === value} aria-label={messages.ratingValue(mark, count)} tabIndex={mark === tabStop && !off ? 0 : -1} disabled={off}
        onPointerEnter={() => setHover(mark)}
        onClick={() => setValue(mark === value ? 0 : mark)}>
        <span className="sl-rating-mark" data-filled={mark <= shown ? '' : undefined} />
      </button>)}
    </FieldReset>
    {hidden}
  </div>
})
