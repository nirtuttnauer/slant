import { useState } from 'react'
import { Field, Rating, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const words = ['Not rated', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

function Demo() {
  const [score, setScore] = useState(4)
  return <Stack gap={14}>
    <Field>
      <Field.Label>How was the handoff?</Field.Label>
      <Row gap={10}>
        <Rating value={score} onValueChange={setScore} />
        <Text muted>{words[score]}</Text>
      </Row>
      <Field.Description>Click the current mark again to clear it.</Field.Description>
    </Field>
    <Row gap={10}>
      <Rating defaultValue={2} size="sm" label="Priority" />
      <Rating value={3.6} readOnly size="lg" />
      <Text variant="hint">Small and uncontrolled; large and read-only, a picture of the score.</Text>
    </Row>
  </Stack>
}

// Rating: a row of slanted pixels to score with.
const page: DocPage = {
  Demo,
  usage: `import { Field, Rating } from '@tutn/slant'

// Controlled: pass value and onValueChange. 0 means not rated.
const [score, setScore] = useState(0)
<Rating value={score} onValueChange={setScore} label="Handoff quality" />

// Uncontrolled: it keeps its own value from defaultValue; max sets the number of marks.
<Rating defaultValue={3} max={10} size="sm" label="Priority" />

// Read-only: a picture of the score, read as "Rated 4 of 5".
<Rating value={4} readOnly />

// In a form, inside a Field: the label names the radiogroup, and a name submits the number.
<Field required invalid={score === 0}>
  <Field.Label>How was the handoff?</Field.Label>
  <Rating value={score} onValueChange={setScore} name="score" />
  <Field.Error>Pick a score.</Field.Error>
</Field>`,
  components: ['Rating'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the root: the radiogroup, or the role="img" element when read-only.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>The rating is a radiogroup with one tab stop: the chosen mark, or the first while nothing is chosen. The arrow keys move and set the rating as they go, as a radio group's do (Left and Right swap under right-to-left text), and Home and End jump to the lowest and highest. Space or a click on the current mark clears the rating to 0. Each mark is named from <code>messages.ratingValue</code>, "3 of 5"; a pointer hovering the marks previews the rating it would set.</p>
    <h3>Read-only and forms</h3>
    <p>Read-only, the rating is one element with <code>role="img"</code> named from <code>messages.rated</code> ("Rated 4 of 5"), and no buttons; a fractional value fills the whole marks below it. With a <code>name</code>, a hidden input carries the number (also when read-only; not when disabled). Inside a <a href="/lab/slant/docs/field">Field</a>, the field's label names the radiogroup through aria-labelledby, its description and error describe it, and <code>required</code> and <code>invalid</code> set aria-required and aria-invalid.</p>
  </>,
}

export default page
