# Kbd

A keyboard key or shortcut hint; the key goes in its children.

```tsx
import { Kbd } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Kbd](https://tutn.io/lab/slant/docs/kbd)
- Source: [react/src/primitives/Kbd.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/Kbd.tsx)

## Usage

```tsx
import { Kbd, Text } from '@tutn/slant'

<Text>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to open the command bar.</Text>

// One key or a whole shortcut: the children are the text on the key.
<Kbd>⌘K</Kbd>
<Kbd>Esc</Kbd>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Kbd`

No props of its own: it takes the attributes of the element it renders.

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The key or shortcut as text: ⌘K, Esc, Ctrl. |
| `…rest` | `HTMLAttributes` | — | className, style and every other attribute go on the <kbd>, and a ref reaches it. |

## Notes

CommandBar draws its `shortcut` (⌘K by default) and each command's `hint` with Kbd.

## Related

- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-kbd`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-xs`, `--sl-line-strong`, `--sl-muted`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
