# Timeline

A history of steps: done items fill their node, waiting ones are muted.

```tsx
import { Timeline } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Timeline](https://tutn.io/lab/slant/docs/timeline)
- Source: [react/src/data/Timeline.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/Timeline.tsx)

## Usage

```tsx
import { Timeline } from '@tutn/slant'

// The data form: one entry per item, top to bottom. The ref goes to the <ol>.
<Timeline ref={listRef} items={[
  { id: 'created', title: 'Task created', meta: 'From the backlog', time: '2h ago', done: true },
  { id: 'saved', title: 'Checkpoint saved', meta: '3 files', time: '1h ago', done: true },
  // live announces changes; fresh plays the pop animation once.
  { id: 'merge', title: merged ? 'Merged' : 'Merge', meta: 'Waiting for you', done: merged, fresh: merged, live: true },
]} />

// Horizontal: equal columns from the inline start, node on top, text under it.
<Timeline orientation="horizontal" items={stages} aria-label="Release stages" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Timeline`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `TimelineItem[]` | **required** | The entries in order, top to bottom, or from the inline start when horizontal: `{ id, title, meta?, time?, done?, fresh?, live? }`. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Vertical stacks the entries with the connector running down. Horizontal lays them in equal columns, node on top, the connector along the inline axis (so it mirrors under RTL) and the text under it. Rendered as `data-orientation`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `item.id` | `string` | **required** | A stable key. |
| `item.title / meta / time` | `ReactNode` | — | The headline (required), the detail line, and the time: at the end of the row, or under the text when horizontal. |
| `item.done` | `boolean` | `false` | Fills the node; undone titles are muted. |
| `item.fresh` | `boolean` | `false` | Plays the pop animation on the node. |
| `item.live` | `boolean` | `false` | Makes the entry a polite live region. |
| `…rest` | `HTMLAttributes<HTMLOListElement>` | — | className, style, the ref and other attributes go on the <ol>. |

## Notes

The timeline is an ordered list, so screen readers hear how many steps there are and where each one sits. It takes no focus and has no keyboard behaviour. An entry marked `live` is a polite live region: change its title or meta and the change is read out.

`orientation="horizontal"` lays the entries in equal columns, with the node on top, the connector running along the inline axis to the next node, and the text under it. The columns share the width and the text wraps, so there is never a scrolling container: keep a horizontal timeline to a handful of short steps, and use the vertical one for a long history. The orientation is rendered as `data-orientation`.

Both layouts use logical properties, so under `dir="rtl"` they mirror: the vertical connector moves to the right edge, and a horizontal timeline runs from the right.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves between restore buttons |
| Enter / Space | restores the focused checkpoint |

## Accessibility

- Restores announce through a live region.

## Lab recipes

- [Checkpoint timeline](https://tutn.io/lab/checkpoint-timeline): Saved checkpoints on a vertical timeline, with restore actions. SwiftUI twin: `CheckpointTimeline`.

## Styles

Classes: `sl-timeline`, `sl-timeline-body`, `sl-timeline-item`, `sl-timeline-meta`, `sl-timeline-node`, `sl-timeline-time`, `sl-timeline-title`.

Tokens its styles read: `--sl-accent`, `--sl-duration-slow`, `--sl-duration-slower`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line-strong`, `--sl-muted`, `--sl-pop-transform`, `--sl-slant`, `--sl-space-md`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
