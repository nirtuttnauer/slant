import { useRef, useState } from 'react'
import { CopyButton, Row, Stack, Text, Textarea } from '@tutn/slant'
import type { DocPage } from '../types'

const runId = 'run_8f2c41d0'

// An ID with an icon-only copy beside it, a copy with text, and one that
// reads an editable prompt at the moment of the press, with a fallback.
function Demo() {
  const prompt = useRef<HTMLTextAreaElement>(null)
  const [copies, setCopies] = useState(0)
  return <Stack gap={14}>
    <Row gap={6}>
      <Text variant="mono">{runId}</Text>
      <CopyButton value={runId} iconOnly label="Copy run ID" size="sm" variant="ghost" />
    </Row>
    <Textarea ref={prompt} aria-label="Prompt" rows={2} defaultValue="Summarise the failing checks on this run and suggest a fix." />
    <Row>
      <CopyButton getValue={() => prompt.current?.value ?? ''} fallback={prompt} onCopied={() => setCopies(count => count + 1)}
        variant="primary" copiedChildren="Prompt copied">Copy prompt</CopyButton>
      <CopyButton value="npm i @tutn/slant" />
    </Row>
    <Text variant="hint">{copies ? `Prompt copied ${copies === 1 ? 'once' : `${copies} times`}.` : 'Each button says Copied for a moment at the same width, so the row never shifts.'}</Text>
  </Stack>
}

// CopyButton: a Button that copies a value and says so, keeping its width.
const page: DocPage = {
  Demo,
  usage: `import { CopyButton } from '@tutn/slant'

// The copy icon and "Copy", then a check and "Copied" for 1.6 seconds.
<CopyButton value={token} />

// Icon only: the label names it. Any Button variant, tone and size.
<CopyButton value={run.id} iconOnly label="Copy run ID" size="sm" variant="ghost" />

// Read the text at the moment of the press, and hear about each copy.
<CopyButton getValue={() => editor.getValue()} onCopied={() => track('copy')}>Copy prompt</CopyButton>

// Your own words for both states; the button is as wide as the wider.
<CopyButton value={url} copiedChildren="Link copied">Copy link</CopyButton>

// Where the clipboard refuses, select the text that shows the value instead,
// so the reader can copy it themselves.
const field = useRef<HTMLInputElement>(null)
<Input ref={field} readOnly value={token} aria-label="Token" />
<CopyButton value={token} fallback={field} />`,
  components: ['CopyButton'],
  props: [
    { name: '…rest', type: 'ButtonProps', description: 'Every Button prop but asChild and icon (variant, tone, size, loading, fullWidth, disabled) and every button attribute. They, the ref, className and style reach the <button>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the button' },
    { keys: 'Enter / Space', does: 'copies the value; focus stays on the button' },
  ],
  a11y: [
    'A native `<button type="button">`. With text, the text on show is its name: “Copy”, then “Copied”. Both labels are in the button at once, the hidden one `visibility: hidden` and `aria-hidden`, so the name never holds both.',
    'Icon only, `label` names it (“Copy”, `messages.copy`, by default), and while it shows the check its name is “Copied” (`messages.copied`), so the name always matches what is on show.',
    'A copy is announced through the root’s polite announcer: “Copied”, or, when the clipboard refuses, that copying failed, and with a `fallback` that the text is selected instead.',
    'Where the page has no clipboard (served over plain http, say), a tooltip, which is also its description, says so. Without a `fallback` the button is `aria-disabled`, keeps its focus and ignores presses, and the tooltip says “Copying isn’t available here” (`messages.copyUnavailable`). With one it stays pressable, a press selects the fallback’s text and announces that, and the tooltip says so (`messages.copyUnavailableSelect`).',
    'The check and its success colour are never the only sign: the name changes too, and with text, the text. On a primary fill the check keeps the button’s text colour.',
  ],
  notes: <>
    <h3>Value or getValue</h3>
    <p>Give one of the two. <code>value</code> is the text itself; if it changes while the button says Copied, the button goes back to Copy, so it never claims to hold what it copied a moment ago. <code>getValue</code> is called on each press, for text that is costly to keep in props or lives in an editor, and wins over <code>value</code>. <code>onClick</code> runs first, and preventing its default skips the copy.</p>
    <h3>Keeping its width</h3>
    <p>Both labels share one grid cell, so the button is always as wide as the wider of the two and nothing beside it moves when it says Copied. The text starts at the icon, so the shorter label leaves its space at the end. Copied lasts 1.6 seconds, and <code>data-copied</code> is present meanwhile for your own styles.</p>
    <h3>When copying fails</h3>
    <p>A refused copy (a denied permission) changes nothing on the button. With <code>fallback</code>, a ref to the element that shows the value, that element's text is selected (an input's or textarea's value, or any element's contents) and the announcement says so. A password input can't be copied from, so <a href="/lab/slant/docs/secret-input">Secret input</a> passes its input as the fallback only while the value shows.</p>
    <h3>No clipboard at all</h3>
    <p>On a page served without HTTPS the browser has no clipboard, which the button learns once it mounts (on the server it assumes one). Without a <code>fallback</code> it then can't do anything: it is <code>aria-disabled</code>, and its tooltip and description say copying isn't available here. With a <code>fallback</code> it stays pressable: a press runs <code>onClick</code>, selects the fallback's text, announces that the text is selected for the reader to copy, and the tooltip says so up front.</p>
  </>,
  related: ['button', 'code-block', 'secret-input', 'tooltip'],
}

export default page
