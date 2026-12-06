import { forwardRef, useId, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { clamp, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives'
import type { Tone } from '../theme'

export type DayGridDatum = {
  /** The day, as `YYYY-MM-DD`. Entries for the same day add up; anything that is not a real date is skipped. */
  date: string
  /** The day's value: a count, minutes, anything that adds up. Zero or less is a quiet day. */
  value: number
}

export type DayGridProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> & {
  /** One entry per day with something to show, in any order. Days in the range without an entry are quiet. */
  data: readonly DayGridDatum[]
  /**
   * The first day drawn, as `YYYY-MM-DD`. Days before it in its week are empty cells.
   * @default the data's first date
   */
  start?: string
  /**
   * The last day drawn, as `YYYY-MM-DD`. Days after it in its week are empty cells; a start after the end draws no days.
   * @default the data's last date
   */
  end?: string
  /** The grid's accessible name, e.g. "Sessions per day". */
  label: string
  /**
   * Formats a value for each day's name, the tooltip and the summary's total.
   * @default String
   */
  format?: (value: number) => string
  /**
   * The value that draws the largest dot; anything above it draws the same. Dots are sized by the square root of `value / max`, so their area follows the value.
   * @default the largest value in the range
   */
  max?: number
  /**
   * The weekday on the top row: 1 for Monday, 0 for Sunday.
   * @default 1
   */
  weekStart?: 0 | 1
  /**
   * For the dates in each day's name, the weekday and the month labels.
   * @default 'en-GB'
   */
  locale?: string
  /**
   * The colour of the dots for active days.
   * @default 'accent'
   */
  tone?: Tone
  /** The selected day, `YYYY-MM-DD`, or null for none. Pass it to control the selection; leave it out to let the grid keep its own. */
  value?: string | null
  /**
   * The day an uncontrolled grid starts with selected.
   * @default null
   */
  defaultValue?: string | null
  /** Called with the day, `YYYY-MM-DD`, that a click, Enter or Space selects. */
  onValueChange?: (date: string) => void
  /**
   * The text under the grid, which is also its accessible description. `false` keeps the default for screen readers only.
   * @default messages.dayGridSummary: the total, the active days and the days in the range
   */
  summary?: ReactNode | false
}

const dayMs = 86_400_000
const weekMs = 7 * dayMs
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// A `YYYY-MM-DD` day as its UTC midnight, so no time zone shifts it; NaN for
// anything else, including dates that don't exist (2026-02-31).
function parseDay(text: string | null | undefined) {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return Number.NaN
  const [year, month, day] = text.split('-').map(Number)
  const ms = Date.UTC(year, month - 1, day)
  return iso(ms) === text ? ms : Number.NaN
}

type Model = {
  // The first and last day drawn, and the Monday (or Sunday) the first column starts on.
  from: number
  to: number
  gridStart: number
  weeks: number
  values: Map<number, number>
  total: number
  activeDays: number
  days: number
  peak: number
}

function modelOf(data: readonly DayGridDatum[], start: string | undefined, end: string | undefined, weekStart: number): Model {
  const values = new Map<number, number>()
  let first = Number.POSITIVE_INFINITY, last = Number.NEGATIVE_INFINITY
  for (const datum of data) {
    const day = parseDay(datum.date)
    if (Number.isNaN(day) || !Number.isFinite(datum.value)) continue
    values.set(day, (values.get(day) ?? 0) + datum.value)
    first = Math.min(first, day)
    last = Math.max(last, day)
  }
  let from = parseDay(start), to = parseDay(end)
  if (Number.isNaN(from)) from = first
  if (Number.isNaN(to)) to = last
  // One bound and no data: a single day.
  if (!Number.isFinite(to)) to = from
  if (!Number.isFinite(from)) from = to
  if (!Number.isFinite(from) || from > to) return { from: 0, to: -1, gridStart: 0, weeks: 0, values, total: 0, activeDays: 0, days: 0, peak: 0 }
  const gridStart = from - ((new Date(from).getUTCDay() - weekStart + 7) % 7) * dayMs
  let total = 0, activeDays = 0, peak = 0
  for (let day = from; day <= to; day += dayMs) {
    const value = values.get(day) ?? 0
    total += value
    if (value > 0) { activeDays++; peak = Math.max(peak, value) }
  }
  return {
    from, to, gridStart, values, total, activeDays, peak,
    weeks: Math.floor((to - gridStart) / weekMs) + 1,
    days: Math.round((to - from) / dayMs) + 1,
  }
}

// The month labels over the columns: a month's name sits over the week that
// holds its 1st (the first column takes the month it starts in). Each label
// needs room, so one crowded by the next is dropped, and so is a last one with
// no room before the end, unless it is the only one.
function monthMarks({ from, to, gridStart, weeks }: Model) {
  const marks: { column: number; month: number }[] = []
  for (let column = 0; column < weeks; column++) {
    const weekFirst = gridStart + column * weekMs
    let month: number | undefined
    for (let offset = 0; offset < 7; offset++) {
      const day = weekFirst + offset * dayMs
      if (day >= from && day <= to && new Date(day).getUTCDate() === 1) { month = day; break }
    }
    if (month === undefined && column === 0) month = from
    if (month !== undefined) marks.push({ column, month })
  }
  return marks.filter((mark, index) => {
    const next = marks[index + 1]
    return next ? next.column - mark.column >= 3 : marks.length === 1 || weeks - mark.column >= 2
  })
}

type Tip = { date: number; left: number; top: number; align: 'left' | 'center' | 'right' }

// Days as slanted-pixel dots, one column per week and one row per weekday,
// each dot sized by its value. A grid with one tab stop: the arrows walk by day
// (Up, Down) and by week (Left, Right, swapped under RTL), Home and End reach
// the ends of the week, Page Up and Page Down jump four weeks, Ctrl+Home and
// Ctrl+End the ends of the range; Enter, Space or a click selects. Each day is
// named with its date and value, and a summary describes the grid. The ref
// goes to the root.
export const DayGrid = forwardRef<HTMLDivElement, DayGridProps>(function DayGrid({
  data, start, end, label, format = String, max, weekStart = 1, locale = 'en-GB', tone = 'accent',
  value: valueProp, defaultValue = null, onValueChange, summary, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const root = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(root, ref)
  const summaryId = safeId('sl-day-grid', useId(), 'summary')

  const [selected, setSelected] = useControllableState<string | null>({
    value: valueProp, defaultValue, onChange: next => { if (next !== null) onValueChange?.(next) },
  })
  const model = useMemo(() => modelOf(data, start, end, weekStart), [data, start, end, weekStart])
  const { from, to, gridStart, weeks, values, total, activeDays, days, peak } = model
  const scale = max !== undefined && max > 0 ? max : peak
  const inRange = (day: number) => Number.isFinite(day) && day >= from && day <= to
  const selectedDay = parseDay(selected)

  // The day keyboard focus last rested on. A new selection, from a click or
  // the parent, hands the tab stop back to the selected day.
  const [active, setActive] = useState<number | null>(null)
  const [seen, setSeen] = useState(selectedDay)
  if (!Object.is(seen, selectedDay)) { setSeen(selectedDay); setActive(null) }
  const tabStop = active !== null && inRange(active) ? active : inRange(selectedDay) ? selectedDay : days > 0 ? to : Number.NaN

  const formats = useMemo(() => ({
    long: new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
    month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
  }), [locale])
  // The weekday of each row, as getUTCDay numbers; 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, row) => (weekStart + row) % 7)
  const marks = useMemo(() => monthMarks(model), [model])

  const [tip, setTip] = useState<Tip | null>(null)
  // The tooltip sits over a day, measured against the root (outside the
  // scrolling grid, so nothing clips it). The position is physical, like the
  // measurement; near either edge it aligns to the day instead of centring.
  const showTip = (cell: HTMLElement | null) => {
    const host = root.current
    if (!cell || !host) { setTip(null); return }
    const box = cell.getBoundingClientRect(), frame = host.getBoundingClientRect()
    const centre = box.left + box.width / 2 - frame.left
    const align = centre < frame.width * 0.2 ? 'left' : centre > frame.width * 0.8 ? 'right' : 'center'
    const left = align === 'left' ? box.left - frame.left : align === 'right' ? box.right - frame.left : centre
    setTip({ date: parseDay(cell.dataset.date), left, top: box.top - frame.top, align })
  }
  // The day cell of this grid holding an event's target, if any.
  const cellOf = (target: EventTarget | null) => {
    const cell = target instanceof Element ? target.closest<HTMLElement>('.sl-day-grid-cell[data-date]') : null
    return cell && grid.current?.contains(cell) ? cell : null
  }

  // A long range scrolls; it opens on its latest weeks, at the inline end.
  useIsomorphicLayoutEffect(() => {
    const element = grid.current
    if (element && element.scrollWidth > element.clientWidth) element.scrollLeft = isRtl(element) ? -element.scrollWidth : element.scrollWidth
  }, [weeks])

  const select = (day: number) => { setActive(day); setSelected(iso(day)) }
  const moveTo = (day: number) => {
    const next = clamp(day, from, to)
    setActive(next)
    grid.current?.querySelector<HTMLElement>(`[data-date="${iso(next)}"]`)?.focus()
  }
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const cell = cellOf(event.target)
    if (!cell || event.altKey) return
    const day = parseDay(cell.dataset.date)
    const modified = event.ctrlKey || event.metaKey
    if (modified && event.key !== 'Home' && event.key !== 'End') return
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(day); return }
    // Right is the next week in left-to-right text and the previous one in right-to-left.
    const forward = isRtl(event.currentTarget) ? -1 : 1
    const weekFirst = gridStart + Math.floor((day - gridStart) / weekMs) * weekMs
    const targets: Record<string, number | undefined> = {
      ArrowUp: day - dayMs,
      ArrowDown: day + dayMs,
      ArrowLeft: day - forward * weekMs,
      ArrowRight: day + forward * weekMs,
      Home: modified ? from : weekFirst,
      End: modified ? to : weekFirst + 6 * dayMs,
      PageUp: day - 4 * weekMs,
      PageDown: day + 4 * weekMs,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    moveTo(target)
  }

  const defaultSummary = messages.dayGridSummary(format(total), activeDays, days)
  const tipValue = tip ? values.get(tip.date) ?? 0 : 0

  return <div ref={merged} className={cx('sl-day-grid', className)} data-tone={tone} {...rest}>
    <div ref={grid} role="grid" className="sl-day-grid-grid" aria-label={label} aria-describedby={summaryId}
      style={{ '--sl-day-grid-weeks': Math.max(weeks, 1) } as CSSProperties}
      onKeyDown={keys}
      onClick={event => { const cell = cellOf(event.target); if (cell) select(parseDay(cell.dataset.date)) }}
      onFocus={event => { const cell = cellOf(event.target); if (cell) { setActive(parseDay(cell.dataset.date)); showTip(cell) } }}
      onBlur={() => setTip(null)}
      onMouseOver={event => { const cell = cellOf(event.target); if (cell && parseDay(cell.dataset.date) !== tip?.date) showTip(cell) }}
      onMouseLeave={() => showTip(cellOf(document.activeElement))}
      onScroll={() => setTip(null)}>
      <div className="sl-day-grid-months" aria-hidden="true">
        {marks.map(mark => <span key={mark.column} className="sl-day-grid-month" style={{ gridColumnStart: mark.column + 2 }}>{formats.month.format(mark.month)}</span>)}
      </div>
      {weekdays.map((weekday, row) => {
        const name = formats.weekday.format(Date.UTC(2023, 0, 1 + weekday))
        return <div key={weekday} role="row" className="sl-day-grid-row">
          {/* Every row is named; only Monday, Wednesday and Friday show theirs, which keeps the column calm. */}
          <span role="rowheader" className="sl-day-grid-weekday">{weekday % 2 === 1 && weekday < 6 ? name : <VisuallyHidden>{name}</VisuallyHidden>}</span>
          {Array.from({ length: weeks }, (_, column) => {
            const day = gridStart + column * weekMs + row * dayMs
            if (!inRange(day)) return <span key={column} role="gridcell" className="sl-day-grid-cell" data-empty="" />
            const value = values.get(day) ?? 0
            const quiet = !(value > 0) || !(scale > 0)
            const level = quiet ? 0 : Math.sqrt(Math.min(1, value / scale))
            return <span key={column} role="gridcell" className="sl-day-grid-cell" data-date={iso(day)} data-quiet={quiet ? '' : undefined}
              tabIndex={day === tabStop ? 0 : -1} aria-selected={day === selectedDay}
              aria-label={`${formats.long.format(day)}: ${format(value)}`}>
              <span className="sl-day-grid-dot" style={quiet ? undefined : { '--sl-day-grid-level': level.toFixed(3) } as CSSProperties} />
            </span>
          })}
        </div>
      })}
    </div>
    {summary === false
      ? <VisuallyHidden as="p" id={summaryId} className="sl-day-grid-summary">{defaultSummary}</VisuallyHidden>
      : <p id={summaryId} className="sl-day-grid-summary">{summary ?? defaultSummary}</p>}
    {/* Visual only: each day's name already carries its date and value. */}
    {tip && inRange(tip.date) && <div className="sl-day-grid-tip" aria-hidden="true" data-align={tip.align} style={{ left: tip.left, top: tip.top }}>
      <span className="sl-day-grid-tip-date">{formats.long.format(tip.date)}</span>{format(tipValue)}
    </div>}
  </div>
})
