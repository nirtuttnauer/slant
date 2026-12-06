# Checklist

Checks that pass, fail, warn, wait or were skipped, in one list or in groups, under a count. Each row has a mark in its tone, the label with its status read after it, the reason, a next step, a link to the evidence and an action. Unordered: for steps in order, use Stepper or AgentPlan. The ref, className, style and other attributes go on the root.

```tsx
import { Checklist } from '@tutn/slant'
```

- Group: feedback. Since 0.17.0, stable.
- Docs: [Checklist](https://tutn.io/lab/slant/docs/checklist)
- Source: [react/src/feedback/Checklist.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/Checklist.tsx)

## Usage

```tsx
import { Button, Checklist } from '@tutn/slant'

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
<Checklist items={checks} summary={false} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Checklist`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly ChecklistItem[]` | — | The checks, in one list. Pass this or `groups`. |
| `groups` | `readonly ChecklistGroup[]` | — | The checks in groups, each under its heading with its own count. Pass this or `items`. |
| `label` | `string` | — | Names the checklist: the root becomes a `group` with this name. |
| `summary` | `boolean` | `true` | Shows the count over every check at the top: `messages.checklistSummary`, "3 passed, 1 failed, 2 warnings". |
| `live` | `boolean` | `false` | For checks still running: the summary becomes a polite status region, so its count is read as checks finish, and pending checks show a Spinner. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | The level of the groups' headings, to fit the page's outline. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `ChecklistItem` | `{ id: string; label: ReactNode; status: ChecklistStatus; reason?: ReactNode; next?: ReactNode; evidence?: { href: string; label?: ReactNode }; action?: ReactNode }` | — | One check: what is checked, how it came out, why, what to do next, a link to its evidence (labelled `messages.evidence` by default) and a control at the row’s end. |
| `ChecklistGroup` | `{ id?: string; label: ReactNode; items: readonly ChecklistItem[] }` | — | A heading and its checks. `id` is the React key; a string label serves when it is left out. |
| `ChecklistStatus` | `'pass' \| 'fail' \| 'warn' \| 'pending' \| 'skipped'` | — | How a check came out; read after its label as `messages.checkStatus(status)` and rendered as the row’s `data-status`. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root. An aria-label or aria-labelledby of yours names it as `label` does. |

## Notes

### Checklist, Stepper or AgentPlan

A checklist has no order: each check stands on its own and can pass, fail or warn in any combination, like a release gate, an SEO audit or a preflight. When the items are steps taken one after another, use a [Stepper](https://tutn.io/lab/slant/docs/stepper), or an [AgentPlan](https://tutn.io/lab/slant/docs/agent-plan) for an agent’s plan.

### Writing checks

Name the check by what passing means (“Tests pass”, “Entry JS under budget”), so a pass reads as good news and a fail says what is wrong. Put the numbers in `reason` and the fix in `next`, which shows after a “Next step:” lead-in from `messages.nextStep`. A skipped check’s label is muted; say why in its reason.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-checklist`, `sl-checklist-action`, `sl-checklist-body`, `sl-checklist-evidence`, `sl-checklist-group`, `sl-checklist-group-count`, `sl-checklist-group-head`, `sl-checklist-group-label`, `sl-checklist-item`, `sl-checklist-label`, `sl-checklist-list`, `sl-checklist-mark`, `sl-checklist-next`, `sl-checklist-next-lead`, `sl-checklist-reason`, `sl-checklist-summary`.

Tokens its styles read: `--sl-duration-base`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
