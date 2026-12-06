import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { useNow } from '../internal'
import { Tooltip } from '../overlays/Tooltip'

export type RelativeTimeProps = Omit<HTMLAttributes<HTMLTimeElement>, 'children'> & {
  /** The moment: a Date, a timestamp in milliseconds, or a string `new Date()` reads, such as an ISO date. An invalid date shows a dash. */
  date: Date | number | string
  /**
   * The language the time is written in, e.g. `he`. When given, it also sets the element's `lang`, so a screen reader
   * reads the words in that language. Pass one when the page is rendered on a server.
   * @default the document's lang, else 'en'
   */
  locale?: string
  /**
   * How `Intl.RelativeTimeFormat` writes the time, laid over the default: `numeric: 'always'` says "1 day ago" where
   * the default says "yesterday", and `style: 'short'` says "12 sec. ago".
   * @default { numeric: 'auto', style: 'long' }
   */
  format?: Intl.RelativeTimeFormatOptions
  /** Milliseconds after which the time reads as stale: once it is older than this, the text turns the warning colour and the element gets `data-stale`. */
  staleAfter?: number
  /** Shows the full date and time in a Tooltip on hover and keyboard focus, and makes the time focusable so keyboard users can reach it. */
  tooltip?: boolean
  /** The clock, in milliseconds since the epoch. Pass your own to drive it in tests or to sync with a server's time. */
  now?: () => number
}

const second = 1000, minute = 60_000, hour = 3_600_000, day = 86_400_000

// The units, largest first, each with its length in milliseconds; a month
// and a year are the Gregorian calendar's averages.
const units = [
  ['year', 31_556_952_000], ['month', 2_629_746_000], ['week', 7 * day], ['day', day], ['hour', hour], ['minute', minute], ['second', second],
] as const

// The moment a date reads as, in milliseconds; NaN for one Date can't read.
const timeOf = (date: Date | number | string) => new Date(date instanceof Date ? date.getTime() : date).getTime()

// A difference in milliseconds (negative for the past) as a count of the
// largest unit that fits, rounded to the nearest whole one. A count that
// rounds up to the next unit (60 seconds, 24 hours, 7 days, 12 months) reads
// as one of that unit instead. A difference of zero counts as the past, so it
// reads "now" or "0 seconds ago".
function relativeParts(ms: number): [number, Intl.RelativeTimeFormatUnit] {
  const size = Math.abs(ms)
  let index = units.findIndex(([, length]) => size >= length)
  if (index < 0) index = units.length - 1
  let count = Math.round(size / units[index][1])
  if (index > 0 && count * units[index][1] >= units[index - 1][1]) {
    index -= 1
    count = 1
  }
  return [ms <= 0 ? -count : count, units[index][0]]
}

// How often a time this far from now changes its words: every second under a
// minute, every minute under an hour, then every hour.
const stepFor = (ms: number) => ms < minute ? second : ms < hour ? minute : hour

// The locale asked for, else the document's, else English; a tag Intl can't read falls back to English.
function resolveLocale(locale: string | undefined) {
  const wanted = locale || (typeof document === 'undefined' ? '' : document.documentElement.lang) || 'en'
  try {
    new Intl.RelativeTimeFormat(wanted)
    return wanted
  } catch {
    return 'en'
  }
}

// A time read relative to now ("12 seconds ago", "in 3 days") in a <time>
// carrying the ISO date, kept current by the page's shared clock (useNow): it
// re-renders every second while the time is under a minute away, then every
// minute, then every hour, and not at all while the page is hidden. On the
// server and during hydration, where there is no clock yet, it shows the
// absolute date instead. The full date shows in a Tooltip on hover and
// keyboard focus. The ref, className, style and other attributes go on the
// <time>; the tooltip is its own element.
export const RelativeTime = forwardRef<HTMLTimeElement, RelativeTimeProps>(function RelativeTime(
  { date, locale: localeProp, format, staleAfter, tooltip = true, now, className, ...rest }, ref,
) {
  const locale = resolveLocale(localeProp)
  // Keyed by the options' contents, so an inline object doesn't rebuild the formatters each render.
  const options = JSON.stringify(format ?? {})
  const formats = useMemo(() => ({
    relative: new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'long', ...(JSON.parse(options) as Intl.RelativeTimeFormatOptions) }),
    absolute: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
    full: new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }),
  }), [locale, options])

  const time = timeOf(date)
  const valid = !Number.isNaN(time)
  // The clock is read fresh on every render; the shared clock only decides
  // when to render again. How far the time is from now picks the step, made
  // finer as it nears `staleAfter` so it turns stale on time.
  const read = now ?? Date.now
  const stepAt = (at: number) => {
    if (!valid) return hour
    const age = at - time
    const step = stepFor(Math.abs(age))
    return staleAfter !== undefined && age <= staleAfter ? Math.min(step, stepFor(staleAfter - age)) : step
  }
  // The step is state, moved after a render that wants another: a render that
  // switched clocks on its own could read the same time from the new clock as
  // it last read from the old one, and React would drop it as unchanged.
  const [step, setStep] = useState(() => stepAt(read()))
  const current = useNow(step, read)
  const wanted = current === null ? step : stepAt(current)
  useEffect(() => {
    if (wanted !== step) setStep(wanted)
  }, [wanted, step])

  const stale = valid && current !== null && staleAfter !== undefined && current - time > staleAfter
  const text = !valid ? '—' : current === null ? formats.absolute.format(time) : formats.relative.format(...relativeParts(time - current))
  // The words are in this language, so a screen reader should read them in it.
  const lang = localeProp ? formats.relative.resolvedOptions().locale : undefined
  const focusable = valid && tooltip

  const element = <time ref={ref} dateTime={valid ? new Date(time).toISOString() : undefined} tabIndex={focusable ? 0 : undefined} lang={lang}
    className={cx('sl-relative-time', className)} data-stale={stale ? '' : undefined}
    // The server writes the absolute date in its own time zone, and the browser reads it in the reader's.
    suppressHydrationWarning {...rest}>{text}</time>
  return focusable ? <Tooltip content={formats.full.format(time)} lang={lang}>{element}</Tooltip> : element
})
