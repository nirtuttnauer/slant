import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Field, MarkdownEditor, Prose, Stack, Text, proseComponents } from '@tutn/slant'
import type { DocPage } from '../types'

const draft = `## Sign-up form

The form is **ready for review**. What changed:

- The password rules have their own copy
- Submit waits for the server, then says so

Run \`npm test\` before you merge.`

// The preview is yours: react-markdown, drawn in Prose's styles, with code
// fences as CodeBlocks.
const preview = (text: string) => <Prose size="sm"><ReactMarkdown components={proseComponents}>{text}</ReactMarkdown></Prose>

// An uncontrolled editor in a Field with Write/Preview and the image tool,
// and a small controlled comment box with four tools.
function Demo() {
  const [comment, setComment] = useState('')
  return <Stack gap={18} style={{ maxWidth: 560 }}>
    <Field>
      <Field.Label>Hand-off notes</Field.Label>
      <MarkdownEditor name="notes" defaultValue={draft} renderPreview={preview}
        onImage={() => ({ url: '/brand/buddy-wave.svg', alt: 'Pixel buddy waving' })} />
      <Field.Description>Select some text and press a tool, or its shortcut. Preview shows it rendered.</Field.Description>
    </Field>
    <Stack gap={6}>
      <MarkdownEditor label="Comment" size="sm" rows={3} tools={['bold', 'italic', 'code', 'link']} placeholder="Leave a comment"
        value={comment} onValueChange={setComment} />
      <Text variant="hint">{comment.trim() ? `${comment.length} characters of markdown.` : 'Controlled, with four tools and no preview.'}</Text>
    </Stack>
  </Stack>
}

// MarkdownEditor: a markdown textarea with a formatting toolbar and a preview you render.
const page: DocPage = {
  Demo,
  usage: `import ReactMarkdown from 'react-markdown'
import { Field, MarkdownEditor, Prose, proseComponents } from '@tutn/slant'

// Uncontrolled, in a Field: the label names the textarea, which submits
// \`name\` with its form in either mode. The preview is your renderer's.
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
<MarkdownEditor ref={bodyRef} label="Prompt" autosize rows={3} maxRows={12} mono />`,
  components: ['MarkdownEditor'],
  props: [
    { name: '…rest', type: 'TextareaProps', description: 'The ref, name, placeholder, rows (6 by default), autosize, maxRows, mono, invalid, onChange, onKeyDown and every other textarea attribute reach the <textarea>, with the Field wiring; className and style go on the frame around the toolbar and the field.' },
  ],
  keyboard: [
    { keys: 'Mod+B / Mod+I / Mod+K', does: 'in the field, bold, italic or link over the selection (⌘ on a Mac, Ctrl elsewhere), while that tool is in the toolbar' },
    { keys: 'Tab', does: 'reaches the toolbar once (the tool last used, else the first), then the Write/Preview switch, then the field' },
    { keys: '← →', does: 'on a tool, the previous or next tool, wrapping at the ends; swapped under right-to-left text' },
    { keys: 'Home / End', does: 'on a tool, the first or the last tool' },
    { keys: 'Enter / Space', does: 'on a tool, applies it and puts focus back in the field with the new selection' },
    { keys: '← → on the switch', does: 'chooses Write or Preview; choosing Write puts focus in the field' },
  ],
  a11y: [
    'The toolbar is `role="toolbar"`, named by `messages.markdownToolbar` (“Formatting”) and `aria-controls` the textarea. It is one tab stop, as the APG toolbar is.',
    'Each tool is an icon button named from the root’s messages (`markdownBold`, `markdownBulletList` and so on). Bold, Italic and Link carry `aria-keyshortcuts`, and every tool’s Tooltip reads its name and, for those three, the key caps.',
    'A tool returns focus to the textarea with the new selection, so typing carries on and a screen reader stays in the text. A pointer press on a tool never takes focus from the field at all.',
    'The textarea is named by a Field label, `aria-labelledby` or `label`, in that order, and takes the Field’s description, error, invalid, required, disabled and read-only states.',
    'The switch is a Segmented named `messages.markdownMode` (“Editor mode”). The preview is a region named `messages.markdownPreview` (“Preview”), in the tab order only while it scrolls; blank text reads `messages.markdownNothingToPreview`. While previewing, disabled or read-only, the tools are disabled.',
  ],
  notes: <>
    <h3>Insertion</h3>
    <p>Each tool works on the selection. Bold wraps it in <code>**</code>, Italic in <code>_</code>, Code in backticks (one more than the longest run inside), and the text stays selected; with no selection the marks go in at the caret with the caret between them. Spaces at the selection’s ends stay outside the marks. Pressing a wrap tool on text already inside its marks, or on a selection that holds them, takes them off, so each tool toggles.</p>
    <p>Code over several lines fences the whole lines. Link writes <code>[selection]()</code> with the caret in the parentheses for the URL; with no selection, <code>[]()</code> with the caret in the brackets; a selected URL becomes the target with the caret in the brackets for its text; a selected link, or a link’s text, goes back to plain text. Bulleted list, Numbered list and Quote put <code>- </code>, <code>1. </code>, <code>2. </code>… or <code>&gt; </code> on every line the selection touches, and take them off when every line already has them. In a list, blank lines stay blank; in a quote they become <code>&gt;</code>, so it stays one quote. A bullet replaces a number, and a number a bullet.</p>
    <h3>Undo</h3>
    <p>Every edit goes in as typing would (<code>insertText</code> over the selection), so the browser’s undo takes it back. Where that isn’t available the editor sets the text directly and sends an <code>input</code> event, so <code>onValueChange</code> and <code>onChange</code> still hear it, controlled or not.</p>
    <h3>Preview and forms</h3>
    <p>Without <code>renderPreview</code> there is no switch. With it, Preview hides the textarea, which stays mounted and still submits its <code>name</code>, and shows your renderer’s output in its place, at the field’s height (at least, with <code>autosize</code>). If the browser finds the textarea invalid on submit while it is hidden, the editor goes back to Write so the reader can fix it.</p>
    <h3>Images</h3>
    <p>The image tool shows only with <code>onImage</code>. Pressing it calls <code>onImage</code>, which may open your picker or upload and return a promise; the button is busy meanwhile. It resolves with <code>{'{ url, alt? }'}</code>, inserted at the caret as <code>![alt](https://…)</code> with the alt text’s brackets escaped and the URL’s spaces and parentheses encoded; the selection, if any, is the alt text when <code>alt</code> is left out, and with no alt text at all the caret waits in the brackets for one. Null inserts nothing.</p>
  </>,
  related: ['prose', 'textarea', 'field', 'toolbar', 'segmented', 'prompt-input'],
}

export default page
