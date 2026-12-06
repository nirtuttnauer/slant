import { useState, type FormEvent } from 'react'
import { Button, ErrorSummary, type ErrorSummaryItem, Field, Input, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// A post form that checks itself on Publish. Failing, the summary appears at
// the top and takes focus; each link moves focus to its field. A second
// failed Publish lands on the summary again.
function Demo() {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('My first post')
  const [errors, setErrors] = useState<ErrorSummaryItem[]>([])
  const [submits, setSubmits] = useState(0)
  const [published, setPublished] = useState(false)
  const errorFor = (field: string) => errors.find(error => error.field === field)?.message

  const publish = (event: FormEvent) => {
    event.preventDefault()
    const next: ErrorSummaryItem[] = []
    if (!title.trim()) next.push({ field: 'post-title', message: 'Enter a title' })
    if (!slugPattern.test(slug)) next.push({ field: 'post-slug', message: 'Use lowercase letters, numbers and hyphens in the slug' })
    setErrors(next)
    setSubmits(count => count + 1)
    setPublished(next.length === 0)
  }

  return <form noValidate onSubmit={publish}>
    <Stack gap={14}>
      <ErrorSummary errors={errors} submitCount={submits} headingLevel={3} />
      <Field required invalid={Boolean(errorFor('post-title'))}>
        <Field.Label>Title</Field.Label>
        <Input id="post-title" value={title} onChange={event => setTitle(event.target.value)} />
        <Field.Error>{errorFor('post-title')}</Field.Error>
      </Field>
      <Field invalid={Boolean(errorFor('post-slug'))}>
        <Field.Label>Slug</Field.Label>
        <Input id="post-slug" mono value={slug} onChange={event => setSlug(event.target.value)} />
        <Field.Description>The last part of the post’s address.</Field.Description>
        <Field.Error>{errorFor('post-slug')}</Field.Error>
      </Field>
      <Row>
        <Button type="submit" variant="primary">Publish</Button>
        <Text variant="hint" role="status">{published ? 'Published.' : ''}</Text>
      </Row>
    </Stack>
  </form>
}

// ErrorSummary: a form's errors at its top, each a link to its field.
const page: DocPage = {
  Demo,
  usage: `import { ErrorSummary, Field, Input } from '@tutn/slant'

// After a submit: the errors, each pointing at its field by id. submitCount
// moves focus back to the summary after every failed submit.
<form noValidate onSubmit={publish}>
  <ErrorSummary submitCount={submits} errors={[
    { field: 'title', message: 'Enter a title' },
    { field: 'slug', message: 'This slug is taken' },
  ]} />
  <Field invalid={!!titleError}>
    <Field.Label>Title</Field.Label>
    <Input id="title" value={title} onChange={…} />
    <Field.Error>{titleError}</Field.Error>
  </Field>
  …
</form>

// A field can be a control's name in the same form instead of an id: the link
// then goes to the control carrying it (for a Select or a Switch, the visible
// control next to its hidden input).
<ErrorSummary errors={[{ field: 'duration', message: 'Choose a duration' }]} />

// Your own heading and a line under it, at the level the page needs.
<ErrorSummary errors={errors} headingLevel={3}
  title="The post wasn’t published" description="Fix these and publish again." />

// Errors that arrive without the reader's doing (a server's, on load) leave
// focus where it is; the next failed submit still moves it to the summary.
<ErrorSummary errors={serverErrors} autoFocus={false} submitCount={submits} />`,
  components: ['ErrorSummary'],
  props: [
    { name: 'ErrorSummaryItem', type: '{ field: string; message: ReactNode }', description: 'One error: `field` is an element id, else the name of a control in the same form (then in the document); `message` is the link’s text.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root, the element that takes focus.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves from the summary, once it has focus, through its links in order' },
    { keys: 'Enter', does: 'on a link, scrolls its field to the middle of the view and moves focus into it' },
  ],
  a11y: [
    'The content sits in a `role="alert"` wrapper, so it is read when it appears. The root is a `group` named by the heading through `aria-labelledby`, with `tabIndex={-1}`, so it can take focus without being a Tab stop.',
    'It takes focus when it appears with errors (`autoFocus`, on by default) and again whenever `submitCount` changes while it has errors (whatever `autoFocus` says), so a keyboard or screen-reader user lands on the list of what to fix. The browser scrolls it into view.',
    'Each error is a real link (`href="#field"`), so it is reachable by Tab and listed with the page’s links. Following it focuses the field itself, with `preventScroll`, after scrolling its Field to the centre (smoothly unless the reader asks for reduced motion). A target that takes no focus itself, such as a TimeField’s group or a Repeater, gets its first Tab stop focused instead.',
    'Give each field its own `Field.Error` with the same words, and mark the Field `invalid`: the summary says where the problems are, the field says what is wrong while the reader is on it.',
    'The heading is the root’s `messages.errorSummaryTitle(count)` (“There are 2 problems”) unless you pass `title`; `headingLevel` fits it into the page’s outline.',
  ],
  notes: <>
    <h3>When it shows</h3>
    <p>The summary renders nothing while <code>errors</code> is empty, so it can sit at the top of the form from the start. Fill it on submit, not as the reader types: a list that rewrites itself under each keystroke would be read out again and again. Clear an error from the list on the next submit, and from its Field as soon as it is fixed, if you like.</p>
    <h3>Following a link</h3>
    <p>A click or Enter on a link keeps the browser from jumping to the hash and does the move itself. It looks the target up by id, then by <code>name</code> inside the summary’s closest <code>&lt;form&gt;</code>, then by name anywhere in the document. A name that only a hidden input carries points at that input’s parent, so focus goes to the visible control beside it. A link whose target is gone does nothing.</p>
  </>,
  related: ['field', 'alert', 'input', 'save-status'],
}

export default page
