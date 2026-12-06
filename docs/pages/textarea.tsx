import { useState } from 'react'
import { Field, Stack, Text, Textarea } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const limit = 280

function Demo() {
  const [notes, setNotes] = useState('Sign-up form is ready for review.\nThe password rules still need copy.')
  const over = notes.length > limit
  return <Stack gap={18} style={{ maxWidth: 460 }}>
    <Field invalid={over}>
      <Field.Label>Hand-off notes</Field.Label>
      <Textarea autosize rows={2} maxRows={6} value={notes} onChange={event => setNotes(event.target.value)} />
      <Field.Description>{notes.length} of {limit} characters. It grows to six lines, then scrolls.</Field.Description>
      <Field.Error>Trim it to {limit} characters.</Field.Error>
    </Field>
    <Field>
      <Field.Label hint="Optional">Agent prompt</Field.Label>
      <Textarea mono rows={4} defaultValue={'You are the release agent.\nSummarise the diff in three bullets.'} />
    </Field>
    <Text variant="hint">The first is controlled and autosized; the second keeps its own text and has a resize handle.</Text>
  </Stack>
}

// Textarea: a multi-line text field that can grow with its content.
const page: DocPage = {
  Demo,
  piece: pieceById('feedback'),
  usage: `import { Field, Textarea } from '@tutn/slant'

// Controlled: value and onChange, as a native textarea.
const [notes, setNotes] = useState('')
<Textarea value={notes} onChange={event => setNotes(event.target.value)} aria-label="Notes" />

// Uncontrolled: a defaultValue, read from the form or a ref.
<Textarea name="notes" defaultValue="First draft" rows={5} ref={notesRef} aria-label="Notes" />

// Autosize: from rows lines up to maxRows, then it scrolls.
<Textarea autosize rows={2} maxRows={8} aria-label="Message" />

// In a Field: the label, description and error are wired for you.
<Field invalid={tooLong}>
  <Field.Label>Hand-off notes</Field.Label>
  <Textarea autosize maxRows={6} value={notes} onChange={event => setNotes(event.target.value)} />
  <Field.Description>Up to 280 characters.</Field.Description>
  <Field.Error>Trim it to 280 characters.</Field.Error>
</Field>`,
  components: ['Textarea'],
  props: [
    { name: '…rest', type: 'TextareaHTMLAttributes', description: 'value, defaultValue, onChange, name, placeholder, maxLength and every other textarea attribute pass through; the ref reaches the <textarea>, which is the root.' },
  ],
  notes: <>
    <p>It is a native <code>&lt;textarea&gt;</code>, so typing, selection, undo and form submission are the browser's. Without <code>autosize</code> it is <code>rows</code> lines tall (three by default) with a vertical resize handle. With it, the height follows the text, including lines that wrap, from <code>rows</code> to <code>maxRows</code>; past that it scrolls. It re-measures when the value changes, controlled or typed, and when its width changes. Autosize sets the textarea's inline <code>height</code>, so don't set one yourself.</p>
    <p>Name it with a <a href="/lab/slant/docs/field">Field</a> label, or with <code>aria-label</code> when there is no visible one. For a single line use <a href="/lab/slant/docs/input">Input</a>.</p>
  </>,
}

export default page
