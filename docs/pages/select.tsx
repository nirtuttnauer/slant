import { useState } from 'react'
import { Field, Select, Stack, type SelectOption } from '@tutn/slant'
import type { DocPage } from '../types'

const durations: SelectOption[] = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '1 hour' },
]

const reviewers: SelectOption[] = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Design systems' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compilers' },
  { value: 'alan', label: 'Alan Turing', description: 'Cryptography', disabled: true, reason: 'Away this week' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Orbits and checks' },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Flight software' },
]

// A controlled select and an uncontrolled one, each in a Field.
function Demo() {
  const [duration, setDuration] = useState<string | null>('30')
  const minutes = durations.find(option => option.value === duration)?.label
  return <Stack gap={16} style={{ maxWidth: 360 }}>
    <Field>
      <Field.Label>Duration</Field.Label>
      <Select options={durations} value={duration} onValueChange={setDuration} />
      <Field.Description>Controlled: the review runs {minutes}.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Reviewer</Field.Label>
      <Select options={reviewers} placeholder="Pick a reviewer" name="reviewer" size="sm" />
      <Field.Description>Uncontrolled, with descriptions and one option you can't choose, which says why. Type a name's first letters to jump to it.</Field.Description>
    </Field>
  </Stack>
}

// Select: a button that opens a list of options and shows the chosen one.
const page: DocPage = {
  Demo,
  usage: `import { Field, Select } from '@tutn/slant'

const durations = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
]

// Uncontrolled, in a Field: the label names it, and a hidden input submits
// the chosen value under \`name\`.
<Field>
  <Field.Label>Duration</Field.Label>
  <Select options={durations} defaultValue="30" name="duration" />
</Field>

// Controlled: null means nothing is chosen, and the placeholder shows.
const [reviewer, setReviewer] = useState<string | null>(null)
<Select options={people} value={reviewer} onValueChange={setReviewer}
  label="Reviewer" placeholder="Pick a reviewer" />

// Rich options: textValue is what typeahead matches and the closed select shows.
<Select label="Owner" options={[
  { value: 'ada', label: <><strong>Ada</strong> Lovelace</>, textValue: 'Ada Lovelace', description: 'Design systems' },
  { value: 'alan', label: 'Alan Turing', description: 'Away this week', disabled: true },
]} />

// A disabled option can say why: the reason shows under it and describes it.
<Select label="Runner" options={[
  { value: 'cpu', label: 'CPU runner' },
  { value: 'gpu', label: 'GPU runner', disabled: true, reason: 'No GPU minutes left this month' },
]} />

// The Field's invalid, required, disabled and readOnly reach the select.
<Field invalid={!reviewer} required>
  <Field.Label>Reviewer</Field.Label>
  <Select options={people} value={reviewer} onValueChange={setReviewer} />
  <Field.Error>Choose who reviews the change.</Field.Error>
</Field>`,
  components: ['Select'],
  props: [
    { name: '…rest', type: 'ButtonHTMLAttributes<HTMLButtonElement>', description: 'The ref, className, style and every other attribute (id, autoFocus, aria-*, data-*, handlers) reach the <button role="combobox">. Your onClick and onKeyDown run first and can call preventDefault to stop the select’s own handling. `name` and `form` go on the hidden input that carries the value.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>On the closed select, ArrowDown, Enter, Space and Alt+ArrowDown open the list on the chosen option, else the first enabled one; ArrowUp opens it on the chosen option, else the last. Home and End open it on the first and last options, and typing a letter opens it on the next option that starts with it.</li>
      <li>In the open list, ArrowDown and ArrowUp move one option, skipping disabled ones and stopping at the ends; Home and End jump to them, and Page Up and Page Down move ten. Typing jumps too: letters typed within half a second build one search, and a repeated letter cycles through the options that start with it.</li>
      <li>Enter, Space and Alt+ArrowUp choose the active option and close the list. A Space typed in the middle of a search is part of the search, so a name with a space in it can be typed whole.</li>
      <li>Escape closes the list without choosing, and goes no further: a <a href="/lab/slant/docs/dialog">Dialog</a> around the select stays open. Tab closes it without choosing and moves on as usual.</li>
    </ul>
    <h3>Accessibility</h3>
    <p>It is the WAI-ARIA select-only combobox: a button with <code>role="combobox"</code>, <code>aria-haspopup="listbox"</code> and <code>aria-expanded</code>. Focus never leaves the button; while the list is open, <code>aria-controls</code> names the list and <code>aria-activedescendant</code> the active option, so a screen reader follows the keys without focus moving. The options carry <code>aria-selected</code> and <code>aria-disabled</code>.</p>
    <p>A disabled option with a <code>reason</code> shows it as a line under its label, after any description, and the reason stays readable while the rest of the option dims. It is the option’s accessible description (<code>aria-describedby</code>) and is kept out of its name, so a screen reader reads it once. The arrows and typeahead skip the option and a click on it does nothing either way; the reason is what tells the reader why. Keep it short: what is missing, or what would make the option available.</p>
    <p>A <a href="/lab/slant/docs/field">Field</a>’s label names the button (through <code>for</code>), else <code>label</code> or <code>aria-labelledby</code>; the button’s text is its value, never its name. The list is named the same way. The field’s description and error describe it, and <code>required</code>, <code>readOnly</code> and <code>invalid</code> become <code>aria-required</code>, <code>aria-readonly</code> and <code>aria-invalid</code>.</p>
    <h3>Forms</h3>
    <p>Given a <code>name</code>, the select renders a hidden input carrying the chosen value, or an empty string while none is, so it submits with a plain form; <code>form</code> ties it to a form elsewhere on the page. A disabled select is not submitted. The button itself is <code>type="button"</code>, so Enter on it never submits the form.</p>
    <h3>Behaviour</h3>
    <p>A press on the button opens and closes the list. Hovering lights an option, and a click chooses it and closes the list, leaving focus on the button. A click on the Field’s label only focuses the select, as it does a native one. A press outside the list, or focus moving anywhere else, closes it without choosing.</p>
    <p>The list renders in a portal, at least as wide as the button, so no <code>overflow</code> or stacking context clips it; it hangs from the side <code>placement</code> names, flips above when there is no room below, and inside a Dialog or a Popover it renders inside that layer. A read-only select is focusable and shows its value but never opens; a disabled one is a disabled button. Without <code>value</code> or <code>open</code>, it keeps its own state, starting from <code>defaultValue</code> and <code>defaultOpen</code>.</p>
    <p>To filter a long list by typing, use a <a href="/lab/slant/docs/combobox">Combobox</a>. For two to five choices worth seeing at once, a <a href="/lab/slant/docs/radio-group">Radio group</a> or <a href="/lab/slant/docs/segmented">Segmented</a> control; for actions rather than a value, a <a href="/lab/slant/docs/menu">Menu</a>.</p>
  </>,
}

export default page
