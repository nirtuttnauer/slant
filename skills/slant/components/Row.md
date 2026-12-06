# Row

Children in a wrapping row, vertically centred, with a gap (8px by default).

```tsx
import { Row } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Row](https://tutn.io/lab/slant/docs/row)
- Source: [react/src/primitives/Layout.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Layout.tsx)

## Usage

```tsx
import { Avatar, Badge, Button, Row, Text } from '@tutn/slant'

// Side by side, 8px apart, centred on the cross axis, wrapping when out of room.
<Row><Badge tone="success">Live</Badge><Text muted>Deployed 2 minutes ago</Text></Row>

// A header: the title at the start, the actions at the end.
<Row justify="between">
  <Text as="h2" variant="title">Checkpoints</Text>
  <Row gap={6}><Button size="sm" variant="ghost">Export</Button><Button size="sm" variant="primary">New</Button></Row>
</Row>

// One line that never wraps, its children lined up at the top.
<Row wrap={false} align="start" gap={12}>
  <Avatar initials="AK" name="Ada K." />
  <Text>A message that wraps inside its own box instead of under the avatar.</Text>
</Row>

// A bar of links.
<Row as="nav" aria-label="Task" gap={16}>
  <a href="#files">Files</a><a href="#checks">Checks</a>
</Row>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Row`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `number` | `8` | Space between children, in pixels. |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` | `'center'` | Cross-axis alignment of the children. |
| `justify` | `'start' \| 'center' \| 'between' \| 'end'` | `'start'` | How the children spread along the row. |
| `wrap` | `boolean` | `true` | Wraps onto more lines when the row runs out of room; `false` keeps one line. |
| `as` | `'div' \| 'section' \| 'form' \| 'nav' \| 'header' \| 'footer' \| 'ul' \| 'li'` | `'div'` | The element to render. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, id, aria-* and handlers go on the root element, and so does the ref. A gap in style wins over the gap prop. |

## Notes

Row is a flex row. Children keep their own width and shrink when space runs out; a child holding text can shrink until its longest word, and with `wrap` on, whole children move to the next line first. For a column use [Stack](https://tutn.io/lab/slant/docs/stack); for a row spread to both ends with a hairline above it, use a [List item](https://tutn.io/lab/slant/docs/list-item).

## Related

- [Avatar](Avatar.md): An avatar: a photo over its initials, with an optional presence pixel in the corner.
- [Badge](Badge.md): A small static label: a status, a count, a version.
- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-row`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
