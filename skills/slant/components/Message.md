# Message

One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own). The root is a <div>, so an answer can hold block content such as a code block.

```tsx
import { Message } from '@tutn/slant'
```

- Group: chat. Since 0.1.0, stable.
- Docs: [Message](https://tutn.io/lab/slant/docs/message)
- Source: [react/src/chat/Thread.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/Thread.tsx)

## Usage

```tsx
import { Button, CodeBlock, Message, Thread } from '@tutn/slant'

// author lines the bubble up and colours it. authorLabel replaces the hidden
// "Assistant: " prefix for one message. typing shows the dots instead of text.
<Thread label="Conversation">
  <Message author="assistant">Hi. What should the next session pick up?</Message>
  <Message author="user">Persist checkpoints for <code>TASK-24</code>.</Message>
  <Message author="assistant" authorLabel="Review bot: ">Two checks failed.</Message>
  {typing && <Message author="assistant" typing />}
</Thread>

// Under an assistant's answer, a row of actions: copy (the visible text, or
// copyText), retry, a good and a bad rating, then your own.
<Message author="assistant" copyable copyText={markdown} onRetry={regenerate}
  rating={rating} onRatingChange={setRating}
  actions={<Button variant="ghost" size="sm" onClick={share}>Share</Button>}>
  The next session starts from step 3.
</Message>

// The bubble is a <div>, so an answer can hold blocks: paragraphs, a code block.
<Message author="assistant" copyable defaultRating={null}>
  <p>Run the migration first:</p>
  <CodeBlock language="sh" code="npm run db:migrate" />
</Message>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Message`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `author` | `'user' \| 'assistant'` | **required** | Who wrote it: aligns and colours the bubble. |
| `authorLabel` | `string` | `messages.you or messages.assistant ("You: ", "Assistant: ")` | The prefix read to screen readers before the text. |
| `typing` | `boolean` | — | Shows the typing dots, named by `messages.youTyping` or `messages.assistantTyping`, instead of the children. A typing message has no actions. |
| `copyable` | `boolean` | — | Shows a Copy button under an assistant answer. It copies `copyText`, or else the text the reader sees in the bubble (without the hidden author prefix), shows a check for a moment and announces `messages.copied`. |
| `copyText` | `string` | — | The text the Copy button copies, when it is not the answer's visible text (markdown source, say). |
| `onRetry` | `() => void` | — | Shows a Retry button under an assistant answer, which calls this. |
| `rating` | `MessageRating` | — | The reader's rating of an assistant answer. Pass it with onRatingChange to control the rate buttons; null is no rating. |
| `defaultRating` | `MessageRating` | `null` | The rating it starts with, when uncontrolled. Passing it also shows the rate buttons. |
| `onRatingChange` | `(rating: MessageRating) => void` | — | Shows the rate buttons (good and bad response) under an assistant answer, and is called with the new rating; pressing the pressed one again clears it to null. |
| `actions` | `ReactNode` | — | More actions, after the built-in ones, in the same row under the answer: small ghost Buttons, say. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, the ref and other attributes reach the root <div>, which holds the bubble (sl-message-bubble) and, under an answer, the actions row (sl-message-actions). |

## Notes

The root is a `<div>` holding the bubble, so a message can carry blocks: paragraphs, a list, a [code block](https://tutn.io/lab/slant/docs/code-block). Slant styles only its own parts, never the content you pass in, so give plain elements your own styles or use Slant’s [Text](https://tutn.io/lab/slant/docs/text) and [Stack](https://tutn.io/lab/slant/docs/stack), as the demo does. The bubble shrinks to its content up to 85% of the thread; the actions sit under it at the start.

A message lines up by author only inside a [Thread](https://tutn.io/lab/slant/docs/thread); on its own it sits at the start. Actions show only under an assistant’s answer, never under the reader’s own messages or while typing.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [CodeBlock](CodeBlock.md): Source with light highlighting, a bar for its language (or a file name) and a copy button, and with wrapToggle a pressed-or-not button that wraps the lines (controlled through wrap and onWrapChange, or not).
- [Thread](Thread.md): A chat log.

## Styles

Classes: `sl-message`, `sl-message-action`, `sl-message-actions`, `sl-message-bubble`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-accent-text`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-size-md`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
