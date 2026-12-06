import { useState } from 'react'
import { Button, PlanPicker, Stack } from '@tutn/slant'

const plans = [
  { id: 'solo', name: 'Solo', price: 'Free', note: 'One workspace, local checkpoints' },
  { id: 'studio', name: 'Studio', price: '$12', period: '/mo', note: 'Unlimited workspaces, shared memory' },
  { id: 'team', name: 'Team', price: '$29', period: '/mo', note: 'Shared libraries and review' },
]

// Native radio inputs, so arrow keys move between plans out of the box.
export default function Pricing() {
  const [plan, setPlan] = useState('studio')
  const chosen = plans.find(item => item.id === plan)!
  return <Stack gap={14}>
    <PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Choose a plan" />
    <Button variant="primary" fullWidth>Continue with {chosen.name}</Button>
  </Stack>
}
