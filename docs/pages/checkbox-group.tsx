import { useState, type FormEvent } from 'react'
import { Button, Checkbox, CheckboxGroup, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const labels = [
  { value: 'design', label: 'Design' },
  { value: 'web', label: 'Web' },
  { value: 'ios', label: 'iOS' },
  { value: 'infra', label: 'Infra' },
]

const nameOf = (value: string) => labels.find(label => label.value === value)?.label ?? value

// A parent box over a controlled group: indeterminate while some labels are
// checked, and a click on it checks them all. Then composed cards in a form;
// Save lists what the form data holds under the group's name.
function Demo() {
  const [chosen, setChosen] = useState<string[]>(['design', 'ios'])
  const [saved, setSaved] = useState<string[] | null>(null)
  const all = chosen.length === labels.length ? true : chosen.length > 0 ? 'indeterminate' : false
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaved(new FormData(event.currentTarget).getAll('backups').map(String))
  }
  return <Stack gap={22}>
    <Stack gap={8}>
      <Checkbox checked={all} onCheckedChange={next => setChosen(next ? labels.map(label => label.value) : [])}>All labels</Checkbox>
      <CheckboxGroup label="Labels" options={labels} value={chosen} onValueChange={setChosen} orientation="horizontal" style={{ paddingInlineStart: 24 }} />
      <Text variant="hint">Filtering by {chosen.length ? chosen.map(nameOf).join(', ') : 'no labels'}. The list keeps the boxes' order, whatever order you click them in.</Text>
    </Stack>
    <Stack as="form" gap={12} onSubmit={save}>
      <CheckboxGroup label="Backups" name="backups" variant="card" orientation="horizontal" defaultValue={['daily']}>
        <Checkbox value="daily" description="Kept for 30 days">Daily snapshots</Checkbox>
        <Checkbox value="offsite" description="A second region, weekly">Off-site copy</Checkbox>
        <Checkbox value="archive" description="On the Team plan" disabled>Cold archive</Checkbox>
      </CheckboxGroup>
      <Row justify="between" wrap>
        <Text variant="hint" role="status">{saved && `Saved: ${saved.length ? saved.join(', ') : 'no backups'}.`}</Text>
        <Button type="submit" size="sm">Save backups</Button>
      </Row>
    </Stack>
  </Stack>
}

// Checkbox group: a named set of checkboxes whose value is the list of checked values.
const page: DocPage = {
  Demo,
  usage: `import { Checkbox, CheckboxGroup, Field } from '@tutn/slant'

const channelOptions = [
  { value: 'email', label: 'Email', description: 'A digest every morning' },
  { value: 'push', label: 'Push' },
  { value: 'sms', label: 'SMS', description: 'On the Team plan', disabled: true },
]

// Controlled: the value is the list of checked values, in the boxes' order.
const [channels, setChannels] = useState<string[]>(['email'])
<CheckboxGroup label="Notify me by" options={channelOptions} value={channels} onValueChange={setChannels} />

// Uncontrolled and composed: the boxes take their state, name, variant, size
// and disabled state from the group, and a form gets FormData.getAll('labels').
<CheckboxGroup label="Labels" name="labels" defaultValue={['web']} orientation="horizontal">
  <Checkbox value="design">Design</Checkbox>
  <Checkbox value="web">Web</Checkbox>
</CheckboxGroup>

// Cards in a row share it in equal columns.
<CheckboxGroup label="Backups" variant="card" orientation="horizontal" options={backups} defaultValue={['daily']} />

// In a Field, the field's label names the group, and its description and error describe it.
<Field invalid={channels.length === 0} required>
  <Field.Label>Notify me by</Field.Label>
  <CheckboxGroup options={channelOptions} value={channels} onValueChange={setChannels} name="channels" />
  <Field.Error>Choose a channel.</Field.Error>
</Field>`,
  components: ['CheckboxGroup'],
  props: [
    { name: 'CheckboxOption', type: '{ value, label, description?, disabled? }', description: 'One entry of `options`: the value it adds to the list and submits, its label, a hint under it, and whether it is disabled.' },
    { name: 'Checkbox (child)', type: 'CheckboxProps with value', description: 'The composed form. A Checkbox with a `value` is checked while the group\'s value holds it, takes the group\'s name, form, variant and size unless it sets its own, and is disabled while the group is. Its own onCheckedChange still fires.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the group\'s root, which has role="group".' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'moves from box to box: every enabled box is a stop of its own, and disabled ones are skipped' },
    { keys: 'Space', does: 'toggles the focused box and reports the new list' },
  ],
  a11y: [
    'The root is a `role="group"`. Outside a Field, `label` names it through `aria-label`, which isn\'t shown on screen. Inside one, the field\'s label names it through `aria-labelledby`, and the field\'s description and error describe it.',
    'Each box is a native checkbox, named by its own label and described by its own `description`. The field\'s id and descriptions go on the group, and the boxes keep their own.',
    'There are no arrow keys, unlike a radio group: as with any native checkboxes, every box is a Tab stop.',
    '`invalid` marks the group with `data-invalid` and every box with `aria-invalid`. `required` marks only the group (`data-required`, and the mark on a Field\'s label), since a required native checkbox would make every box required. Checking at least one is your validation.',
    'A disabled box can\'t be toggled, and isn\'t submitted even while its value is in the list.',
  ],
  notes: <p>A horizontal group of plain boxes is a row that wraps. A horizontal group of cards shares its row in equal columns that wrap below <code>--sl-checkbox-card-min</code> (10rem).</p>,
  related: ['checkbox', 'field', 'radio-group', 'toggle-group'],
}

export default page
