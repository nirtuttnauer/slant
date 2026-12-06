import { useEffect, useRef, useState } from 'react'
import { AgentTask, Button, Row, Segmented, Stack, Text, type AgentSubtask, type AgentTaskStatus } from '@tutn/slant'
import type { DocPage } from '../types'

const outcomes = [{ value: 'pass', label: 'Tests pass' }, { value: 'fail', label: 'Tests fail' }] as const

const patch = [
  { id: 'trace', title: 'Followed the total', meta: 'cart → order → invoice', done: true },
  { id: 'cause', title: 'Found the cause', meta: 'Each line was rounded, not the sum', done: true },
  { id: 'edit', title: 'Rounded once at the end', meta: '+3 −5', done: true },
]

// The tool calls a test run makes, as it stands: none before it starts.
const calls = (status: AgentTaskStatus, outcome: 'pass' | 'fail'): AgentSubtask[] | undefined => {
  if (status === 'pending') return undefined
  const running = status === 'running'
  return [
    { id: 'install', title: 'Bash · npm ci', status: 'done', detail: '1.2s' },
    { id: 'test', title: 'Bash · npm test', status, detail: running ? undefined : '3.1s', subtasks: [
      { id: 'unit', title: 'Unit tests', status: 'done', detail: '41 passed' },
      { id: 'checkout', title: 'checkout.test.ts', status: running ? 'running' : outcome === 'fail' ? 'failed' : 'done',
        detail: running ? undefined : outcome === 'fail' ? 'rounds the total once' : '1 passed' },
    ] },
  ]
}

// Two finished steps, one with what it did as a timeline, and a third you run.
// Its tool calls appear as it starts, open while it runs; its output appears
// when it finishes: folded when the tests pass, open when they fail.
// Finishing is announced: "Run the tests, Done".
function Demo() {
  const [status, setStatus] = useState<AgentTaskStatus>('pending')
  const [outcome, setOutcome] = useState<typeof outcomes[number]['value']>('pass')
  // The outcome the current run was started with, so the switch doesn't rewrite it.
  const [ran, setRan] = useState<typeof outcomes[number]['value']>('pass')
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const run = () => {
    clearTimeout(timer.current)
    setRan(outcome)
    setStatus('running')
    timer.current = window.setTimeout(() => setStatus(outcome === 'fail' ? 'failed' : 'done'), 1400)
  }
  const finished = status === 'done' || status === 'failed'
  return <Stack gap={10}>
    <AgentTask title="Read the failing test" status="done" detail="src/checkout.test.ts · 0.4s" />
    <AgentTask title="Patch the rounding bug" status="done" detail="src/cart/total.ts · 2 edits" steps={patch} />
    <AgentTask title="Run the tests" status={status} detail={finished ? 'npm test · 3.1s' : 'npm test'} subtasks={calls(status, ran)}>
      {finished && (status === 'failed'
        ? <><Text variant="mono" as="p">41 passed, 1 failed</Text><Text variant="mono" as="p">✕ checkout › rounds the total once</Text></>
        : <Text variant="mono" as="p">42 passed</Text>)}
    </AgentTask>
    <Row>
      <Button variant="primary" size="sm" loading={status === 'running'} onClick={run}>{finished ? 'Run again' : 'Run the tests'}</Button>
      <Segmented size="sm" options={outcomes} value={outcome} onValueChange={setOutcome} label="Outcome" />
    </Row>
  </Stack>
}

// AgentTask: one step an agent took, its status, what it did, and its output.
const page: DocPage = {
  Demo,
  usage: `import { AgentTask, CodeBlock } from '@tutn/slant'

// The status draws the mark and is read after the title: "Run the tests, Running".
<AgentTask title="Run the tests" status="running" detail="npm test" />

// steps: what it did along the way, as a Timeline.
<AgentTask title="Patch the rounding bug" status="done" detail="src/cart/total.ts" steps={[
  { id: 'trace', title: 'Followed the total', done: true },
  { id: 'edit', title: 'Rounded once at the end', meta: '+3 −5', done: true },
]} />

// subtasks: the tool calls it made, nested, folded under "Subtasks, 2 of 3 done"
// (counted over the whole tree). They start open while the task runs or fails.
<AgentTask title="Run the tests" status="running" subtasks={[
  { id: 'install', title: 'Bash · npm ci', status: 'done', detail: '1.2s' },
  { id: 'test', title: 'Bash · npm test', status: 'running', subtasks: [
    { id: 'unit', title: 'Unit tests', status: 'done', detail: '41 passed' },
  ] },
]} />

// children: the output, folded under "Output". A failed task's starts open.
<AgentTask title="Run the tests" status="failed" detail="npm test · 3.1s">
  <CodeBlock language="sh" code={log} />
</AgentTask>

// Controlled output and subtasks, with the title in the page's outline.
<AgentTask title="Deploy" status="done" heading="h4" open={open} onOpenChange={setOpen}
  subtasks={calls} subtasksOpen={callsOpen} onSubtasksOpenChange={setCallsOpen}>{log}</AgentTask>`,
  components: ['AgentTask'],
  props: [
    { name: 'TimelineItem', type: '{ id: string; title: ReactNode; meta?: ReactNode; time?: ReactNode; done?: boolean }', description: 'One entry of steps, as in Timeline.' },
    { name: 'AgentSubtask', type: '{ id: string; title: ReactNode; status: AgentTaskStatus; detail?: ReactNode; subtasks?: readonly AgentSubtask[] }', description: 'One entry of subtasks: a tool call, with its own subtasks nested one level deeper. id is unique among its siblings.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root <div>, which carries data-status.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the Subtasks toggle, then the Output toggle' },
    { keys: 'Enter / Space', does: 'opens or folds the subtasks or the output' },
  ],
  a11y: [
    'The status mark is hidden from screen readers; the status is read after the title instead, in the root’s `messages.taskStatus` (“Run the tests, Running”).',
    'When `status` changes to done or failed, the root’s announcer says “Run the tests, Done” politely. Only a string title is spoken; a task that mounts finished says nothing.',
    'The output toggle is a Disclosure button named `messages.taskOutput` (“Output”), with `aria-expanded`, `aria-controls` on its panel, and the task’s title as its description, so each task’s toggle can be told apart.',
    'The steps are a Timeline, an ordered list named by the title.',
    'The subtasks toggle is a Disclosure button named by `messages.taskSubtasks(done, total)` (“Subtasks, 2 of 6 done”, counted over the whole tree) and described by the title, like the output’s.',
    'The subtasks are a list named by the title, with each level nested inside its parent’s list item. Each row reads its title then its status (“Read package.json, Done”); the marks are hidden. A subtask’s change of status is not announced: only the task’s own is.',
  ],
  notes: <>
    <p>Uncontrolled, the output starts open for a failed task and folded otherwise, unless <code>defaultOpen</code> says. That is read when the output first appears, so a task whose log arrives as it fails opens on it. Pass <code>open</code> and <code>onOpenChange</code> to decide yourself.</p>
    <h3>Subtasks</h3>
    <p><code>subtasks</code> are the tool calls a task made, or the tasks an agent handed off, each with a status, a muted detail and its own <code>subtasks</code>. They sit after the steps and before the output, folded under a toggle that counts the done ones over the whole tree. Uncontrolled, they start open while the task is running or failed and folded otherwise, unless <code>defaultSubtasksOpen</code> says, read when they first appear; pass <code>subtasksOpen</code> and <code>onSubtasksOpenChange</code> to decide yourself. Each level below the first steps in under a hairline guide down its inline start.</p>
    <p>While running, the mark is a small Spinner, which rests on one frame under <code>prefers-reduced-motion</code>. Under <code>dir="rtl"</code> the mark, the timeline, the subtasks’ guides and the toggles mirror.</p>
  </>,
  related: ['agent-plan', 'timeline', 'disclosure', 'spinner', 'code-block'],
}

export default page
