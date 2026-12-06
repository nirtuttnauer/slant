import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, CodeBlock, Slant, Stack } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { expectAnnounced } from '../../support/charts'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const counter = `import { useState } from 'react'
import { Button } from '@tutn/slant'

// Counts the clicks, from start.
export function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start)
  return <Button onClick={() => setCount(count + 1)}>Clicked {count} times</Button>
}
`
// What the block shows and copies: the source with its trailing whitespace trimmed.
const source = counter.trimEnd()

const meta = {
  title: 'Slant/Chat/CodeBlock',
  component: CodeBlock,
  tags: ['slant'],
  ...slantStory,
  args: { code: counter, language: 'tsx', title: 'Counter.tsx', onCopied: fn() },
} satisfies Meta<typeof CodeBlock>
export default meta
type Story = StoryObj<typeof meta>

// The text of every token of one kind, in order.
const tokens = (block: Element, kind: string) =>
  Array.from(block.querySelectorAll(`.sl-code-token[data-token="${kind}"]`), token => token.textContent)
const rect = (element: Element) => element.getBoundingClientRect()
const pre = (block: Element) => {
  const element = block.querySelector<HTMLElement>('.sl-code-pre')
  if (!element) throw new Error('No pre in the block')
  return element
}

// Swaps in a stub clipboard (or none) for the length of `run`, then puts the browser's back.
async function withClipboard(clipboard: unknown, run: () => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true })
  try { await run() } finally { Reflect.deleteProperty(navigator, 'clipboard') }
}

// The bar (the title, then Copy) over a focusable, left-to-right pre.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector<HTMLElement>('.sl-code')
    if (!block) throw new Error('No code block')
    await expect(block).toHaveAttribute('data-language', 'tsx')
    await expect(block).not.toHaveAttribute('data-wrap')
    await expect(block).not.toHaveAttribute('data-numbered')
    const bar = block.querySelector('.sl-code-bar')
    await expect(bar?.querySelector('.sl-code-title')).toHaveTextContent('Counter.tsx')
    await expect(within(block).getByRole('button', { name: 'Copy code' })).toHaveTextContent(/^Copy$/)
    const code = pre(block)
    await expect(code).toHaveAttribute('tabindex', '0')
    await expect(code).toHaveAttribute('dir', 'ltr')
    await expect(code.querySelector('code.sl-code-text')).not.toBeNull()
    await expect(code.textContent).toBe(source)
  },
}

const samples = {
  tsx: counter,
  swift: `import SwiftUI

/// Counts the taps.
struct Counter: View {
  @State private var count = 0
  var body: some View {
    Button("Tapped \\(count) times") { count += 1 }
  }
}`,
  css: `/* The card's frame. */
@layer site {
  .card {
    padding: 12px 1.5rem;
    color: #1b1f19;
    border-radius: var(--sl-radius-2);
    font-family: "Inter", sans-serif;
  }
  .card:hover { opacity: .9 !important; }
}`,
  json: `{
  "name": "@tutn/slant",
  "version": "0.11.0",
  "private": false,
  "files": 3,
  "main": null
}`,
  html: `<!-- The card -->
<section class="card" data-tone='accent'>
  <h2>Don't wait</h2>
  <p>Fish &amp; chips</p>
</section>`,
  bash: `# Install, then build
$ npm i --save-dev @tutn/slant && npm run build
echo "Done in $HOME" | tee build.log
for f in *.ts; do wc -l $f; done`,
  text: 'Plain text: no "strings", no // comments, no 42.',
}

// Each language family has its own rules: keywords for TypeScript and Swift,
// lighter ones for CSS, JSON, HTML and the shell, and nothing for anything
// else. Every character lands in one run, so the text is the source exactly.
export const Highlighting: Story = {
  name: 'Highlighting per language',
  render: () => <Stack gap={12}>
    {Object.entries(samples).map(([language, code]) => <CodeBlock key={language} code={code} language={language} data-testid={language} />)}
    <CodeBlock code={counter} language="tsx" highlight={false} title="highlight={false}" data-testid="off" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const [language, code] of Object.entries(samples)) await expect(pre(canvas.getByTestId(language)).textContent).toBe(code.trimEnd())

    const tsx = canvas.getByTestId('tsx')
    await expect(tokens(tsx, 'keyword')).toEqual(['import', 'from', 'import', 'from', 'export', 'function', 'number', 'const', 'return'])
    await expect(tokens(tsx, 'string')).toEqual(["'react'", "'@tutn/slant'"])
    await expect(tokens(tsx, 'comment')).toEqual(['// Counts the clicks, from start.'])
    await expect(tokens(tsx, 'number')).toEqual(['0', '1'])

    const swift = canvas.getByTestId('swift')
    await expect(tokens(swift, 'keyword')).toEqual(['import', 'struct', 'private', 'var', 'var', 'some'])
    await expect(tokens(swift, 'attribute')).toEqual(['@State'])
    await expect(tokens(swift, 'string')).toEqual(['"Tapped \\(count) times"'])
    await expect(tokens(swift, 'comment')).toEqual(['/// Counts the taps.'])
    await expect(tokens(swift, 'number')).toEqual(['0', '1'])

    // Property names, not selectors; lengths and colours, not the digit in a custom property's name.
    const css = canvas.getByTestId('css')
    await expect(tokens(css, 'comment')).toEqual(["/* The card's frame. */"])
    await expect(tokens(css, 'keyword')).toEqual(['@layer', '!important'])
    await expect(tokens(css, 'attribute')).toEqual(['padding', 'color', 'border-radius', 'font-family', 'opacity'])
    await expect(tokens(css, 'number')).toEqual(['12px', '1.5rem', '#1b1f19', '.9'])
    await expect(tokens(css, 'string')).toEqual(['"Inter"'])

    // Keys are attributes, values strings.
    const json = canvas.getByTestId('json')
    await expect(tokens(json, 'attribute')).toEqual(['"name"', '"version"', '"private"', '"files"', '"main"'])
    await expect(tokens(json, 'string')).toEqual(['"@tutn/slant"', '"0.11.0"'])
    await expect(tokens(json, 'keyword')).toEqual(['false', 'null'])
    await expect(tokens(json, 'number')).toEqual(['3'])

    // Tag names without their brackets; an apostrophe in the text is not a string.
    const html = canvas.getByTestId('html')
    await expect(tokens(html, 'comment')).toEqual(['<!-- The card -->'])
    await expect(tokens(html, 'keyword')).toEqual(['section', 'h2', 'h2', 'p', 'p', 'section'])
    await expect(tokens(html, 'attribute')).toEqual(['class', 'data-tone'])
    await expect(tokens(html, 'string')).toEqual(['"card"', "'accent'"])
    await expect(tokens(html, 'number')).toEqual(['&amp;'])

    // The command after a prompt, &&, | or ;, and the shell's keywords; flags and variables.
    const bash = canvas.getByTestId('bash')
    await expect(tokens(bash, 'comment')).toEqual(['# Install, then build'])
    await expect(tokens(bash, 'keyword')).toEqual(['npm', 'npm', 'echo', 'tee', 'for', 'in', 'do', 'done'])
    await expect(tokens(bash, 'attribute')).toEqual(['--save-dev', '-l', '$f'])
    await expect(tokens(bash, 'string')).toEqual(['"Done in $HOME"'])

    // Anything else, or highlight={false}, is plain text.
    await expect(canvas.getByTestId('text').querySelector('.sl-code-token')).toBeNull()
    await expect(canvas.getByTestId('text')).toHaveAttribute('data-language', 'text')
    await expect(canvas.getByTestId('off').querySelector('.sl-code-token')).toBeNull()
    await expect(pre(canvas.getByTestId('off')).textContent).toBe(source)
  },
}

// Enter on Copy writes the trimmed source to the clipboard, says "Copied"
// for about 1.6 seconds (and is named so meanwhile, the name holding the text
// on show), announces it politely and calls onCopied. Tab then reaches the code.
export const Copy: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const writeText = fn(async (_text: string) => {})
    await withClipboard({ writeText }, async () => {
      const button = canvas.getByRole('button', { name: 'Copy code' })
      button.focus()
      await press('{Enter}')
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(source))
      await waitFor(() => expect(button).toHaveTextContent(/^Copied$/))
      await expect(button).toHaveAccessibleName('Copied')
      await expect(button).toHaveFocus()
      await expect(button).toHaveAttribute('data-copied', '')
      await expect(args.onCopied).toHaveBeenCalledTimes(1)
      await expect(args.onCopied).toHaveBeenCalledWith(source)
      await expectAnnounced(canvasElement, 'Copied')
      await waitFor(() => expect(button).toHaveTextContent(/^Copy$/), { timeout: 3000 })
      await expect(button).toHaveAccessibleName('Copy code')
      await expect(button).not.toHaveAttribute('data-copied')
      await press('{Tab}')
      await expect(pre(canvasElement)).toHaveFocus()
    })
  },
}

// A refused clipboard, or none at all, changes nothing: no "Copied", no
// announcement, no onCopied.
export const ClipboardRefused: Story = {
  name: 'Clipboard refused',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Copy code' })
    const refuse = fn((_text: string) => Promise.reject(new DOMException('Denied', 'NotAllowedError')))
    await withClipboard({ writeText: refuse }, async () => {
      button.click()
      await waitFor(() => expect(refuse).toHaveBeenCalledWith(source))
      // The block awaited this promise first, so its catch has run by the time ours does.
      await (refuse.mock.results[0].value as Promise<void>).catch(() => {})
    })
    await withClipboard(undefined, async () => { button.click() })
    await expect(button).toHaveTextContent(/^Copy$/)
    await expect(button).not.toHaveAttribute('data-copied')
    await expect(args.onCopied).not.toHaveBeenCalled()
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).toHaveTextContent('')
  },
}

// Numbers beside each line, aria-hidden and left out of a selection; Copy
// writes the source without them.
export const LineNumbers: Story = {
  name: 'Line numbers excluded from copy',
  args: { lineNumbers: true },
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('.sl-code')
    if (!block) throw new Error('No code block')
    await expect(block).toHaveAttribute('data-numbered', '')
    const lines = source.split('\n')
    const numbers = Array.from(block.querySelectorAll<HTMLElement>('.sl-code-number'))
    const rows = Array.from(block.querySelectorAll<HTMLElement>('.sl-code-line'))
    await expect(numbers.map(number => number.textContent)).toEqual(lines.map((_, index) => String(index + 1)))
    await expect(rows.map(row => row.textContent)).toEqual(lines)
    for (const [index, number] of numbers.entries()) {
      await expect(number).toHaveAttribute('aria-hidden', 'true')
      await expect(getComputedStyle(number).userSelect).toBe('none')
      // Each number sits on its line, left of it.
      await expect(Math.abs(rect(number).top - rect(rows[index]).top)).toBeLessThan(1)
      await expect(rect(number).right).toBeLessThanOrEqual(rect(rows[index]).left)
    }
    const writeText = fn(async (_text: string) => {})
    await withClipboard({ writeText }, async () => {
      within(canvasElement).getByRole('button', { name: 'Copy code' }).click()
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(source))
    })
  },
}

const long = "const note = 'A line long enough to run past the edge of a narrow block, so that it either wraps or scrolls sideways.'"

// wrap breaks long lines instead of scrolling sideways; numbered, a wrapped
// line keeps its number at the top and the next number moves below it.
export const Wrap: Story = {
  render: () => <Stack gap={12} style={{ inlineSize: 280 }}>
    <CodeBlock code={long} language="ts" wrap data-testid="wrapped" />
    <CodeBlock code={long} language="ts" data-testid="scrolls" />
    <CodeBlock code={`${long}\nconst next = 2`} language="ts" wrap lineNumbers data-testid="numbered" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const wrapped = canvas.getByTestId('wrapped')
    await expect(wrapped).toHaveAttribute('data-wrap', '')
    await expect(getComputedStyle(pre(wrapped)).whiteSpace).toBe('pre-wrap')
    await expect(pre(wrapped).scrollWidth).toBeLessThanOrEqual(pre(wrapped).clientWidth)
    await expect(pre(canvas.getByTestId('scrolls')).scrollWidth).toBeGreaterThan(pre(canvas.getByTestId('scrolls')).clientWidth)

    const numbered = canvas.getByTestId('numbered')
    await expect(pre(numbered).scrollWidth).toBeLessThanOrEqual(pre(numbered).clientWidth)
    const [first, second] = Array.from(numbered.querySelectorAll('.sl-code-number'))
    const [line, short] = Array.from(numbered.querySelectorAll('.sl-code-line'))
    // The long line takes several rows, the short one a single row.
    await expect(rect(line).height).toBeGreaterThan(rect(short).height * 1.5)
    await expect(Math.abs(rect(first).top - rect(line).top)).toBeLessThan(1)
    await expect(rect(second).top).toBeGreaterThanOrEqual(rect(line).bottom - 1)
  },
}

// maxHeight caps the pre, which then scrolls by itself (and takes focus to scroll by keyboard).
export const MaxHeight: Story = {
  name: 'Max height scrolls',
  args: { maxHeight: 96 },
  play: async ({ canvasElement }) => {
    const code = pre(canvasElement)
    await expect(code.style.maxHeight).toBe('96px')
    await expect(code.scrollHeight).toBeGreaterThan(code.clientHeight)
    await expect(code).toHaveAttribute('tabindex', '0')
  },
}

// The header slot comes first in the bar, then the title, then Copy, and the
// tab order follows: the header's controls, Copy, the code.
export const HeaderSlot: Story = {
  name: 'Header slot',
  args: { header: <Button size="sm" variant="ghost">Run</Button> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bar = canvasElement.querySelector('.sl-code-bar')
    if (!bar) throw new Error('No bar')
    await expect(Array.from(bar.children, child => child.className.split(' ')[0])).toEqual(['sl-code-header', 'sl-code-title', 'sl-btn'])
    const run = canvas.getByRole('button', { name: 'Run' })
    await expect(bar.querySelector('.sl-code-header')).toContainElement(run)
    run.focus()
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'Copy code' })).toHaveFocus()
    await press('{Tab}')
    await expect(pre(canvasElement)).toHaveFocus()
  },
}

// With nothing to show (no header, title, language or copy button) there is
// no bar; a language alone gets a bar with just the label, Copy alone one with just the button.
export const NoBar: Story = {
  name: 'No bar',
  render: () => <Stack gap={12}>
    <CodeBlock code="GET /api/health 200 4ms" copyable={false} data-testid="bare" />
    <CodeBlock code={'{ "ok": true }'} language="json" copyable={false} data-testid="label" />
    <CodeBlock code="GET /api/health 200 4ms" data-testid="copy" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bare = canvas.getByTestId('bare')
    await expect(bare.querySelector('.sl-code-bar')).toBeNull()
    await expect(bare.firstElementChild).toHaveClass('sl-code-pre')
    await expect(bare).not.toHaveAttribute('data-language')
    const label = canvas.getByTestId('label').querySelector('.sl-code-bar')
    await expect(label?.querySelector('.sl-code-title')).toHaveTextContent('json')
    await expect(label?.querySelector('button')).toBeNull()
    const copy = canvas.getByTestId('copy').querySelector('.sl-code-bar')
    await expect(copy?.querySelector('.sl-code-title')).toBeNull()
    await expect(within(canvas.getByTestId('copy')).getByRole('button', { name: 'Copy code' })).toBeVisible()
  },
}

// Under RTL the bar mirrors (title on the right, Copy on the left), but the
// code stays left-to-right, starting at the left edge, numbers on the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { lineNumbers: true },
  render: args => <Slant dir="rtl"><CodeBlock {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector<HTMLElement>('.sl-code')
    if (!block) throw new Error('No code block')
    await expect(getComputedStyle(block).direction).toBe('rtl')
    const code = pre(block)
    await expect(code).toHaveAttribute('dir', 'ltr')
    await expect(getComputedStyle(code).direction).toBe('ltr')
    const title = block.querySelector('.sl-code-title')
    if (!title) throw new Error('No title')
    await expect(rect(within(block).getByRole('button', { name: 'Copy code' })).right).toBeLessThanOrEqual(rect(title).left)
    const [number] = Array.from(block.querySelectorAll('.sl-code-number'))
    const [line] = Array.from(block.querySelectorAll('.sl-code-line'))
    await expect(rect(number).left - rect(code).left).toBeLessThan(24)
    await expect(rect(number).right).toBeLessThanOrEqual(rect(line).left)
  },
}

// The ref reaches the root div, with className, style and other attributes;
// preProps reach the pre, their class and style merged with its own.
const blockRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  args: { maxHeight: 120 },
  render: args => <CodeBlock {...args} ref={blockRef} className="answer-code" style={{ marginBlock: 8 }} data-testid="block"
    preProps={{ id: 'counter-source', className: 'answer-pre', style: { fontSize: 13 } }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('block')
    await expect(blockRef.current).toBe(root)
    await expect(root).toHaveClass('sl-code', 'answer-code')
    await expect(root.style.marginBlock).toBe('8px')
    const code = pre(root)
    await expect(code).toHaveAttribute('id', 'counter-source')
    await expect(code).toHaveClass('sl-code-pre', 'answer-pre')
    await expect(code.style.fontSize).toBe('13px')
    await expect(code.style.maxHeight).toBe('120px')
  },
}

// The width of an element's text, not its box.
const textWidth = (element: Element) => {
  const range = document.createRange()
  range.selectNodeContents(element)
  return range.getBoundingClientRect().width
}

// startLine numbers a snippet from its place in the file. The number column
// is as wide as the widest number, the numbers end-aligned, every line
// starting at the same edge; without lineNumbers it changes nothing.
export const StartLine: Story = {
  name: 'Start line',
  render: () => <Stack gap={12}>
    <CodeBlock code={counter} language="tsx" title="Counter.tsx" lineNumbers startLine={120} data-testid="from-120" />
    <CodeBlock code={counter} language="tsx" title="Counter.tsx" lineNumbers startLine={6} data-testid="from-6" />
    <CodeBlock code={counter} language="tsx" title="Counter.tsx" startLine={120} data-testid="unnumbered" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const lines = source.split('\n')
    const numbers = (block: Element) => Array.from(block.querySelectorAll<HTMLElement>('.sl-code-number'))
    await expect(numbers(canvas.getByTestId('from-120')).map(number => number.textContent))
      .toEqual(lines.map((_, index) => String(120 + index)))

    // From 6 the numbers cross from one digit to two: 6 … 13.
    const block = canvas.getByTestId('from-6')
    const cells = numbers(block)
    await expect(cells.map(number => number.textContent)).toEqual(lines.map((_, index) => String(6 + index)))
    const rows = Array.from(block.querySelectorAll<HTMLElement>('.sl-code-line'))
    const widest = Math.max(...cells.map(textWidth))
    for (const [index, cell] of cells.entries()) {
      await expect(rect(cell).width).toBeGreaterThanOrEqual(widest - 0.5)
      await expect(Math.abs(rect(cell).right - rect(cells[0]).right)).toBeLessThan(0.5)
      await expect(Math.abs(rect(rows[index]).left - rect(rows[0]).left)).toBeLessThan(0.5)
      await expect(rect(cell).right).toBeLessThanOrEqual(rect(rows[index]).left)
    }
    await expect(pre(block).textContent).toBe(lines.map((line, index) => `${6 + index}${line}`).join(''))
    await expect(canvas.getByTestId('unnumbered').querySelector('.sl-code-number')).toBeNull()
    await expect(pre(canvas.getByTestId('unnumbered')).textContent).toBe(source)
  },
}

const wrapToggle = (block: Element) => within(block as HTMLElement).getByRole('button', { name: 'Wrap lines' })

// wrapToggle puts a pressed-or-not button before Copy. A click, Enter or
// Space wraps and unwraps the lines, and focus stays on it; the tab order is
// the toggle, Copy, then the code.
export const WrapToggle: Story = {
  name: 'Wrap toggle',
  render: args => <div style={{ inlineSize: 280 }}><CodeBlock {...args} code={long} language="ts" wrapToggle data-testid="block" /></div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const block = canvas.getByTestId('block')
    const toggle = wrapToggle(block)
    const bar = block.querySelector('.sl-code-bar')
    if (!bar) throw new Error('No bar')
    await expect(Array.from(bar.children, child => child.classList.contains('sl-code-wrap') ? 'wrap' : child.className.split(' ')[0]))
      .toEqual(['sl-code-title', 'wrap', 'sl-btn'])
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(toggle.querySelector('svg')).not.toBeNull()
    await expect(block).not.toHaveAttribute('data-wrap')
    await expect(pre(block).scrollWidth).toBeGreaterThan(pre(block).clientWidth)

    await realClick(toggle)
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'))
    await expect(block).toHaveAttribute('data-wrap', '')
    await expect(getComputedStyle(pre(block)).whiteSpace).toBe('pre-wrap')
    await expect(pre(block).scrollWidth).toBeLessThanOrEqual(pre(block).clientWidth)
    await expect(toggle).toHaveFocus()

    await press('{Enter}')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'false'))
    await expect(block).not.toHaveAttribute('data-wrap')
    await press(' ')
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'))
    await expect(block).toHaveAttribute('data-wrap', '')
    await expect(toggle).toHaveFocus()

    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'Copy code' })).toHaveFocus()
    await press('{Tab}')
    await expect(pre(block)).toHaveFocus()
  },
}

// wrap and onWrapChange control it: a parent that follows the change wraps,
// one that holds wrap={false} hears the request and stays unwrapped.
// defaultWrap starts an uncontrolled block wrapped. With only the toggle in
// the bar, it sits at the end.
function ControlledWrap({ onWrapChange }: { onWrapChange: (wrap: boolean) => void }) {
  const [wrap, setWrap] = useState(false)
  return <Stack gap={12} style={{ inlineSize: 280 }}>
    <CodeBlock code={long} language="ts" wrapToggle wrap={wrap} onWrapChange={next => { setWrap(next); onWrapChange(next) }} data-testid="controlled" />
    <CodeBlock code={long} language="ts" wrapToggle wrap={false} onWrapChange={onWrapChange} data-testid="held" />
    <CodeBlock code={long} wrapToggle defaultWrap copyable={false} data-testid="uncontrolled" />
    <CodeBlock code={long} wrapToggle data-testid="both" />
  </Stack>
}
const onWrapChange = fn()
export const WrapControlled: Story = {
  name: 'Wrap controlled and uncontrolled',
  render: () => <ControlledWrap onWrapChange={onWrapChange} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const controlled = canvas.getByTestId('controlled')
    await realClick(wrapToggle(controlled))
    await waitFor(() => expect(controlled).toHaveAttribute('data-wrap', ''))
    await expect(onWrapChange).toHaveBeenLastCalledWith(true)
    await expect(wrapToggle(controlled)).toHaveAttribute('aria-pressed', 'true')

    const held = canvas.getByTestId('held')
    await realClick(wrapToggle(held))
    await waitFor(() => expect(onWrapChange).toHaveBeenLastCalledWith(true))
    await expect(held).not.toHaveAttribute('data-wrap')
    await expect(wrapToggle(held)).toHaveAttribute('aria-pressed', 'false')

    const uncontrolled = canvas.getByTestId('uncontrolled')
    await expect(uncontrolled).toHaveAttribute('data-wrap', '')
    const toggle = wrapToggle(uncontrolled)
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    const bar = uncontrolled.querySelector('.sl-code-bar')
    if (!bar) throw new Error('No bar')
    await expect(bar.children).toHaveLength(1)
    await expect(rect(bar).right - rect(toggle).right).toBeLessThan(12)
    await realClick(toggle)
    await waitFor(() => expect(uncontrolled).not.toHaveAttribute('data-wrap'))

    // Without a title the toggle and Copy sit together at the end.
    const both = canvas.getByTestId('both')
    const copy = within(both).getByRole('button', { name: 'Copy code' })
    await expect(rect(copy).left - rect(wrapToggle(both)).right).toBeLessThan(12)
    await expect(rect(both.querySelector('.sl-code-bar') as Element).right - rect(copy).right).toBeLessThan(12)
  },
}

export const DocsDemo = docsDemo('code-block')
