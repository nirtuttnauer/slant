# Separator

A hairline between pieces of content. Decorative by default; with decorative={false} it's announced as a separator, with aria-orientation when vertical.

```tsx
import { Separator } from '@tutn/slant'
```

- Group: layout. Since 0.7.0, stable.
- Docs: [Separator](https://tutn.io/lab/slant/docs/separator)
- Source: [react/src/layout/Separator.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/layout/Separator.tsx)

## Usage

```tsx
import { Row, Separator, Stack, Text } from '@tutn/slant'

// Decorative by default: drawn, not announced.
<Stack><Text>Above</Text><Separator /><Text>Below</Text></Stack>

// Between groups of actions in a row: a vertical rule as tall as the row,
// announced as a separator.
<Row>
  <Button>Edit</Button>
  <Separator orientation="vertical" decorative={false} />
  <Button tone="danger">Delete</Button>
</Row>

// A label in the middle, the line on both sides.
<Separator>or</Separator>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Separator`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | A rule across the content (horizontal), or between items in a row (vertical, stretching to the row's height). |
| `decorative` | `boolean` | `true` | Draws the rule for looks only (`role="none"`). Set it to false when the rule divides content a reader should hear about: it becomes a `role="separator"`. |
| `children` | `ReactNode` | — | A short label in the middle of the rule ("or"), with the line drawn on both sides. Assistive technology reads it as text only while the separator is decorative; a `role="separator"` hides its content, so give that one an `aria-label`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, className, style and other attributes go on the root div. |

## Notes

A decorative separator has `role="none"`: it draws a line and nothing more, and a label inside it is read as plain text. With `decorative={false}` it is a `role="separator"`, with `aria-orientation="vertical"` when vertical. A separator's content is hidden from assistive technology, so a labelled one that isn't decorative should also get an `aria-label`.

The line is `--sl-line`, one pixel thick, with no margin of its own: the gap of the Stack or Row around it does the spacing. A vertical separator stretches to its flex parent's height.

## Related

- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Stack](Stack.md): Children in a column with a gap (10px by default).
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-separator`, `sl-separator-label`.

Tokens its styles read: `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-space-sm`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
