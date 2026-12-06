# Badge

A small static label: a status, a count, a version.

```tsx
import { Badge } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Badge](https://tutn.io/lab/slant/docs/badge)
- Source: [react/src/primitives/Badge.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Badge.tsx)

## Usage

```tsx
import { Badge } from '@tutn/slant'

<Badge>Draft</Badge>                     // neutral: muted text in a hairline box
<Badge tone="success">Shipped</Badge>
<Badge tone="accent" pixel>New</Badge>   // accent also tints the background

// mono: 11px monospace, for numbers, deltas and versions.
<Badge mono tone="success">+12.4%</Badge>
<Badge mono>v0.4.0</Badge>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Badge`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `Tone` | `'neutral'` | Text colour; `accent` also tints the background. |
| `pixel` | `boolean` | — | Leads with a slanted pixel in the badge's colour. |
| `mono` | `boolean` | — | Monospace at 11px, for numbers and deltas. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, aria-* and every other attribute go on the <span>, and a ref reaches it. |

## Notes

Badge or Chip? A badge is a static label: a version, a count, a status word. A [Chip](https://tutn.io/lab/slant/docs/chip) shows a live state with a moving indicator, and becomes a button when you give it an `onClick`.

## Keyboard

| Keys | Does |
| --- | --- |
| ↑ / ↓ | moves between projects or between tools |
| Home / End | jumps to the first or last |
| Tab | moves between the rail, the tools, and the add button |

## Accessibility

- The current project and tool are exposed in state, not only by the pill.
- The footer is a status region that repeats where you are.

## Lab recipes

- [Workspace nav](https://tutn.io/lab/workspace-nav): Aftur's project rail beside its tools: pick a project, then tasks, plans, activity, or memory. SwiftUI twin: `WorkspaceNav`.

## Styles

Classes: `sl-badge`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-tone`, `--sl-tone-soft`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
