import { useState } from 'react'
import { Field, Stack, TagInput, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const labels = [
  { value: 'design', label: 'Design' },
  { value: 'research', label: 'Research' },
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'docs', label: 'Docs' },
  { value: 'accessibility', label: 'Accessibility' },
  { value: 'performance', label: 'Performance' },
]

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)

function Demo() {
  const [recipients, setRecipients] = useState(['ada@tutn.io'])
  return <Stack gap={16}>
    <Field>
      <Field.Label>Labels</Field.Label>
      <TagInput defaultValue={['design']} suggestions={labels} placeholder="Add a label" name="labels" />
      <Field.Description>Type to filter or press ↓ to browse; Enter or a comma adds.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Recipients</Field.Label>
      <TagInput value={recipients} onValueChange={setRecipients} validate={isEmail} max={5} placeholder="Add an email" />
      <Field.Description>Paste a list to add several at once. Anything that isn't an email stays in the field.</Field.Description>
    </Field>
    <Text variant="hint" role="status">{recipients.length} of 5 recipients</Text>
  </Stack>
}

// Tag input: a list of tags typed, pasted or picked from suggestions.
const page: DocPage = {
  Demo,
  usage: `import { Field, TagInput } from '@tutn/slant'

// Uncontrolled, with suggestions, submitted with a form:
// formData.getAll('labels') is the list.
<TagInput label="Labels" defaultValue={['design']} suggestions={labels} name="labels" />

// Controlled, checking what is typed: text that fails stays in the input.
const [recipients, setRecipients] = useState<string[]>([])
<TagInput label="Recipients" value={recipients} onValueChange={setRecipients}
  placeholder="Add an email" validate={text => /@/.test(text)} max={5} />

// Suggestions only, in a Field: the label names the input and the list.
<Field>
  <Field.Label>Reviewers</Field.Label>
  <TagInput suggestions={people} allowCustom={false} />
  <Field.Description>Pick up to three.</Field.Description>
</Field>`,
  components: ['TagInput'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (placeholder, autoFocus, aria-*, handlers) reach the text <input>; className and style go on the field around the tags. `name` and `form` go on the hidden inputs instead, so the text being typed is never submitted.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>Enter adds the trimmed text, and doesn't submit the form while there is text. Typing a delimiter (a comma by default) adds the text before it. With the suggestions open and one active, Enter adds that one instead.</li>
      <li>Backspace in the empty input removes the last tag.</li>
      <li>Left Arrow at the start of the input (Right Arrow under <code>dir="rtl"</code>) moves focus to the last tag's remove button. There, Left and Right move between the tags' buttons and back into the input, and Backspace or Delete removes that tag and moves on to the next one, or the input. Tab leaves the field: the remove buttons are out of the tab order.</li>
      <li>With suggestions, Down and Up Arrow open the list and move through it, wrapping at the ends. Escape closes it; with the list closed, Escape clears the text, and goes no further, so a dialog around the field stays open.</li>
    </ul>
    <h3>Accessibility</h3>
    <p>The tags are a list, each with a remove button named by <code>messages.removeTag</code> ("Remove Design"). Every tag added or removed is announced politely (<code>messages.tagAdded</code>, <code>messages.tagRemoved</code>), and so is the number of matching suggestions once the reader pauses. With <code>suggestions</code> the input is a combobox with list autocomplete: focus stays in it, and <code>aria-activedescendant</code> points at the active option. The list is named as the input is. The input is named by a <a href="/lab/slant/docs/field">Field</a>'s label, <code>aria-labelledby</code>, or <code>label</code>.</p>
    <h3>Forms</h3>
    <p>With a <code>name</code>, each tag is a hidden input of that name, so <code>formData.getAll(name)</code> is the list, and an empty field submits nothing. In a Field, <code>required</code> means at least one tag: the input is required only while there are none. A disabled field submits nothing.</p>
    <h3>Behaviour</h3>
    <ul>
      <li>A tag is skipped when its text is empty, is already there (ignoring case), fails <code>validate</code>, would pass <code>max</code>, or is no suggestion while <code>allowCustom</code> is false. Skipped text stays in the input for the reader to fix.</li>
      <li>Typed text that is a suggestion's value or text adds that suggestion, and a tag that is a suggestion's value shows its label. <code>validate</code> checks custom text only.</li>
      <li>Pasting text with delimiters or line breaks adds each piece; the pieces that can't be added stay in the input.</li>
      <li>The list filters suggestions by "contains" and leaves out the tags already added. With custom tags allowed, no suggestion is active until the reader moves into the list, so Enter adds what was typed; with <code>allowCustom={'{false}'}</code> the first match is active, so Enter takes it, and no matches shows a "No results" line.</li>
      <li>Read-only or disabled, the tags show without remove buttons and nothing can be added. Disabled, the border and the input dim while the tags keep their contrast, so they stay readable.</li>
    </ul>
    <p>For choosing one option from a list, see <a href="/lab/slant/docs/combobox">Combobox</a> or <a href="/lab/slant/docs/select">Select</a>; for a single removable tag, <a href="/lab/slant/docs/badge">Chip</a>.</p>
  </>,
}

export default page
