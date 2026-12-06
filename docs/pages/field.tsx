import { useState } from 'react'
import { Field, Input, Stack, Switch, Textarea } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const [name, setName] = useState('ai')
  const invalid = !/^[a-z0-9-]{3,}$/.test(name)
  return <Stack gap={18} style={{ maxWidth: 420 }}>
    <Field invalid={invalid} required>
      <Field.Label>Workspace</Field.Label>
      <Input value={name} onChange={event => setName(event.target.value)} mono />
      <Field.Description>Lowercase letters, digits and dashes.</Field.Description>
      <Field.Error>Use three characters or more, with no spaces or capitals.</Field.Error>
    </Field>
    <Field>
      <Field.Label hint="Optional">Display name</Field.Label>
      <Input placeholder="Aftur web" />
    </Field>
    <Field>
      <Field.Label action={<a href="#reset">Forgot password?</a>}>Password</Field.Label>
      <Input type="password" autoComplete="current-password" />
    </Field>
    <Field>
      <Field.Label>Hand-off notes</Field.Label>
      <Textarea autosize maxRows={6} placeholder="What should the next agent know?" />
    </Field>
    <Field orientation="horizontal">
      <Field.Label>Auto-save</Field.Label>
      <Switch defaultChecked />
      <Field.Description>Saves a checkpoint after every agent step.</Field.Description>
    </Field>
  </Stack>
}

// Field: one wrapper that ties a label, a control, a description and an error together.
const page: DocPage = {
  Demo,
  piece: pieceById('sign-up'),
  usage: `import { CheckboxGroup, Field, Input, Switch } from '@tutn/slant'

// The parts need no ids: the field generates them and wires the control inside.
<Field invalid={!valid} required>
  <Field.Label>Workspace</Field.Label>
  <Input value={name} onChange={event => setName(event.target.value)} />
  <Field.Description>Lowercase letters, digits and dashes.</Field.Description>
  <Field.Error>Use three characters or more.</Field.Error>
</Field>

// Field.Label takes Label's hint and action.
<Field>
  <Field.Label hint="Optional">Display name</Field.Label>
  <Input />
</Field>

// Horizontal: the label beside a switch or a short input.
<Field orientation="horizontal">
  <Field.Label>Auto-save</Field.Label>
  <Switch defaultChecked onCheckedChange={save} />
</Field>

// The field's states reach the control. A state on the control itself wins.
<Field disabled>
  <Field.Label>Region</Field.Label>
  <Input defaultValue="eu-west" />
</Field>

// A control's own id is kept, and the label follows it.
<Field><Field.Label>Email</Field.Label><Input id="signup-email" type="email" /></Field>

// A group control is named by the label and described by the description and error.
<Field invalid={channels.length === 0} required>
  <Field.Label>Notify me by</Field.Label>
  <CheckboxGroup options={channelOptions} value={channels} onValueChange={setChannels} />
  <Field.Error>Choose a channel.</Field.Error>
</Field>`,
  components: ['Field'],
  props: [
    { name: 'Field.Label', type: 'LabelProps without htmlFor, required, disabled', description: 'The label. It points at the control with `for` (or, for a group control, names the group through aria-labelledby), shows the required mark while the field is required, and dims while the control is disabled. `hint` and `action` work as on Label.' },
    { name: 'Field.Description', type: 'HTMLAttributes<HTMLParagraphElement>', description: 'Hint text under the control, in its aria-describedby while it is mounted.' },
    { name: 'Field.Error', type: 'HTMLAttributes<HTMLParagraphElement>', description: 'The error message. It renders only while the field is invalid, and then joins the control\'s aria-describedby after the description.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on each part\'s own element: the field\'s div, the <label>, and the two paragraphs. A part given its own id keeps it, and the control points at that id instead.' },
  ],
  notes: <>
    <h3>What the control gets</h3>
    <p>Every Slant form control inside a Field (<a href="/lab/slant/docs/input">Input</a>, <a href="/lab/slant/docs/textarea">Textarea</a>, <a href="/lab/slant/docs/number-input">NumberInput</a>, <a href="/lab/slant/docs/search-field">SearchField</a>, <a href="/lab/slant/docs/switch">Switch</a>, <a href="/lab/slant/docs/checkbox">Checkbox</a>, <a href="/lab/slant/docs/file-drop">FileDrop</a> and the group controls) takes the field's id, <code>aria-describedby</code> and <code>aria-invalid</code>, and its <code>disabled</code>, <code>required</code> and <code>readOnly</code> states where the control has them. A state given to the control itself wins over the field's: <code>&lt;Input disabled=&#123;false&#125; /&gt;</code> stays enabled in a disabled field, and the label dims with the control, not with the field.</p>
  </>,
  a11y: [
    'The parts need no ids. `Field.Label` points at the control with `for`, so a click on it focuses the control or flips a switch. The control\'s `aria-describedby` lists the description, then the error while the field is invalid, then any ids of its own, and names only the parts that are mounted.',
    '`invalid` sets `aria-invalid` on the control and mounts `Field.Error`, so the error is read with the control only while it applies. Its square mark is decorative.',
    'The required mark after the label is `aria-hidden`. The control gets `required`, and that is what a screen reader announces.',
    'Group controls (CheckboxGroup, RadioGroup, Rating, ToggleGroup, ThemeSelector, CodeInput) can\'t take a `for`. The label drops it and names the group through `aria-labelledby`, the description and error describe the group, and the items inside don\'t take the field\'s id.',
  ],
  related: ['label', 'input', 'checkbox-group', 'radio-group'],
}

export default page
