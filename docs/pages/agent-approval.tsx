import { useState } from 'react'
import { AgentApproval, Button, CodeBlock, Row, Stack, Text, type AgentApprovalDecision } from '@tutn/slant'
import type { DocPage } from '../types'

// A shell command waiting for an answer, controlled so the demo can ask
// again, and a push with only Reject and its own Allow, left to itself.
// Answering by button, Enter or Escape swaps the buttons for a status line
// and announces it: "Allowed once".
function Demo() {
  const [decision, setDecision] = useState<AgentApprovalDecision | null>(null)
  return <Stack gap={10}>
    <AgentApproval tool="Bash" title="Run a shell command" reason="To run the failing test on its own." value={decision} onValueChange={setDecision}>
      <CodeBlock language="sh" code="npm test -- src/cart/total.test.ts" />
    </AgentApproval>
    <Row>
      <Button size="sm" variant="ghost" disabled={decision === null} onClick={() => setDecision(null)}>Ask again</Button>
      <Text variant="mono">{decision === null ? 'value: null' : `value: '${decision}'`}</Text>
    </Row>
    <AgentApproval tool="GitHub" title="Push to main" reason="The fix is committed and the tests pass." allowAlways={false} allowLabel="Push">
      git push origin main
    </AgentApproval>
  </Stack>
}

// AgentApproval: an agent's request to use a tool, answered inline.
const page: DocPage = {
  Demo,
  usage: `import { AgentApproval, CodeBlock } from '@tutn/slant'

// Uncontrolled: the card keeps its own decision and reports it.
<AgentApproval tool="Bash" title="Run a shell command" reason="To run the failing test on its own."
  onValueChange={decision => respond(decision)}>
  <CodeBlock language="sh" code="npm test -- retry.test.ts" />
</AgentApproval>

// Controlled: null while it waits. Two answers, the Allow button renamed.
const [decision, setDecision] = useState<AgentApprovalDecision | null>(null)
<AgentApproval title="Push to main" allowAlways={false} allowLabel="Push" value={decision} onValueChange={setDecision} />

// Plain text is drawn as a monospace block; the title joins the page's outline.
<AgentApproval tool="Files" title="Delete a folder" heading="h4">rm -rf build/</AgentApproval>`,
  components: ['AgentApproval'],
  props: [
    { name: 'AgentApprovalDecision', type: "'reject' | 'once' | 'always'", description: 'How the request was answered.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root <div>, which carries data-state (waiting, rejected or allowed) and, once answered, data-decision.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the request (when there is one) and the answers' },
    { keys: 'Enter', does: 'allows once, with focus anywhere in the card but a button, link or text field; on a button it presses that button' },
    { keys: 'Escape', does: 'rejects, with focus anywhere in the card but a text field, and goes no further, so a Dialog around it stays open' },
    { keys: '↑ ↓ PgUp PgDn', does: 'scroll a long request while it has focus' },
  ],
  a11y: [
    'The root is a group named by the title, and described by the reason when there is one.',
    'The request sits in its own group, named `messages.approvalDetail` (“Request details”), with `tabIndex={0}`, so a long command scrolls from the keyboard.',
    'The buttons are named `messages.approvalReject`, `approvalAllowOnce` (or `allowLabel`) and `approvalAllowAlways`; the hint beside them reads `messages.approvalKeys`. On a touch screen, which has neither key, the hint is hidden.',
    'Answered, the buttons give way to a status line, `messages.approvalDecided(decision)` (“Allowed once”), which the root’s announcer says politely. A card that mounts answered, or a controlled one whose `value` comes in answered, says nothing.',
    'Focus on a pressed button would be lost with it, so it moves to the card, which takes `tabIndex={-1}` while answered.',
    'Enter and Escape ignore held keys, modifiers and an IME’s composition.',
  ],
  notes: <>
    <h3>Answering</h3>
    <p>Reject, Allow once and Allow always each call <code>onValueChange</code> with <code>'reject'</code>, <code>'once'</code> or <code>'always'</code>. Uncontrolled, the card then shows how it was answered. Controlled, pass <code>value</code> (<code>null</code> while it waits) and it shows whatever you pass, so a decision that has to reach a server can wait for it, and a new request can reset the card to <code>null</code>. <code>allowAlways={'{false}'}</code> leaves two answers and makes Allow once the primary one.</p>
    <h3>The request</h3>
    <p><code>children</code> is the exact request: a <a href="/lab/slant/docs/code-block">CodeBlock</a>, a diff, a path. A plain string is drawn as a monospace block that wraps. Past about eight lines the region scrolls on its own, so a long command never pushes the answers out of view.</p>
    <h3>In a conversation</h3>
    <p>Put it inside the assistant’s <a href="/lab/slant/docs/message">Message</a> in a <a href="/lab/slant/docs/thread">Thread</a>. Its keys stay inside the card, so Escape rejects without closing a Dialog around the conversation. The waiting pixel pulses, and rests under <code>prefers-reduced-motion</code>. Under <code>dir="rtl"</code> the strip, the text and the answers mirror.</p>
  </>,
  related: ['agent-questions', 'agent-task', 'code-block', 'message', 'thread', 'dialog'],
}

export default page
