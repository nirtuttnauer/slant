import {
  forwardRef, useContext, useId, useMemo, useRef, useState,
  type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject,
} from 'react'
import { flushSync } from 'react-dom'
import { cx } from '../cx'
import { Calendar } from '../data/Calendar'
import { CalendarIcon } from '../icons'
import {
  FieldReset, Portal, PortalContainer, safeId, tabbables, useAnchor, useAnnouncer, useControllableState, useDismiss, useField,
  useFieldControl, useIsomorphicLayoutEffect, useSlant, type Placement,
} from '../internal'
import { Button } from '../primitives/Button'
import { Input } from '../primitives/Input'
import { InputGroup } from './InputGroup'

export type DatePickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'min' | 'max'> & {
  /** The date, as a local midnight, or null when there is none. Pass it to control the field; leave it out to let the field keep its own. */
  value?: Date | null
  /**
   * The date an uncontrolled field starts with.
   * @default null
   */
  defaultValue?: Date | null
  /** Called with the new date (a local midnight), or null, when a pick in the calendar or a typed date commits a change. Typing alone doesn't call it. */
  onValueChange?: (value: Date | null) => void
  /**
   * The locale dates are written and read in (its numeric order and separators), and the calendar's month and weekday names.
   * @default the document's lang, else 'en'
   */
  locale?: string
  /** The earliest date that can be chosen. Typed dates before it are refused, and the calendar dims the days before it. */
  min?: Date
  /** The latest date that can be chosen. Typed dates after it are refused, and the calendar dims the days after it. */
  max?: Date
  /** Called with a local midnight; dates it returns true for can't be chosen, typed or picked. */
  isDateDisabled?: (date: Date) => boolean
  /**
   * The calendar's first weekday: 1 for Monday, 0 for Sunday.
   * @default 0 where the locale's week starts on Sunday, else 1
   */
  weekStartsOn?: 0 | 1
  /**
   * The day the calendar marks as today, and the example date in the placeholder and the format hint.
   * @default now
   */
  today?: Date
  /** Whether the calendar is open. Pass it with onOpenChange to control it; leave it out and the field keeps its own state. */
  open?: boolean
  /**
   * Whether the calendar starts open, when uncontrolled.
   * @default false
   */
  defaultOpen?: boolean
  /** Called with the new state whenever the calendar opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** The accessible name of the input and the calendar, unless a Field's label or `aria-labelledby` names them. */
  label?: string
  /** Submits the date with a form: a hidden input holding an ISO date, `2026-11-03` (empty while there is none). */
  name?: string
  /** The id of the form the hidden input belongs to, when the field sits outside it. */
  form?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /**
   * Where the calendar opens against the field. Start and end follow the text
   * direction; it flips to the other side when this one lacks room.
   * @default 'bottom-end'
   */
  placement?: Placement
}

type Part = 'day' | 'month' | 'year'

const pad = (n: number, width = 2) => String(n).padStart(width, '0')
// The ISO date a form submits: 2026-11-03.
const isoDate = (date: Date) => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
// A day as a number, so a time of day never counts when days are compared.
const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
const sameDay = (a: Date | null, b: Date | null) => a === b || (a !== null && b !== null && dayNumber(a) === dayNumber(b))
const join = (...ids: (string | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

// Outside the browser there is no document to ask.
const documentLocale = () => (typeof document !== 'undefined' && document.documentElement.lang) || 'en'

// 0 where the locale's week starts on Sunday, else 1 (also where the browser can't say).
function localeWeekStart(locale: string): 0 | 1 {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } }
    return (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay === 7 ? 0 : 1
  } catch {
    return 1
  }
}

// How the locale writes a numeric date (11/03/2026 in en-US, 03/11/2026 in
// en-GB, 03.11.2026 in de), always on the Gregorian calendar the Calendar
// shows, and how to read one back: the three numbers in the locale's order
// with any separators between them, or an ISO date. Two-digit years are
// 20xx. The parse gives null for empty text and undefined for text that
// isn't a date.
function dateFormat(locale: string) {
  const formatter = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit', calendar: 'gregory' })
  const found = formatter.formatToParts(new Date(2026, 10, 3)).map(part => part.type).filter((type): type is Part => type === 'day' || type === 'month' || type === 'year')
  const order: Part[] = found.length === 3 ? found : ['year', 'month', 'day']
  // The locale's own digits, read as 0–9 (the same characters where it writes Latin ones).
  const native = Array.from(new Intl.NumberFormat(locale, { useGrouping: false }).format(1234567890))
  const digits = new Map(native.length === 10 ? native.map((digit, index) => [digit, String((index + 1) % 10)]) : [])
  return {
    format: (date: Date) => formatter.format(date),
    parse: (text: string): Date | null | undefined => {
      const clean = Array.from(text.trim(), character => digits.get(character) ?? character).join('')
      if (!clean) return null
      const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(clean)
      const runs = iso ? iso.slice(1) : clean.match(/\d+/g)
      if (!runs || runs.length !== 3) return undefined
      const parts = Object.fromEntries((iso ? ['year', 'month', 'day'] : order).map((part, index) => [part, runs[index]])) as Record<Part, string>
      if (parts.day.length > 2 || parts.month.length > 2 || (parts.year.length !== 4 && parts.year.length > 2)) return undefined
      const year = parts.year.length === 4 ? Number(parts.year) : 2000 + Number(parts.year)
      const month = Number(parts.month) - 1, day = Number(parts.day)
      const date = new Date(year, month, day)
      return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : undefined
    },
  }
}

type PopupProps = {
  id: string
  // The whole field, which the popup lines up with.
  anchor: RefObject<HTMLElement | null>
  // The calendar button: part of the popup for a press outside, and where focus returns.
  button: RefObject<HTMLButtonElement | null>
  placement: Placement
  label: string
  labelledBy: string | undefined
  onClose: (focusButton: boolean) => void
  children: ReactNode
}

// The open calendar: portaled (into a Dialog around the field, when there is
// one), anchored to the field, dismissed by Escape, a press outside or focus
// leaving, as Popover's panel is. Mounted only while open, so its mount and
// unmount are the moments focus moves in and back out.
function DatePickerPopup({ id, anchor, button, placement, label, labelledBy, onClose, children }: PopupProps) {
  const container = useContext(PortalContainer)
  const popup = useRef<HTMLDivElement>(null)
  useAnchor({ open: true, anchor, floating: popup, placement })
  // Escape hands focus back to the button. A press outside leaves it where
  // the press put it, and focus leaving already went somewhere.
  useDismiss({ open: true, inside: [popup, button], onDismiss: reason => onClose(reason === 'escape') })

  // Once placed, focus goes to the calendar's one tabbable day: the chosen
  // date, else today, else the nearest day that can be picked. Closing with
  // focus still inside hands it to the button rather than the body.
  useIsomorphicLayoutEffect(() => {
    const element = popup.current
    if (element) (element.querySelector<HTMLElement>('.sl-calendar-day[tabindex="0"]') ?? element).focus()
    return () => { if (element?.contains(document.activeElement)) button.current?.focus() }
  }, [button])

  // Tab past the last tabbable element (Shift+Tab before the first) closes
  // the calendar and carries on from the button, as Popover does.
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const element = popup.current, from = button.current
    if (event.defaultPrevented || event.key !== 'Tab' || !element || !from) return
    const items = tabbables(element), target = event.target as Node
    const edge = event.shiftKey ? items[0] : items[items.length - 1]
    const past = edge ? edge.compareDocumentPosition(target) & (event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING) : 0
    if (edge && target !== edge && !past) return
    // Inside a modal, the order is the modal's: the page around it is inert.
    const order = tabbables(container ?? from.ownerDocument.body).filter(item => !element.contains(item))
    const index = order.indexOf(from)
    const next = index < 0 ? undefined : order[index + (event.shiftKey ? -1 : 1)]
    if (next) { event.preventDefault(); next.focus() } else from.focus()
    onClose(false)
  }

  return <Portal>
    <div ref={popup} id={id} className="sl-date-picker-popup" role="dialog" aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy} tabIndex={-1} onKeyDown={keys}>
      {children}
    </div>
  </Portal>
}

// A date field: type a date in the reader's locale, or pick one from a
// Calendar that the button opens. Typing is a draft until blur or Enter
// commits it; text that isn't a date that can be chosen keeps the value,
// marks the field invalid and says why. It is an InputGroup: the ref and other
// attributes reach the text input, className and style the group, and a
// `name` submits the date as ISO through a hidden input.
export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker({
  value: valueProp, defaultValue = null, onValueChange, locale: localeProp, min, max, isDateDisabled, weekStartsOn, today,
  open: openProp, defaultOpen = false, onOpenChange, label, name, form, size, invalid, placement = 'bottom-end',
  className, style, placeholder, onKeyDown, onBlur, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const locale = localeProp ?? documentLocale()
  const [value, setValue] = useControllableState<Date | null>({ value: valueProp, defaultValue, onChange: onValueChange })
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  // What the reader has typed since the last commit; null while they
  // haven't, so the field shows the value itself.
  const [draft, setDraft] = useState<string | null>(null)
  // The draft was refused; cleared as soon as the text changes.
  const [rejected, setRejected] = useState(false)
  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Input below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  const fieldContext = useField()
  // A Field's label or aria-labelledby names the input (and the calendar);
  // aria-label would override either, so it is left off then.
  const labelledBy = fieldContext?.hasLabel ? fieldContext.labelId : rest['aria-labelledby']
  const locked = Boolean(field.disabled || field.readOnly)
  const group = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const base = safeId(useId(), 'date-picker')
  const popupId = `${base}-calendar`, hintId = `${base}-hint`

  const { format, parse } = useMemo(() => dateFormat(locale), [locale])
  const example = format(today ?? new Date())
  const available = (date: Date) =>
    (!min || dayNumber(date) >= dayNumber(min)) && (!max || dayNumber(date) <= dayNumber(max)) && !isDateDisabled?.(date)

  // Reads the draft: empty text sets null, a date that can be chosen sets it,
  // and anything else keeps the value and is refused. True when it committed.
  const commit = () => {
    if (draft === null) return true
    const parsed = parse(draft)
    if (parsed === undefined || (parsed && !available(parsed))) {
      if (!rejected) announce(messages.invalidDate(example))
      setRejected(true)
      return false
    }
    if (!sameDay(parsed, value)) setValue(parsed)
    setDraft(null)
    return true
  }
  const close = (focusButton: boolean) => {
    setOpen(false)
    if (focusButton) button.current?.focus()
  }
  const show = () => {
    if (locked) return
    commit()
    setOpen(true)
  }
  const choose = (date: Date) => {
    if (!sameDay(date, value)) setValue(date)
    setDraft(null)
    setRejected(false)
    close(true)
  }

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      // Committed before the browser's own Enter handling, so a form
      // submitted by it carries the new date; text that isn't one doesn't submit.
      if (!flushSync(commit)) event.preventDefault()
    } else if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault()
      show()
    }
  }
  const blur = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event)
    commit()
  }

  const text = draft ?? (value ? format(value) : '')
  const fieldInvalid = field.invalid || rejected
  const trailing = <Button ref={button} variant="ghost" size="sm" icon className="sl-date-picker-button"
    aria-label={messages.chooseDate} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? popupId : undefined}
    disabled={locked} onClick={() => { if (open) close(true); else show() }}>
    <CalendarIcon size={15} />
  </Button>

  return <>
    <InputGroup ref={group} className={cx('sl-date-picker', className)} style={style} size={size} trailing={trailing}
      data-open={open ? '' : undefined}>
      <FieldReset>
        <Input autoComplete="off" spellCheck={false} placeholder={placeholder ?? example} {...rest} ref={ref} type="text" inputMode="numeric"
          className="sl-date-picker-input" aria-label={labelledBy ? undefined : label ?? rest['aria-label']}
          id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={fieldInvalid}
          aria-describedby={join(field.describedBy, hintId)} data-invalid={fieldInvalid ? '' : undefined}
          value={text} onChange={event => { setDraft(event.target.value); setRejected(false) }} onKeyDown={keys} onBlur={blur} />
      </FieldReset>
      {/* The format hint, read as part of the input's description. */}
      <span id={hintId} hidden>{messages.dateFormat(example)}</span>
      {name !== undefined && <input type="hidden" name={name} form={form} value={value ? isoDate(value) : ''} disabled={field.disabled} />}
    </InputGroup>
    {open && <DatePickerPopup id={popupId} anchor={group} button={button} placement={placement}
      label={label ?? rest['aria-label'] ?? messages.chooseDate} labelledBy={labelledBy} onClose={close}>
      <Calendar value={value ? { from: value } : undefined} onValueChange={range => choose(range.from)} label={label}
        locale={locale} weekStartsOn={weekStartsOn ?? localeWeekStart(locale)} today={today}
        min={min} max={max} isDateDisabled={isDateDisabled} />
    </DatePickerPopup>}
  </>
})
