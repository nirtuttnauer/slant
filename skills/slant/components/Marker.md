# Marker

An inline note between turns of a conversation: a centred row of a mark, the text and the time, with a hairline running out to each side. It is role="note", so inside a Thread's polite log it is read when it arrives, and as a flex child it stretches across the log.

```tsx
import { Marker } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Marker](https://tutn.io/lab/slant/docs/marker)
- Source: [react/src/chat/Marker.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/Marker.tsx)

## Usage

```tsx
import { Marker, Message, SparklesIcon, Thread } from '@tutn/slant'

// Between messages in a Thread it stretches across the log, a hairline out to
// each side of the note. The slanted pixel leads it unless you pass an icon.
<Thread label="Conversation">
  <Message author="user">Go deeper on the migration.</Message>
  <Marker icon={<SparklesIcon size={13} />} time="14:02">Switched to Deep</Marker>
  <Message author="assistant">Here is the full plan.</Message>
</Thread>

// tone colours the mark only; the text stays muted.
<Marker tone="warning" time={<time dateTime="2026-10-31T09:58">09:58</time>}>Context compacted</Marker>
<Marker tone="neutral">Conversation started</Marker>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Marker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **required** | The note: "Switched to a faster model", "Context compacted". |
| `icon` | `ReactNode` | `the slanted pixel` | Drawn before the text, in the tone's colour, and hidden from screen readers: the text says what happened. |
| `tone` | `Tone` | `'accent'` | Colours the mark: what kind of note it is. The text stays muted in every tone. |
| `time` | `ReactNode` | — | When it happened, after the text, in the mono face: "14:02", a `<time>`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, the ref and other attributes reach the root <div role="note">. |

## Notes

The row is centred, and under `dir="rtl"` it mirrors: the mark leads from the right. It rises in with the same short entrance as the messages around it, which reduced motion removes.

## Related

- [Message](Message.md): One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own).
- [Thread](Thread.md): A chat log.

## Styles

Classes: `sl-marker`, `sl-marker-icon`, `sl-marker-text`, `sl-marker-time`.

Tokens its styles read: `--sl-accent`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-muted`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-sm`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
