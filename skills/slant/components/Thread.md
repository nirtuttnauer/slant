# Thread

A chat log. It scrolls itself, never the page around it, and follows new messages only while the reader is at the bottom. It takes focus (tabIndex 0 unless the caller passes another), so keyboard users can scroll it too. The log sits in a frame that holds the Jump to latest button as its sibling; the ref, className, style and other attributes go on the log.

```tsx
import { Thread } from '@tutn/slant'
```

- Group: chat. Since 0.1.0, stable.
- Docs: [Thread](https://tutn.io/lab/slant/docs/thread)
- Source: [react/src/chat/Thread.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/Thread.tsx)

## Usage

```tsx
import { Message, Thread } from '@tutn/slant'

// The log scrolls itself, never the page. It follows new messages while the
// reader is at the bottom; a reader who scrolled up to read back stays put,
// with a Jump to latest button over the log's foot to take them back.
<Thread label="Conversation" maxHeight={240}>
  {lines.map(line => <Message key={line.id} author={line.author}>{line.text}</Message>)}
  {typing && <Message author="assistant" typing />}
</Thread>

// autoScroll={false} never moves the reader; jumpToLatest={false} drops the button.
<Thread label="Transcript" autoScroll={false} jumpToLatest={false}>{messages}</Thread>

// jumpLabel renames the button for one log.
<Thread label="Conversation" jumpLabel="New messages">{messages}</Thread>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Thread`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | **required** | The log's accessible name. |
| `autoScroll` | `boolean` | `true` | Keeps the newest message in view when the children change, but only for a reader already at the bottom (within 24px). A reader who scrolled up to read back stays where they are. |
| `maxHeight` | `number` | `210` | The height in pixels at which the log starts to scroll. |
| `jumpToLatest` | `boolean` | `true` | Shows a Jump to latest button over the log's foot while the reader is scrolled up from the newest message (more than 24px from the bottom). Pressing it scrolls the log to the bottom and moves focus to the log. The button sits beside the log, never inside its live region. |
| `jumpLabel` | `string` | `messages.jumpToLatest` | The jump button's text. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, onScroll, the ref and other attributes reach the log <div>. tabIndex is 0 unless you pass another. The log sits in a <div class="sl-thread-frame">, which holds the jump button; to size the thread in a flex or grid layout, style that wrapper. |

## Notes

### Motion

Jump to latest scrolls smoothly, or at once when the reader prefers reduced motion, and the button rises in with the same short entrance as the messages, which reduced motion also removes.

### Server rendering

The button is hidden in the server’s HTML and the first client frame; the log measures where the reader is after it mounts, so hydration always matches.

## Keyboard

| Keys | Does |
| --- | --- |
| Enter | sends the draft |
| Shift + Enter | adds a line; the field grows to five lines, then scrolls |
| @ or / | opens the mention or the command menu while the field keeps focus; `/` only at the start of the draft |
| ↑ / ↓ | moves through the open mention or command menu, or between the models in the open model menu |
| Enter / Tab | in an open mention or command menu, picks the active choice (Enter sends nothing then) |
| Escape | in the field, closes an open mention or command menu, else stops a reply on its way |
| Enter | in an approval card, anywhere but a button, allows the command once |
| Escape | in an approval card, rejects the command |
| ↑ / ↓ / ← / → | moves between a question's choices |
| Enter | in a question's Other field, sends the answers |
| Tab | reaches the toggles, the copy, retry and rate buttons, the cards' buttons and choices, and the composer's controls |
| Enter / Space | opens a toggle or presses a button |

## Accessibility

- The thread is a polite `log`, so answers and markers are read as they arrive.
- The reasoning and sources toggles are buttons with `aria-expanded`; when thinking ends, how long it took is announced.
- Copy, Retry and the rate buttons are named icon buttons in a group named "Message actions"; the rate buttons are toggles with `aria-pressed`.
- Send and Stop are one button, so focus stays on it as it changes; after Stop or Retry, focus goes to the field.
- The approval card is a group named by its title, with the command in a scrollable "Request details" group. The decision replaces the buttons and is announced, and focus on a pressed button moves to the card.
- The task reads its status after its title and announces when it is done; its subtasks are a nested list under a toggle that counts them.
- Each question is a radio group named by the question; the Recommended badge is part of its choice's name. Missing answers show under their question, are announced, and the first one takes focus; once sent, focus moves to the summary and "Answers sent" is announced.
- While a mention or command menu is open, the field points at it with `aria-controls` and `aria-activedescendant`; the number of matches and each chip added are announced.

## Related

- [Message](Message.md): One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own).

## Lab recipes

- [Assistant](https://tutn.io/lab/assistant): A chat with an assistant: its reasoning shimmers while it thinks, then folds away as the answer lands. Some answers ask to run a command or ask questions first, and `@` and `/` open menus as you type. SwiftUI twin: `AssistantThread`.

## Styles

Classes: `sl-thread`, `sl-thread-frame`, `sl-thread-jump`.

Tokens its styles read: `--sl-duration-base`, `--sl-ease-out`, `--sl-shadow-md`, `--sl-space-sm`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
