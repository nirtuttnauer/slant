# Reasoning

A model's reasoning, folded under a title: a Disclosure that opens itself while the model thinks, with the title shimmering, and folds itself away when the thought is done. A reader who toggles it mid-thought keeps it as they left it. Controlled, `open` wins and the folding only reaches onOpenChange. The ref, className, style and other attributes go on the root div, toggleProps on the toggle button.

```tsx
import { Reasoning } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Reasoning](https://tutn.io/lab/slant/docs/reasoning)
- Source: [react/src/chat/Reasoning.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/Reasoning.tsx)

## Usage

```tsx
import { Reasoning } from '@tutn/slant'

// Open, with the title shimmering "Thinking…", while the model thinks; folded
// under "Thought for 4 seconds" once thinking turns false.
<Reasoning thinking={streaming} duration={seconds}>{reasoningText}</Reasoning>

// A reader who opens or closes it mid-thought keeps it that way. Controlled,
// open wins, and the folding only reaches onOpenChange.
<Reasoning thinking={streaming} duration={seconds} open={open} onOpenChange={setOpen}>
  {reasoningText}
</Reasoning>

// Your own title. It still shimmers while thinking.
<Reasoning thinking={streaming} title="Planning the migration">{plan}</Reasoning>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Reasoning`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `thinking` | `boolean` | `false` | While true, the title shimmers ("Thinking…") and the panel opens to show the reasoning as it streams in. When it turns false the panel folds itself away, unless the reader opened or closed it meanwhile, or `open` is controlled. |
| `duration` | `number` | — | How long the model thought, in seconds, for the title once it is done ("Thought for 4 seconds"). |
| `title` | `ReactNode` | `messages.thinking, then messages.thoughtFor(duration)` | Replaces the title. It shimmers while thinking. |
| `defaultOpen` | `boolean` | `thinking` | Whether the panel starts open when uncontrolled. |
| `open` | `boolean` | — | Whether the panel is open. Pass it to control the disclosure; leave it out and it keeps its own state. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the requested state when the toggle is pressed. |
| `heading` | `'h2' \| 'h3' \| 'h4' \| 'div'` | — | The element wrapping the toggle button, so it sits in the page's outline. |
| `disabled` | `boolean` | — | Disables the toggle button: the panel stays as it is, open or closed, and the toggle leaves the tab order. |
| `toggleProps` | `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' \| 'disabled' \| 'aria-expanded' \| 'aria-controls' \| 'children'>` | — | Extra attributes for the toggle button, such as `id`, `aria-describedby` or `aria-disabled`. With `aria-disabled` the toggle stays focusable but a press does nothing. Its `onClick` runs first and can call `preventDefault()` to keep the panel as it is. |
| `children` | `ReactNode` | — | The panel's content. The panel sets a muted body text style, so pass plain text or `Text`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, className, style and other attributes go on the root div, which carries `data-thinking` while thinking. `heading`, `disabled` and `toggleProps` work as on Disclosure. |

## Notes

### Motion and direction

The title’s sweep is Shimmer’s: under `prefers-reduced-motion` it rests as plain muted text, and the panel opens without Disclosure’s fade. The hairline beside the reasoning sits at the inline start, so under `dir="rtl"` it moves to the right and the sweep runs from the right.

### Content

The panel sets smaller muted text for the reasoning, so pass plain text, or `Text variant="hint"`, rather than body text.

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

## Styles

Classes: `sl-reasoning`, `sl-reasoning-body`, `sl-reasoning-icon`, `sl-reasoning-title`, `sl-reasoning-toggle`.

Tokens its styles read: `--sl-accent`, `--sl-control-sm`, `--sl-duration-base`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line-strong`, `--sl-muted`, `--sl-space-md`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
