# DiffView

A line diff of two texts, or of hunks already cut, unified or split, with the changed words marked, light highlighting, folded unchanged runs, +/− totals and keys from change to change. Numbers and signs are hidden from screen readers; each changed line starts with a hidden "Added" or "Removed". The code is always left to right; the bar follows the page. The ref, className, style and other attributes go on the root.

```tsx
import { DiffView } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [Diff view](https://tutn.io/lab/slant/docs/diff-view)
- Source: [react/src/content/DiffView.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/DiffView.tsx)

## Usage

```tsx
import { Button, Checkbox, DiffView, PlusIcon, type DiffHunk, type DiffViewLayout } from '@tutn/slant'

// Two texts, diffed by line: the changed words marked, three unchanged lines
// kept around each change, and the rest folded behind a button.
<DiffView before={oldSource} after={newSource} language="ts" title="src/app.ts" />

// Hunks you already have, from a patch parser: the lines between them show
// as counts. With no string title, label names the body.
const hunks: DiffHunk[] = parsePatch(patch)
<DiffView hunks={hunks} layout="split" label="Changes to notes.md" />

// Uncontrolled layout, with a Unified/Split toggle in the bar…
<DiffView before={a} after={b} layoutToggle defaultLayout="split" />

// …or controlled: you hold it, say to keep the reader's choice.
const [layout, setLayout] = useState<DiffViewLayout>('unified')
<DiffView before={a} after={b} layoutToggle layout={layout} onLayoutChange={setLayout} />

// More context, no folding at all, or none of the bar's extras.
<DiffView before={a} after={b} context={10} />
<DiffView before={a} after={b} context={Infinity} stats={false} navigation={false} />

// Line comments: a button in each line's gutter, and the thread under its
// line. index is the line's place in the whole diff, the same in both
// layouts and whatever is folded, so it keys the comments. A line with a
// thread is never folded away.
const [threads, setThreads] = useState<Record<number, Comment[]>>({})
<DiffView before={a} after={b} title="src/app.ts"
  header={<Checkbox>Viewed</Checkbox>}
  renderLineAction={(line, index) => <Button size="sm" variant="ghost" icon
    aria-label={`Comment on line ${line.newNumber ?? line.oldNumber}`} onClick={() => openThread(index)}>
    <PlusIcon size={14} />
  </Button>}
  renderLineAfter={(line, index) => threads[index] && <CommentThread comments={threads[index]} />} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `DiffView`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `before` | `string` | — | The old text, diffed line by line against `after`. Leave it out for a new file. |
| `after` | `string` | — | The new text. Leave it out for a deleted file. |
| `hunks` | `readonly DiffHunk[]` | — | Hunks already cut, from a patch parser or a server, instead of `before` and `after` (which are then ignored). The unchanged lines between them are counted from their line numbers and shown as a count, not lines. |
| `language` | `string` | — | The language, for highlighting: ts, tsx, js, jsx, swift, css, json, html, bash and sh are highlighted; anything else is plain. |
| `highlight` | `boolean` | `true` | Lightly highlights comments, strings, keywords, numbers and attributes, as CodeBlock does. |
| `title` | `ReactNode` | — | The bar's title: a file name, say. |
| `header` | `ReactNode` | — | Controls in the bar after the title and totals, such as a "Viewed" checkbox. |
| `label` | `string` | `the title, when it is a string; a title that is a node names the body through aria-labelledby` | The body's accessible name. |
| `layout` | `DiffViewLayout` | — | Unified (one column, old and new numbers) or split (old beside new). Pass it to control the layout. |
| `defaultLayout` | `DiffViewLayout` | `'unified'` | The layout an uncontrolled view starts with. |
| `onLayoutChange` | `(layout: DiffViewLayout) => void` | — | Called with the new layout when the toggle changes it. |
| `layoutToggle` | `boolean` | `false` | Shows a Unified/Split toggle in the bar. |
| `context` | `number` | `3` | With `before` and `after`, how many unchanged lines show around each change; the rest fold behind a button. |
| `lineNumbers` | `boolean` | `true` | Numbers the lines, old and new. |
| `wordMarks` | `boolean` | `true` | Marks the words that changed inside a changed line. |
| `stats` | `boolean` | `true` | Shows the +added and −removed totals in the bar. |
| `navigation` | `boolean` | `true` | Shows previous and next change buttons in the bar (Alt+↑ and Alt+↓ in the body do the same). |
| `wrap` | `boolean` | `false` | Wraps long lines instead of scrolling sideways. |
| `maxHeight` | `number` | — | The height in pixels at which the body starts to scroll. |
| `renderLineAction` | `(line: DiffLine, index: number) => ReactNode` | — | A control for one line, such as a "Comment" button, drawn in the line's gutter: shown while the row is hovered or holds focus, and always in the tab order. Called for each line on show. `index` is the line's place in the whole list (from `before`/`after`, or every hunk's lines in order), the same in both layouts and whatever is folded, so it can key comments. |
| `renderLineAfter` | `(line: DiffLine, index: number) => ReactNode` | — | Content under a line, across the full width: a comment thread, say. Called for every line; a line that gets a node is never folded away. `index` is the same as `renderLineAction`'s. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes reach the root <div>. The body (the scrolling region) is named by label or the title. |

## Notes

### Two texts or hunks

Given `before` and `after`, DiffView diffs them by line (a Myers diff, with marks on the words that changed inside a changed line when the two share enough of their text), keeps `context` unchanged lines around each change, and folds every other unchanged run behind a button reading “Show 12 unchanged lines”. A fold opens in place and focus moves to its first line. Given `hunks` (from your own patch parser or a server: each a start and length per side and its `DiffLine`s), it shows them as they are: lines without numbers are numbered from their hunk’s start, and the lines between two hunks, counted from the numbers, read “12 unchanged lines” as plain text, since there is nothing to show. With neither, or nothing changed, the body reads “No changes”.

### Highlighting

The same tokenizer as CodeBlock’s, for `ts`, `tsx`, `js`, `jsx`, `swift`, `css`, `json`, `html`, `bash` and `sh`. With two texts, each is highlighted whole and each line takes its own side’s runs, so a block comment or template string that spans lines stays one; hunks are highlighted a line at a time. Word marks cut through the runs, so a changed word inside a string keeps the string’s colour.

### Layouts

Unified shows each line once, with its old and new numbers and a sign. Split shows the old text beside the new, two equal halves that scroll sideways together; a change pairs its removed and added lines by position and pads the shorter side. Both keep every line’s `index`, its current change and its opened folds, and content under a line stays mounted across a switch, so a half-written comment survives it. `wrap` wraps long lines instead of scrolling sideways; `maxHeight` caps the body.

### Line actions and content under a line

`renderLineAction` is called for each line on show and its node sits in the gutter, one line tall: a taller button overhangs the row rather than growing it. `renderLineAfter` is called for every line; a node gets a full-width row under its line, at the body’s visible width however far the code scrolls, in the page’s direction and type. Both get the `DiffLine` (its type, text, old and new numbers) and its index.

### Direction

Code reads left to right in every language, so the body is always `dir="ltr"`, numbers on the left. The bar follows the page, and so do the words of the page’s own inside the body: folds, counts, “No changes” and the content under a line.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves through the files, the Viewed box, the change buttons and the layout toggle, the diff and each line's comment button, then Send round |
| Enter / Space | opens the focused file, opens a line's comment box, or ticks Viewed |
| Alt + ↓ / Alt + ↑ | in the diff, moves to the next or previous change |
| ⌘ / Ctrl + Enter | in a comment box, adds the comment |
| Escape | in a comment box, cancels it; in the dialog, closes it without sending |
| ← / → | switches between Unified and Split on the layout toggle |

## Accessibility

- Each file is a button whose name carries its path, its totals ("9 added, 3 removed"), its drafts and whether it is reviewed; the progress bar reads "1 of 4 files".
- Every line's comment button is in the tab order and named after its line ("Comment on line 12", "Comment on removed line 7"). The comment box takes focus when it opens, and focus goes back to the line's button after Add comment, Cancel, Escape or Delete.
- Until there is a draft or every file is viewed, Send round is `aria-disabled` and described by the line that says why. In the alert dialog, Cancel takes focus first, and focus returns to Send round when it closes.
- Each comment added or deleted, file viewed and round sent is read out through a polite status line.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Checkbox](Checkbox.md): A checkbox: a visually hidden native input inside a <label>, drawn as the slanted square, with its label and description beside it.

## Lab recipes

- [Code review](https://tutn.io/lab/code-review): One review round of a four-file change: a list of changed files with their totals, the open file's diff, comments under its lines, and Send round, which asks first. SwiftUI twin: `CodeReview`.

## Styles

Classes: `sl-code-token`, `sl-diff`, `sl-diff-action`, `sl-diff-after`, `sl-diff-after-content`, `sl-diff-bar`, `sl-diff-block`, `sl-diff-body`, `sl-diff-code`, `sl-diff-empty`, `sl-diff-fold`, `sl-diff-fold-row`, `sl-diff-gap`, `sl-diff-gap-text`, `sl-diff-header`, `sl-diff-line`, `sl-diff-mark`, `sl-diff-nav`, `sl-diff-number`, `sl-diff-rows`, `sl-diff-said`, `sl-diff-side`, `sl-diff-sign`, `sl-diff-stat`, `sl-diff-stats`, `sl-diff-title`, `sl-diff-tools`, `sl-sr`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-control-sm`, `--sl-danger`, `--sl-danger-soft`, `--sl-diff-digits`, `--sl-duration-fast`, `--sl-focus-ring-width`, `--sl-font-mono`, `--sl-font-sans`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xs`, `--sl-success`, `--sl-success-soft`, `--sl-surface`, `--sl-surface-2`, `--sl-text`, `--sl-warning`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
