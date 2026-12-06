# Card

A raised surface with a hairline border and the theme's corner radius: an optional header row (the title, then the header), the body, and an optional footer, with hairlines between them.

```tsx
import { Card } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Card](https://tutn.io/lab/slant/docs/card)
- Source: [react/src/primitives/Card.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Card.tsx)

## Usage

```tsx
import { Badge, Button, Card, CommandBar, Text } from '@tutn/slant'

// A border, the theme's radius, and an 18px padded body.
<Card><Text>Saved 4 minutes ago on TASK-24.</Text></Card>

// A title alone sits over the body, in the same padded box.
<Card title="Checkpoint"><Text>Saved 4 minutes ago on TASK-24.</Text></Card>

// A header or a footer splits the card into regions, with hairlines between them.
<Card title="Checkpoint" header={<Badge tone="success">Saved</Badge>} elevation={1}
  footer={<><Button size="sm">Discard</Button><Button size="sm" variant="primary">Restore</Button></>}>
  <Text>Saved 4 minutes ago on TASK-24.</Text>
</Card>

// padding={false} lets content with its own padding run to the edges.
<Card padding={false}><CommandBar commands={commands} onRun={run} /></Card>

// A named region: a real heading as the title, and the section labelled by it.
<Card as="section" aria-labelledby="usage-title"
  title={<Text as="h2" variant="label" id="usage-title">Usage</Text>}>…</Card>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Card`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | — | A small mono label at the start of the header row. |
| `header` | `ReactNode` | — | The rest of the header row, after the title: actions, a badge, a menu. |
| `footer` | `ReactNode` | — | A row under the body, laid out at the end: actions, a summary. |
| `padding` | `boolean` | `true` | Pads the body. Turn it off to let the content run to the edges; the header and footer keep theirs. |
| `elevation` | `0 \| 1 \| 2 \| 3` | `0` | Lift off the page: none, or the theme's small, medium or large shadow. |
| `as` | `'div' \| 'section' \| 'article' \| 'li'` | `'div'` | The element to render. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, id, aria-* and handlers go on the root element, and so does the ref. HTML's title attribute isn't one of them: title is the header slot. |

## Notes

In the header row the title takes the free space, which puts the `header` content at the end, and the row wraps on narrow screens. The footer lines its children up at the end. With neither a header nor a footer there are no hairlines: a title alone sits over the body in one padded box. Slots that are `undefined`, `null`, `false` or an empty string render nothing, so `footer={saving && …}` works. A card is a block that fills the width it's given; in a [Row](https://tutn.io/lab/slant/docs/row), give it `style={{ flex: 1 }}` to share the row.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.
- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [CommandBar](CommandBar.md): A command palette: type to filter, arrows to move, Enter or click to run.
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-card`, `sl-card-body`, `sl-card-footer`, `sl-card-header`, `sl-card-title`.

Tokens its styles read: `--sl-duration-slow`, `--sl-font-mono`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-shadow-lg`, `--sl-shadow-md`, `--sl-shadow-sm`, `--sl-space-md`, `--sl-space-sm`, `--sl-surface`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
