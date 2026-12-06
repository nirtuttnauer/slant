# EmptyState

What a view shows when there is nothing in it yet: a quiet mark, a title, a muted description and the next steps, all centred. Logical: the mark and the row of actions mirror under RTL.

```tsx
import { EmptyState } from '@tutn/slant'
```

- Group: feedback. Since 0.10.0, stable.
- Docs: [Empty state](https://tutn.io/lab/slant/docs/empty-state)
- Source: [react/src/feedback/EmptyState.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/feedback/EmptyState.tsx)

## Usage

```tsx
import { Button, EmptyState, SearchIcon } from '@tutn/slant'

<EmptyState title="No checkpoints yet"
  actions={<Button size="sm" variant="primary" onClick={create}>Create checkpoint</Button>}>
  A checkpoint saves the workspace before each agent run, so you can roll back.
</EmptyState>

// Smaller, with your own icon, and a paragraph title inside a section that
// already has a heading.
<EmptyState size="sm" titleAs="p" icon={<SearchIcon size={18} />} title="No results for “deploy”">
  Try a shorter search, or clear the filters.
</EmptyState>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `EmptyState`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | What is missing, in a few words: "No checkpoints yet". |
| `children` | `ReactNode` | — | The description under the title, in muted text: why the view is empty, or what fills it. Plain text or inline content; it renders in a div, so a `<Text>` paragraph is fine too. |
| `icon` | `ReactNode` | `a small cluster of slanted pixels, one of them a hollow slot` | The mark above the title. It is decorative and hidden from screen readers, so the title has to say everything. |
| `actions` | `ReactNode` | — | The next steps, usually one or two `<Button size="sm">`s, laid out in a centred row under the description. |
| `size` | `'sm' \| 'md'` | `'md'` | md for a page, a card or a whole panel; sm for a list, a table body or a narrow column. |
| `titleAs` | `'h2' \| 'h3' \| 'h4' \| 'p'` | `'h3'` | The title's element, to fit the page's heading outline; `p` when the empty state sits inside something that already has a heading. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root. |

## Notes

### Keyboard

EmptyState adds no focus stops of its own: the actions are ordinary buttons or links, in the tab order in the order you pass them. When a view empties because of something the reader did and the control they used goes with it (a "Clear all" button, say), move focus to the first action, as the demo does; otherwise leave focus where it is.

### Accessibility

The title is a heading, `h3` unless `titleAs` says otherwise: pick the level that fits the page's outline, or `p` inside a card or panel that already has a heading. The mark above it, the default pixels or your `icon`, is decorative and hidden from screen readers, so the title has to say what is missing. The description is muted text that holds 4.5:1 in every theme. EmptyState is not a live region: if a view empties while someone is reading it, announce the change yourself, for example with an [Alert](https://tutn.io/lab/slant/docs/alert) and `announce`.

### Direction

Everything is centred, and the layout is logical: under `dir="rtl"` the row of actions runs from the right and the pixel mark mirrors.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.

## Styles

Classes: `sl-empty-state`, `sl-empty-state-actions`, `sl-empty-state-description`, `sl-empty-state-icon`, `sl-empty-state-mark`, `sl-empty-state-pixel`, `sl-empty-state-title`.

Tokens its styles read: `--sl-accent`, `--sl-empty-state-pixel`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-slant`, `--sl-space-2xl`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
