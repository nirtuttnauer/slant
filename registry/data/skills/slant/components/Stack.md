# Stack

Children in a column with a gap (10px by default).

```tsx
import { Stack } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Stack](https://tutn.io/lab/slant/docs/stack)
- Source: [react/src/primitives/Layout.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Layout.tsx)

## Usage

```tsx
import { Badge, Button, Input, Row, Stack, Text } from '@tutn/slant'

// Children in a column, 10px apart.
<Stack>
  <Text variant="title">Notifications</Text>
  <Text muted>Choose what you hear about.</Text>
</Stack>

// gap is in pixels. Nest a tight stack in a loose one to group a label with its field.
<Stack as="form" gap={16} onSubmit={create}>
  <Stack gap={6}>
    <Text as="label" variant="label" htmlFor="title">Title</Text>
    <Input id="title" name="title" />
  </Stack>
  {/* Children stretch to the column; a Row keeps the button its own width. */}
  <Row justify="end"><Button type="submit" variant="primary">Create task</Button></Row>
</Stack>

// as="ul" keeps list semantics without bullets or padding; each child is an li.
<Stack as="ul" role="list" gap={4}>
  {tags.map(tag => <li key={tag}><Badge>{tag}</Badge></li>)}
</Stack>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Stack`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `number` | `10` | Space between children, in pixels. |
| `as` | `'div' \| 'section' \| 'form' \| 'nav' \| 'header' \| 'footer' \| 'ul' \| 'li'` | `'div'` | The element to render. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, id, aria-* and handlers go on the root element, and so does the ref. A gap in style wins over the gap prop. |

## Notes

Stack is a one-column grid, so every child stretches to the column's width: inputs and cards fill it, and so does a Button placed directly inside. Put a button in a [Row](https://tutn.io/lab/slant/docs/row), or give it `justify-self: start`, to keep its own width. Stack has no margin or padding of its own, so its spacing is the gap and nothing else.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.
- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Input](Input.md): A single-line text field.
- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-stack`.

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
