# List

A plain vertical list of rows: no bullets, no padding.

```tsx
import { List } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [List](https://tutn.io/lab/slant/docs/list)
- Source: [react/src/primitives/List.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/List.tsx)

## Usage

```tsx
import { Badge, List, ListItem, StatCard, Text } from '@tutn/slant'

// A ul with no bullets or padding, and hairlines between the rows.
<List>
  <ListItem><Text>Persist checkpoints</Text><Badge tone="success">Done</Badge></ListItem>
  <ListItem><Text>Draft the handoff</Text><Badge tone="warning">Review</Badge></ListItem>
</List>

// No hairlines: the rows sit closer, 4px above and below each.
<List divided={false}>…</List>

// Steps in order: an ol.
<List as="ol">{steps.map(step => <ListItem key={step.id}>…</ListItem>)}</List>

// Rows that aren't a list: a div of divs.
<List as="div"><ListItem as="div">…</ListItem></List>

// Components that render an li fit too.
<List>{stats.map(stat => <StatCard key={stat.label} as="li" {...stat} />)}</List>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `List`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `as` | `'ul' \| 'ol' \| 'div'` | `'ul'` | The element to render. |
| `divided` | `boolean` | `true` | Hairlines between items. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, id, aria-* and handlers go on the ul, ol or div, and so does the ref. |

## Notes

List draws no box of its own: no outer border and no padding, only the hairlines between rows. The rows are [List items](https://tutn.io/lab/slant/docs/list-item), which spread their content to both ends. In a divided list the first row has no hairline and no space above it, so the list starts flush with whatever comes before. Put a list in a [Card](https://tutn.io/lab/slant/docs/card) to give it a surface.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.
- [ListItem](ListItem.md): A row with its content spread to both ends.
- [StatCard](StatCard.md): A metric with its label, delta badge, and a sparkline of the recent series; with `progress`, a bar toward a target under the figure.
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-list`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
