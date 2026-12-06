import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prose, proseComponents, Segmented, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

const answer = `## Retrying a failed upload

Wrap the call in \`withRetry\`, which waits a little longer after each failure:

\`\`\`ts
const file = await withRetry(() => upload(blob), { attempts: 3 })
\`\`\`

- It gives up after **three** attempts.
- Each wait doubles, starting at 200 ms.
  - A \`429\` waits as long as its [Retry-After](https://developer.mozilla.org/docs/Web/HTTP/Headers/Retry-After) header says.

> Only retry requests that are safe to repeat.`

const sizes = [{ value: 'sm', label: 'Small' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Large' }] as const
type Size = (typeof sizes)[number]['value']

// An assistant's answer through react-markdown and the element map: the
// fence becomes a CodeBlock, and the switch moves the type scale.
function Demo() {
  const [size, setSize] = useState<Size>('md')
  return <Stack gap={16}>
    <Segmented options={sizes} value={size} onValueChange={setSize} label="Size" size="sm" />
    <Prose size={size}>
      <ReactMarkdown components={proseComponents}>{answer}</ReactMarkdown>
    </Prose>
  </Stack>
}

// Prose: the styles for rendered markdown or HTML, and an element map for any renderer.
const page: DocPage = {
  Demo,
  usage: `import ReactMarkdown from 'react-markdown'
import { Kbd, Prose, createProseComponents, proseComponents } from '@tutn/slant'

// A renderer's output, with the element map: fences become CodeBlocks.
<Prose><ReactMarkdown components={proseComponents}>{answer}</ReactMarkdown></Prose>

// Smaller type for a chat answer or a side panel; larger, with the line
// length capped near 70 characters, for an article.
<Prose size="sm"><ReactMarkdown components={proseComponents}>{reply}</ReactMarkdown></Prose>
<Prose size="lg" measure><ReactMarkdown components={proseComponents}>{post}</ReactMarkdown></Prose>

// Any JSX. Take the map's table to get its scrolling wrapper.
const { table: Table } = proseComponents
<Prose size="sm">
  <h3>Shortcuts</h3>
  <p>Press <Kbd>⌘K</Kbd> to search.</p>
  <Table><thead><tr><th>Plan</th><th>Seats</th></tr></thead><tbody><tr><td>Team</td><td>10</td></tr></tbody></Table>
</Prose>

// Your own code fences: the component gets { code, language }.
const components = createProseComponents({ code: ({ code, language }) => <Highlighter code={code} language={language} /> })
<Prose><ReactMarkdown components={{ ...components, img: AssetImage }}>{text}</ReactMarkdown></Prose>`,
  components: ['Prose'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes reach the root <div class="sl-prose">.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the links and controls in the text, a CodeBlock’s copy button and code, and a table or plain code block while it is too wide to show' },
    { keys: '← →', does: 'on a focused table or code block, scrolls it sideways' },
    { keys: 'Enter', does: 'on a link, follows it' },
  ],
  a11y: [
    'Prose adds no roles: headings, lists, quotes, tables and links keep their own semantics, so a screen reader moves through rendered markdown by heading and list as it would any page.',
    'A table that is too wide scrolls inside its wrapper, which joins the tab order (`tabIndex` 0) only while it overflows, so the keyboard can scroll it and no stop is wasted otherwise. When the table has a `<caption>`, the scrolling wrapper is a region named by it. A plain code block takes focus the same way; a CodeBlock’s code always does.',
    'A rule (`---`) is Slant’s Separator with `role="separator"`, so it is heard as a break between sections. Keys (`kbd`) are Slant’s Kbd.',
    'A task-list box (`- [x]` with remark-gfm) is a disabled checkbox, since the source decides it, named by the text that follows it in its item.',
    'Links opening a new tab (`target="_blank"`) get `rel="noreferrer"`. Links are underlined as well as coloured, and take the focus ring; every text colour holds 4.5:1 in every theme.',
    'Code reads left to right under `dir="rtl"`: inline code and code blocks are `dir="ltr"`.',
  ],
  notes: <>
    <h3>The element map</h3>
    <p><code>proseComponents</code> is an element map for any renderer with a <code>components</code> prop, such as react-markdown or MDX. <code>createProseComponents(options)</code> builds one; <code>proseComponents</code> is <code>createProseComponents(&#123; code: ProseCode &#125;)</code>. Every entry drops the <code>node</code> prop react-markdown passes and sends every other attribute to its element. Spread it to replace an entry, as the site does with its own images.</p>
    <ul>
      <li><code>pre</code>, a fenced block: reads the language from its <code>code</code> child’s <code>language-*</code> class and the text without its final line break, and renders <code>options.code</code> with <code>&#123; code, language &#125;</code>. <code>ProseCode</code> draws a CodeBlock with a copy button. Without <code>options.code</code>, a plain <code>pre.sl-prose-pre</code> keeps the code element, its class and any spans a highlighting plugin added.</li>
      <li><code>code</code>, inline: <code>code.sl-prose-code</code>.</li>
      <li><code>table</code>: inside <code>div.sl-prose-table</code>, which scrolls it sideways, drawn in Table’s look.</li>
      <li><code>kbd</code>: Kbd. <code>hr</code>: Separator, not decorative. <code>img</code>: <code>loading="lazy"</code> and <code>decoding="async"</code>. <code>input</code>: a task box, disabled, <code>.sl-prose-check</code>. <code>a</code>: unchanged, but for <code>rel="noreferrer"</code> on a new tab.</li>
    </ul>
    <p>Slant ships no parser, and nothing in Prose depends on one; there is no remark-gfm here either, so markdown tables and task lists need your renderer’s plugin. The map’s type, <code>ProseComponents</code>, is assignable to react-markdown’s <code>components</code>.</p>

    <h3>Styling bare elements</h3>
    <p>This is the one place Slant styles elements without its classes, since rendered markdown has none: paragraphs, headings h1 to h6, lists (nested and task lists), quotes, inline code and plain code blocks, tables, images, rules, <code>dl</code>, <code>details</code> and <code>figure</code>. Every such rule reaches only inside a Slant root and has no specificity, so any class of your own wins. None of them reaches into a Slant component inside the prose: an element with an <code>sl-*</code> class (other than Prose’s own <code>sl-prose-*</code>) and everything inside it keep their own look, so a CodeBlock, Kbd, Table or Separator measures the same in Prose as outside it. A component’s root still takes its place in the flow.</p>
    <p>Blocks are spaced from their siblings, more above a heading and less under one, so the first and last have no outer margin and Prose sits flush in whatever holds it. A Prose inside a Slant component that is itself inside a Prose is left unstyled; nest Prose directly, or not at all.</p>

    <h3>Sizes</h3>
    <p><code>size</code> picks the type scale: <code>sm</code> (13 px text) for chat answers and side panels, <code>md</code> (14 px) for body text, <code>lg</code> (18 px) for articles. Headings, spacing, code and tables follow it. <code>measure</code> caps the line length near 70 characters.</p>

    <h3>On the site</h3>
    <p>The site’s Markdown renders <code>&lt;Prose className="markdown-content"&gt;</code> with <code>createProseComponents()</code>, the plain code default: its pages sit outside a Slant root, so Prose’s rules don’t apply there and the site’s own stylesheet draws the text. Prose imports nothing but React, Kbd and Separator, so it costs the site’s first load almost nothing.</p>

    <h3>Direction</h3>
    <p>Lists and quotes indent from the inline start, so under <code>dir="rtl"</code> they indent from the right, the quote’s hairline moves to the right, and a task box hangs on the right. Code stays left to right.</p>
  </>,
  related: ['code-block', 'table', 'kbd', 'separator', 'markdown-editor', 'message'],
}

export default page
