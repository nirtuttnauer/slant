# TypingDots

Three slanted pixels pulsing in turn, in the current text colour.

```tsx
import { TypingDots } from '@tutn/slant'
```

- Group: primitives. Since 0.1.0, stable.
- Docs: [Typing dots](https://tutn.io/lab/slant/docs/typing-dots)
- Source: [react/src/primitives/TypingDots.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/TypingDots.tsx)

## Usage

```tsx
import { TypingDots } from '@tutn/slant'

// With a label it is an image with that name; without one it is decoration.
<TypingDots label="The assistant is typing" />
<TypingDots />

// It draws in the current text colour.
<span style={{ color: 'var(--sl-accent)' }}><TypingDots /></span>

// Three components draw it for you.
<Message author="assistant" typing />
<Chip tone="accent" indicator="dots">Working</Chip>
<Button loading>Saving</Button>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `TypingDots`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | — | Announced to screen readers as an image; without it the dots are decorative. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, the ref and other attributes reach the root <span>. |

## Styles

Classes: `sl-dot`, `sl-dots`.

Tokens its styles read: `--sl-slant`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
