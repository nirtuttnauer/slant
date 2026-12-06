# AgentApproval

An agent's request to use a tool, inline in a conversation: a strip that says it waits, the tool, what it wants and why, the exact request in a region that scrolls, and three answers. Once answered, the answers give way to a status line, and the decision is announced. Enter allows once and Escape rejects from anywhere in the card but a text field (Enter on a button presses it). The ref, className, style and other attributes go on the root <div>.

```tsx
import { AgentApproval } from '@tutn/slant'
```

- Group: chat. Since 0.19.0, stable.
- Docs: [Agent approval](https://tutn.io/lab/slant/docs/agent-approval)
- Source: [react/src/chat/AgentApproval.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/AgentApproval.tsx)

## Usage

```tsx
import { AgentApproval, CodeBlock } from '@tutn/slant'

// Uncontrolled: the card keeps its own decision and reports it.
<AgentApproval tool="Bash" title="Run a shell command" reason="To run the failing test on its own."
  onValueChange={decision => respond(decision)}>
  <CodeBlock language="sh" code="npm test -- retry.test.ts" />
</AgentApproval>

// Controlled: null while it waits. Two answers, the Allow button renamed.
const [decision, setDecision] = useState<AgentApprovalDecision | null>(null)
<AgentApproval title="Push to main" allowAlways={false} allowLabel="Push" value={decision} onValueChange={setDecision} />

// Plain text is drawn as a monospace block; the title joins the page's outline.
<AgentApproval tool="Files" title="Delete a folder" heading="h4">rm -rf build/</AgentApproval>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AgentApproval`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | What the agent wants to do: "Run a shell command". Also the card's accessible name. |
| `reason` | `ReactNode` | — | Why it wants to: "To run the failing test on its own." |
| `tool` | `ReactNode` | — | The tool or subject asking, shown above the title in monospace: "Bash", "GitHub". |
| `children` | `ReactNode` | — | The exact request: the command, the path, the diff. A CodeBlock or plain text; it scrolls past a few lines. |
| `value` | `AgentApprovalDecision \| null` | — | The decision, for a controlled card: `null` while it waits for one. |
| `defaultValue` | `AgentApprovalDecision \| null` | — | The decision it starts with when uncontrolled; leave it out for a card that waits. |
| `onValueChange` | `(decision: AgentApprovalDecision) => void` | — | Called with the decision when Reject, Allow once or Allow always is pressed, or Enter or Escape is used. |
| `allowAlways` | `boolean` | `true` | Offers Allow always. False leaves Reject and Allow once, and Allow once becomes the primary button. |
| `allowLabel` | `string` | — | Replaces the Allow once button's text, e.g. "Run it". |
| `heading` | `'h3' \| 'h4' \| 'div'` | `'div'` | The element wrapping the title, so the request sits in the page's outline. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `AgentApprovalDecision` | `'reject' \| 'once' \| 'always'` | — | How the request was answered. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root <div>, which carries data-state (waiting, rejected or allowed) and, once answered, data-decision. |

## Notes

### Answering

Reject, Allow once and Allow always each call `onValueChange` with `'reject'`, `'once'` or `'always'`. Uncontrolled, the card then shows how it was answered. Controlled, pass `value` (`null` while it waits) and it shows whatever you pass, so a decision that has to reach a server can wait for it, and a new request can reset the card to `null`. `allowAlways={false}` leaves two answers and makes Allow once the primary one.

### The request

`children` is the exact request: a [CodeBlock](https://tutn.io/lab/slant/docs/code-block), a diff, a path. A plain string is drawn as a monospace block that wraps. Past about eight lines the region scrolls on its own, so a long command never pushes the answers out of view.

### In a conversation

Put it inside the assistant’s [Message](https://tutn.io/lab/slant/docs/message) in a [Thread](https://tutn.io/lab/slant/docs/thread). Its keys stay inside the card, so Escape rejects without closing a Dialog around the conversation. The waiting pixel pulses, and rests under `prefers-reduced-motion`. Under `dir="rtl"` the strip, the text and the answers mirror.

## Related

- [CodeBlock](CodeBlock.md): Source with light highlighting, a bar for its language (or a file name) and a copy button, and with wrapToggle a pressed-or-not button that wraps the lines (controlled through wrap and onWrapChange, or not).

## Styles

Classes: `sl-approval`, `sl-approval-actions`, `sl-approval-body`, `sl-approval-buttons`, `sl-approval-detail`, `sl-approval-keys`, `sl-approval-mark`, `sl-approval-pulse`, `sl-approval-reason`, `sl-approval-status`, `sl-approval-strip`, `sl-approval-text`, `sl-approval-title`, `sl-approval-tool`, `sl-approval-waiting`.

Tokens its styles read: `--sl-bg`, `--sl-duration-base`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-text`, `--sl-tone`, `--sl-tone-soft`, `--sl-warning`, `--sl-warning-soft`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
