# GoalProgress

Work completed beside time elapsed, with a breakdown by state.

```tsx
import { GoalProgress } from '@tutn/slant'
```

- Group: data. Since 0.14.0, stable.
- Docs: [Goal progress](https://tutn.io/lab/slant/docs/goal-progress)
- Source: [react/src/data/GoalProgress.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/GoalProgress.tsx)

## Usage

```tsx
import { GoalProgress } from '@tutn/slant'

<GoalProgress label="Launch the workspace" value={50} elapsed={64}
  summary="Review due Friday"
  breakdown={[
    { id: 'done', label: 'Done', value: 18, tone: 'success' },
    { id: 'review', label: 'In review', value: 18, tone: 'warning' },
  ]}
/>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `GoalProgress`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | **required** | The goal's visible name. |
| `value` | `number` | **required** | Work completed, as a percentage. Invalid values become zero; values clamp to 0–100. |
| `elapsed` | `number` | **required** | Time used, as a percentage, on the same scale as the work. |
| `summary` | `ReactNode` | — | Your assessment, deadline or owner. Health is never inferred from the two percentages. |
| `breakdown` | `readonly GoalProgressItem[]` | `[]` | Counts by state, shown as a segmented strip with a readable legend. |
| `tone` | `Tone` | `'accent'` | The work meter's colour. |

## Notes

Compare completed work with time used on the same 0–100 scale. Pass your own `summary` for a deadline or health assessment. The component never infers whether a goal is on track.

`breakdown` adds a proportional strip and a readable list of counts. Invalid and negative counts become zero; percentages clamp to 0–100. Labels can be translated with Slant's `goalWorkDone` and `goalTimeElapsed` messages.

## Styles

Classes: `sl-goal-progress`, `sl-goal-progress-breakdown`, `sl-goal-progress-dot`, `sl-goal-progress-heading`, `sl-goal-progress-meters`, `sl-goal-progress-strip`, `sl-goal-progress-summary`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xl`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-slant`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-surface`, `--sl-surface-2`, `--sl-text`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
