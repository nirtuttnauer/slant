# ListItem

A row with its content spread to both ends. With `media` or `actions`, the children go in a content column between the two slots instead, which takes the free space and truncates; without them the markup is unchanged. With `stack`, the item is a container query: an element can't query its own width, so without slots the children get a body of their own to stack in.

```tsx
import { ListItem } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [List item](https://tutn.io/lab/slant/docs/list-item)
- Source: [react/src/primitives/List.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/List.tsx)

## Usage

```tsx
import { Avatar, Badge, List, ListItem, Menu, Row, Switch, Text } from '@tutn/slant'

<List>
  {/* Two children: what the row is at the start, its state or action at the end. */}
  <ListItem><Text>Persist checkpoints</Text><Badge tone="success">Done</Badge></ListItem>

  {/* More at one end: group it in a div or a Row. Name the action from the row's text. */}
  <ListItem>
    <div><Text id="sync" variant="title">Sync checkpoints</Text><Text variant="hint">Push each one as it lands.</Text></div>
    <Switch defaultChecked aria-labelledby="sync" />
  </ListItem>

  {/* Dense: one control tall, for one-line rows. */}
  <ListItem size="sm"><Text variant="mono">handoff.md</Text><Text variant="mono" muted>4 KB</Text></ListItem>

  {/* Line both ends up at the top when the start runs to several lines. */}
  <ListItem align="start">…</ListItem>

  {/* Slots: media leads, actions trail, and the children between them truncate. */}
  <ListItem media={<Avatar initials="AL" name="Ada Lovelace" />}
    actions={<Menu label="Actions for Ada" trigger="More" items={actions} onSelect={run} />}>
    Ada Lovelace
  </ListItem>

  {/* With slots, align="start" wraps the content instead. */}
  <ListItem align="start" media={…} actions={…}>…</ListItem>

  {/* In a list narrower than 20rem, stack puts the value under its label. */}
  <ListItem stack><Text>Anthropic API</Text><Text variant="mono">$1,284.10</Text></ListItem>
</List>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ListItem`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `as` | `'li' \| 'div'` | `'li'` | The element to render: `li` inside a ul or ol, `div` inside a div list. |
| `align` | `'start' \| 'center'` | `'center'` | Cross-axis alignment of the two ends. `start` also lets the content wrap when `media` or `actions` is set. |
| `size` | `'sm' \| 'md'` | `'md'` | `sm` rows are one control tall (34px at regular density) with 13px text, for dense lists. |
| `media` | `ReactNode` | — | A leading slot: an avatar, an icon or a thumbnail. It keeps its size. |
| `actions` | `ReactNode` | — | A trailing slot: buttons or a Menu. It keeps its size, and the content truncates first. |
| `stack` | `boolean` | — | Below 20rem of the row's width, puts the second end under the first, start-aligned, instead of squeezing both onto one line: a label over its value. Without slots the children are wrapped in a `div.sl-list-item-body`; with `media` or `actions`, the content column's children stack, and its text wraps rather than truncates. The item becomes a size container, so it takes its width from the list, never from its content. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLElement>` | — | className, style, id, aria-* and handlers go on the li or div, and so does the ref. |

## Notes

A list item is a flex row that spreads its children with `space-between`: two children go to the two ends, and a third lands in the middle, so group what belongs together in a [Row](https://tutn.io/lab/slant/docs/row) or a `div`. A regular row has 10px above and below it and a hairline on top; the first row has no hairline and no space above it. A `sm` row has no padding and is one control tall instead, 34px at regular density, so it suits one-line rows: taller content grows the row but touches the hairlines. In a `divided={false}` list every row, whatever its size, gets 4px above and below and no hairline.

Give it `media` or `actions` and it lays out three parts instead: the media, a content column that holds the children (`.sl-list-item-content`), and the actions. Media and actions keep their size; the content takes the rest and cuts a long line off with an ellipsis, or wraps when the item has `align="start"`. The ellipsis shows on text and inline elements, like the spans above; a block child such as a Text paragraph is clipped without one. An empty slot (`undefined`, `null`, `false` or `''`) counts as not set, so `cond && <Button />` works, and with neither slot set the markup is the plain row.

With `stack`, a row narrower than 20rem puts its second end under the first, both from the start edge, instead of squeezing a label and its value onto one line; wider, it looks like any other row. It measures the row, not the window, so a list in a narrow pane stacks on a wide screen. The item is the container query, and an element can't query its own width, so without slots `stack` wraps the children in a `div.sl-list-item-body` that does the spreading; with `media` or `actions` the content column's children stack instead, and its text wraps rather than truncating. The slots stay beside it. A container takes its width from its parent, never from its content, so a stacking item fills its list; give a list that sits in something shrink-to-fit, such as an inline-block or a flex item without a width, a width of its own. Without `stack` the markup and the layout are unchanged.

## Related

- [Avatar](Avatar.md): An avatar: a photo over its initials, with an optional presence pixel in the corner.
- [Badge](Badge.md): A small static label: a status, a count, a version.
- [List](List.md): A plain vertical list of rows: no bullets, no padding.
- [Menu](Menu.md): A menu button and its dropdown of items, checkboxes, radio groups, submenus and separators, from `items` or from parts.
- [Row](Row.md): Children in a wrapping row, vertically centred, with a gap (8px by default).
- [Switch](Switch.md): An on/off switch with a slanted pixel knob.
- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-list-item`, `sl-list-item-actions`, `sl-list-item-body`, `sl-list-item-content`, `sl-list-item-media`.

Tokens its styles read: `--sl-control-md`, `--sl-font-size-md`, `--sl-line`, `--sl-space-2xs`, `--sl-space-xs`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
