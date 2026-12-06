import { useState } from 'react'
import { Field, NumberInput, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const currency: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }
const percent: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 0 }

function Demo() {
  const [agents, setAgents] = useState<number | null>(4)
  return <Stack gap={16}>
    <Field>
      <Field.Label>Parallel agents</Field.Label>
      <NumberInput value={agents} onValueChange={setAgents} min={1} max={16} />
      <Field.Description>Controlled: {agents === null ? 'empty' : `${agents} agents`}. Arrows step by one, Page Up and Down by ten, Home and End jump to the limits.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Monthly budget</Field.Label>
      <NumberInput defaultValue={1200} min={0} step={50} largeStep={500} formatOptions={currency} locale="en-US" name="budget" />
      <Field.Description>Uncontrolled, in steps of $50. Focus it to see the plain number.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Review sample</Field.Label>
      <NumberInput defaultValue={0.25} min={0} max={1} step={0.05} formatOptions={percent} size="sm" />
    </Field>
    <Text variant="hint">Typing is a draft until Enter or blur: it is clamped to the limits and snapped to the step, and an empty field commits null.</Text>
  </Stack>
}

// Number input: a number field with stepper buttons, keys, limits and formatting.
const page: DocPage = {
  Demo,
  usage: `import { Field, NumberInput } from '@tutn/slant'

// Controlled: the value is a number, or null when the field is empty.
const [agents, setAgents] = useState<number | null>(4)
<NumberInput value={agents} onValueChange={setAgents} min={1} max={16} aria-label="Parallel agents" />

// Uncontrolled, formatted while blurred, submitted with a form as a plain number.
<form>
  <NumberInput name="budget" defaultValue={1200} min={0} step={50}
    formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} aria-label="Budget" />
</form>

// In a Field: the label, description, error, disabled and required reach the input.
<Field invalid={agents === null} required>
  <Field.Label>Parallel agents</Field.Label>
  <NumberInput value={agents} onValueChange={setAgents} min={1} max={16} />
  <Field.Error>Choose how many agents run at once.</Field.Error>
</Field>`,
  components: ['NumberInput'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (id, placeholder, aria-*, handlers) reach the visible input; className and style go on the group. `name` and `form` go on the hidden input that carries the number.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>ArrowUp and ArrowDown add or take away <code>step</code>; Page Up and Page Down add or take away <code>largeStep</code> (ten steps unless set).</li>
      <li>Home and End jump to <code>min</code> and <code>max</code> when they are set, and move the caret when they aren't.</li>
      <li>Enter commits what was typed, and still submits a form around the field.</li>
    </ul>
    <h3>Committing</h3>
    <p>What the reader types is a draft, and <code>onValueChange</code> hears nothing until Enter or blur commits it. A commit parses the draft in the <code>locale</code> (group separators are ignored), clamps it to <code>min</code> and <code>max</code>, and snaps it to the nearest multiple of <code>step</code> counted from <code>min</code> (or 0). An empty draft commits <code>null</code>; one that isn't a number puts the last value back. Steps round away float noise, so 0.1 and 0.2 make 0.3.</p>
    <h3>Accessibility</h3>
    <p>The input has <code>role="spinbutton"</code> with <code>aria-valuenow</code>, <code>aria-valuemin</code> and <code>aria-valuemax</code>, and with <code>formatOptions</code> an <code>aria-valuetext</code> that reads the formatted number. It is a text input with a decimal keypad on phones, not <code>type="number"</code>, so the wheel never changes it by accident. The stepper buttons are out of the tab order, since the arrow keys do the same; they are named by <code>messages.increment</code> and <code>messages.decrement</code>, and disable at the limits.</p>
    <p>See <a href="/lab/slant/docs/input-group">Input group</a> for the field it is drawn in, and <a href="/lab/slant/docs/slider">Slider</a> for a number picked by dragging.</p>
  </>,
}

export default page
