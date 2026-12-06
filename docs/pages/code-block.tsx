import { useId, useState } from 'react'
import { CodeBlock, Row, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const composer = `import { useState, type FormEvent } from 'react'
import { Button, Input, Row } from '@tutn/slant'

// Sends the trimmed draft, then clears the field.
export function Composer({ onSend }: { onSend: (text: string) => void }) {
  const [draft, setDraft] = useState('')
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim()) onSend(draft.trim())
    setDraft('')
  }
  return <Row as="form" onSubmit={send}>
    <Input value={draft} onChange={event => setDraft(event.target.value)} aria-label="Message" placeholder="Ask the assistant…" />
    <Button type="submit" variant="primary">Send</Button>
  </Row>
}`

// The send handler alone, lines 7 to 11 of the file.
const excerpt = composer.split('\n').slice(6, 11).join('\n')

// A TSX file with switches for line numbers and wrapping (the wrap toggle in
// its bar follows the same state), an excerpt numbered from its place in the
// file, and a one-line install command named by its language.
function Demo() {
  const id = useId()
  const [numbered, setNumbered] = useState(false)
  const [wrapped, setWrapped] = useState(false)
  return <Stack gap={14}>
    <CodeBlock code={composer} language="tsx" title="Composer.tsx" lineNumbers={numbered} wrap={wrapped} onWrapChange={setWrapped} wrapToggle maxHeight={260} />
    <CodeBlock code={excerpt} language="tsx" title="Composer.tsx, lines 7–11" lineNumbers startLine={7} />
    <CodeBlock code="npm i @tutn/slant" language="bash" />
    <Row gap={18}>
      <Row gap={10}>
        <Switch size="sm" checked={numbered} onCheckedChange={setNumbered} aria-labelledby={`${id}-numbers`} />
        <Text id={`${id}-numbers`} variant="hint">Line numbers</Text>
      </Row>
      <Row gap={10}>
        <Switch size="sm" checked={wrapped} onCheckedChange={setWrapped} aria-labelledby={`${id}-wrap`} />
        <Text id={`${id}-wrap`} variant="hint">Wrap long lines</Text>
      </Row>
    </Row>
  </Stack>
}

// CodeBlock: source with light highlighting, a language label and a copy button.
const page: DocPage = {
  Demo,
  usage: `import { CodeBlock, Message } from '@tutn/slant'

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
</Message>`,
  components: ['CodeBlock'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes reach the root <div>; preProps reach the <pre>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the controls in the bar (the header’s, the wrap toggle, then Copy), then to the code' },
    { keys: 'Enter / Space', does: 'on Copy, copies the source; on the wrap toggle, wraps or unwraps the lines' },
    { keys: '← → ↑ ↓', does: 'on the code, scrolls it when it overflows' },
    { keys: 'PageUp / PageDown / Home / End', does: 'on the code, scrolls it a screen at a time, or to either end' },
  ],
  a11y: [
    'The copy button reads “Copy” and is named by `copyLabel` (`messages.copyCode`, “Copy code”); keep the visible word in any label you pass. After a copy it reads and is named “Copied” (`messages.copied`) for 1.6 seconds, keeping focus, and the root’s polite announcer says it too. If the clipboard refuses, nothing changes and nothing is announced.',
    'Copy writes the source, trailing whitespace trimmed, never the line numbers. The numbers are `aria-hidden` and left out of a selection, so copying the code by hand leaves them out too.',
    'The `<pre>` is in the tab order (`tabIndex` 0), so a keyboard can scroll code that overflows; its focus ring is drawn inside the frame.',
    'Highlighting is colour only, on spans marked `data-token`, and every token colour holds 4.5:1 against the block’s background in every theme. A screen reader reads the code as plain text.',
    'The wrap toggle is an icon button named `messages.codeWrap` (“Wrap lines”) whose `aria-pressed` says whether the lines wrap; pressing it keeps focus on it.',
  ],
  notes: <>
    <h3>Highlighting</h3>
    <p>A small tokenizer, with no dependencies, marks comments, strings, keywords, attributes and numbers, with keywords for each language: TypeScript and JavaScript (<code>ts</code>, <code>tsx</code>, <code>js</code>, <code>jsx</code>) and <code>swift</code>, then lighter rules for <code>css</code>, <code>json</code>, <code>html</code> and the shell (<code>bash</code>, <code>sh</code>: the command, its flags and variables). Any other language, or <code>highlight={'{false}'}</code>, shows plain text. It gives the same markup on the server and in the browser, so a prerendered page hydrates cleanly.</p>
    <h3>Line numbers</h3>
    <p><code>lineNumbers</code> numbers the lines from 1, or from <code>startLine</code> for a snippet cut from a longer file, so the numbers match the file. The number column is as wide as its widest number, the numbers end-aligned, so a snippet crossing from 9 to 10 keeps its code in one straight column. Without <code>lineNumbers</code>, <code>startLine</code> does nothing.</p>
    <h3>Wrapping</h3>
    <p><code>wrap</code> breaks long lines instead of scrolling sideways; numbered, a wrapped line keeps its number at the top. It works like any Slant state: pass <code>wrap</code> to control it, with <code>onWrapChange</code> to hear the toggle, or <code>defaultWrap</code> to let the block keep its own. <code>wrapToggle</code> puts the toggle in the bar, before Copy, for the reader to choose.</p>
    <h3>Direction</h3>
    <p>Code reads left to right in every language, so the <code>&lt;pre&gt;</code> is always <code>dir="ltr"</code>, line numbers on the left. The bar follows the page: under <code>dir="rtl"</code> the title starts on the right and Copy sits on the left.</p>
  </>,
  related: ['message', 'thread', 'prompt-input', 'terminal'],
}

export default page
