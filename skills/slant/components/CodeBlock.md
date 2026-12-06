# CodeBlock

Source with light highlighting, a bar for its language (or a file name) and a copy button, and with wrapToggle a pressed-or-not button that wraps the lines (controlled through wrap and onWrapChange, or not). The highlighting is a small deterministic tokenizer, so the server and the browser render the same markup. The code is always left-to-right, under RTL too; the bar follows the page's direction. The ref, className, style and other attributes go on the root; preProps on the pre.

```tsx
import { CodeBlock } from '@tutn/slant'
```

- Group: chat. Since 0.13.0, stable.
- Docs: [Code block](https://tutn.io/lab/slant/docs/code-block)
- Source: [react/src/chat/CodeBlock.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/chat/CodeBlock.tsx)

## Usage

```tsx
import { CodeBlock, Message } from '@tutn/slant'

// The language labels the bar and picks the highlighting. Copy is on by default.
<CodeBlock code={source} language="tsx" />

// A file name in the bar instead, numbered lines, and a height to scroll from.
<CodeBlock code={view} language="swift" title="ContentView.swift" lineNumbers maxHeight={320} />

// A snippet numbered from its place in the file: 120, 121, …
<CodeBlock code={snippet} language="ts" title="server.ts" lineNumbers startLine={120} />

// Long lines wrap instead of scrolling sideways. With no language, title,
// header, copy button or wrap toggle there is no bar at all.
<CodeBlock code={log} wrap copyable={false} />

// A toggle in the bar lets the reader wrap the lines, uncontrolled
// (defaultWrap) or controlled (wrap and onWrapChange).
<CodeBlock code={log} wrapToggle />
<CodeBlock code={log} wrapToggle wrap={wrapped} onWrapChange={setWrapped} />

// Controls in the bar before the title, such as tabs between two versions.
// preProps reach the <pre>, so it can be their tab panel.
<CodeBlock code={source} language="tsx" header={tabs}
  preProps={{ id: 'source-panel', role: 'tabpanel', 'aria-labelledby': 'source-react' }} />

// Inside an answer: a Message is a div, so it holds the block.
<Message author="assistant">
  Add the package first:
  <CodeBlock code="npm i @tutn/slant" language="bash" onCopied={() => track('install copied')} />
</Message>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `CodeBlock`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | **required** | The source. Trailing whitespace is trimmed. |
| `language` | `string` | — | The language, shown in the bar unless `title` replaces it, and used to pick the highlighting. ts, tsx, js, jsx, swift, css, json, html, bash and sh are highlighted; anything else is plain. |
| `title` | `ReactNode` | — | Replaces the language in the bar: a file name, say. |
| `header` | `ReactNode` | — | Controls in the bar before the title, such as tabs between two versions of the source. |
| `copyable` | `boolean` | `true` | Shows the copy button. |
| `highlight` | `boolean` | `true` | Lightly highlights comments, strings, keywords, numbers and attributes. |
| `lineNumbers` | `boolean` | `false` | Numbers the lines. |
| `startLine` | `number` | `1` | The first line's number, with `lineNumbers`: 120 for a snippet from line 120 of a file. The number column fits the widest number. |
| `wrap` | `boolean` | — | Wraps long lines instead of scrolling sideways. Pass it to control wrapping; leave it out to let the block keep its own, from `defaultWrap`. |
| `defaultWrap` | `boolean` | `false` | Whether an uncontrolled block starts wrapped. |
| `onWrapChange` | `(wrap: boolean) => void` | — | Called with the next state when the wrap toggle is pressed. |
| `wrapToggle` | `boolean` | `false` | Shows a toggle button in the bar that wraps and unwraps the lines, named `messages.codeWrap`. |
| `maxHeight` | `number` | — | The height in pixels at which the code starts to scroll. |
| `copyLabel` | `string` | `messages.copyCode` | The copy button's accessible name. It should contain the button's visible text, `messages.copy` ("Copy"). While the button says "Copied", its name is `messages.copied`, so the name always holds the text on show. |
| `onCopied` | `(code: string) => void` | — | Called with the source after it is copied. |
| `preProps` | `HTMLAttributes<HTMLPreElement>` | — | Attributes for the `<pre>`: an id, and a role and aria-labelledby when it is a tab panel. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes reach the root <div>; preProps reach the <pre>. |

## Notes

### Highlighting

A small tokenizer, with no dependencies, marks comments, strings, keywords, attributes and numbers, with keywords for each language: TypeScript and JavaScript (`ts`, `tsx`, `js`, `jsx`) and `swift`, then lighter rules for `css`, `json`, `html` and the shell (`bash`, `sh`: the command, its flags and variables). Any other language, or `highlight={false}`, shows plain text. It gives the same markup on the server and in the browser, so a prerendered page hydrates cleanly.

### Line numbers

`lineNumbers` numbers the lines from 1, or from `startLine` for a snippet cut from a longer file, so the numbers match the file. The number column is as wide as its widest number, the numbers end-aligned, so a snippet crossing from 9 to 10 keeps its code in one straight column. Without `lineNumbers`, `startLine` does nothing.

### Wrapping

`wrap` breaks long lines instead of scrolling sideways; numbered, a wrapped line keeps its number at the top. It works like any Slant state: pass `wrap` to control it, with `onWrapChange` to hear the toggle, or `defaultWrap` to let the block keep its own. `wrapToggle` puts the toggle in the bar, before Copy, for the reader to choose.

### Direction

Code reads left to right in every language, so the `<pre>` is always `dir="ltr"`, line numbers on the left. The bar follows the page: under `dir="rtl"` the title starts on the right and Copy sits on the left.

## Related

- [Message](Message.md): One chat message, aligned by author: the bubble, and under an assistant's answer a row of actions (copy, retry, rate, and your own).

## Styles

Classes: `sl-code`, `sl-code-bar`, `sl-code-copy`, `sl-code-copy-icon`, `sl-code-header`, `sl-code-number`, `sl-code-pre`, `sl-code-text`, `sl-code-title`, `sl-code-wrap`.

Tokens its styles read: `--sl-bg`, `--sl-code-length`, `--sl-control-lg`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-focus-ring-width`, `--sl-font-mono`, `--sl-font-size-sm`, `--sl-font-size-xl`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
