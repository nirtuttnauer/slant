import { useState } from 'react'
import { Button, ButtonGroup, Field, Input, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [name, setName] = useState('')
  const invalid = name.length > 0 && name.length < 3
  return <Stack gap={18} style={{ maxWidth: 420 }}>
    <Field invalid={invalid} required>
      <Field.Label>Workspace name</Field.Label>
      <Input placeholder="At least three characters" value={name} onChange={event => setName(event.target.value)} />
      <Field.Description>Shown in the sidebar and in invites.</Field.Description>
      <Field.Error>Three characters or more.</Field.Error>
    </Field>
    <Field>
      <Field.Label>API token</Field.Label>
      <ButtonGroup attached>
        <Input mono defaultValue="sk_live_7f2a…9c1e" readOnly />
        <Button>Copy</Button>
      </ButtonGroup>
    </Field>
    <Stack gap={8}>
      <Input size="sm" aria-label="Small" placeholder="Small, 28px" />
      <Input aria-label="Medium" placeholder="Medium, 34px" />
      <Input size="lg" aria-label="Large" placeholder="Large, 40px" />
    </Stack>
  </Stack>
}

// Input: a single-line text field in three sizes, wired by a Field.
const page: DocPage = {
  Demo,
  usage: `import { Button, ButtonGroup, Field, Input } from '@tutn/slant'

// Controlled, in a Field: the label, description and error are wired for you.
<Field invalid={name.length < 3} required>
  <Field.Label>Workspace name</Field.Label>
  <Input value={name} onChange={event => setName(event.target.value)} />
  <Field.Description>Shown in the sidebar and in invites.</Field.Description>
  <Field.Error>Three characters or more.</Field.Error>
</Field>

// Uncontrolled: a defaultValue (or nothing), read from the form or a ref.
<Input name="workspace" defaultValue="aftur-web" ref={inputRef} aria-label="Workspace" />

// Sizes on the control scale; htmlSize is the native width in characters.
<Input size="sm" aria-label="Filter" />
<Input size="lg" htmlSize={12} aria-label="Code" />

// In an attached ButtonGroup, the input joins the bar.
<ButtonGroup attached>
  <Input mono defaultValue="sk_live_7f2a…9c1e" readOnly aria-label="API token" />
  <Button>Copy</Button>
</ButtonGroup>`,
  components: ['Input'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes', description: 'value, defaultValue, onChange, placeholder, type, name and every other input attribute pass through; the ref reaches the <input>.' },
  ],
  notes: <>
    <p><code>size</code> is the height on the control scale (28, 34 or 40px at regular density), as on Button; the native <code>size</code> attribute, the width in characters, is <code>htmlSize</code>. The input fills its container unless it sits in a bar that sizes it.</p>
    <p>Give it a visible label: inside a <a href="/lab/slant/docs/field">Field</a> it takes the label, the description, the error (while invalid), and the field's disabled, required and read-only states; on its own, name it with a <code>Label htmlFor</code> or <code>aria-label</code>. Inside an <a href="/lab/slant/docs/input-group">InputGroup</a> it is the bare field between the addons and takes the group's size. In an attached <a href="/lab/slant/docs/button-group">ButtonGroup</a> it shares borders with the buttons beside it and takes the group's size. For one-time codes use <a href="/lab/slant/docs/code-input">Code input</a>; for numbers, <a href="/lab/slant/docs/number-input">Number input</a>; for search, <a href="/lab/slant/docs/search-field">Search field</a>; for several lines, <a href="/lab/slant/docs/textarea">Textarea</a>.</p>
  </>,
}

export default page
