# Terminal

A compact code or command panel with keyboard scrolling and copy feedback.

```tsx
import { Terminal } from '@tutn/slant'
```

- Group: media. Since 0.14.0, stable.
- Docs: [Terminal](https://tutn.io/lab/slant/docs/terminal)
- Source: [react/src/media/Terminal.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/Terminal.tsx)

## Usage

```tsx
import { Terminal } from '@tutn/slant'

<Terminal title="Working tree" code={'git status --short\ngit diff --stat'} />

// Output with ANSI colour, its exit code, and long output folded to its
// first and last lines (20 of each with fold={true}).
<Terminal title="npm test" code={output} exitCode={1} fold={{ head: 10, tail: 10 }} />

// Control the fold, or start it open with defaultExpanded.
const [open, setOpen] = useState(false)
<Terminal title="Build output" code={log} fold expanded={open} onExpandedChange={setOpen} />

// A read-only log without a copy action; escapes shown as raw text.
<Terminal title="Build output" code={buildLog} copy={false} ansi={false} />

// Limit the viewport for longer output; scrolling stays native.
<Terminal title="notes.json" code={json} className="source-preview" />

.source-preview { --sl-terminal-max-height: 16rem; }
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Terminal`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | **required** | The source text. With `ansi` on, its SGR escapes colour it and every other escape is dropped; with `ansi={false}` it is shown and copied exactly as supplied. |
| `title` | `string` | `messages.terminal` | The visible filename or command label. |
| `copy` | `boolean` | `true` | Offers a button to copy the source. |
| `ansi` | `boolean` | `true` | Reads ANSI escapes in `code`. SGR sequences (`ESC[…m`) set the eight colours (30–37, 90–97), their backgrounds (40–47, 100–107), bold, dim, italic, underline and inverse; 256-colour and truecolor take the nearest of the eight. Other escapes (cursor moves, OSC titles and links) are removed, and Copy writes the text without any escapes. |
| `exitCode` | `number` | — | The command's exit code, as a badge in the header: success for 0, danger for anything else. |
| `fold` | `boolean \| { /** * Lines kept above the fold. * @default 20 */ head?: number /** * Lines kept below the fold. * @default 20 */ tail?: number }` | `false` | Folds long output: more than `head` + `tail` + 1 lines shows the first `head` and the last `tail`, with a button between them that shows the rest. `true` keeps 20 of each. Copy always writes all of it. |
| `expanded` | `boolean` | — | Whether folded output is open. Pass it to control the fold; leave it out to let the terminal keep its own. |
| `defaultExpanded` | `boolean` | `false` | Whether folded output starts open, uncontrolled. |
| `onExpandedChange` | `(expanded: boolean) => void` | — | Called with the next state when the fold button opens or closes the output. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLDivElement>, 'children' \| 'title'>` | — | className, style, other attributes and the ref go on the outer div. |

## Notes

### Source as text

Terminal shows a command, configuration file or log with Slant's monospace type and a small pixel in the header. `code` is plain text: indentation and line breaks are preserved, HTML is escaped, and nothing is executed. Output reads left to right under `dir="rtl"` too, while the header follows the page. Compose multiple snippets with [Segmented](https://tutn.io/lab/slant/docs/segmented) or [Tabs](https://tutn.io/lab/slant/docs/tabs).

### ANSI colour

Output from a test runner or a build tool keeps its colour. SGR sequences (`ESC[…m`) set the eight colours (30–37 and the bright 90–97), their backgrounds (40–47, 100–107), bold, dim, italic, underline and inverse, and their resets (0, 22, 23, 24, 27, 39, 49). Each colour is a theme token, so the output follows the theme: black and white are the muted and body text, red, green and yellow the danger, success and warning colours, blue the accent, and magenta and cyan chart colours mixed toward the text. The bright colours take the same tokens. 256-colour (`38;5;n`) and truecolor (`38;2;r;g;b`) take the nearest of the eight: a grey becomes black or white by its lightness, any other colour the nearest hue. A background is the colour's soft tint with body text on it, whatever the foreground; inverse draws the page background on the foreground colour; dim is the muted text on a run with no colour. Every other escape (cursor moves, line erases, OSC titles and links, charset switches) is removed. Source without escapes renders as it always has, and `ansi={false}` shows the escapes as raw text.

### Exit code

`exitCode` adds a monospace badge to the header, “Exit code 0” in the success tone for a clean exit and in the danger tone for anything else (`messages.terminalExitCode`).

### Folding

`fold` keeps long output short: with more than `head` + `tail` + 1 lines (20 and 20 by default; a final line break doesn't count), the first `head` and last `tail` lines show around a button that reads “Show 12 hidden lines”. Pressed, the lines appear below it and it reads “Fold the output”. The button stays where it is, so focus and the pointer stay on it, and it keeps to the start of the viewport while the output scrolls sideways. `expanded`, `defaultExpanded` and `onExpandedChange` control it.

### Copying

The copy button writes the whole text, folded lines included and escapes removed (with `ansi={false}`, exactly the supplied string), using the browser clipboard API. Success is reported only after the write resolves. If permission is denied or the API is unavailable, an inline message asks the reader to select and copy the code manually. Set `copy={false}` to remove the action.

### Scrolling and keyboard access

Long lines scroll horizontally instead of widening the page. The viewport becomes keyboard-focusable only when its content overflows. `--sl-terminal-max-height` limits long output to `20rem` by default; the viewport uses Slant's [ScrollArea](https://tutn.io/lab/slant/docs/scroll-area).

## Styles

Classes: `sl-terminal`, `sl-terminal-ansi`, `sl-terminal-exit`, `sl-terminal-fold`, `sl-terminal-header`, `sl-terminal-pixel`, `sl-terminal-pre`, `sl-terminal-scroll`, `sl-terminal-status`, `sl-terminal-title`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-chart-1`, `--sl-chart-5`, `--sl-danger`, `--sl-danger-soft`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`, `--sl-success-soft`, `--sl-surface`, `--sl-terminal-bg`, `--sl-terminal-fg`, `--sl-terminal-max-height`, `--sl-text`, `--sl-warning`, `--sl-warning-soft`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
