import { DiffView, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const before = `import { plural } from './plural'

const units = [
  { name: 'day', seconds: 86400 },
  { name: 'hour', seconds: 3600 },
  { name: 'minute', seconds: 60 },
]

/* Rounds down to the largest unit
   that fits, in whole units. */
export function formatDuration(seconds: number) {
  for (const unit of units) {
    if (seconds >= unit.seconds) {
      const count = Math.floor(seconds / unit.seconds)
      return \`\${count} \${plural(unit.name, count)}\`
    }
  }
  return 'just now'
}

export function formatAgo(seconds: number) {
  return \`\${formatDuration(seconds)} ago\`
}
`

const after = `import { plural } from './plural'

const units = [
  { name: 'week', seconds: 604800 },
  { name: 'day', seconds: 86400 },
  { name: 'hour', seconds: 3600 },
  { name: 'minute', seconds: 60 },
]

/* Rounds to the nearest unit
   that fits, in whole units. */
export function formatDuration(seconds: number, locale = 'en') {
  for (const unit of units) {
    if (seconds >= unit.seconds) {
      const count = Math.round(seconds / unit.seconds)
      return \`\${count} \${plural(unit.name, count, locale)}\`
    }
  }
  return 'just now'
}

export function formatAgo(seconds: number) {
  return \`\${formatDuration(seconds)} ago\`
}
`

// A TypeScript file's change with the layout toggle: the changed words
// marked, the unchanged tail folded, and the bar's buttons (or Alt+↓ in the
// body) stepping from change to change.
function Demo() {
  return <Stack gap={10}>
    <DiffView before={before} after={after} language="ts" title="src/format.ts" layoutToggle maxHeight={420} />
    <Text variant="hint">Alt+↓ and Alt+↑ in the diff move between changes; the folded lines open in place.</Text>
  </Stack>
}

// DiffView: a line diff of two texts, or of hunks you already have, unified or split.
const page: DocPage = {
  Demo,
  usage: `import { Button, Checkbox, DiffView, PlusIcon, type DiffHunk, type DiffViewLayout } from '@tutn/slant'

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
    aria-label={\`Comment on line \${line.newNumber ?? line.oldNumber}\`} onClick={() => openThread(index)}>
    <PlusIcon size={14} />
  </Button>}
  renderLineAfter={(line, index) => threads[index] && <CommentThread comments={threads[index]} />} />`,
  components: ['DiffView'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes reach the root <div>. The body (the scrolling region) is named by label or the title.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the bar (header, previous and next change, layout), then the body, then each line action, fold button and control under a line, in reading order' },
    { keys: 'Alt+↓ / Alt+↑', does: 'in the body, moves to the next or previous change: from the line holding focus, else from the current change. Left alone inside an input, textarea or contenteditable, such as a comment box under a line' },
    { keys: 'Enter / Space', does: 'on a fold, shows the unchanged lines it holds and moves focus to the first of them; on Previous change or Next change, moves to that change' },
    { keys: '← → (on the layout toggle)', does: 'switches between Unified and Split' },
    { keys: '← → ↑ ↓ / PageUp / PageDown', does: 'on the body, scrolls it when it overflows' },
  ],
  a11y: [
    'The body is a focusable region named by `label`, or the title when it is a string (a title that is a node names it through `aria-labelledby`), so a keyboard can scroll it. Without either it is still focusable, but unnamed: give it one.',
    'Line numbers and the +/− signs are `aria-hidden`, and left out of a selection. Each added or removed line starts with a visually hidden “Added” or “Removed” (`messages.diffAdded`, `diffRemoved`), so a screen reader hears what changed line by line; changed words are `<mark>` elements.',
    'Split, an unchanged line shows on both sides; the old copy is `aria-hidden`, so it is read once.',
    'The totals in the bar are `aria-hidden` and read as one sentence instead (`messages.diffStats`, “4 lines added, 2 removed”).',
    'Moving to a change focuses its first line (rows are `tabIndex` −1), scrolls it into view, marks it `data-current` and says “Change 2 of 5” (`messages.diffChangeOf`) through the root’s polite announcer. The bar’s buttons disable at the first and last change.',
    'A line action sits in the line’s gutter, hidden until the row is hovered or holds focus (always shown on touch screens), but it is in the tab order and the accessibility tree all along: name it after its line, as the usage does.',
    'Added and removed lines use the success and danger soft tints with the text colour; on them, and on a changed word’s stronger tint, the token colours lean towards the text colour, so every theme keeps 4.5:1, Paper included.',
  ],
  notes: <>
    <h3>Two texts or hunks</h3>
    <p>Given <code>before</code> and <code>after</code>, DiffView diffs them by line (a Myers diff, with marks on the words that changed inside a changed line when the two share enough of their text), keeps <code>context</code> unchanged lines around each change, and folds every other unchanged run behind a button reading “Show 12 unchanged lines”. A fold opens in place and focus moves to its first line. Given <code>hunks</code> (from your own patch parser or a server: each a start and length per side and its <code>DiffLine</code>s), it shows them as they are: lines without numbers are numbered from their hunk’s start, and the lines between two hunks, counted from the numbers, read “12 unchanged lines” as plain text, since there is nothing to show. With neither, or nothing changed, the body reads “No changes”.</p>
    <h3>Highlighting</h3>
    <p>The same tokenizer as CodeBlock’s, for <code>ts</code>, <code>tsx</code>, <code>js</code>, <code>jsx</code>, <code>swift</code>, <code>css</code>, <code>json</code>, <code>html</code>, <code>bash</code> and <code>sh</code>. With two texts, each is highlighted whole and each line takes its own side’s runs, so a block comment or template string that spans lines stays one; hunks are highlighted a line at a time. Word marks cut through the runs, so a changed word inside a string keeps the string’s colour.</p>
    <h3>Layouts</h3>
    <p>Unified shows each line once, with its old and new numbers and a sign. Split shows the old text beside the new, two equal halves that scroll sideways together; a change pairs its removed and added lines by position and pads the shorter side. Both keep every line’s <code>index</code>, its current change and its opened folds, and content under a line stays mounted across a switch, so a half-written comment survives it. <code>wrap</code> wraps long lines instead of scrolling sideways; <code>maxHeight</code> caps the body.</p>
    <h3>Line actions and content under a line</h3>
    <p><code>renderLineAction</code> is called for each line on show and its node sits in the gutter, one line tall: a taller button overhangs the row rather than growing it. <code>renderLineAfter</code> is called for every line; a node gets a full-width row under its line, at the body’s visible width however far the code scrolls, in the page’s direction and type. Both get the <code>DiffLine</code> (its type, text, old and new numbers) and its index.</p>
    <h3>Direction</h3>
    <p>Code reads left to right in every language, so the body is always <code>dir="ltr"</code>, numbers on the left. The bar follows the page, and so do the words of the page’s own inside the body: folds, counts, “No changes” and the content under a line.</p>
  </>,
  related: ['code-block', 'field-diff', 'segmented', 'terminal'],
}

export default page
