# IssueCard

A readable work item. The caller supplies real links or buttons where needed.

```tsx
import { IssueCard } from '@tutn/slant'
```

- Group: data. Since 0.14.0, stable.
- Docs: [Issue card](https://tutn.io/lab/slant/docs/issue-card)
- Source: [react/src/data/IssueCard.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/IssueCard.tsx)

## Usage

```tsx
import { Avatar, IssueCard, LaneBoard } from '@tutn/slant'

<IssueCard
  serial="SL-142"
  title={<a href="/issues/SL-142">Build the ticket preview</a>}
  status={{ label: 'In progress', tone: 'accent' }}
  priority="High priority"
  tags={['components', 'preview']}
  subtasks={{ done: 2, total: 4 }}
  due={<time dateTime="2026-11-04">Due Nov 4</time>}
  assignee={<Avatar name="Alex Morgan" size={24} />}
/>

// Keep only the information this item needs.
<IssueCard title="Write the release notes" />

// LaneBoard owns dragging and keyboard focus. Its card content stays static.
<LaneBoard label="Sprint board" defaultLanes={lanes}
  renderCard={card => <IssueCard title={card.title} serial={card.id}
    style={{ border: 0, padding: 0, background: 'none' }} />}
/>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `IssueCard`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | The issue's title. Use a native link or button here when it opens something. |
| `serial` | `string` | — | A short identifier such as SL-142. |
| `status` | `{ label: string; tone?: Tone }` | — | A readable state, optionally coloured by its semantic tone. |
| `priority` | `string` | — | A readable priority, such as High priority. |
| `tags` | `readonly string[]` | — | Short category labels, kept in the supplied order. |
| `assignee` | `ReactNode` | — | An Avatar, a person's name or another ownership indicator. |
| `due` | `ReactNode` | — | A due-date label; a time element can carry its machine-readable date. |
| `subtasks` | `{ done: number; total: number; label?: string }` | — | Completed and total subtask counts. The label defaults to `messages.issueSubtasks`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLDivElement>, 'title'>` | — | Native attributes, className, style and the ref reach the outer div. Children add a final row for details or real actions. |

## Notes

### Choose the useful fields

Only `title` is required. Supply an identifier, a readable status, a priority, tags, an owner or a date where they help someone understand the work. Omitted fields leave no placeholder. The status carries text as well as colour; priority is also plain text.

### Subtasks

`subtasks` shows a readable completed count and total, with a decorative progress line. Counts become non-negative whole numbers; completion stops at the total. Invalid numbers become zero, and a zero total draws an empty line. Set `subtasks.label` to translate “Subtasks” or name a different checklist.

### Actions and boards

Use a native link in `title` to open an issue, or a real button among the children for an action. The card itself adds no interaction. Inside [LaneBoard](https://tutn.io/lab/slant/docs/lane-board), use only static content in `renderCard` and let the board own keyboard focus and dragging. Clear the inner border and padding as shown above.

### Names and dates

`assignee` and `due` accept content, so you can reuse Avatar, show an owner's full name, or provide a date in your own locale. Use `<time dateTime="…">` when the date has a machine-readable value. IssueCard does not infer overdue status from the clock.

## Related

- [Avatar](Avatar.md): An avatar: a photo over its initials, with an optional presence pixel in the corner.
- [LaneBoard](LaneBoard.md): Lanes of cards, moved within a lane and between lanes by keyboard or pointer.

## Styles

Classes: `sl-issue-card`, `sl-issue-card-assignee`, `sl-issue-card-due`, `sl-issue-card-extra`, `sl-issue-card-header`, `sl-issue-card-meta`, `sl-issue-card-priority`, `sl-issue-card-progress`, `sl-issue-card-progress-label`, `sl-issue-card-progress-track`, `sl-issue-card-serial`, `sl-issue-card-tags`, `sl-issue-card-title`.

Tokens its styles read: `--sl-accent`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-mono`, `--sl-font-size-lg`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
