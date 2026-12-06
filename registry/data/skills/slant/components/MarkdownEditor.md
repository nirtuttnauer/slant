# MarkdownEditor

A markdown textarea with a formatting toolbar. Each tool inserts at the selection (and takes its marks off again), ⌘B, ⌘I and ⌘K do the same from the field, and with `renderPreview` a Write/Preview switch shows the text drawn by your own renderer. It is a Textarea underneath: the ref, Field wiring and every other attribute reach the <textarea>; className and style go on the frame around the toolbar and the field.

```tsx
import { MarkdownEditor } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [Markdown editor](https://tutn.io/lab/slant/docs/markdown-editor)
- Source: [react/src/content/MarkdownEditor.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/MarkdownEditor.tsx)

## Usage

```tsx
import ReactMarkdown from 'react-markdown'
import { Field, MarkdownEditor, Prose, proseComponents } from '@tutn/slant'

// Uncontrolled, in a Field: the label names the textarea, which submits
// `name` with its form in either mode. The preview is your renderer's.
<Field>
  <Field.Label>Body</Field.Label>
  <MarkdownEditor name="body" defaultValue={draft}
    renderPreview={text => <Prose size="sm"><ReactMarkdown components={proseComponents}>{text}</ReactMarkdown></Prose>}
    onImage={async () => ({ url: await upload(), alt: 'Screenshot' })} />
</Field>

// Controlled, with fewer tools and no Write/Preview switch.
const [text, setText] = useState('')
<MarkdownEditor label="Comment" value={text} onValueChange={setText} tools={['bold', 'italic', 'code', 'link']} />

// The mode controlled too: open in Preview, or flip to it before a save.
<MarkdownEditor label="Body" value={text} onValueChange={setText}
  mode={mode} onModeChange={setMode} renderPreview={render} />

// Textarea's own props pass through: rows (6 here), autosize, maxRows, mono,
// placeholder, and the ref, which reaches the <textarea>.
<MarkdownEditor ref={bodyRef} label="Prompt" autosize rows={3} maxRows={12} mono />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `MarkdownEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | — | The markdown. Pass it with onValueChange to control the editor; leave it out and it keeps its own. |
| `defaultValue` | `string` | `''` | The markdown an uncontrolled editor starts with. |
| `onValueChange` | `(value: string) => void` | — | Called with the new markdown as the reader types and whenever a tool or shortcut changes it. |
| `renderPreview` | `(text: string) => ReactNode` | — | Draws the preview of the markdown, with your own renderer (react-markdown in Prose, say), so the editor needs no parser. Without it there is no Write/Preview switch. |
| `mode` | `Mode` | — | Write or Preview. Pass it with onModeChange to control the switch; leave it out and the editor keeps its own. |
| `defaultMode` | `Mode` | `'write'` | The mode an uncontrolled editor starts in. |
| `onModeChange` | `(mode: Mode) => void` | — | Called with the new mode when the switch changes it, or when the browser finds the field invalid while previewing. |
| `tools` | `readonly MarkdownTool[]` | `every tool but 'image', and 'image' last when onImage is given` | The formatting tools, in order. `image` shows only with `onImage`. |
| `onImage` | `() => Promise<MarkdownImage \| null \| undefined> \| MarkdownImage \| null \| undefined` | — | Called by the image tool for the picture to insert, as `![alt](https://…)` at the caret: open your picker or upload, then resolve with its URL and alt text. Null or undefined inserts nothing. |
| `label` | `string` | — | The textarea's accessible name, unless a Field's label or `aria-labelledby` names it. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | The text size: `sm` (13px) for comments and side panels, `md` (14px), and `lg`, which also pads the field more and draws the tools at the md control height. |
| `rows` | `number` | `6` | The visible lines of text: the height, or with `autosize` the smallest height. |
| `autosize` | `boolean` | — | Grows the textarea with its content, from `rows` lines up to `maxRows`, and drops the resize handle. |
| `maxRows` | `number` | `no limit` | With `autosize`, the most lines it grows to before it scrolls. |
| `invalid` | `boolean` | — | Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this and points the textarea at its error. |
| `mono` | `boolean` | — | Monospace text, for code, logs and keys. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `TextareaProps` | — | The ref, name, placeholder, rows (6 by default), autosize, maxRows, mono, invalid, onChange, onKeyDown and every other textarea attribute reach the <textarea>, with the Field wiring; className and style go on the frame around the toolbar and the field. |

## Notes

### Insertion

Each tool works on the selection. Bold wraps it in `**`, Italic in `_`, Code in backticks (one more than the longest run inside), and the text stays selected; with no selection the marks go in at the caret with the caret between them. Spaces at the selection’s ends stay outside the marks. Pressing a wrap tool on text already inside its marks, or on a selection that holds them, takes them off, so each tool toggles.

Code over several lines fences the whole lines. Link writes `[selection]()` with the caret in the parentheses for the URL; with no selection, `[]()` with the caret in the brackets; a selected URL becomes the target with the caret in the brackets for its text; a selected link, or a link’s text, goes back to plain text. Bulleted list, Numbered list and Quote put `- `, `1. `, `2. `… or `> ` on every line the selection touches, and take them off when every line already has them. In a list, blank lines stay blank; in a quote they become `>`, so it stays one quote. A bullet replaces a number, and a number a bullet.

### Undo

Every edit goes in as typing would (`insertText` over the selection), so the browser’s undo takes it back. Where that isn’t available the editor sets the text directly and sends an `input` event, so `onValueChange` and `onChange` still hear it, controlled or not.

### Preview and forms

Without `renderPreview` there is no switch. With it, Preview hides the textarea, which stays mounted and still submits its `name`, and shows your renderer’s output in its place, at the field’s height (at least, with `autosize`). If the browser finds the textarea invalid on submit while it is hidden, the editor goes back to Write so the reader can fix it.

### Images

The image tool shows only with `onImage`. Pressing it calls `onImage`, which may open your picker or upload and return a promise; the button is busy meanwhile. It resolves with `{ url, alt? }`, inserted at the caret as `![alt](https://…)` with the alt text’s brackets escaped and the URL’s spaces and parentheses encoded; the selection, if any, is the alt text when `alt` is left out, and with no alt text at all the caret waits in the brackets for one. Null inserts nothing.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Prose](Prose.md): Styles for rendered markdown or HTML.

## Styles

Classes: `sl-markdown-editor`, `sl-markdown-editor-bar`, `sl-markdown-editor-field`, `sl-markdown-mode`, `sl-markdown-preview`, `sl-markdown-preview-empty`, `sl-markdown-tip`, `sl-markdown-tip-keys`, `sl-markdown-toolbar`, `sl-markdown-toolbar-separator`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-control-sm`, `--sl-danger`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-focus-ring-width`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-line`, `--sl-line-field`, `--sl-markdown-editor-rows`, `--sl-muted`, `--sl-radius-small`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
