import { createRef } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  CodeBlock, Kbd, Prose, Separator, Slant, Stack, Table, createProseComponents, proseComponents,
  type Column, type ProseCodeProps, type ProseComponents,
} from '@tutn/slant'
import { expect, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Content/Prose',
  component: Prose,
  tags: ['slant'],
  ...slantStory,
} satisfies Meta<typeof Prose>
export default meta
type Story = StoryObj<typeof meta>

const style = (element: Element) => getComputedStyle(element)
const px = (value: string) => Number.parseFloat(value)
const one = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => {
  const element = root.querySelector(selector)
  if (!element) throw new Error(`Nothing matches ${selector}`)
  return element as T
}
// react-markdown hands every map component its syntax-tree `node`; none may reach the DOM.
const noNodeAttributes = (root: Element) => expect(root.querySelectorAll('[node]')).toHaveLength(0)

const deploy = `# Deploying the worker

The worker runs on **every push** to \`main\`, and _only_ there. Read the [deploy guide](https://example.com/deploy) first.

## Steps

1. Build the bundle.
2. Upload it:
   - to staging first,
   - then to production.
3. Tag the release.

\`\`\`ts
export async function deploy(env: string) {
  await upload(await build(), env)
}
\`\`\`

> Never deploy on a Friday.

---

### Rollback

Run \`npm run rollback\` with the tag.`

// Markdown through react-markdown with the element map: headings, nested
// lists, a fence that becomes a CodeBlock with its language, inline code, a
// quote, a link and a rule, spaced between siblings only.
export const Markdown: Story = {
  render: args => <Prose {...args}><ReactMarkdown components={proseComponents}>{deploy}</ReactMarkdown></Prose>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const prose = one<HTMLElement>(canvasElement, '.sl-prose')
    await expect(prose).toHaveAttribute('data-size', 'md')
    await expect(prose).not.toHaveAttribute('data-measure')
    noNodeAttributes(prose)

    const h1 = canvas.getByRole('heading', { level: 1, name: 'Deploying the worker' })
    const h2 = canvas.getByRole('heading', { level: 2, name: 'Steps' })
    const h3 = canvas.getByRole('heading', { level: 3, name: 'Rollback' })
    const paragraph = one<HTMLElement>(prose, 'h1 + p')
    await expect(px(style(h1).fontSize)).toBeGreaterThan(px(style(h2).fontSize))
    await expect(px(style(h2).fontSize)).toBeGreaterThan(px(style(h3).fontSize))
    await expect(px(style(h3).fontSize)).toBeGreaterThan(px(style(paragraph).fontSize))
    // No outer margin on the first and last blocks; less space under a heading than above one.
    await expect(style(h1).marginTop).toBe('0px')
    await expect(style(prose.lastElementChild as Element).marginBottom).toBe('0px')
    await expect(px(style(paragraph).marginTop)).toBeLessThan(px(style(h2).marginTop))

    const ordered = one<HTMLOListElement>(prose, ':scope > ol')
    await expect(ordered.querySelectorAll(':scope > li')).toHaveLength(3)
    const nested = one<HTMLUListElement>(ordered, 'li > ul')
    await expect(within(nested).getAllByRole('listitem')).toHaveLength(2)
    await expect(style(ordered).listStyleType).toBe('decimal')
    await expect(style(nested).listStyleType).toBe('circle')

    // The fence is a CodeBlock with its language and the source without its last line break.
    const block = one<HTMLElement>(prose, '.sl-code')
    await expect(block).toHaveAttribute('data-language', 'ts')
    await expect(one(block, '.sl-code-pre').textContent).toBe('export async function deploy(env: string) {\n  await upload(await build(), env)\n}')
    await expect(within(block).getByRole('button', { name: 'Copy code' })).toBeVisible()

    const inline = Array.from(prose.querySelectorAll('code.sl-prose-code'), code => code.textContent)
    await expect(inline).toEqual(['main', 'npm run rollback'])
    const main = one<HTMLElement>(prose, 'code.sl-prose-code')
    await expect(main).toHaveAttribute('dir', 'ltr')
    await expect(style(main).borderTopWidth).toBe('1px')

    const quote = one<HTMLElement>(prose, 'blockquote')
    await expect(quote).toHaveTextContent('Never deploy on a Friday.')
    await expect(style(quote).borderLeftWidth).toBe('1px')
    await expect(canvas.getByRole('link', { name: 'deploy guide' })).toHaveAttribute('href', 'https://example.com/deploy')
    await expect(canvas.getByRole('separator')).toHaveClass('sl-prose-hr')
  },
}

const { a: Link, img: Image, kbd: Key, hr: Rule, input: Input, table: ProseTable } = proseComponents
const square = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23488'/%3E%3C/svg%3E"

// The rest of the map, written as JSX: Kbd for keys, a Separator a reader
// hears, lazy images, task boxes named by their text, and noreferrer on a
// link that opens a new tab. The renderer's `node` never reaches the DOM.
export const ElementMap: Story = {
  name: 'Element map',
  render: args => <Prose {...args}>
    <p>Press <Key node={{}}>⌘K</Key> to search, or open <Link node={{}} href="https://example.com/guide" target="_blank" rel="external">the guide</Link> or <Link href="#docs">the docs</Link>.</p>
    <Rule node={{}} />
    <ul>
      <li><Input node={{}} type="checkbox" checked /> Write the spec</li>
      <li><Input node={{}} type="checkbox" /> Ship it<ul><li>after review</li></ul></li>
    </ul>
    <p><Image node={{}} src={square} alt="A teal square" width={24} height={24} /> <Input type="text" aria-label="Note" readOnly value="As is" /></p>
  </Prose>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const prose = one<HTMLElement>(canvasElement, '.sl-prose')
    noNodeAttributes(prose)
    await expect(one(prose, 'kbd')).toHaveClass('sl-kbd')
    await expect(canvas.getByRole('link', { name: 'the guide' })).toHaveAttribute('rel', 'external noreferrer')
    await expect(canvas.getByRole('link', { name: 'the docs' })).not.toHaveAttribute('rel')

    const rule = canvas.getByRole('separator')
    await expect(rule).toHaveClass('sl-separator', 'sl-prose-hr')
    await expect(rule).not.toHaveAttribute('aria-orientation')

    // Each box is disabled and named by the text after it, not its nested list.
    const done = await canvas.findByRole('checkbox', { name: 'Write the spec' })
    await expect(done).toBeChecked()
    await expect(done).toBeDisabled()
    await expect(done).toHaveClass('sl-prose-check')
    const open = await canvas.findByRole('checkbox', { name: 'Ship it' })
    await expect(open).not.toBeChecked()
    await expect(style(done.closest('li') as Element).listStyleType).toBe('none')
    await expect(px(style(done).marginLeft)).toBeLessThan(0)

    const note = canvas.getByRole('textbox', { name: 'Note' })
    await expect(note).not.toHaveClass('sl-prose-check')
    await expect(note).toBeEnabled()

    const image = canvas.getByRole('img', { name: 'A teal square' })
    await expect(image).toHaveAttribute('loading', 'lazy')
    await expect(image).toHaveAttribute('decoding', 'async')
  },
}

// A JSX table through the map's table: drawn in Table's look, and in the tab
// order (a region named by its caption) only while it is too wide to show.
export const ScrollingTable: Story = {
  name: 'Table that scrolls',
  render: args => <div data-testid="frame" style={{ inlineSize: 560 }}>
    <Prose {...args}>
      <p><a href="#plans">Compare plans</a></p>
      {/* The caption is the table's direct child, where the map looks for it. */}
      <ProseTable>
        <caption>Plans</caption>
        <thead><tr><th>Plan</th><th>Seats</th><th>Storage</th><th>Support</th><th>Price</th></tr></thead>
        <tbody>
          <tr><td>Solo</td><td>1</td><td>10 GB</td><td>Email</td><td>$8</td></tr>
          <tr><td>Team</td><td>10</td><td>200 GB</td><td>Chat</td><td>$60</td></tr>
        </tbody>
      </ProseTable>
    </Prose>
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const frame = canvas.getByTestId('frame')
    const wrapper = one<HTMLElement>(canvasElement, '.sl-prose-table')
    const table = one<HTMLTableElement>(wrapper, 'table')
    const link = canvas.getByRole('link', { name: 'Compare plans' })
    await waitFor(() => expect(wrapper.scrollWidth).toBe(wrapper.clientWidth))
    await expect(wrapper).not.toHaveAttribute('tabindex')
    await expect(wrapper).not.toHaveAttribute('role')
    await expect(table.getBoundingClientRect().width).toBeCloseTo(wrapper.clientWidth, 0)

    // Table's look: mono capitals in the header, hairlines between rows, none under the last.
    const header = one<HTMLElement>(table, 'thead th')
    await expect(style(header).textTransform).toBe('uppercase')
    await expect(style(header).borderBottomWidth).toBe('1px')
    await expect(style(one(table, 'tbody tr:first-child td')).borderBottomWidth).toBe('1px')
    await expect(style(one(table, 'tbody tr:last-child td')).borderBottomWidth).toBe('0px')

    // Fits: Tab passes it by.
    link.focus()
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).not.toBe(wrapper))

    // Too narrow: it scrolls, takes focus and is named by the caption; the arrows scroll it.
    frame.style.inlineSize = '200px'
    await waitFor(() => expect(wrapper).toHaveAttribute('tabindex', '0'))
    await expect(canvas.getByRole('region', { name: 'Plans' })).toBe(wrapper)
    link.focus()
    await press('{Tab}')
    await waitFor(() => expect(wrapper).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(wrapper.scrollLeft).toBeGreaterThan(0))

    frame.style.inlineSize = '560px'
    await waitFor(() => expect(wrapper).not.toHaveAttribute('tabindex'))
    await expect(wrapper).not.toHaveAttribute('role')
  },
}

type Person = { name: string; role: string }
const people: Person[] = [{ name: 'Ada', role: 'Engineer' }, { name: 'Grace', role: 'Admiral' }]
const columns: Column<Person>[] = [{ key: 'name', label: 'Name' }, { key: 'role', label: 'Role' }]

function Components({ id }: { id: string }) {
  return <>
    <CodeBlock code="const answer = 42" language="ts" data-testid={`${id}-code`} />
    <p>Press <Kbd data-testid={`${id}-kbd`}>⌘K</Kbd> to search.</p>
    <Separator data-testid={`${id}-separator`} />
    <Table columns={columns} rows={people} rowKey={row => row.name} caption={`People, ${id}`} data-testid={`${id}-table`} />
  </>
}

// The box of an element: margins, padding, borders, radius and background,
// and what a stray element rule could also change.
const box = (element: Element) => {
  const computed = style(element)
  const sides = ['top', 'right', 'bottom', 'left']
  const names = [
    ...sides.flatMap(side => [`margin-${side}`, `padding-${side}`, `border-${side}-width`, `border-${side}-style`, `border-${side}-color`]),
    'border-top-left-radius', 'background-color', 'text-transform', 'vertical-align', 'list-style-type',
  ]
  return Object.fromEntries(names.map(name => [name, computed.getPropertyValue(name)]))
}
const withoutTopMargin = (element: Element) => {
  const { 'margin-top': _top, ...rest } = box(element)
  return rest
}

// The guard: a CodeBlock, Kbd, Separator and Table inside Prose measure the
// same as outside it (a root only gains its place in the flow), while a bare
// pre beside them takes Prose's look.
export const SlantComponentsInside: Story = {
  name: 'Slant components inside',
  render: args => <Stack gap={24}>
    <div data-testid="outside"><Components id="outside" /></div>
    <Prose {...args} data-testid="inside">
      <Components id="inside" />
      <pre data-testid="bare">plain text</pre>
    </Prose>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const pair = (id: string) => [canvas.getByTestId(`outside-${id}`), canvas.getByTestId(`inside-${id}`)] as const
    const [codeOut, codeIn] = pair('code')
    for (const selector of ['.sl-code-pre', '.sl-code-text', '.sl-code-bar', '.sl-code-copy']) {
      await expect(box(one(codeIn, selector))).toEqual(box(one(codeOut, selector)))
    }
    await expect(style(one(codeIn, '.sl-code-pre')).fontSize).toBe(style(one(codeOut, '.sl-code-pre')).fontSize)
    await expect(withoutTopMargin(codeIn)).toEqual(withoutTopMargin(codeOut))

    const [kbdOut, kbdIn] = pair('kbd')
    await expect(box(kbdIn)).toEqual(box(kbdOut))
    await expect(style(kbdIn).fontSize).toBe(style(kbdOut).fontSize)
    const [ruleOut, ruleIn] = pair('separator')
    await expect(box(ruleIn)).toEqual(box(ruleOut))

    const [tableOut, tableIn] = pair('table')
    await expect(withoutTopMargin(tableIn)).toEqual(withoutTopMargin(tableOut))
    for (const selector of ['.sl-table-inner', 'thead', 'tbody', 'tr', '.sl-table-header', '.sl-table-sort', '.sl-table-cell', 'tbody tr:last-child .sl-table-cell']) {
      await expect(box(one(tableIn, selector))).toEqual(box(one(tableOut, selector)))
    }
    await expect(style(one(tableIn, '.sl-table-inner')).fontSize).toBe(style(one(tableOut, '.sl-table-inner')).fontSize)

    const bare = canvas.getByTestId('bare')
    await expect(style(bare).borderTopWidth).toBe('1px')
    await expect(style(bare).paddingLeft).not.toBe('0px')
  },
}

const sample = `## Heading

A paragraph of text, with \`code\`.`

// The three steps of the type scale, and the measure.
export const Sizes: Story = {
  render: args => <Stack gap={24}>
    {(['sm', 'md', 'lg'] as const).map(size => <Prose {...args} key={size} size={size} data-testid={size}>
      <ReactMarkdown components={proseComponents}>{sample}</ReactMarkdown>
    </Prose>)}
    <Prose {...args} measure data-testid="measure"><p>A long line, capped near seventy characters so it stays comfortable to read.</p></Prose>
    <Prose {...args} data-testid="full"><p>The same line, uncapped.</p></Prose>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const [sm, md, lg] = ['sm', 'md', 'lg'].map(size => canvas.getByTestId(size))
    await expect(sm).toHaveAttribute('data-size', 'sm')
    await expect(lg).toHaveAttribute('data-size', 'lg')
    await expect(style(sm).fontSize).toBe('13px')
    await expect(style(md).fontSize).toBe('14px')
    await expect(style(lg).fontSize).toBe('18px')
    const heading = (element: HTMLElement) => px(style(one(element, 'h2')).fontSize)
    await expect(heading(sm)).toBeLessThan(heading(md))
    await expect(heading(md)).toBeLessThan(heading(lg))
    const gap = (element: HTMLElement) => px(style(one(element, 'h2 + p')).marginTop)
    await expect(gap(sm)).toBeLessThan(gap(md))
    await expect(gap(md)).toBeLessThan(gap(lg))

    const measured = canvas.getByTestId('measure')
    await expect(measured).toHaveAttribute('data-measure', '')
    await expect(style(measured).maxWidth).toMatch(/px$/)
    await expect(measured.getBoundingClientRect().width).toBeLessThan(canvas.getByTestId('full').getBoundingClientRect().width)
  },
}

const hebrew = `## מדריך

הריצו \`npm test\` לפני כל מיזוג.

- בדיקות יחידה
- בדיקות קצה

> אל תמזגו בלי סקירה.

\`\`\`sh
npm test -- --watch
\`\`\``

// Under RTL, lists and the quote indent from the right and the task box hangs
// on the right; code stays left to right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl">
    <Prose {...args}>
      <ReactMarkdown components={proseComponents}>{hebrew}</ReactMarkdown>
      <ul><li><Input type="checkbox" checked /> משימה</li></ul>
    </Prose>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const prose = one<HTMLElement>(canvasElement, '.sl-prose')
    const quote = one<HTMLElement>(prose, 'blockquote')
    await expect(style(quote).borderRightWidth).toBe('1px')
    await expect(style(quote).borderLeftWidth).toBe('0px')
    await expect(px(style(quote).paddingRight)).toBeGreaterThan(0)
    await expect(style(quote).paddingLeft).toBe('0px')
    const list = one<HTMLElement>(prose, 'ul')
    await expect(px(style(list).paddingRight)).toBeGreaterThan(0)
    await expect(style(list).paddingLeft).toBe('0px')
    await expect(one(prose, 'code.sl-prose-code')).toHaveAttribute('dir', 'ltr')
    await expect(one(prose, '.sl-code-pre')).toHaveAttribute('dir', 'ltr')
    const task = await canvas.findByRole('checkbox', { name: 'משימה' })
    await expect(px(style(task).marginRight)).toBeLessThan(0)
  },
}

// Your own fences: the code component gets the text and the language. The
// map is typed as ProseComponents, which react-markdown accepts as it is.
function Highlighter({ code, language }: ProseCodeProps) {
  return <figure className="custom-code" data-language={language ?? 'none'}>
    <pre dir="ltr"><code>{code}</code></pre>
    <figcaption>{language ?? 'Plain text'}</figcaption>
  </figure>
}
const custom: ProseComponents = createProseComponents({ code: Highlighter })
const fences = `\`\`\`py
print("hi")
\`\`\`

\`\`\`
no language
\`\`\``

export const CustomCode: Story = {
  name: 'Custom code fences',
  render: args => <Prose {...args}><ReactMarkdown components={custom}>{fences}</ReactMarkdown></Prose>,
  play: async ({ canvasElement }) => {
    const figures = canvasElement.querySelectorAll<HTMLElement>('figure.custom-code')
    await expect(figures).toHaveLength(2)
    await expect(figures[0]).toHaveAttribute('data-language', 'py')
    await expect(one(figures[0], 'code').textContent).toBe('print("hi")')
    await expect(figures[1]).toHaveAttribute('data-language', 'none')
    await expect(one(figures[1], 'code').textContent).toBe('no language')
    await expect(canvasElement.querySelector('.sl-code')).toBeNull()
    noNodeAttributes(canvasElement)
  },
}

const plain = createProseComponents()
const long = `\`\`\`sh
npm run build -- --mode production --outDir dist/site --emptyOutDir --sourcemap hidden
\`\`\``

// Without a code component, a fence is a plain pre that keeps its code
// element, left to right, and takes focus only while it scrolls sideways.
export const PlainCode: Story = {
  name: 'Plain code blocks',
  render: args => <div data-testid="frame" style={{ inlineSize: 240 }}>
    <Prose {...args}><ReactMarkdown components={plain}>{long}</ReactMarkdown></Prose>
  </div>,
  play: async ({ canvasElement }) => {
    const pre = one<HTMLElement>(canvasElement, 'pre')
    await expect(pre).toHaveClass('sl-prose-pre')
    await expect(pre).toHaveAttribute('dir', 'ltr')
    const code = one<HTMLElement>(pre, ':scope > code')
    await expect(code).toHaveClass('language-sh')
    await expect(code).not.toHaveClass('sl-prose-code')
    await expect(code.textContent?.trimEnd()).toBe('npm run build -- --mode production --outDir dist/site --emptyOutDir --sourcemap hidden')
    await expect(style(code).borderTopWidth).toBe('0px')
    await waitFor(() => expect(pre).toHaveAttribute('tabindex', '0'))
    within(canvasElement).getByTestId('frame').style.inlineSize = '1000px'
    await waitFor(() => expect(pre).not.toHaveAttribute('tabindex'))
    noNodeAttributes(canvasElement)
  },
}

const proseRef = createRef<HTMLDivElement>()

// The ref, className, style and other attributes reach the root.
export const RefAndAttributes: Story = {
  name: 'Ref and attributes',
  render: args => <Prose {...args} ref={proseRef} className="answer" style={{ maxInlineSize: 480 }} id="answer" aria-label="Answer" role="article">
    <p>Forty-two.</p>
  </Prose>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('article', { name: 'Answer' })
    await expect(proseRef.current).toBe(root)
    await expect(root).toHaveClass('sl-prose', 'answer')
    await expect(root).toHaveAttribute('id', 'answer')
    await expect(root.style.maxInlineSize).toBe('480px')
  },
}

export const DocsDemo = docsDemo('prose')
