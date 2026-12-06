import { forwardRef, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react'
import { cx } from '../cx'
import { ChevronLeftIcon, ChevronRightIcon } from '../icons'
import { isRtl, useControllableState, useSlant } from '../internal'
import { Button, Text } from '../primitives'

export type DateRange = { from: Date; to?: Date }

export type CalendarProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /** The selection, controlled. Omit it and the calendar keeps its own, starting from `defaultValue`. */
  value?: DateRange
  /**
   * The first selection of an uncontrolled calendar.
   * @default nothing picked
   */
  defaultValue?: DateRange
  /** Called with local-midnight dates whenever a pick changes the selection. */
  onValueChange?: (value: DateRange) => void
  /** Pick a start and then an end; off, a click picks a single date. */
  range?: boolean
  /** The month shown, controlled: any date in it. Omit it and the calendar pages itself, starting from `defaultMonth`. */
  month?: Date
  /**
   * The month an uncontrolled calendar shows first.
   * @default the selection's start, or today
   */
  defaultMonth?: Date
  /** Called with the first of the month whenever the reader pages to another: the head buttons, or the keyboard moving past the month. */
  onMonthChange?: (month: Date) => void
  /**
   * Which day gets the today ring and `aria-current="date"`.
   * @default now
   */
  today?: Date
  /** The grid's accessible name, read before the month. */
  label?: string
  /** For the month and weekday names. */
  locale?: string
  /** 1 for Monday, 0 for Sunday. */
  weekStartsOn?: 0 | 1
  /** The earliest day that can be picked. Days before it are dimmed and `aria-disabled`, the arrow and Page keys stop at it, and Previous month disables on its month. */
  min?: Date
  /** The latest day that can be picked. Days after it are dimmed and `aria-disabled`, the arrow and Page keys stop at it, and Next month disables on its month. */
  max?: Date
  /** Called with each day's local midnight; days it returns true for are dimmed and `aria-disabled`. The arrow keys still reach them, but they can't be picked. */
  isDateDisabled?: (date: Date) => boolean
  /** Submits the selection with a form: a hidden input holding an ISO date, `2026-10-14`, or `2026-10-14/2026-10-17` for a range (empty while nothing is picked). */
  name?: string
  /** The id of the form the hidden input belongs to, when the calendar sits outside it. */
  form?: string
}

type Span = { from: number; to?: number }

const dayMs = 86_400_000
// Dates are UTC midnights internally, so arithmetic never crosses a daylight-saving shift.
const utc = (year: number, month: number, day: number) => Date.UTC(year, month, day)
const toUtc = (date: Date) => utc(date.getFullYear(), date.getMonth(), date.getDate())
const toLocal = (ms: number) => { const d = new Date(ms); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) }
const firstOf = (ms: number) => { const d = new Date(ms); return utc(d.getUTCFullYear(), d.getUTCMonth(), 1) }
const spanOf = (value: DateRange): Span => value.to ? { from: toUtc(value.from), to: toUtc(value.to) } : { from: toUtc(value.from) }
const rangeOf = (span: Span): DateRange => span.to === undefined ? { from: toLocal(span.from) } : { from: toLocal(span.from), to: toLocal(span.to) }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// The six weeks shown for a month.
function weeksOf(year: number, month: number, weekStartsOn: number) {
  const first = utc(year, month, 1)
  const offset = (new Date(first).getUTCDay() - weekStartsOn + 7) % 7
  return Array.from({ length: 42 }, (_, i) => first + (i - offset) * dayMs)
}

// The nearest day to `from` that can be picked, looking up to a year after
// it and then before it; `from` itself when there is none.
function nearestAvailable(from: number, unavailable: (date: number) => boolean) {
  for (const direction of [1, -1]) {
    for (let n = 0; n <= 366; n++) {
      const date = from + direction * n * dayMs
      if (!unavailable(date)) return date
    }
  }
  return from
}

// A month date picker. Click or press Enter to pick a date (then an end, with
// `range`); arrows move by day or week (Left and Right follow the reading
// direction), Page Up and Page Down by month. The selection and the month
// shown are each controlled or uncontrolled on their own. `min`, `max` and
// `isDateDisabled` dim the days that can't be picked.
export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(function Calendar({
  value, defaultValue, onValueChange, range = false, month, defaultMonth, onMonthChange,
  today, label, locale = 'en', weekStartsOn = 1, min, max, isDateDisabled, name, form, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const todayMs = toUtc(today ?? new Date())
  const low = min && toUtc(min), high = max && toUtc(max)
  // Keyboard focus never leaves the limits.
  const clampDay = (date: number) => Math.max(low ?? date, Math.min(high ?? date, date))
  const outOfRange = (date: number) => (low !== undefined && date < low) || (high !== undefined && date > high)
  const unavailable = (date: number) => outOfRange(date) || Boolean(isDateDisabled?.(toLocal(date)))
  const [selection, setSelection] = useControllableState<DateRange | undefined>({
    value, defaultValue, onChange: next => { if (next) onValueChange?.(next) },
  })
  const picked = selection && spanOf(selection)
  // The day keyboard focus starts from: the selection's start, else today,
  // else (today being outside the limits or disabled) the nearest day that can be picked.
  const [focus, setFocus] = useState(() => picked?.from ?? nearestAvailable(clampDay(todayMs), unavailable))
  // The month shown, as the UTC midnight of its 1st: a number, so paging
  // within the same month never reports a change.
  const [view, setView] = useControllableState<number>({
    value: month && firstOf(toUtc(month)),
    defaultValue: () => firstOf(defaultMonth ? toUtc(defaultMonth) : focus),
    onChange: next => onMonthChange?.(toLocal(next)),
  })
  const viewYear = new Date(view).getUTCFullYear(), viewMonth = new Date(view).getUTCMonth()
  const cells = useRef(new Map<number, HTMLButtonElement>())
  const days = weeksOf(viewYear, viewMonth, weekStartsOn)
  // The one day in the tab order: the focused day, or, when it is off screen,
  // the 1st (or the limit, in the month a limit falls in).
  const fallback = clampDay(view)
  const tabbable = days.includes(focus) ? focus : days.includes(fallback) ? fallback : view
  // The month buttons stop at the months the limits fall in.
  const atStart = low !== undefined && view <= firstOf(low)
  const atEnd = high !== undefined && view >= firstOf(high)

  const formats = useMemo(() => ({
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
  }), [locale])
  // Two-letter weekday headers; 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => formats.weekday.format(utc(2023, 0, 1 + ((weekStartsOn + i) % 7))).slice(0, 2))
  const monthLabel = formats.month.format(view)

  const moveTo = (date: number) => {
    setFocus(date)
    setView(firstOf(date))
    requestAnimationFrame(() => cells.current.get(date)?.focus())
  }
  const shiftMonth = (step: number) => {
    if (step < 0 ? atStart : atEnd) return
    setView(utc(viewYear, viewMonth + step, 1))
  }
  const pick = (date: number) => {
    setFocus(date)
    // A day that can't be picked only takes the focus a click gave it.
    if (unavailable(date)) return
    setSelection(rangeOf(range && picked && picked.to === undefined && date >= picked.from ? { from: picked.from, to: date } : { from: date }))
  }
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    // Left is the previous day in left-to-right text and the next one in right-to-left.
    const back = isRtl(event.currentTarget) ? 1 : -1
    const steps: Record<string, number> = { ArrowLeft: back, ArrowRight: -back, ArrowUp: -7, ArrowDown: 7 }
    const step = steps[event.key]
    if (step) { event.preventDefault(); moveTo(clampDay(tabbable + step * dayMs)); return }
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      const d = new Date(tabbable)
      const month = d.getUTCMonth() + (event.key === 'PageDown' ? 1 : -1)
      const last = new Date(utc(d.getUTCFullYear(), month + 1, 0)).getUTCDate()
      moveTo(clampDay(utc(d.getUTCFullYear(), month, Math.min(d.getUTCDate(), last))))
    }
  }
  const between = (date: number) => picked?.to !== undefined && date > picked.from && date < picked.to
  const edge = (date: number) => picked !== undefined && (date === picked.from || date === picked.to)
  const submitted = picked === undefined ? '' : picked.to === undefined ? iso(picked.from) : `${iso(picked.from)}/${iso(picked.to)}`

  return <div ref={ref} className={cx('sl-calendar', className)} {...rest}>
    <div className="sl-calendar-head">
      {/* The chevrons point the reading direction's way: CSS mirrors them under RTL. */}
      {/* At a limit they are aria-disabled rather than disabled, so a button that just got there keeps its focus. */}
      <Button variant="ghost" icon aria-label={messages.previousMonth} aria-disabled={atStart || undefined} onClick={() => shiftMonth(-1)}><ChevronLeftIcon size={15} className="sl-calendar-chevron" /></Button>
      <Text variant="title" aria-live="polite">{monthLabel}</Text>
      <Button variant="ghost" icon aria-label={messages.nextMonth} aria-disabled={atEnd || undefined} onClick={() => shiftMonth(1)}><ChevronRightIcon size={15} className="sl-calendar-chevron" /></Button>
    </div>
    <div className="sl-calendar-grid" role="grid" aria-label={label ? `${label}, ${monthLabel}` : monthLabel} onKeyDown={keys}>
      <div role="row" className="sl-calendar-week">
        {weekdays.map((day, index) => <span key={index} role="columnheader" className="sl-calendar-weekday">{day}</span>)}
      </div>
      {Array.from({ length: 6 }, (_, week) => <div role="row" className="sl-calendar-week" key={week}>
        {days.slice(week * 7, week * 7 + 7).map(date => {
          const day = new Date(date)
          return <span role="gridcell" key={date} aria-selected={edge(date) || between(date)}>
            <button type="button" className="sl-calendar-day"
              ref={element => { if (element) cells.current.set(date, element); else cells.current.delete(date) }}
              data-outside={day.getUTCMonth() !== viewMonth ? '' : undefined} data-today={date === todayMs ? '' : undefined}
              data-between={between(date) ? '' : undefined} data-edge={edge(date) ? '' : undefined}
              tabIndex={date === tabbable ? 0 : -1} aria-label={formats.long.format(date)} aria-current={date === todayMs ? 'date' : undefined}
              aria-disabled={unavailable(date) || undefined}
              onClick={() => pick(date)}>{day.getUTCDate()}</button>
          </span>
        })}
      </div>)}
    </div>
    {name !== undefined && <input type="hidden" name={name} form={form} value={submitted} />}
  </div>
})
