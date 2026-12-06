# Text

The kit's text styles. Inline variants (label, mono) default to a span, the rest to a paragraph.

```tsx
import { Text } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Text](https://tutn.io/lab/slant/docs/text)
- Source: [react/src/primitives/Text.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Text.tsx)

## Usage

```tsx
import { Text } from '@tutn/slant'

<Text variant="title" as="h2">Checkpoints</Text>   // a heading needs as
<Text>Saved every five minutes.</Text>              // body, a <p>
<Text muted>Last saved 2m ago.</Text>
<Text variant="hint">Applies to every branch.</Text>
<Text variant="mono">TASK-24</Text>                 // label and mono are spans

// as picks the element; htmlFor and dateTime go with label and time.
<Text as="label" variant="label" htmlFor="branch">Branch</Text>
<Text as="time" variant="mono" dateTime="2026-10-30T09:12">09:12</Text>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Text`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'body' \| 'title' \| 'hint' \| 'label' \| 'mono'` | `'body'` | body: 13px copy · title: a 14px semibold heading · hint: 12px muted · label: uppercase mono · mono: 12px mono |
| `muted` | `boolean` | — | The secondary text colour. |
| `as` | `'p' \| 'span' \| 'div' \| 'h2' \| 'h3' \| 'h4' \| 'strong' \| 'label' \| 'time' \| 'dt' \| 'dd' \| 'legend' \| 'caption'` | `'span' for label and mono, else 'p'` | The element to render. |
| `htmlFor` | `string` | — | The control a label names, with as="label". |
| `dateTime` | `string` | — | The machine-readable date, with as="time". |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, id and every other attribute go on the element, and a ref reaches it. |

## Styles

Classes: `sl-text`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-muted`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
