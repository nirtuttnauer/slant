import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  Button, DateTimePicker, ErrorSummary, Field, Input, MarkdownEditor, Prose, RadioGroup, Repeater, SaveStatus, Switch, Text, proseComponents,
  type ErrorSummaryItem, type SaveState,
} from '@tutn/slant'

// Every part speaks US English, so the clock in the picker and the sentence
// that reads the schedule back agree with each other.
const locale = 'en-US'
const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })

// The body's preview: react-markdown, drawn in Prose's styles.
const preview = (text: string) => <Prose size="sm"><ReactMarkdown components={proseComponents}>{text}</ReactMarkdown></Prose>

type Link = { id: string; label: string; url: string }
type Mode = 'now' | 'schedule'
// `slug` is null while it follows the title, and the reader's own text once
// they have typed in it (even if they then clear it).
type Values = { title: string; slug: string | null; body: string; links: Link[]; mode: Mode; at: Date | null }
type Ids = { title: string; slug: string; body: string; at: string; link: (link: Link) => string }

const blank: Values = { title: '', slug: null, body: '', links: [], mode: 'now', at: null }
const modes = [{ value: 'now', label: 'Now' }, { value: 'schedule', label: 'Schedule' }]

// "Hello, Wörld!" reads as hello-world.
const slugify = (text: string) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const urlPattern = /^https?:\/\/[^\s/?#]+\.[^\s/?#]+(?:[/?#]\S*)?$/i
const linkName = (link: Link, index: number) => link.label.trim() || `Link ${index + 1}`
// The start of a moment's minute, as DateTimePicker compares its `min`.
const minuteOf = (date: Date) => new Date(date).setSeconds(0, 0)

// What fails, keyed by the id of the control to fix, in the order the form
// shows them: the error summary's links, and each field's error.
function problems(values: Values, slug: string, ids: Ids, now: Date) {
  const found: Record<string, string> = {}
  if (!values.title.trim()) found[ids.title] = 'Enter a title.'
  if (!slug) found[ids.slug] = 'Enter a slug, like my-first-post.'
  else if (!slugPattern.test(slug)) found[ids.slug] = 'Use lowercase letters, numbers and single hyphens in the slug, like my-first-post.'
  if (!values.body.trim()) found[ids.body] = 'Write the body of the post.'
  values.links.forEach((link, index) => {
    if (!urlPattern.test(link.url.trim())) found[ids.link(link)] = `Enter a URL for ${linkName(link, index)} that starts with https://.`
  })
  if (values.mode === 'schedule') {
    if (!values.at) found[ids.at] = 'Choose a date and a time to publish on.'
    else if (values.at.getTime() <= now.getTime()) found[ids.at] = 'Choose a time in the future.'
  }
  return found
}

// "Tuesday, November 3 at 9:00 AM", with the year when it isn't this one.
function when(date: Date) {
  const day = new Intl.DateTimeFormat(locale, {
    weekday: 'long', month: 'long', day: 'numeric', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
  return `${day.format(date)} at ${clock.format(date)}`
}

// An "Edit post" form in the CMS style: a title, a slug that follows it until
// you edit it, the body, up to four links in a Repeater, and when to publish
// (now, or a DateTimePicker from now on). Every edit autosaves: unsaved, then
// saving 800 ms after the last one, then saved; Work offline holds the saves
// until you're back or press Retry. Publish checks the form: an ErrorSummary
// at the top takes focus and links to each problem, and each failing Field
// shows its error. The action bar sticks to the bottom of the form's scroll area.
export default function EntryEditor() {
  const base = `entry-${useId().replace(/:/g, '')}`
  const ids: Ids = {
    title: `${base}-title`, slug: `${base}-slug`, body: `${base}-body`, at: `${base}-at`,
    link: link => `${base}-link-${link.id}`,
  }
  const offlineId = `${base}-offline`
  const [values, setValues] = useState(blank)
  // After a failed Publish the fields' errors follow each edit; the summary
  // keeps the list from that Publish until the next one.
  const [checked, setChecked] = useState(false)
  const [summary, setSummary] = useState<ErrorSummaryItem[]>([])
  const [submits, setSubmits] = useState(0)
  const [note, setNote] = useState('')
  // The schedule's earliest moment, renewed when Schedule is chosen and on each Publish.
  const [earliest, setEarliest] = useState(() => new Date())
  // The draft was last saved a few minutes before the editor opened.
  const [save, setSave] = useState<{ state: SaveState; savedAt: number }>(() => ({ state: 'saved', savedAt: Date.now() - 4 * 60_000 }))
  const [offline, setOffline] = useState(false)
  const offlineNow = useRef(false)
  const nextLink = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  const slug = values.slug ?? slugify(values.title)
  const errors = checked ? problems(values, slug, ids, new Date()) : {}

  // One timer for the autosave: a newer wait replaces the one before.
  const after = (ms: number, run: () => void) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(run, ms)
  }
  const hold = () => setSave(current => ({ ...current, state: 'offline' }))
  // A save takes 600 ms, and fails while offline.
  const attempt = () => {
    setSave(current => ({ ...current, state: 'saving' }))
    after(600, () => offlineNow.current ? hold() : setSave({ state: 'saved', savedAt: Date.now() }))
  }
  const edited = () => {
    setNote('')
    if (offlineNow.current) {
      clearTimeout(timer.current)
      hold()
      return
    }
    setSave(current => ({ ...current, state: 'unsaved' }))
    after(800, () => offlineNow.current ? hold() : attempt())
  }
  const update = (patch: Partial<Values>) => {
    setValues(current => ({ ...current, ...patch }))
    edited()
  }
  // Back online, the held save goes through.
  const workOffline = (next: boolean) => {
    offlineNow.current = next
    setOffline(next)
    if (!next && save.state === 'offline') attempt()
  }
  const saveDraft = () => {
    setNote('')
    attempt()
  }

  const publish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const now = new Date()
    const found = Object.entries(problems(values, slug, ids, now)).map(([field, message]) => ({ field, message }))
    setEarliest(now)
    setSummary(found)
    setSubmits(count => count + 1)
    if (found.length) {
      // The summary takes focus: it appears, or the submit count moves on.
      setChecked(true)
      setNote('')
      return
    }
    setChecked(false)
    if (offlineNow.current) {
      setNote('You’re offline. Publish again once you’re back online.')
      return
    }
    clearTimeout(timer.current)
    setSave({ state: 'saved', savedAt: now.getTime() })
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    setNote(values.mode === 'schedule' && values.at ? `Scheduled for ${when(values.at)} (${zone}).` : 'Published.')
  }

  // A time before the picker's `min` already shows the picker's own error
  // line, so the field's would only repeat it.
  const early = values.mode === 'schedule' && values.at !== null && values.at.getTime() < minuteOf(earliest)

  return <form className="rc-entry" noValidate onSubmit={publish} aria-label="Edit post">
    <div className="rc-entry-fields">
      <ErrorSummary errors={summary} submitCount={submits} />
      <Field required invalid={Boolean(errors[ids.title])}>
        <Field.Label>Title</Field.Label>
        <Input id={ids.title} value={values.title} onChange={event => update({ title: event.target.value })} />
        <Field.Error>{errors[ids.title]}</Field.Error>
      </Field>
      <Field required invalid={Boolean(errors[ids.slug])}>
        <Field.Label>Slug</Field.Label>
        <Input id={ids.slug} mono spellCheck={false} autoCapitalize="none" value={slug}
          onChange={event => update({ slug: event.target.value })} />
        <Field.Description>Follows the title until you edit it.</Field.Description>
        <Field.Error>{errors[ids.slug]}</Field.Error>
      </Field>
      <Field required invalid={Boolean(errors[ids.body])}>
        <Field.Label>Body</Field.Label>
        <MarkdownEditor id={ids.body} autosize rows={4} maxRows={12} value={values.body} onValueChange={body => update({ body })} renderPreview={preview} />
        <Field.Error>{errors[ids.body]}</Field.Error>
      </Field>
      <Field>
        <Field.Label>Links</Field.Label>
        <Repeater value={values.links} onValueChange={links => update({ links })} getKey={link => link.id} max={4}
          newItem={() => ({ id: String(nextLink.current++), label: '', url: '' })} itemLabel={linkName}
          addLabel="Add link" empty="No links yet.">
          {(link, row) => <div className="rc-entry-link">
            <Input className="rc-entry-link-label" aria-label={`Label ${row.index + 1}`} placeholder="Label" value={link.label}
              onChange={event => row.update({ ...link, label: event.target.value })} />
            {/* Its own Field, so the URL alone turns invalid and carries its error. */}
            <Field className="rc-entry-link-url" invalid={Boolean(errors[ids.link(link)])}>
              <Input id={ids.link(link)} type="url" aria-label={`URL ${row.index + 1}`} placeholder="https://" spellCheck={false}
                value={link.url} onChange={event => row.update({ ...link, url: event.target.value })} />
              <Field.Error>{errors[ids.link(link)]}</Field.Error>
            </Field>
          </div>}
        </Repeater>
        <Field.Description>Up to four, in the order they show under the post.</Field.Description>
      </Field>
      <Field>
        <Field.Label>Publish</Field.Label>
        <RadioGroup orientation="horizontal" options={modes} value={values.mode}
          onValueChange={mode => {
            if (mode === 'schedule') setEarliest(new Date())
            update({ mode: mode as Mode })
          }} />
      </Field>
      {values.mode === 'schedule' && <Field required invalid={Boolean(errors[ids.at])}>
        <Field.Label>Publish on</Field.Label>
        <DateTimePicker id={ids.at} locale={locale} minuteStep={15} min={earliest} value={values.at} onValueChange={at => update({ at })} />
        {!early && <Field.Error>{errors[ids.at]}</Field.Error>}
      </Field>}
    </div>
    <div className="rc-entry-bar">
      <div className="rc-entry-bar-row">
        <div className="rc-entry-bar-state">
          <SaveStatus state={save.state} savedAt={save.savedAt} onRetry={attempt} />
          <span className="rc-entry-offline">
            <Switch id={offlineId} size="sm" checked={offline} onCheckedChange={workOffline} />
            <Text as="label" variant="hint" htmlFor={offlineId}>Work offline</Text>
          </span>
        </div>
        <div className="rc-entry-bar-actions">
          <Button onClick={saveDraft}>Save draft</Button>
          <Button type="submit" variant="primary">Publish</Button>
        </div>
      </div>
      <Text variant="hint" role="status" className="rc-entry-note">{note}</Text>
    </div>
  </form>
}
