# PromptInput

A chat composer: one surface holding the attachments, a field that grows from `rows` to `maxRows` lines, and a bar with the toolbar at the inline start and send at the end. Enter sends the trimmed draft, Shift+Enter breaks the line; while busy the send button is Stop, and Escape in the field stops too. With `triggers`, typing `@` or `/` opens a menu of choices while focus stays in the field, and a pick inserts an atomic chip: text in the draft, marked by a mirror layer drawn behind the transparent field. The ref, className, style and other attributes go on the <form>.

```tsx
import { PromptInput } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Prompt input](https://tutn.io/lab/slant/docs/prompt-input)
- Source: [react/src/chat/PromptInput.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/PromptInput.tsx)

## Usage

```tsx
import { PromptInput } from '@tutn/slant'

// Enter sends and Shift+Enter breaks the line. While busy, send turns into Stop.
<PromptInput onSubmit={send} busy={replying} onStop={cancel} />

// Attachments above the field, and a toolbar in the bar under it.
<PromptInput
  onSubmit={send}
  attachments={files} // { id, name, type, size?, progress, status?, statusText? }
  onRemoveAttachment={id => setFiles(list => list.filter(file => file.id !== id))}
  toolbar={<>
    <PromptInput.Attach onFiles={add} accept="image/*,.pdf" />
    <PromptInput.Models models={[{ id: 'fast', label: 'Fast' }, { id: 'deep', label: 'Deep' }]}
      value={model} onValueChange={setModel} />
  </>}
/>

// Trigger menus: @ inserts an atomic chip ("@Ada Lovelace "), / at the start
// plain text. With triggers, onSubmit also gets the draft's chips.
<PromptInput
  onSubmit={(text, detail) => send(text, detail?.chips ?? [])} // chips: { char, value, label }[]
  triggers={[
    { char: '@', label: 'People', options: people }, // ListOptions, plus an optional chipLabel
    { char: '/', label: 'Commands', options: commands, insert: 'text' },
  ]}
/>

// A server search, with controlled chips and draft.
<PromptInput value={draft} onValueChange={setDraft} chips={chips} onChipsChange={setChips}
  triggers={[{ char: '@', label: 'Files', options: results, filter: false, loading, onQueryChange: search }]} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `PromptInput`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `messages.promptLabel ("Message")` | The field's accessible name. |
| `value` | `string` | — | The draft. Pass it with onValueChange to control the field; leave it out and it keeps its own, cleared after each send. |
| `defaultValue` | `string` | `''` | The draft it starts with, when uncontrolled. |
| `onValueChange` | `(value: string) => void` | — | Called with the new draft as the reader types, and with '' after a send. |
| `onSubmit` | `(value: string, detail?: PromptSubmitDetail) => void` | — | Called with the trimmed draft when the reader sends it, with Enter or the send button. Never called with an empty draft, while busy or while disabled. With `triggers` or chips, a second argument holds the draft's chips (`detail?.chips`). |
| `busy` | `boolean` | `false` | A reply is being written: the send button becomes Stop (the same button, so focus stays on it), and Enter sends nothing. The field stays editable. |
| `onStop` | `() => void` | — | Called when Stop is pressed, or Escape in the field while busy (unless Escape is closing a trigger's menu). |
| `placeholder` | `string` | `messages.promptPlaceholder ("Ask anything…")` | The field's placeholder. |
| `rows` | `number` | `1` | The lines the field starts at. |
| `maxRows` | `number` | `5` | The lines the field grows to before it scrolls. |
| `toolbar` | `ReactNode` | — | Controls in the bar under the field, at the inline start: PromptInput.Attach, PromptInput.Models, a Menu of tools. |
| `attachments` | `readonly PromptAttachment[]` | — | Files attached to the draft, listed above the field as FileItems: `{ id, name, type, size?, progress, status?, statusText? }`. |
| `onRemoveAttachment` | `(id: string) => void` | — | Called with an attachment's id when its remove button is pressed; focus then moves to the field. Without it, attachments have no remove button. |
| `disabled` | `boolean` | `false` | Disables the field and its send button. The toolbar's controls and the attachments are yours to disable. |
| `name` | `string` | — | The textarea's name, so a plain form submit carries the draft. |
| `sendLabel` | `string` | `messages.send` | The send button's accessible name. |
| `stopLabel` | `string` | `messages.stopGenerating` | The stop button's accessible name. |
| `textareaRef` | `Ref<HTMLTextAreaElement>` | — | A ref to the textarea, to focus it. |
| `triggers` | `readonly PromptTrigger[]` | — | Menus that open as the reader types their character, at the start of the draft or after a space: `@` for people or files, `/` for commands. Focus stays in the field; a pick inserts a chip, or plain text. |
| `chips` | `readonly PromptChip[]` | — | The chips in the draft, each `{ char, value, label }`, its text `char + label`. Pass it with onChipsChange to control them; a chip whose text isn't in the draft is dropped. |
| `defaultChips` | `readonly PromptChip[]` | — | The chips an uncontrolled composer starts with; their text must be in the draft. |
| `onChipsChange` | `(chips: PromptChip[]) => void` | — | Called with the chips, in draft order, whenever one is added, removed or dropped, and with [] after a send. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `PromptInput.Attach onFiles` | `(files: File[]) => void` | **required** | Called with the picked files; the same file can be picked again. |
| `PromptInput.Attach accept, multiple, label` | `string, boolean, string` | `any, true, messages.attachFiles` | The picker's file types, more than one file, and the paperclip button's name. Ref and attributes go on the button. |
| `PromptInput.Models models` | `readonly { id: string; label: string }[]` | **required** | The models, as radio items in a Menu; the trigger shows the chosen one. |
| `PromptInput.Models value, defaultValue, onValueChange, label` | `string, string, (id) => void, string` | `—, the first model, —, messages.model` | The chosen id, controlled or not, and the menu's name, read before the chosen model. Ref and attributes go on the Menu's wrapper. |
| `PromptTrigger` | `{ char; label; options; filter?; onQueryChange?; loading?; startOnly?; insert? }` | — | One menu: its character, name and ListOptions (each with an optional chipLabel). filter: false plus onQueryChange and loading for a search of your own. |
| `…rest` | `Omit<FormHTMLAttributes, 'onSubmit' \| 'children' \| 'defaultValue'>` | — | className, style, other attributes and the ref go on the <form>. Reach the textarea with textareaRef. |

## Notes

The field grows from `rows` (1) to `maxRows` (5) lines, then scrolls; the first render, on the server too, is `rows` lines tall. Under right-to-left the toolbar sits on the right and send on the left, and the draft runs right to left.

### Trigger menus

A trigger’s character opens its menu when it starts a word, never inside one such as an email address; with `startOnly` (the default for `/`) only at the start of the draft. The menu opens above the surface, flips below when there is no room, and works inside a Dialog. Its first option is active, so Enter picks it, and a click picks one without taking focus from the field. A pick replaces the trigger word with the character, the option’s text and a space; by default that text becomes a chip.

### Chips

A chip is its text in the draft (`char + label`), so a form submit, copy and `value` carry it as text. A mirror of the field behind the transparent textarea marks it with a soft fill. Chips are atomic: Backspace or Delete next to one removes it whole, the arrows step over it, and a click inside one lands at its nearer edge; an edit that cuts into one drops the chip and keeps the text. Controlled, pass `chips` with a controlled `value`; a chip whose text leaves the draft is dropped. On send, `onSubmit(text, { chips })` gets them in draft order. Without `triggers`, `chips` or `defaultChips`, onSubmit gets the text alone, as before.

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

Classes: `sl-listbox-empty`, `sl-prompt`, `sl-prompt-bar`, `sl-prompt-chip`, `sl-prompt-editor`, `sl-prompt-field`, `sl-prompt-files`, `sl-prompt-mirror`, `sl-prompt-send`, `sl-prompt-tools`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-sans`, `--sl-font-size-lg`, `--sl-font-size-sm`, `--sl-line-field`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
