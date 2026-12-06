import { forwardRef, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent } from 'react'
import { cx } from '../cx'
import { FieldReset, useControllableState, useFieldControl, useMergedRefs, useSlant } from '../internal'

export type TimeFieldProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The time as a 24-hour `"HH:mm"` string (`"14:30"`), or null while it is incomplete. Pass it to control the field; leave it out to let the field keep its own. */
  value?: string | null
  /**
   * The time an uncontrolled field starts at, as `"HH:mm"`.
   * @default null
   */
  defaultValue?: string | null
  /** Called with the new `"HH:mm"` time once the hour, the minute and (on a 12-hour clock) the day period are all filled, and with null when one of them is cleared. */
  onValueChange?: (value: string | null) => void
  /**
   * The locale that sets the segments' order, their separators, the day-period names and the default clock.
   * @default the document's lang, else 'en'
   */
  locale?: string
  /**
   * A 12-hour clock (hours 1 to 12 and a day period) or a 24-hour one (hours 0 to 23).
   * @default the locale's
   */
  hourCycle?: 12 | 24
  /** How many minutes the arrow keys step by. Stepping snaps to multiples of it, and End goes to the last one in the hour. */
  minuteStep?: number
  /** The earliest valid time, as `"HH:mm"`. An earlier time is still reported, and marks the field invalid. With `max` before `min`, the range runs across midnight. */
  min?: string
  /** The latest valid time, as `"HH:mm"`. A later time is still reported, and marks the field invalid. */
  max?: string
  /**
   * The group's accessible name, unless a Field's label or `aria-labelledby` names it. From the root's `messages.time`.
   * @default 'Time'
   */
  label?: string
  /** Submits the time with a form: a hidden input with this name carries `"HH:mm"`, or `''` while the time is incomplete. */
  name?: string
  /** The id of the form the hidden input belongs to, when the field sits outside it. */
  form?: string
  /** Height on the control scale: 28, 34 or 40px at regular density. */
  size?: 'sm' | 'md' | 'lg'
  /** Marks every segment invalid (aria-invalid) and draws a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** Dims the field and takes its segments out of the tab order. A disabled time is not submitted with its form. */
  disabled?: boolean
  /** Keeps the segments focusable and readable, but no key changes them. */
  readOnly?: boolean
  /** Marks every segment required (aria-required). */
  required?: boolean
}

type Kind = 'hour' | 'minute' | 'dayPeriod'
type Part = { type: Kind } | { type: 'literal'; text: string }
// The segments' numbers: the hour as the clock shows it (1–12 on a 12-hour
// clock), the minute, and the day period (0 before noon, 1 after).
type Segments = Record<Kind, number | null>

const blank: Segments = { hour: null, minute: null, dayPeriod: null }
const placeholder = '––'
const pad = (number: number) => String(number).padStart(2, '0')

// "9:05", "09:05" and "09:05:30" all read as "09:05"; anything else is null.
function normalize(time: string | null | undefined) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(time?.trim() ?? '')
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  return hour < 24 && minute < 60 ? `${pad(hour)}:${pad(minute)}` : null
}

function fromValue(time: string | null, twelve: boolean): Segments {
  if (time === null) return blank
  const hour = Number(time.slice(0, 2))
  const minute = Number(time.slice(3, 5))
  return twelve ? { hour: hour % 12 || 12, minute, dayPeriod: hour >= 12 ? 1 : 0 } : { hour, minute, dayPeriod: null }
}

function toValue({ hour, minute, dayPeriod }: Segments, twelve: boolean) {
  if (hour === null || minute === null) return null
  if (!twelve) return `${pad(hour)}:${pad(minute)}`
  if (dayPeriod === null) return null
  return `${pad((hour % 12) + dayPeriod * 12)}:${pad(minute)}`
}

// Outside min and max; a max before the min is a range across midnight.
function outOfRange(time: string, min: string | null, max: string | null) {
  if (min && max && max < min) return time < min && time > max
  return Boolean((min && time < min) || (max && time > max))
}

// The locale asked for, else the document's, else English; a tag Intl can't read falls back to English.
function resolveLocale(locale: string | undefined) {
  const wanted = locale || (typeof document === 'undefined' ? '' : document.documentElement.lang) || 'en'
  try {
    new Intl.DateTimeFormat(wanted)
    return wanted
  } catch {
    return 'en'
  }
}

function localeCycle(locale: string): 12 | 24 {
  const { hourCycle, hour12 } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
  if (hourCycle) return hourCycle === 'h11' || hourCycle === 'h12' ? 12 : 24
  return hour12 ? 12 : 24
}

const periodAt = (locale: string, hour: number) => new Intl.DateTimeFormat(locale, { hour: 'numeric', hourCycle: 'h12' })
  .formatToParts(new Date(2000, 0, 1, hour)).find(part => part.type === 'dayPeriod')?.value

// The segments in the locale's order with its separators, read from a sample
// time, and the two day-period names.
function layoutOf(locale: string, twelve: boolean) {
  const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hourCycle: twelve ? 'h12' : 'h23' })
  const parts: Part[] = []
  for (const { type, value } of format.formatToParts(new Date(2000, 0, 1, 14, 30))) {
    const last = parts[parts.length - 1]
    if (type === 'hour' || type === 'minute' || (type === 'dayPeriod' && twelve)) {
      if (!parts.some(part => part.type === type)) parts.push({ type })
    } else if (type === 'literal') {
      if (last?.type === 'literal') last.text += value
      else parts.push({ type: 'literal', text: value })
    }
  }
  if (!parts.some(part => part.type === 'hour') || !parts.some(part => part.type === 'minute')) {
    parts.splice(0, parts.length, { type: 'hour' }, { type: 'literal', text: ':' }, { type: 'minute' })
  }
  if (twelve && !parts.some(part => part.type === 'dayPeriod')) parts.push({ type: 'literal', text: ' ' }, { type: 'dayPeriod' })
  const periods = [9, 21].map(hour => periodAt(locale, hour) ?? periodAt('en', hour) ?? '')
  return { parts, periods, kinds: parts.flatMap(part => part.type === 'literal' ? [] : [part.type]) }
}

const isSegment = (target: EventTarget) => target instanceof Element && target.closest('[role="spinbutton"]') !== null

// A time typed into segments: hour, minute and, on a 12-hour clock, the day
// period, each a spinbutton. Digits type and move on once no further digit
// could fit, the arrows step, Backspace clears, and Left and Right move along
// the row as it reads on screen. The value is a 24-hour "HH:mm" string once
// every segment is filled, and null otherwise. The ref, className, style and
// other attributes reach the group.
export const TimeField = forwardRef<HTMLDivElement, TimeFieldProps>(function TimeField({
  value: valueProp, defaultValue = null, onValueChange, locale: localeProp, hourCycle, minuteStep = 1, min, max, label,
  name, form, size = 'md', invalid, disabled, readOnly, required, className, onMouseDown, ...rest
}, ref) {
  const { messages } = useSlant()
  // Inside a Field the group is named by the field's label and described by
  // its description and error; the segments inside leave the field alone.
  const field = useFieldControl({ ...rest, invalid, disabled, required, readOnly }, { group: true })
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const locale = resolveLocale(localeProp)
  const twelve = (hourCycle ?? localeCycle(locale)) === 12
  const layout = useMemo(() => layoutOf(locale, twelve), [locale, twelve])
  const step = Math.min(60, Math.max(1, Math.round(minuteStep) || 1))
  const time = normalize(value)

  // The segments keep what was typed while the time is incomplete. When the
  // value changes from outside (a controlled value, or a clock that switches
  // between 12 and 24 hours), they follow it.
  const [state, setState] = useState(() => ({ twelve, segments: fromValue(time, twelve) }))
  let segments = state.segments
  if (state.twelve !== twelve || toValue(state.segments, twelve) !== time) {
    segments = fromValue(time, twelve)
    setState({ twelve, segments })
  }
  const latest = useRef(segments)
  latest.current = segments
  // The digits typed into the focused segment so far, so "1" then "0" makes 10.
  const typed = useRef<{ kind: Kind; text: string } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, rootRef)
  const segmentRefs = useRef(new Map<Kind, HTMLSpanElement>())

  const off = Boolean(field.disabled)
  const locked = off || Boolean(field.readOnly)
  const wrong = field.invalid || (time !== null && outOfRange(time, normalize(min), normalize(max)))
  const range = (kind: Kind): [number, number] =>
    kind === 'hour' ? twelve ? [1, 12] : [0, 23] : kind === 'minute' ? [0, 59] : [0, 1]

  const update = (kind: Kind, next: number | null) => {
    const segmentsNext = { ...latest.current, [kind]: next }
    latest.current = segmentsNext
    setState({ twelve, segments: segmentsNext })
    setValue(toValue(segmentsNext, twelve))
  }
  // The segments in the time's own order, and as they sit on screen.
  const ordered = () => layout.kinds.map(kind => segmentRefs.current.get(kind)).filter((element): element is HTMLSpanElement => Boolean(element))
  const onScreen = () => ordered().sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
  const focusBeside = (list: HTMLSpanElement[], from: HTMLSpanElement, by: 1 | -1) => list[list.indexOf(from) + by]?.focus()
  // A blank segment's first step: the current time's.
  const now = (kind: Kind) => {
    const date = new Date()
    const hour = date.getHours()
    if (kind === 'hour') return twelve ? hour % 12 || 12 : hour
    if (kind === 'minute') return Math.floor(date.getMinutes() / step) * step
    return hour >= 12 ? 1 : 0
  }
  const stepped = (kind: Kind, current: number, by: 1 | -1) => {
    if (kind === 'dayPeriod') return 1 - current
    if (kind === 'minute') {
      const next = by > 0 ? Math.floor(current / step) * step + step : Math.ceil(current / step) * step - step
      return next > 59 ? 0 : next < 0 ? Math.floor(59 / step) * step : next
    }
    const [low, high] = range(kind)
    const next = current + by
    return next > high ? low : next < low ? high : next
  }

  const keys = (kind: Kind) => (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    const { key, currentTarget: self } = event
    const current = latest.current[kind]
    const [low, high] = range(kind)
    // Left and Right follow the screen; the row is always laid out left to right.
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault()
      typed.current = null
      focusBeside(onScreen(), self, key === 'ArrowRight' ? 1 : -1)
      return
    }
    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Home' || key === 'End' || key === 'Backspace' || key === 'Delete') {
      event.preventDefault()
      typed.current = null
      if (locked) return
      if (key === 'Home') update(kind, low)
      else if (key === 'End') update(kind, kind === 'minute' ? Math.floor(59 / step) * step : high)
      else if (key === 'ArrowUp' || key === 'ArrowDown') update(kind, current === null ? now(kind) : stepped(kind, current, key === 'ArrowUp' ? 1 : -1))
      else if (current !== null) update(kind, null)
      // Backspace in a blank segment steps back to the one before.
      else if (key === 'Backspace') focusBeside(ordered(), self, -1)
      return
    }
    if (kind === 'dayPeriod') {
      if (key.length !== 1 || !/\p{L}/u.test(key)) return
      // The first letter of either name (A or P in English); when both names
      // start with the same letter, it switches between them.
      const letter = key.toLocaleLowerCase(locale)
      const matches = [0, 1].filter(index => layout.periods[index].trim().charAt(0).toLocaleLowerCase(locale) === letter)
      const next = matches.length === 2 ? current === 0 ? 1 : 0 : matches.length === 1 ? matches[0] : letter === 'a' ? 0 : letter === 'p' ? 1 : null
      if (next === null) return
      event.preventDefault()
      if (locked) return
      update(kind, next)
      focusBeside(ordered(), self, 1)
      return
    }
    if (!/^\d$/.test(key)) return
    event.preventDefault()
    if (locked) return
    // A digit adds to the ones typed before it, or starts again when the pair
    // would be too big; once no further digit could fit, focus moves on. On a
    // 12-hour clock, 0 is read as 12.
    let text = typed.current?.kind === kind ? typed.current.text + key : key
    if (Number(text) > high) text = key
    const number = Number(text)
    update(kind, kind === 'hour' && twelve && number === 0 ? 12 : number)
    if (text.length >= 2 || number * 10 > high) {
      typed.current = null
      focusBeside(ordered(), self, 1)
    } else {
      typed.current = { kind, text }
    }
  }

  // A press on the field's padding or a separator focuses the nearest segment.
  const press = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event)
    if (event.defaultPrevented || event.button !== 0 || off || isSegment(event.target)) return
    const list = ordered()
    if (!list.length) return
    event.preventDefault()
    const distance = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect()
      return Math.abs(rect.left + rect.width / 2 - event.clientX)
    }
    list.reduce((best, element) => distance(element) < distance(best) ? element : best).focus()
  }

  const named = Boolean(field.labelledBy)
  return <div {...rest} ref={mergedRef} id={field.id} role="group" className={cx('sl-time-field', className)} data-size={size}
    aria-label={named ? undefined : label ?? rest['aria-label'] ?? messages.time}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-disabled={off || undefined}
    data-invalid={wrong ? '' : undefined} data-disabled={off ? '' : undefined} data-readonly={field.readOnly ? '' : undefined}
    onMouseDown={press}>
    <FieldReset>
      <div className="sl-time-field-segments">
        {layout.parts.map((part, index) => {
          if (part.type === 'literal') return <span key={index} className="sl-time-field-literal" aria-hidden="true">{part.text}</span>
          const kind = part.type
          const number = segments[kind]
          const [low, high] = range(kind)
          const text = number === null ? null : kind === 'dayPeriod' ? layout.periods[number] : pad(number)
          return <span key={kind} role="spinbutton" tabIndex={off ? undefined : 0} className="sl-time-field-segment" data-segment={kind}
            ref={element => { if (element) segmentRefs.current.set(kind, element); else segmentRefs.current.delete(kind) }}
            aria-label={kind === 'hour' ? messages.hour : kind === 'minute' ? messages.minute : messages.dayPeriod}
            aria-valuenow={number ?? undefined} aria-valuemin={low} aria-valuemax={high} aria-valuetext={text ?? messages.blank}
            aria-invalid={wrong || undefined} aria-disabled={off || undefined} aria-readonly={field.readOnly || undefined}
            aria-required={field.required || undefined} data-placeholder={text === null ? '' : undefined}
            onFocus={() => { typed.current = null }} onKeyDown={keys(kind)}>
            {text ?? placeholder}
          </span>
        })}
      </div>
    </FieldReset>
    {name !== undefined && <input type="hidden" name={name} form={form} value={time ?? ''} disabled={off} />}
  </div>
})
