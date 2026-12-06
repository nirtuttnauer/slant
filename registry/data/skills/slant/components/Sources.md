# Sources

The citations behind an answer: a Disclosure, folded by default, titled with the count, over a numbered list of links, each with its site and an optional line from it. The folded title also shows the first few sites' initials, for the eye only. The ref, className, style and other attributes go on the root div, toggleProps on the toggle button; children follow the list.

```tsx
import { Sources } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Sources](https://tutn.io/lab/slant/docs/sources)
- Source: [react/src/chat/Sources.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/Sources.tsx)

## Usage

```tsx
import { Sources, Text } from '@tutn/slant'

const sources = [
  { href: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/', title: 'Disclosure pattern',
    description: 'How a button shows and hides a section.' },
  // A relative link has no host to show, so name its site.
  { href: '/lab/slant/docs/disclosure', title: 'Disclosure', site: 'Slant docs' },
]

// Folded under "2 sources". Open, it is a numbered list in the order you
// pass, so "[2]" in the answer is the second.
<Sources items={sources} />

// Open each link in a new tab; screen readers hear "(opens in a new tab)".
<Sources items={sources} external />

// Your own title, open to start, and more after the list.
<Sources items={sources} title="Read more" defaultOpen>
  <Text variant="hint">Searched 14 pages.</Text>
</Sources>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Sources`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly SourceItem[]` | **required** | The sources, in the order the answer cites them: `{ href, title, site?, description? }`. The list is numbered, so a citation "[2]" matches the second. |
| `title` | `ReactNode` | `messages.sourcesCount(items.length) ("3 sources")` | Replaces the folded title. |
| `external` | `boolean` | — | Opens each link in a new tab (`target="_blank"`, `rel="noreferrer"`). |
| `open` | `boolean` | — | Whether the panel is open. Pass it to control the disclosure; leave it out and it keeps its own state. |
| `defaultOpen` | `boolean` | — | Whether the panel starts open when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the requested state when the toggle is pressed. |
| `heading` | `'h2' \| 'h3' \| 'h4' \| 'div'` | — | The element wrapping the toggle button, so it sits in the page's outline. |
| `disabled` | `boolean` | — | Disables the toggle button: the panel stays as it is, open or closed, and the toggle leaves the tab order. |
| `toggleProps` | `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' \| 'disabled' \| 'aria-expanded' \| 'aria-controls' \| 'children'>` | — | Extra attributes for the toggle button, such as `id`, `aria-describedby` or `aria-disabled`. With `aria-disabled` the toggle stays focusable but a press does nothing. Its `onClick` runs first and can call `preventDefault()` to keep the panel as it is. |
| `children` | `ReactNode` | — | The panel's content. The panel sets a muted body text style, so pass plain text or `Text`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `item.href` | `string` | **required** | Where the source lives: the link’s href. |
| `item.title` | `ReactNode` | **required** | The link’s text. |
| `item.site` | `string` | `the host of href` | Shown muted beside the link. A relative or malformed href has no host, so nothing shows unless you name the site. |
| `item.description` | `ReactNode` | — | A line quoted or summarised from the source, under the link. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, className, style and other attributes go on the root div. `open`, `defaultOpen`, `onOpenChange`, `heading`, `disabled` and `toggleProps` work as on Disclosure. |

## Notes

### Sites

Each link shows its `site`, or else the host of its `href` (`developer.mozilla.org`). The host is read without a base URL, so the server and the browser render the same thing: a relative link, a malformed one or a `mailto:` link shows no site unless you name one. The folded title shows the first three distinct sites as initials.

### Direction

The numbers sit at the inline start, the site follows the link, and the new-tab arrow turns to point the way the text runs, so under `dir="rtl"` the whole list mirrors.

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

- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-sources`, `sl-sources-chip`, `sl-sources-chips`, `sl-sources-description`, `sl-sources-external`, `sl-sources-item`, `sl-sources-link`, `sl-sources-list`, `sl-sources-site`, `sl-sources-title`, `sl-sources-toggle`.

Tokens its styles read: `--sl-control-sm`, `--sl-duration-base`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-full`, `--sl-space-3xs`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
