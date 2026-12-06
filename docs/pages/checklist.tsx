import { useEffect, useRef, useState } from 'react'
import { Button, Checklist, type ChecklistGroup, type ChecklistItem, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

const build: ChecklistItem[] = [
  { id: 'tests', label: 'Tests pass', status: 'pass', reason: '412 of 412', evidence: { href: '#run-42', label: 'Run 42' } },
  { id: 'budget', label: 'Entry JS under budget', status: 'fail', reason: '108 KB of 107 KB', next: 'Lazy-load CodeBlock in the docs' },
  { id: 'types', label: 'Types check', status: 'pass' },
]
const content: ChecklistItem[] = [
  { id: 'alt', label: 'Every image has alt text', status: 'warn', reason: '2 images on the home page have none', next: 'Describe the hero and the team photo' },
  { id: 'links', label: 'No broken links', status: 'pass', evidence: { href: '#link-report', label: 'Link report' } },
  { id: 'translations', label: 'Translations up to date', status: 'skipped', reason: 'No other languages yet' },
]

const total = build.length + content.length

// A release run: every check starts pending, then finishes one by one, and
// the live summary is read as the count changes. Run again starts over.
function Demo() {
  const [done, setDone] = useState(total)
  const timer = useRef<number>()
  useEffect(() => () => window.clearInterval(timer.current), [])
  const run = () => {
    window.clearInterval(timer.current)
    setDone(0)
    timer.current = window.setInterval(() => setDone(count => {
      if (count + 1 >= total) window.clearInterval(timer.current)
      return count + 1
    }), 450)
  }
  const shown = (items: ChecklistItem[], offset: number) =>
    items.map((item, index): ChecklistItem => offset + index < done ? item : { ...item, status: 'pending', reason: undefined, next: undefined, evidence: undefined })
  const groups: ChecklistGroup[] = [
    { id: 'build', label: 'Build', items: shown(build, 0) },
    { id: 'content', label: 'Content', items: shown(content, build.length) },
  ]
  return <Stack gap={14}>
    <Checklist label="Release checks" groups={groups} live />
    <div><Button size="sm" onClick={run}>Run again</Button></div>
  </Stack>
}

// Checklist: checks that pass, fail or warn, each with its reason, a next step and evidence.
const page: DocPage = {
  Demo,
  usage: `import { Button, Checklist } from '@tutn/slant'

// One list under a count ("1 passed, 1 failed").
<Checklist label="Release checks" items={[
  { id: 'tests', label: 'Tests pass', status: 'pass', evidence: { href: '/runs/42', label: 'Run 42' } },
  { id: 'budget', label: 'Entry JS under budget', status: 'fail', reason: '108 KB of 107 KB',
    next: 'Lazy-load CodeBlock in the docs', action: <Button size="sm" onClick={rerun}>Re-run</Button> },
]} />

// Groups, each under its heading with its own count. live: the summary is a
// polite status region while checks still run, and pending checks spin.
<Checklist groups={[
  { label: 'Content', items: contentChecks },
  { label: 'SEO', items: seoChecks },
]} live headingLevel={4} />

// No count at the top.
<Checklist items={checks} summary={false} />`,
  components: ['Checklist'],
  props: [
    { name: 'ChecklistItem', type: '{ id: string; label: ReactNode; status: ChecklistStatus; reason?: ReactNode; next?: ReactNode; evidence?: { href: string; label?: ReactNode }; action?: ReactNode }', description: 'One check: what is checked, how it came out, why, what to do next, a link to its evidence (labelled `messages.evidence` by default) and a control at the row’s end.' },
    { name: 'ChecklistGroup', type: '{ id?: string; label: ReactNode; items: readonly ChecklistItem[] }', description: 'A heading and its checks. `id` is the React key; a string label serves when it is left out.' },
    { name: 'ChecklistStatus', type: '\'pass\' | \'fail\' | \'warn\' | \'pending\' | \'skipped\'', description: 'How a check came out; read after its label as `messages.checkStatus(status)` and rendered as the row’s `data-status`.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root. An aria-label or aria-labelledby of yours names it as `label` does.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the evidence links and the actions; the checks themselves take no focus' },
  ],
  a11y: [
    'With `label`, the root is a `group` with that name. Each list is a `<ul>`; in groups, each list is named by its group’s heading, which sits at `headingLevel` (3 by default) in the page’s outline.',
    'Each mark is decorative. The status is read after the label from hidden text (“Entry JS under budget, Failed”, from `messages.checkStatus`), so it never rests on colour alone.',
    'The evidence links are described by their check’s label, so several “Evidence” links still say which check each belongs to.',
    'The summary (`messages.checklistSummary`, “3 passed, 1 failed, 2 warnings”) counts every check. With `live`, it is a polite `status` region, so the count is read as checks finish, without each row being announced.',
    'The tones colour only the marks. Every line of text is in the text or muted colour, which keep 4.5:1 in every theme.',
  ],
  notes: <>
    <h3>Checklist, Stepper or AgentPlan</h3>
    <p>A checklist has no order: each check stands on its own and can pass, fail or warn in any combination, like a release gate, an SEO audit or a preflight. When the items are steps taken one after another, use a <a href="/lab/slant/docs/stepper">Stepper</a>, or an <a href="/lab/slant/docs/agent-plan">AgentPlan</a> for an agent’s plan.</p>
    <h3>Writing checks</h3>
    <p>Name the check by what passing means (“Tests pass”, “Entry JS under budget”), so a pass reads as good news and a fail says what is wrong. Put the numbers in <code>reason</code> and the fix in <code>next</code>, which shows after a “Next step:” lead-in from <code>messages.nextStep</code>. A skipped check’s label is muted; say why in its reason.</p>
  </>,
  related: ['stepper', 'agent-plan', 'agent-task', 'alert'],
}

export default page
