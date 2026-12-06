import { useState } from 'react'
import { Button, PlanPicker, Stack } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const plans = [
  { id: 'solo', name: 'Solo', price: 'Free', note: 'One workspace, local checkpoints' },
  { id: 'studio', name: 'Studio', price: '$12', period: '/mo', note: 'Unlimited workspaces, shared memory' },
  { id: 'team', name: 'Team', price: '$29', period: '/mo', note: 'Shared libraries and review' },
]

function Demo() {
  const [plan, setPlan] = useState('studio')
  const chosen = plans.find(item => item.id === plan) ?? plans[0]
  return <Stack gap={14}>
    <PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Choose a plan" />
    <Button variant="primary" fullWidth>Continue with {chosen.name}</Button>
  </Stack>
}

// Plan picker: radio cards for choosing a plan.
const page: DocPage = {
  Demo,
  piece: pieceById('pricing'),
  usage: `import { Field, PlanPicker } from '@tutn/slant'

const plans = [
  { id: 'solo', name: 'Solo', price: 'Free', note: 'One workspace' },
  { id: 'studio', name: 'Studio', price: '$12', period: '/mo', note: 'Unlimited workspaces' },
]

// Controlled.
<PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Choose a plan" />

// Uncontrolled: the picker keeps its own choice, and the form submits it as "plan".
<PlanPicker plans={plans} defaultValue="studio" name="plan" label="Choose a plan" />

// In a Field, required: the field's label names the group and its error describes it.
<Field invalid={!plan} required>
  <Field.Label>Plan</Field.Label>
  <PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Plan" />
  <Field.Error>Choose a plan to continue.</Field.Error>
</Field>`,
  components: ['PlanPicker'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the radiogroup element. RadioGroup\'s form, disabled, required, invalid, size and orientation pass through.' },
  ],
  notes: <>
    <p>A plan picker is a <a href="/lab/slant/docs/radio-group">radio group</a> of cards: each plan's name labels its radio, and its note and price describe it. The radios are native, so the arrow keys move between plans, Tab enters at the chosen one, and a form submits the chosen id without extra code. The chosen card fills with the accent and shows a check.</p>
    <p>Since 0.5.0 the ref reaches the radiogroup <code>&lt;div&gt;</code>, not a fieldset, and the cards are <code>.sl-radio</code> labels with <code>data-checked</code>.</p>
  </>,
}

export default page
