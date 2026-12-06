# AgentTask

One step an agent took: a status mark and the title, with the status read after it, a muted detail line, what it did as a Timeline, the tool calls it made as a nested list, and its output, both folded in Disclosures. The ref, className, style and other attributes go on the root <div>.

```tsx
import { AgentTask } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Agent task](https://tutn.io/lab/slant/docs/agent-task)
- Source: [react/src/chat/AgentTask.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/AgentTask.tsx)

## Usage

```tsx
import { AgentTask, CodeBlock } from '@tutn/slant'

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
  subtasks={calls} subtasksOpen={callsOpen} onSubtasksOpenChange={setCallsOpen}>{log}</AgentTask>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AgentTask`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | What the step does: "Run the tests". A string title is also what the finish announcement says. |
| `status` | `AgentTaskStatus` | **required** | Where it stands: pending, running, done or failed. Drawn as a mark, read after the title (`messages.taskStatus`), and rendered as `data-status`. A change to done or failed is announced politely, when the title is a string. |
| `detail` | `ReactNode` | — | A detail line: the command, the file, how long it took. |
| `steps` | `TimelineItem[]` | — | What it did along the way, as a Timeline: `{ id, title, meta?, time?, done? }`. |
| `subtasks` | `readonly AgentSubtask[]` | — | The tool calls the task made, nested: `{ id, title, status, detail?, subtasks? }`. Shown after the steps and before the output, folded under a toggle that counts them over the whole tree (`messages.taskSubtasks(done, total)`). |
| `subtasksOpen` | `boolean` | — | Whether the subtasks are open. Pass it with onSubtasksOpenChange to control it; leave it out and it keeps its own state. |
| `defaultSubtasksOpen` | `boolean` | `true while the task is running or failed, else false (read when the subtasks first appear)` | Whether the subtasks start open, when uncontrolled. |
| `onSubtasksOpenChange` | `(open: boolean) => void` | — | Called with the requested state when the subtasks' toggle is pressed. |
| `children` | `ReactNode` | — | The step's output, folded under a toggle named `messages.taskOutput`. Pass plain text, Text or a CodeBlock. |
| `open` | `boolean` | — | Whether the output is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. |
| `defaultOpen` | `boolean` | `true for a failed task, else false (read when the output first appears)` | Whether the output starts open, when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the requested state when the output's toggle is pressed. |
| `heading` | `'h3' \| 'h4' \| 'div'` | `'div'` | The element wrapping the title, so the step sits in the page's outline. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `TimelineItem` | `{ id: string; title: ReactNode; meta?: ReactNode; time?: ReactNode; done?: boolean }` | — | One entry of steps, as in Timeline. |
| `AgentSubtask` | `{ id: string; title: ReactNode; status: AgentTaskStatus; detail?: ReactNode; subtasks?: readonly AgentSubtask[] }` | — | One entry of subtasks: a tool call, with its own subtasks nested one level deeper. id is unique among its siblings. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root <div>, which carries data-status. |

## Notes

Uncontrolled, the output starts open for a failed task and folded otherwise, unless `defaultOpen` says. That is read when the output first appears, so a task whose log arrives as it fails opens on it. Pass `open` and `onOpenChange` to decide yourself.

### Subtasks

`subtasks` are the tool calls a task made, or the tasks an agent handed off, each with a status, a muted detail and its own `subtasks`. They sit after the steps and before the output, folded under a toggle that counts the done ones over the whole tree. Uncontrolled, they start open while the task is running or failed and folded otherwise, unless `defaultSubtasksOpen` says, read when they first appear; pass `subtasksOpen` and `onSubtasksOpenChange` to decide yourself. Each level below the first steps in under a hairline guide down its inline start.

While running, the mark is a small Spinner, which rests on one frame under `prefers-reduced-motion`. Under `dir="rtl"` the mark, the timeline, the subtasks’ guides and the toggles mirror.

## Related

- [CodeBlock](CodeBlock.md): Source with light highlighting, a bar for its language (or a file name) and a copy button, and with wrapToggle a pressed-or-not button that wraps the lines (controlled through wrap and onWrapChange, or not).

## Styles

Classes: `sl-task`, `sl-task-detail`, `sl-task-head`, `sl-task-mark`, `sl-task-output`, `sl-task-steps`, `sl-task-subtask`, `sl-task-subtask-detail`, `sl-task-subtask-mark`, `sl-task-subtask-row`, `sl-task-subtask-text`, `sl-task-subtask-title`, `sl-task-subtasks`, `sl-task-text`, `sl-task-title`, `sl-task-toggle`, `sl-task-tree`.

Tokens its styles read: `--sl-accent`, `--sl-control-sm`, `--sl-danger`, `--sl-duration-base`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
