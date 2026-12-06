import { useState } from 'react'
import { AgentPlan, Button } from '@tutn/slant'
import type { DocPage } from '../types'

const steps = [
  { name: 'Read the failing test', detail: 'src/checkout.test.ts' },
  { name: 'Find the rounding bug', detail: 'Follow the total through the cart' },
  { name: 'Patch it and add a case', detail: 'One file, one new test' },
  { name: 'Run the suite', detail: 'npm test' },
]

// A plan that waits for approval, then runs a step per press, then starts
// again. The primary button stays the same element throughout, so focus
// stays on it as its label changes.
function Demo() {
  const [current, setCurrent] = useState(-1)
  const proposed = current < 0
  const done = current >= steps.length
  const primary = proposed ? { label: 'Approve', run: () => setCurrent(0) }
    : done ? { label: 'Start again', run: () => setCurrent(-1) }
      : { label: 'Finish step', run: () => setCurrent(step => step + 1) }
  return <AgentPlan title="Fix the checkout total" description="About five minutes. Nothing is pushed until you review it."
    steps={steps} current={current}
    actions={<>
      <Button variant="primary" size="sm" onClick={primary.run}>{primary.label}</Button>
      {!proposed && !done && <Button variant="ghost" size="sm" onClick={() => setCurrent(-1)}>Cancel</Button>}
    </>} />
}

// AgentPlan: the steps an agent intends to take, and how far it has got.
const page: DocPage = {
  Demo,
  usage: `import { AgentPlan, Button } from '@tutn/slant'

const steps = [
  { name: 'Read the failing test', detail: 'src/checkout.test.ts' },
  { name: 'Patch the rounding bug' },
  { name: 'Run the suite', detail: 'npm test' },
]

// Proposed: current -1 leaves every step upcoming; actions asks for the go-ahead.
<AgentPlan title="Fix the checkout total" description="About five minutes."
  steps={steps} current={-1}
  actions={<>
    <Button variant="primary" size="sm" onClick={approve}>Approve</Button>
    <Button variant="ghost" size="sm" onClick={edit}>Edit</Button>
  </>} />

// Running: steps before current are done, and current is aria-current="step".
<AgentPlan title="Fix the checkout total" steps={steps} current={1} />

// Done: current at steps.length. heading puts the title in the page's outline.
<AgentPlan title="Fix the checkout total" steps={steps} current={steps.length} heading="h2" />`,
  components: ['AgentPlan'],
  props: [
    { name: 'StepperStep', type: '{ name: ReactNode; detail?: ReactNode }', description: 'One entry of steps: its name, and an optional line under it, as in Stepper.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, the ref and other attributes go on the <section>. An aria-labelledby or aria-label of yours replaces the heading as its name.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the buttons in actions; the plan itself takes no focus' },
  ],
  a11y: [
    'The plan is a `<section>` named by its heading through `aria-labelledby`, so it is a region screen readers can jump to. The Stepper inside is a list named by the same heading.',
    'Each step reads its state after its name (“Run the suite, current”) in the root’s `messages.stepComplete`, `stepCurrent` and `stepUpcoming`, and the current one carries `aria-current="step"`.',
    'The progress line is `messages.planProgress(done, total)` (“1 of 4 done”), with done counted from `current` and kept between 0 and the number of steps.',
    'The plan is not a live region and announces nothing as it advances. Speak progress yourself, or show each step as an AgentTask, which announces when it finishes.',
  ],
  notes: <>
    <p>The root carries <code>data-state</code>: <code>proposed</code> while <code>current</code> is below 0, <code>done</code> once it reaches <code>steps.length</code>, and <code>running</code> between. The progress line sits at the end of the title’s row and drops under it when the row runs out of room.</p>
    <p>Under <code>dir="rtl"</code> the layout mirrors: the title starts on the right, and the step marks and their connector move to the right edge.</p>
  </>,
  related: ['agent-task', 'stepper', 'reasoning', 'thread'],
}

export default page
