import { useId, useState } from 'react'
import { Button, Input, Label, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const branches = ['task-24-handoff', 'fix-sync-retry', 'docs-tokens-page']

// Three labels on their own, each naming its input through htmlFor: one
// required, one with a hint and an action, one disabled. Suggest is the action:
// a button of its own beside the label.
function Demo() {
  const id = useId()
  const [branch, setBranch] = useState('')
  const suggest = () => setBranch(current => branches[(branches.indexOf(current) + 1) % branches.length])
  return <Stack gap={16} style={{ maxWidth: 420 }}>
    <Stack gap={6}>
      <Label htmlFor={`${id}-project`} required>Project name</Label>
      <Input id={`${id}-project`} required defaultValue="Aftur web" />
    </Stack>
    <Stack gap={6}>
      <Label htmlFor={`${id}-branch`} hint="Optional" action={<Button size="sm" variant="ghost" onClick={suggest}>Suggest</Button>}>Branch</Label>
      <Input id={`${id}-branch`} mono value={branch} onChange={event => setBranch(event.target.value)} placeholder="task-24-handoff" />
    </Stack>
    <Stack gap={6}>
      <Label htmlFor={`${id}-billing`} disabled hint="Set by your admin">Billing email</Label>
      <Input id={`${id}-billing`} disabled defaultValue="billing@aftur.dev" />
    </Stack>
    <Text variant="hint">Click a label to focus its input. Suggest sits beside the label, not in it, so it is a button of its own.</Text>
  </Stack>
}

// Label: a control's name in the kit's type, with a required mark, a hint and an action.
const page: DocPage = {
  Demo,
  usage: `import { Field, Input, Label } from '@tutn/slant'

// On its own, a Label names a control through htmlFor and the control's id.
<Label htmlFor="project" required>Project name</Label>
<Input id="project" required />

// A hint is read as part of the name: "Branch Optional".
<Label htmlFor="branch" hint="Optional">Branch</Label>
<Input id="branch" />

// An action sits at the inline end of the label's line, outside the <label>.
<Label htmlFor="password" action={<a href="/reset">Forgot password?</a>}>Password</Label>
<Input id="password" type="password" />

// disabled only dims the label: disable the control too.
<Label htmlFor="billing" disabled>Billing email</Label>
<Input id="billing" disabled />

// Inside a Field, use Field.Label: it takes hint and action, and wires itself.
<Field>
  <Field.Label hint="Optional">Display name</Field.Label>
  <Input />
</Field>`,
  components: ['Label'],
  props: [
    { name: '…rest', type: 'LabelHTMLAttributes<HTMLLabelElement>', description: 'htmlFor, id, className, style, other attributes and the ref go on the <label>, also when an action puts it in a row with the action.' },
  ],
  a11y: [
    'Label renders a native `<label>`. On its own it names a control only through `htmlFor`, which must match the control\'s `id`. A click on it then focuses the control, or presses a button control such as a switch.',
    'The required mark is visual only (`aria-hidden`). Put `required` on the control as well, so the requirement is announced and the form checks it.',
    'A `hint` sits inside the `<label>`, so it is part of the control\'s name: "Branch Optional". Keep it to a word or two, and point the control\'s `aria-describedby` at longer help.',
    'An `action` renders beside the `<label>`, not inside it, so a link or button there keeps its own name and its own Tab stop, and pressing it doesn\'t move focus to the control.',
    '`disabled` only dims the label. It disables nothing: set `disabled` on the control.',
  ],
  related: ['field', 'input', 'text', 'visually-hidden'],
}

export default page
