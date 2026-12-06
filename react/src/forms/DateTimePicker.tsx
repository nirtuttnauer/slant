import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { FieldReset, safeId, useAnnouncer, useControllableState, useFieldControl, useSlant } from '../internal'
import { DatePicker } from './DatePicker'
import { TimeField } from './TimeField'

export type DateTimePickerProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The date and time, as a local Date with hours and minutes (seconds zero), or null while either part is missing. Pass it to control the field; leave it out to let the field keep its own. */
  value?: Date | null
  /**
   * The date and time an uncontrolled field starts with.
   * @default null
   */
  defaultValue?: Date | null
  /** Called with the combined Date once the date and the time are both set, and with null when either is cleared. A time outside `min` and `max` is still reported. */
  onValueChange?: (value: Date | null) => void
  /** The earliest moment that can be chosen. The calendar stops at its day, and on that day the time is checked against its hours and minutes. */
  min?: Date
  /** The latest moment that can be chosen. The calendar stops at its day, and on that day the time is checked against its hours and minutes. */
  max?: Date
  /** Called with a local midnight; dates it returns true for can't be chosen, typed or picked. */
  isDateDisabled?: (date: Date) => boolean
  /**
   * The locale both parts read and write in: the date's numeric order, the calendar's names, the time's segments and clock.
   * @default the document's lang, else 'en'
   */
  locale?: string
  /**
   * A 12-hour clock (hours 1 to 12 and a day period) or a 24-hour one.
   * @default the locale's
   */
  hourCycle?: 12 | 24
  /** How many minutes the time's arrow keys step by. */
  minuteStep?: number
  /**
   * The calendar's first weekday: 1 for Monday, 0 for Sunday.
   * @default 0 where the locale's week starts on Sunday, else 1
   */
  weekStartsOn?: 0 | 1
  /**
   * The day the calendar marks as today, and the example date in the date's placeholder and format hint.
   * @default now
   */
  today?: Date
  /**
   * The line under the field. `false` hides it.
   * @default messages.timeZone(the reader's IANA zone), read after mount: "Time zone: Europe/London"
   */
  timeZone?: ReactNode | false
  /**
   * The date input's accessible name (and its calendar's).
   * @default messages.date
   */
  dateLabel?: string
  /**
   * The time's accessible name.
   * @default messages.time
   */
  timeLabel?: string
  /** The group's accessible name, unless a Field's label or `aria-labelledby` names it. */
  label?: string
  /** Submits the moment with a form: a hidden input holding `2026-11-03T09:00` (the `datetime-local` format), or `''` while the date or the time is missing. */
  name?: string
  /** The id of the form the hidden input belongs to, when the field sits outside it. */
  form?: string
  /**
   * Height of both parts on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Marks both parts invalid. Inside a Field, the field's `invalid` does this; a moment outside `min` and `max` does too. */
  invalid?: boolean
  /** Disables both parts. A disabled field submits nothing. */
  disabled?: boolean
  /** Keeps both parts focusable and readable, but neither changes. */
  readOnly?: boolean
  /** Marks both parts required. */
  required?: boolean
}

// The two halves the field is made of: the date (a local midnight, as
// DatePicker reports it) and the time ("HH:mm", as TimeField reports it).
type Parts = { date: Date | null; time: string | null }

const pad = (number: number, width = 2) => String(number).padStart(width, '0')
const isoDate = (date: Date) => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const clock = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`
const valid = (date: Date | null | undefined): date is Date => date instanceof Date && !Number.isNaN(date.getTime())
// A moment as datetime-local text, 2026-11-03T09:00, to the minute: what the
// form submits, and how a value and the parts are compared.
const stamp = (date: Date | null) => valid(date) ? `${isoDate(date)}T${clock(date)}` : null
const stampOf = ({ date, time }: Parts) => date && time ? `${isoDate(date)}T${time}` : null
const partsOf = (date: Date | null): Parts =>
  valid(date) ? { date: new Date(date.getFullYear(), date.getMonth(), date.getDate()), time: clock(date) } : { date: null, time: null }
const combine = ({ date, time }: Parts) => date && time
  ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), Number(time.slice(0, 2)), Number(time.slice(3, 5)))
  : null
// A limit to the minute, so `min={new Date()}` still allows the current minute.
const minute = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes()).getTime()
const outside = (moment: Date | null, min: Date | undefined, max: Date | undefined) =>
  moment !== null && ((valid(min) && moment.getTime() < minute(min)) || (valid(max) && moment.getTime() > minute(max)))
const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

// The reader's IANA time zone; only asked in the browser, after mount.
function readZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

// A date and a time of day in one field: a DatePicker and a TimeField side
// by side, wrapping under each other when narrow. The value is reported once
// both are set, and is null while either is missing; each part keeps what
// was entered until the other is filled. The calendar stops at the days of
// `min` and `max`, and on those days the time is checked against their hours
// and minutes. Under the field, the reader's time zone. The ref, className,
// style and other attributes reach the root, a role="group".
export const DateTimePicker = forwardRef<HTMLDivElement, DateTimePickerProps>(function DateTimePicker({
  value: valueProp, defaultValue = null, onValueChange, min, max, isDateDisabled, locale, hourCycle, minuteStep, weekStartsOn, today,
  timeZone, dateLabel, timeLabel, label, name, form, size = 'md', invalid, disabled, readOnly, required, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  // Inside a Field the group is named by the field's label and described by
  // its description and error; the two parts inside leave the field alone.
  const field = useFieldControl({ ...rest, invalid, disabled, required, readOnly }, { group: true })
  const [value, setValue] = useControllableState<Date | null>({ value: valueProp, defaultValue, onChange: onValueChange })

  // The parts keep what was entered while the other is missing, so a parent
  // that re-renders null leaves a half-filled field alone. When the value
  // changes from outside (a new Date, or null after a whole one), they follow it.
  const [parts, setParts] = useState(() => partsOf(value))
  let current = parts
  if (stampOf(parts) !== stamp(value)) {
    current = partsOf(value)
    setParts(current)
  }
  const latest = useRef(current)
  latest.current = current

  // The zone is the browser's, so it is read after mount: a server render
  // can't disagree with it, and the line keeps its box until then.
  const [zone, setZone] = useState<string | null>(null)
  useEffect(() => setZone(readZone()), [])

  const base = safeId(useId(), 'date-time-picker')
  const zoneId = `${base}-zone`, errorId = `${base}-error`
  const moment = combine(current)
  const outOfRange = outside(moment, min, max)
  const wrong = field.invalid || outOfRange
  const showZone = timeZone !== false && timeZone !== null

  // On the day of `min` (or `max`) the time can't go past its hours and
  // minutes, so TimeField checks those then, and marks itself as it does.
  const day = current.date
  const minTime = day && valid(min) && isoDate(day) === isoDate(min) ? clock(min) : undefined
  const maxTime = day && valid(max) && isoDate(day) === isoDate(max) ? clock(max) : undefined

  const change = (next: Parts) => {
    const before = latest.current
    latest.current = next
    setParts(next)
    if (stampOf(next) === stamp(value)) return
    const combined = combine(next)
    // Said once as the moment leaves the range; the error line stays under the field.
    if (outside(combined, min, max) && !outside(combine(before), min, max)) announce(messages.dateTimeOutOfRange)
    setValue(combined)
  }

  const named = Boolean(field.labelledBy)
  const off = Boolean(field.disabled)
  return <div {...rest} ref={ref} id={field.id} role="group" className={cx('sl-date-time-picker', className)} data-size={size}
    aria-label={named ? undefined : label ?? rest['aria-label']}
    aria-labelledby={field.labelledBy} aria-describedby={join(field.describedBy, showZone && zoneId, outOfRange && errorId)}
    aria-disabled={off || undefined} data-invalid={wrong ? '' : undefined} data-disabled={off ? '' : undefined}
    data-readonly={field.readOnly ? '' : undefined}>
    <FieldReset>
      <div className="sl-date-time-picker-controls">
        <DatePicker className="sl-date-time-picker-date" label={dateLabel ?? messages.date} value={current.date}
          onValueChange={date => change({ ...latest.current, date })} min={min} max={max} isDateDisabled={isDateDisabled}
          locale={locale} weekStartsOn={weekStartsOn} today={today} size={size} invalid={wrong}
          disabled={field.disabled} readOnly={field.readOnly} required={field.required} />
        <TimeField className="sl-date-time-picker-time" label={timeLabel ?? messages.time} value={current.time}
          onValueChange={time => change({ ...latest.current, time })} min={minTime} max={maxTime}
          locale={locale} hourCycle={hourCycle} minuteStep={minuteStep} size={size} invalid={wrong}
          disabled={field.disabled} readOnly={field.readOnly} required={field.required} />
      </div>
    </FieldReset>
    {showZone && <p id={zoneId} className="sl-date-time-picker-zone">
      {timeZone !== undefined ? timeZone : zone && messages.timeZone(zone)}
    </p>}
    {outOfRange && <p id={errorId} className="sl-date-time-picker-error">
      <span className="sl-date-time-picker-error-mark" aria-hidden="true" />
      {messages.dateTimeOutOfRange}
    </p>}
    {name !== undefined && <input type="hidden" name={name} form={form} value={stamp(value) ?? ''} disabled={off} />}
  </div>
})
