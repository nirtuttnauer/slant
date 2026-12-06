import { Segmented, Stack, Terminal, Text } from '@tutn/slant'
import { useState } from 'react'
import type { DocPage } from '../types'

// A test run as a test runner prints it: SGR colour codes, PASS and FAIL on coloured backgrounds.
const sgr = (codes: string) => `\u001b[${codes}m`
const pass = `${sgr('42;30')} PASS ${sgr('0')}`
const testRun = [
  `${sgr('1')}> field-notes@1.4.0 test${sgr('22')}`,
  '',
  ...['notes', 'tags', 'search', 'export', 'theme', 'drafts', 'links', 'calendar', 'import', 'settings', 'history']
    .map((file, index) => `${pass} src/${file}.test.ts ${sgr('2')}(${6 + index} tests) ${12 + index * 3} ms${sgr('22')}`),
  `${sgr('41;37')} FAIL ${sgr('0')} src/sync.test.ts > retries a dropped connection`,
  `  ${sgr('31')}AssertionError: expected 2 to be 3${sgr('39')}`,
  `  ${sgr('32')}- Expected  3${sgr('39')}`,
  `  ${sgr('31')}+ Received  2${sgr('39')}`,
  '',
  `Test Files  ${sgr('1;31')}1 failed${sgr('0')} | ${sgr('1;32')}11 passed${sgr('0')} (12)`,
  `     Tests  ${sgr('1;31')}1 failed${sgr('0')} | ${sgr('1;32')}87 passed${sgr('0')} (88)`,
].join('\n')

const snippets = {
  shell: { title: 'Inspect a working tree', code: 'git status --short\ngit diff --stat', exitCode: 0 },
  test: { title: 'npm test', code: testRun, exitCode: 1 },
  json: { title: 'notes.json', code: '{\n  "name": "Field Notes",\n  "theme": "sage",\n  "draft": true\n}', exitCode: undefined },
} as const
const options = [{ value: 'shell', label: 'Shell' }, { value: 'test', label: 'Test run' }, { value: 'json', label: 'JSON' }] as const

function Demo() {
  const [source, setSource] = useState<keyof typeof snippets>('test')
  const snippet = snippets[source]
  return <Stack gap={16}>
    <Segmented options={options} value={source} onValueChange={setSource} label="Example source" size="sm" />
    <Terminal title={snippet.title} code={snippet.code} exitCode={snippet.exitCode} fold={{ head: 4, tail: 7 }} />
    <Text variant="hint">Copy writes the text and line breaks, folded lines included, without the colour codes. The panel displays output; it never runs it.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Terminal } from '@tutn/slant'

<Terminal title="Working tree" code={'git status --short\\ngit diff --stat'} />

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

.source-preview { --sl-terminal-max-height: 16rem; }`,
  components: ['Terminal'],
  props: [
    { name: '…rest', type: "Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'>", description: 'className, style, other attributes and the ref go on the outer div.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to Copy, then to the output when it scrolls, then to the fold button' },
    { keys: 'Enter / Space', does: 'on Copy, copies the text; on the fold button, shows the hidden lines or folds them again' },
    { keys: '← → ↑ ↓', does: 'on the output, scrolls it when it overflows' },
  ],
  notes: <>
    <h3>Source as text</h3>
    <p>Terminal shows a command, configuration file or log with Slant's monospace type and a small pixel in the header. <code>code</code> is plain text: indentation and line breaks are preserved, HTML is escaped, and nothing is executed. Output reads left to right under <code>dir="rtl"</code> too, while the header follows the page. Compose multiple snippets with <a href="/lab/slant/docs/segmented">Segmented</a> or <a href="/lab/slant/docs/tabs">Tabs</a>.</p>
    <h3>ANSI colour</h3>
    <p>Output from a test runner or a build tool keeps its colour. SGR sequences (<code>ESC[…m</code>) set the eight colours (30–37 and the bright 90–97), their backgrounds (40–47, 100–107), bold, dim, italic, underline and inverse, and their resets (0, 22, 23, 24, 27, 39, 49). Each colour is a theme token, so the output follows the theme: black and white are the muted and body text, red, green and yellow the danger, success and warning colours, blue the accent, and magenta and cyan chart colours mixed toward the text. The bright colours take the same tokens. 256-colour (<code>38;5;n</code>) and truecolor (<code>38;2;r;g;b</code>) take the nearest of the eight: a grey becomes black or white by its lightness, any other colour the nearest hue. A background is the colour's soft tint with body text on it, whatever the foreground; inverse draws the page background on the foreground colour; dim is the muted text on a run with no colour. Every other escape (cursor moves, line erases, OSC titles and links, charset switches) is removed. Source without escapes renders as it always has, and <code>ansi={'{false}'}</code> shows the escapes as raw text.</p>
    <h3>Exit code</h3>
    <p><code>exitCode</code> adds a monospace badge to the header, “Exit code 0” in the success tone for a clean exit and in the danger tone for anything else (<code>messages.terminalExitCode</code>).</p>
    <h3>Folding</h3>
    <p><code>fold</code> keeps long output short: with more than <code>head</code> + <code>tail</code> + 1 lines (20 and 20 by default; a final line break doesn't count), the first <code>head</code> and last <code>tail</code> lines show around a button that reads “Show 12 hidden lines”. Pressed, the lines appear below it and it reads “Fold the output”. The button stays where it is, so focus and the pointer stay on it, and it keeps to the start of the viewport while the output scrolls sideways. <code>expanded</code>, <code>defaultExpanded</code> and <code>onExpandedChange</code> control it.</p>
    <h3>Copying</h3>
    <p>The copy button writes the whole text, folded lines included and escapes removed (with <code>ansi={'{false}'}</code>, exactly the supplied string), using the browser clipboard API. Success is reported only after the write resolves. If permission is denied or the API is unavailable, an inline message asks the reader to select and copy the code manually. Set <code>copy={'{false}'}</code> to remove the action.</p>
    <h3>Scrolling and keyboard access</h3>
    <p>Long lines scroll horizontally instead of widening the page. The viewport becomes keyboard-focusable only when its content overflows. <code>--sl-terminal-max-height</code> limits long output to <code>20rem</code> by default; the viewport uses Slant's <a href="/lab/slant/docs/scroll-area">ScrollArea</a>.</p>
  </>,
  a11y: [
    'The code viewport is named by the title and joins the tab order only when scrolling is needed.',
    'Copy has a visible label; a polite status region announces success or a useful failure message.',
    'Colour is never the only signal: the text reads the same without it. Every ANSI colour is a token that holds 4.5:1 against the terminal in every theme, Paper included, and a coloured background always carries body text.',
    'The exit code is text in its badge (“Exit code 1”), not only a colour.',
    'The fold button is a real button with `aria-expanded`, named by its text: `messages.terminalShowLines(n)` while folded, `messages.terminalFoldLines` while open. It is left out of a selection, so copying the output by hand skips it.',
  ],
  related: ['code-block', 'scroll-area', 'tabs', 'segmented'],
}

export default page
