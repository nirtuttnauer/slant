import { useRef, useState } from 'react'
import { Button, Row, Stack, Stepper, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const steps = [
  { name: 'Plan', detail: 'Goal and checks agreed' },
  { name: 'Build', detail: 'Agent works from the checkpoint' },
  { name: 'Review', detail: 'You approve the outcome' },
  { name: 'Ship', detail: 'Merged and released' },
]

// Steps that finish out of order: Retry clears the failed import. The button
// goes with the failure, so focus moves to the list rather than to the body.
function SiteSetup() {
  const list = useRef<HTMLOListElement>(null)
  const [imported, setImported] = useState(false)
  const retry = () => {
    setImported(true)
    list.current?.focus()
  }
  return <Stack gap={8}>
    <Stepper ref={list} tabIndex={-1} label="Set up the site" steps={[
      { name: 'Connect the domain', status: 'complete', detail: 'tutn.io' },
      imported
        ? { name: 'Import posts', status: 'complete', detail: '42 posts imported' }
        : { name: 'Import posts', status: 'failed', detail: '3 posts had no title', action: <Button size="sm" onClick={retry}>Retry</Button> },
      { name: 'Invite editors', status: 'skipped' },
      { name: 'Publish', status: 'current', body: <Text>Review the home page, then publish.</Text> },
    ]} />
    <Text variant="hint" aria-live="polite">{imported ? 'Posts imported.' : ''}</Text>
  </Stack>
}

function Demo() {
  const [current, setCurrent] = useState(1)
  const done = current === steps.length
  return <Stack gap={24}>
    <Stack gap={14}>
      <Stepper steps={steps} current={current} label="Release progress" />
      <Row justify="between">
        <Button variant="ghost" onClick={() => setCurrent(value => Math.max(0, value - 1))} disabled={current === 0}>Back</Button>
        {done ? <Button onClick={() => setCurrent(0)}>Start again</Button>
          : <Button variant="primary" onClick={() => setCurrent(value => value + 1)}>{current === steps.length - 1 ? 'Ship it' : 'Next'}</Button>}
      </Row>
      <Text variant="hint" aria-live="polite">{done ? 'All steps complete.' : `Step ${current + 1} of ${steps.length}: ${steps[current].name}`}</Text>
    </Stack>
    <SiteSetup />
  </Stack>
}

// Stepper: progress steps that are done, current, upcoming, failed or skipped.
const page: DocPage = {
  Demo,
  piece: pieceById('stepper'),
  usage: `import { Button, Slant, Stepper, Text } from '@tutn/slant'

const steps = [
  { name: 'Plan', detail: 'Goal and checks agreed' },
  { name: 'Build', detail: 'Agent works from the checkpoint' },
  { name: 'Ship' },
]

// Steps before \`current\` are complete; \`current\` equal to steps.length means all done.
<Stepper steps={steps} current={1} label="Release progress" />

// A status per step, for steps that finish out of order, fail or are skipped.
// body and action sit under the name and the detail.
<Stepper label="Set up the site" steps={[
  { name: 'Connect the domain', status: 'complete' },
  { name: 'Import posts', status: 'failed', detail: '3 posts had no title',
    action: <Button size="sm" onClick={retry}>Retry</Button> },
  { name: 'Invite editors', status: 'skipped' },
  { name: 'Publish', status: 'current', body: <Text>Review the home page, then publish.</Text> },
]} />

// Both: a step's own status wins, and the steps without one follow current.
<Stepper current={2} label="Release run" steps={[
  { name: 'Build' }, { name: 'Lint', status: 'failed' }, { name: 'Test' }, { name: 'Ship' },
]} />

// Each step's state is read out after its name, in the root's words.
<Slant messages={{ stepComplete: 'terminé', stepCurrent: 'en cours', stepUpcoming: 'à venir', stepFailed: 'échoué', stepSkipped: 'ignoré' }}>
  <Stepper steps={steps} current={1} label="Avancement" />
</Slant>`,
  components: ['Stepper'],
  props: [
    { name: 'StepperStep', type: '{ name: ReactNode; detail?: ReactNode; status?: StepperStatus; body?: ReactNode; action?: ReactNode }', description: 'One entry of steps: its name, a line under it, its own state (which wins over current), content under those, and a control at the end.' },
    { name: 'StepperStatus', type: '\'complete\' | \'current\' | \'failed\' | \'skipped\' | \'upcoming\'', description: 'A step\'s state, from its own status, else from current, else upcoming.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLOListElement>', description: 'className, style, other attributes and the ref go on the <ol>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the controls in the steps’ bodies and actions, in order; the steps themselves take no focus' },
  ],
  a11y: [
    'The steps are an `<ol>` named by `label` (or your `aria-labelledby`), so a screen reader announces a list and how many steps it holds.',
    'Each step reads its state after its name (“Import posts, failed”) in the root’s `messages.stepComplete`, `stepCurrent`, `stepUpcoming`, `stepFailed` and `stepSkipped`. The marks are `aria-hidden`, so colour and shape are never the only signal.',
    'Every step whose state is current carries `aria-current="step"`. With statuses of their own, several steps can be current at once.',
    'A step’s `body` and `action` follow its name and detail in reading order. Stepper is not a live region: announce a change of state yourself, with a polite status line. When an action goes away with the state it answered, as a Retry that succeeds does, move focus somewhere useful, such as the list itself with `tabIndex={-1}`.',
    'A failed step’s name keeps the text colour, so it reads at full contrast; a skipped step’s name is muted, as an upcoming one’s is.',
  ],
  notes: <>
    <h3>States</h3>
    <p>A step’s state comes from its own <code>status</code> first. Steps without one follow <code>current</code> as they always have: earlier steps complete, that step current, later ones upcoming, and <code>current</code> equal to <code>steps.length</code> marks them all complete. With neither, a step is upcoming. So a run that moves in order needs only <code>current</code>; an onboarding checklist whose steps finish in any order gives each step its <code>status</code> and leaves <code>current</code> out; and a release run can do both, moving <code>current</code> along while a step that failed says so.</p>

    <h3>Marks and connectors</h3>
    <p>A complete step is checked on an accent fill, a current one carries the slanted pixel in an accent outline, a failed one is crossed on a danger fill, a skipped one shows a muted dash, and an upcoming one is empty. The line down to the next step is accent after a complete step and the plain line after any other, failed and skipped included, so the accent runs only through what is done. Each step’s <code>&lt;li&gt;</code> carries its state as <code>data-state</code>.</p>

    <h3>Body and action</h3>
    <p><code>body</code> renders in <code>.sl-step-content</code> under the name and the detail: instructions, a short form, a link. <code>action</code> renders after it in <code>.sl-step-action</code>, a wrapping row, so a Retry or a pair of buttons sits at the end of the step. Slant spaces them but leaves your content’s own styles alone. A step can have either without the other.</p>

    <h3>Right to left</h3>
    <p>Under <code>dir="rtl"</code> the layout mirrors: the marks and their connector move to the right edge, and names, bodies and actions start from the right.</p>
  </>,
  related: ['agent-plan', 'checklist', 'progress', 'timeline', 'visually-hidden'],
}

export default page
