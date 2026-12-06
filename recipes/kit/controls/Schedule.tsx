import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Badge, Button, DatePicker, Field, Select, Text, TimeField, type SelectOption } from '@tutn/slant'

// Every part speaks US English, so the typed date, the clock and the sentence
// that reads the review back agree with each other.
const locale = 'en-US'
// How the date picker writes a date in this locale: 11/03/2026.
const numeric = new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })
const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' })

const durations: SelectOption[] = [15, 30, 45, 60].map(minutes => ({ value: String(minutes), label: `${minutes} minutes` }))
// How each repeat reads at the end of the sentence; Never adds nothing.
const every: Record<string, string> = { never: '', daily: 'every day', weekdays: 'every weekday', weekly: 'every week' }

type Values = { date: Date | null; start: string | null; duration: string; repeat: string }
type Problem = 'date' | 'start'
const blank: Values = { date: null, start: null, duration: '30', repeat: 'never' }

// What fails, by field, in the order the form shows them. `refused` is text the
// date picker turned down (not a date, or one before today): it keeps the text
// and the date it had, so that counts as failing too.
function problems(values: Values, refused: boolean, example: string) {
  const found: Partial<Record<Problem, string>> = {}
  if (refused) found.date = `Enter today or a later date, like ${example}.`
  else if (!values.date) found.date = 'Choose a date.'
  if (!values.start) found.start = 'Choose a start time.'
  return found
}

// The date with the "HH:mm" time on it, as a local time.
const at = (date: Date, time: string) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), Number(time.slice(0, 2)), Number(time.slice(3, 5)))

// A "Schedule a review" form of Fields: a date from today on, a start time, a
// duration and a repeat. Schedule checks the date and the time: each one
// missing turns invalid and shows its error, focus moves to the first, and the
// status line counts them. Once booked, the status line reads the review
// back, and Change returns to the form with everything kept.
export default function Schedule() {
  const [today] = useState(() => new Date(new Date().setHours(0, 0, 0, 0)))
  const [values, setValues] = useState(blank)
  const [checked, setChecked] = useState(false)
  // The date's text was refused, as of the last Schedule; typing clears it.
  const [refused, setRefused] = useState(false)
  const [scheduled, setScheduled] = useState(false)
  const dateInput = useRef<HTMLInputElement>(null)
  const timeField = useRef<HTMLDivElement>(null)
  const change = useRef<HTMLButtonElement>(null)
  const example = numeric.format(today)
  const errors = checked ? problems(values, refused, example) : {}
  const count = Object.keys(errors).length
  const update = (patch: Partial<Values>) => setValues(current => ({ ...current, ...patch }))

  // The time field is a group of segments: its first one takes focus.
  const focus = (problem: Problem) => problem === 'date'
    ? dateInput.current?.focus()
    : timeField.current?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The picker has read what was typed by now (on blur, or on Enter), so
    // text that still differs from its date is text it refused.
    const text = dateInput.current?.value.trim() ?? ''
    const turnedDown = text !== (values.date ? numeric.format(values.date) : '')
    const first = Object.keys(problems(values, turnedDown, example))[0] as Problem | undefined
    // Render the errors (or the booking) before moving focus, so the control
    // is already invalid and described by its error when focus lands on it.
    flushSync(() => {
      setRefused(turnedDown)
      if (first) setChecked(true)
      else setScheduled(true)
    })
    if (first) focus(first)
    else change.current?.focus()
  }
  const edit = () => {
    flushSync(() => setScheduled(false))
    dateInput.current?.focus()
  }

  const repeats: SelectOption[] = [
    { value: 'never', label: 'Never' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekdays', label: 'Weekdays', description: 'Monday to Friday' },
    { value: 'weekly', label: 'Weekly', description: values.date ? `Every ${weekday.format(values.date)}` : 'The same day each week' },
  ]
  const when = scheduled && values.date && values.start ? at(values.date, values.start) : null
  const minutes = Number(values.duration)
  const day = when && new Intl.DateTimeFormat(locale, {
    weekday: 'long', month: 'long', day: 'numeric', year: when.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  }).format(when)
  const status = when ? `Review scheduled for ${day} at ${clock.format(when)} for ${minutes} minutes${every[values.repeat] ? `, ${every[values.repeat]}` : ''}.`
    : count ? `${count} ${count === 1 ? 'field needs' : 'fields need'} attention.` : ''

  return <form className="rc-schedule" noValidate onSubmit={submit} aria-label="Schedule a review">
    {when
      ? <div className="rc-schedule-done">
        <div className="rc-schedule-done-head">
          <Text variant="title">{day}</Text>
          <Badge tone="success" pixel>Scheduled</Badge>
        </div>
        <Text variant="mono" muted as="p">{clock.formatRange(when, new Date(when.getTime() + minutes * 60_000))}</Text>
        <Text variant="hint">{minutes} minutes · {every[values.repeat] || 'does not repeat'}</Text>
      </div>
      : <>
        <div className="rc-schedule-row">
          <Field required invalid={Boolean(errors.date)}>
            <Field.Label>Date</Field.Label>
            <DatePicker ref={dateInput} name="date" locale={locale} min={today} value={values.date}
              onValueChange={date => { update({ date }); setRefused(false) }} onInput={() => setRefused(false)} />
            <Field.Description>Today or later.</Field.Description>
            <Field.Error>{errors.date}</Field.Error>
          </Field>
          <Field required invalid={Boolean(errors.start)}>
            <Field.Label>Start</Field.Label>
            <TimeField ref={timeField} name="start" locale={locale} minuteStep={15} value={values.start}
              onValueChange={start => update({ start })} />
            <Field.Error>{errors.start}</Field.Error>
          </Field>
        </div>
        <div className="rc-schedule-row">
          <Field>
            <Field.Label>Duration</Field.Label>
            <Select name="duration" options={durations} value={values.duration} onValueChange={duration => update({ duration })} />
          </Field>
          <Field>
            <Field.Label>Repeat</Field.Label>
            <Select name="repeat" options={repeats} value={values.repeat} onValueChange={repeat => update({ repeat })} />
          </Field>
        </div>
      </>}
    <div className="rc-schedule-foot">
      {/* Keyed apart: reusing one <button> would turn Change into a submit
          button mid-click, and the click would schedule the form again. */}
      {when
        ? <Button key="change" ref={change} className="rc-schedule-change" onClick={edit}>Change</Button>
        : <Button key="submit" type="submit" variant="primary" fullWidth>Schedule</Button>}
      <Text variant="hint" role="status">{status}</Text>
    </div>
  </form>
}
