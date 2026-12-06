import { useState } from 'react'
import { Button, EyeIcon, EyeOffIcon, Field, Input, InputGroup, MailIcon, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [shown, setShown] = useState(false)
  return <Stack gap={16}>
    <Field>
      <Field.Label>Workspace address</Field.Label>
      <InputGroup leading="https://" trailing=".tutn.io">
        <Input placeholder="aftur" defaultValue="aftur" />
      </InputGroup>
      <Field.Description>Lowercase letters and dashes.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Email</Field.Label>
      <InputGroup leading={<MailIcon size={15} />}>
        <Input type="email" placeholder="nir@tutn.io" />
      </InputGroup>
    </Field>
    <Field>
      <Field.Label>Password</Field.Label>
      <InputGroup trailing={<Button variant="ghost" size="sm" icon aria-label="Show password" aria-pressed={shown}
        onClick={() => setShown(!shown)}>{shown ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}</Button>}>
        <Input type={shown ? 'text' : 'password'} defaultValue="slanted-pixel" autoComplete="new-password" />
      </InputGroup>
    </Field>
    <Field invalid>
      <Field.Label>Monthly budget</Field.Label>
      <InputGroup size="sm" leading="$" trailing="USD">
        <Input inputMode="decimal" defaultValue="12,000" />
      </InputGroup>
      <Field.Error>Budgets top out at $10,000.</Field.Error>
    </Field>
  </Stack>
}

// Input group: an input with leading and trailing addons, drawn as one field.
const page: DocPage = {
  Demo,
  usage: `import { Button, EyeIcon, Field, Input, InputGroup, MailIcon } from '@tutn/slant'

// Text and icon addons: the group draws one field around them and the input.
<InputGroup leading="https://" trailing=".tutn.io">
  <Input aria-label="Workspace address" placeholder="aftur" />
</InputGroup>
<InputGroup leading={<MailIcon size={15} />}>
  <Input type="email" aria-label="Email" />
</InputGroup>

// A button in an addon: one size down from the group (sm in md), ghost.
<InputGroup trailing={<Button variant="ghost" size="sm" icon aria-label="Show password"
  aria-pressed={shown} onClick={() => setShown(!shown)}><EyeIcon size={15} /></Button>}>
  <Input type={shown ? 'text' : 'password'} aria-label="Password" />
</InputGroup>

// In a Field the input inside takes the label, description and error, and
// the group turns red with it. The Input takes the group's size.
<Field invalid={tooHigh}>
  <Field.Label>Monthly budget</Field.Label>
  <InputGroup size="sm" leading="$" trailing="USD">
    <Input value={budget} onChange={event => setBudget(event.target.value)} />
  </InputGroup>
  <Field.Error>Budgets top out at $10,000.</Field.Error>
</Field>`,
  components: ['InputGroup'],
  props: [
    { name: 'children', type: 'ReactNode', description: 'The control: an Input, usually. Inside the group it drops its own border and takes the group\'s size; NumberInput and SearchField are built this way.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the group\'s div.' },
  ],
  notes: <>
    <p>The group draws the field: the border, the background, the accent border while anything inside has focus (and the focus ring while the input does), the danger border when the input is <code>aria-invalid</code>, and the dimmed look when it is disabled. Addons are muted text or icons at the field's padding; an addon holding a control, such as a small <a href="/lab/slant/docs/button">Button</a>, hugs the edge instead.</p>
    <p>A pointer-down on the group's padding or on a text addon puts focus in the input, so the whole field is one click target. Buttons and links in an addon keep their own clicks, and stay in the tab order after the input.</p>
    <p>The group itself has no role or name: label the input, with a <a href="/lab/slant/docs/field">Field</a> or <code>aria-label</code>. An addon's text isn't part of the input's name, so put a unit that matters ("USD", "kg") in the label or the description too.</p>
  </>,
}

export default page
