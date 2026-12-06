# AgentPlan

The steps an agent intends to take, as a section named by its heading: the title, a muted "2 of 4 done" line in the root's words, a Stepper of the steps (labelled by the same heading), and the caller's buttons under it. The ref, className, style and other attributes go on the <section>; an aria-label or aria-labelledby of the caller's names it instead of the heading.

```tsx
import { AgentPlan } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Agent plan](https://tutn.io/lab/slant/docs/agent-plan)
- Source: [react/src/chat/AgentPlan.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/AgentPlan.tsx)

## Usage

```tsx
import { AgentPlan, Button } from '@tutn/slant'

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
<AgentPlan title="Fix the checkout total" steps={steps} current={steps.length} heading="h2" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AgentPlan`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | The plan's heading. It also names the section and its list of steps. |
| `description` | `ReactNode` | — | A line under the heading: what the plan is for, or how long it should take. |
| `steps` | `StepperStep[]` | **required** | The steps the agent intends to take, in order: `{ name, detail? }`. |
| `current` | `number` | **required** | Index of the step under way: earlier steps are done. -1 before the plan starts, `steps.length` once every step is done. Rendered as `data-state`: `proposed` below 0, `done` from `steps.length`, `running` between. |
| `actions` | `ReactNode` | — | Buttons under the steps, such as Approve and Edit, in a wrapping row. |
| `heading` | `'h2' \| 'h3' \| 'h4'` | `'h3'` | The heading's element, so the plan sits in the page's outline. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `StepperStep` | `{ name: ReactNode; detail?: ReactNode }` | — | One entry of steps: its name, and an optional line under it, as in Stepper. |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, the ref and other attributes go on the <section>. An aria-labelledby or aria-label of yours replaces the heading as its name. |

## Notes

The root carries `data-state`: `proposed` while `current` is below 0, `done` once it reaches `steps.length`, and `running` between. The progress line sits at the end of the title’s row and drops under it when the row runs out of room.

Under `dir="rtl"` the layout mirrors: the title starts on the right, and the step marks and their connector move to the right edge.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-plan`, `sl-plan-description`, `sl-plan-head`, `sl-plan-progress`, `sl-plan-title`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-lg`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-space-lg`, `--sl-space-md`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
