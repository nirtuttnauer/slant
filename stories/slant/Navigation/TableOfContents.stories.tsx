import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Slant, TableOfContents, Text, type TableOfContentsProps } from '@tutn/slant'
import { createRef, useId, useState, type Ref } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Five sections in a 200px container: 160px each, then two short ones, so the
// last two can't reach the top of the container (its scroll range ends first).
const items = [
  { id: 'intro', label: 'Introduction' },
  { id: 'setup', label: 'Setup' },
  { id: 'tokens', label: 'Tokens', level: 2 },
  { id: 'density', label: 'Density', level: 3 },
  { id: 'faq', label: 'Questions' },
] satisfies TableOfContentsProps['items']
const heights: Record<string, number> = { intro: 160, setup: 160, tokens: 160, density: 100, faq: 60 }

type SpyProps = TableOfContentsProps & {
  tocRef?: Ref<HTMLElement>
  // Passes root={null}, as a ref that isn't attached yet would.
  detached?: boolean
  // A 40px sticky header inside the container.
  header?: boolean
  // The container's scroll-padding-top and each section's scroll-margin-top.
  padding?: number
  margin?: number
}

// An article that scrolls in its own container, with the contents beside it
// following that container. Ids get a per-story prefix, so stories rendered
// together (the docs page) don't share them; `value` and `defaultValue` take
// the bare ids.
function Spy({ items: entries, value, defaultValue, tocRef, detached, header, padding, margin, ...props }: SpyProps) {
  const base = useId().replace(/[^\w-]/g, '')
  const id = (name: string) => `${base}-${name}`
  const [root, setRoot] = useState<HTMLElement | null>(null)
  return <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
    {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region needs keyboard focus */}
    <section ref={setRoot} tabIndex={0} aria-label="Article" style={{
      flex: 1, height: 200, overflowY: 'auto', scrollPaddingTop: padding,
      border: '1px solid var(--sl-line)', borderRadius: 8,
    }}>
      {header && <div style={{ position: 'sticky', top: 0, height: 40, paddingInline: 12, background: 'var(--sl-bg)', borderBlockEnd: '1px solid var(--sl-line)' }}>
        <Text variant="title" as="span">Guide</Text>
      </div>}
      {entries.map(entry => <div key={entry.id} id={id(entry.id)} style={{ height: heights[entry.id] ?? 160, paddingInline: 12, scrollMarginTop: margin }}>
        <Text variant="title">{entry.label}</Text>
      </div>)}
    </section>
    <TableOfContents ref={tocRef} {...props} style={{ flex: '0 0 160px', ...props.style }}
      items={entries.map(entry => ({ ...entry, id: id(entry.id) }))} root={detached ? null : root}
      value={value === undefined ? undefined : id(value)} defaultValue={defaultValue === undefined ? undefined : id(defaultValue)} />
  </div>
}

const meta = {
  title: 'Slant/Navigation/TableOfContents',
  component: TableOfContents,
  tags: ['slant'],
  ...slantStory,
  args: { items, onValueChange: fn() },
  render: args => <Spy {...args} />,
} satisfies Meta<typeof TableOfContents>
export default meta
type Story = StoryObj<typeof meta>

const link = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('link', { name })
const idOf = (anchor: HTMLElement) => (anchor.getAttribute('href') ?? '').slice(1)
const targetOf = (anchor: HTMLElement) => document.getElementById(idOf(anchor)) as HTMLElement
const articleIn = (canvasElement: HTMLElement) => within(canvasElement).getByRole('region', { name: 'Article' })
const currentLinks = (canvasElement: HTMLElement) => within(canvasElement).getAllByRole('link').filter(anchor => anchor.hasAttribute('aria-current'))
const markerIn = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-toc-marker') as HTMLElement
// Where a section's top sits below the top of the container's padding box.
const topIn = (article: HTMLElement, section: HTMLElement) =>
  section.getBoundingClientRect().top - (article.getBoundingClientRect().top + article.clientTop)
// Scrolls the container so the section's top sits `by` px below its top.
const scrollTo = (article: HTMLElement, section: HTMLElement, by = 0) => { article.scrollTop += topIn(article, section) - by }
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// The current link follows a scroll of the container (`root`): the last
// section whose top has passed the line (the top plus a small margin) is
// current, with aria-current="location", and the marker slides to it.
export const FollowsScroll: Story = {
  name: 'Follows a scroll of root',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const article = articleIn(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'On this page' })
    await expect(nav).toHaveTextContent(/^On this page/)
    await expect(link(canvasElement, 'Introduction')).toHaveAttribute('aria-current', 'location')

    scrollTo(article, targetOf(link(canvasElement, 'Tokens')))
    await waitFor(() => expect(link(canvasElement, 'Tokens')).toHaveAttribute('aria-current', 'location'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Tokens')))
    await expect(currentLinks(canvasElement)).toEqual([link(canvasElement, 'Tokens')])
    await waitFor(() => expect(markerIn(canvasElement).style.getPropertyValue('--sl-toc-y')).toBe(`${link(canvasElement, 'Tokens').offsetTop}px`))

    // 30px short of the line, Setup isn't current yet; 4px past the top it is.
    scrollTo(article, targetOf(link(canvasElement, 'Setup')), 30)
    await waitFor(() => expect(link(canvasElement, 'Introduction')).toHaveAttribute('aria-current', 'location'))
    scrollTo(article, targetOf(link(canvasElement, 'Setup')), 4)
    await waitFor(() => expect(link(canvasElement, 'Setup')).toHaveAttribute('aria-current', 'location'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Setup')))
    await expect(currentLinks(canvasElement)).toHaveLength(1)
  },
}

// At the very bottom of the scroll range the last section is current, though
// its top never reaches the line; a little above the bottom, the line rules again.
export const BottomOfRange: Story = {
  name: 'Bottom of the range',
  play: async ({ canvasElement }) => {
    const article = articleIn(canvasElement)
    const questions = link(canvasElement, 'Questions')
    article.scrollTop = article.scrollHeight
    await waitFor(() => expect(questions).toHaveAttribute('aria-current', 'location'))
    await expect(topIn(article, targetOf(questions))).toBeGreaterThan(8)
    article.scrollTop -= 20
    await waitFor(() => expect(link(canvasElement, 'Tokens')).toHaveAttribute('aria-current', 'location'))
  },
}

// A click marks its section at once and the browser does the scrolling. The
// clicked section stays current through that scroll, even one the container
// can't bring to the line, until the reader scrolls again.
export const ClickSetsValue: Story = {
  name: 'A click sets the value',
  play: async ({ canvasElement, args }) => {
    const article = articleIn(canvasElement)
    const setup = link(canvasElement, 'Setup')
    await userEvent.click(setup)
    await expect(setup).toHaveAttribute('aria-current', 'location')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(setup))
    await waitFor(() => expect(Math.abs(topIn(article, targetOf(setup)))).toBeLessThan(2))
    await pause(300)
    await expect(currentLinks(canvasElement)).toEqual([setup])

    const density = link(canvasElement, 'Density')
    await userEvent.click(density)
    await expect(density).toHaveAttribute('aria-current', 'location')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(density))
    await waitFor(() => expect(article.scrollTop).toBeGreaterThanOrEqual(article.scrollHeight - article.clientHeight - 1))
    await pause(300)
    await expect(density).toHaveAttribute('aria-current', 'location')

    article.scrollTop = 0
    await waitFor(() => expect(link(canvasElement, 'Introduction')).toHaveAttribute('aria-current', 'location'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Introduction')))
  },
}

// `offset` moves the line down past a sticky header: with 40, a section 44px
// below the top (4px under the header) is current, and one 52px below isn't yet.
export const Offset: Story = {
  name: 'Offset under a sticky header',
  args: { offset: 40 },
  render: args => <Spy {...args} header />,
  play: async ({ canvasElement }) => {
    const article = articleIn(canvasElement)
    const setup = link(canvasElement, 'Setup')
    scrollTo(article, targetOf(setup), 4)
    await waitFor(() => expect(setup).toHaveAttribute('aria-current', 'location'))
    scrollTo(article, targetOf(setup), 52)
    await waitFor(() => expect(link(canvasElement, 'Introduction')).toHaveAttribute('aria-current', 'location'))
    scrollTo(article, targetOf(setup), 44)
    await waitFor(() => expect(setup).toHaveAttribute('aria-current', 'location'))
  },
}

// Where the page lands a linked section lower than `offset` (the container's
// scroll-padding-top plus the section's scroll-margin-top, 20 + 40 here), that
// line counts: the section followed stays current when the reader nudges the
// page, and the one before takes over once it's well below.
export const ScrollMargin: Story = {
  name: 'Scroll padding and margin',
  args: { offset: 40 },
  render: args => <Spy {...args} header padding={20} margin={40} />,
  play: async ({ canvasElement }) => {
    const article = articleIn(canvasElement)
    const tokens = link(canvasElement, 'Tokens')
    await userEvent.click(tokens)
    await waitFor(() => expect(Math.abs(topIn(article, targetOf(tokens)) - 60)).toBeLessThan(2))
    await pause(300)
    article.scrollTop -= 3
    await pause(100)
    await expect(tokens).toHaveAttribute('aria-current', 'location')
    scrollTo(article, targetOf(tokens), 80)
    await waitFor(() => expect(link(canvasElement, 'Setup')).toHaveAttribute('aria-current', 'location'))
  },
}

// Controlled: the value is the parent's. The spy and clicks report through
// onValueChange, and the marked link moves only when the parent passes a new value.
function Held(args: TableOfContentsProps) {
  const [value, setValue] = useState('setup')
  const [frozen, setFrozen] = useState(false)
  return <div>
    <div style={{ display: 'flex', gap: 8, marginBlockEnd: 12 }}>
      <Button size="sm" onClick={() => setValue('tokens')}>Mark tokens</Button>
      <Button size="sm" aria-pressed={frozen} onClick={() => setFrozen(state => !state)}>Freeze</Button>
    </div>
    <Spy {...args} value={value} onValueChange={id => {
      args.onValueChange?.(id)
      if (!frozen) setValue(id.slice(id.lastIndexOf('-') + 1))
    }} />
  </div>
}

export const Controlled: Story = {
  render: args => <Held {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const article = articleIn(canvasElement)
    // The spy measures on mount and reports Introduction, which the parent takes.
    await waitFor(() => expect(link(canvasElement, 'Introduction')).toHaveAttribute('aria-current', 'location'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Introduction')))

    await userEvent.click(canvas.getByRole('button', { name: 'Mark tokens' }))
    await expect(link(canvasElement, 'Tokens')).toHaveAttribute('aria-current', 'location')
    await expect(article.scrollTop).toBe(0)

    // A parent that holds its value: the reports keep coming, the link stays.
    await userEvent.click(canvas.getByRole('button', { name: 'Freeze' }))
    scrollTo(article, targetOf(link(canvasElement, 'Setup')))
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Setup'))))
    await userEvent.click(link(canvasElement, 'Questions'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Questions')))
    await pause(100)
    await expect(currentLinks(canvasElement)).toEqual([link(canvasElement, 'Tokens')])
  },
}

// Uncontrolled: defaultValue is current until the page is measured. With
// `root={null}` (a ref not attached yet) the contents wait rather than
// following the window, so it stays; a click still moves it.
export const DefaultValue: Story = {
  name: 'Default value, root not attached',
  args: { defaultValue: 'tokens' },
  render: args => <Spy {...args} detached />,
  play: async ({ canvasElement, args }) => {
    await expect(link(canvasElement, 'Tokens')).toHaveAttribute('aria-current', 'location')
    await pause(100)
    await expect(link(canvasElement, 'Tokens')).toHaveAttribute('aria-current', 'location')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.click(link(canvasElement, 'Setup'))
    await expect(link(canvasElement, 'Setup')).toHaveAttribute('aria-current', 'location')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(idOf(link(canvasElement, 'Setup')))
  },
}

// Levels 2 and 3 indent further from the rail, one step each.
export const Levels: Story = {
  play: async ({ canvasElement }) => {
    const inset = (name: string) => Number.parseFloat(getComputedStyle(link(canvasElement, name)).paddingInlineStart)
    await expect(link(canvasElement, 'Setup')).toHaveAttribute('data-level', '1')
    await expect(link(canvasElement, 'Tokens')).toHaveAttribute('data-level', '2')
    await expect(link(canvasElement, 'Density')).toHaveAttribute('data-level', '3')
    await expect(inset('Tokens')).toBeGreaterThan(inset('Setup'))
    await expect(inset('Density')).toBeGreaterThan(inset('Tokens'))
    await expect(inset('Density') - inset('Tokens')).toBe(inset('Tokens') - inset('Setup'))
    await expect(inset('Questions')).toBe(inset('Introduction'))
  },
}

// Right to left: the rail and the marker sit on the right, the inline start,
// the levels indent from there, and the spy works as before.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Spy {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'On this page' })
    const list = within(nav).getByRole('list')
    await expect(getComputedStyle(list).borderRightWidth).toBe('1px')
    await expect(getComputedStyle(list).borderLeftWidth).toBe('0px')
    const tokens = link(canvasElement, 'Tokens')
    await expect(Number.parseFloat(getComputedStyle(tokens).paddingRight)).toBeGreaterThan(Number.parseFloat(getComputedStyle(link(canvasElement, 'Setup')).paddingRight))
    await expect(Number.parseFloat(getComputedStyle(tokens).paddingLeft)).toBe(0)

    scrollTo(articleIn(canvasElement), targetOf(tokens))
    await waitFor(() => expect(tokens).toHaveAttribute('aria-current', 'location'))
    const marker = markerIn(canvasElement)
    await waitFor(() => expect(marker.style.getPropertyValue('--sl-toc-y')).toBe(`${tokens.offsetTop}px`))
    await expect(Math.abs(marker.getBoundingClientRect().right - list.getBoundingClientRect().right)).toBeLessThanOrEqual(1)
    await expect(marker.getBoundingClientRect().left).toBeGreaterThan(list.getBoundingClientRect().left + 100)
  },
}

const navRef = createRef<HTMLElement>()

// The ref, className, style and other attributes reach the <nav>. With
// hideLabel the label names the navigation without showing.
export const RefAndLabel: Story = {
  name: 'Ref, attributes and a hidden label',
  args: { label: 'Sections', hideLabel: true },
  render: args => <Spy {...args} tocRef={navRef} className="custom" data-testid="toc" style={{ maxWidth: 180 }} />,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Sections' })
    await expect(navRef.current).toBe(nav)
    await expect(nav).toHaveClass('sl-toc')
    await expect(nav).toHaveClass('custom')
    await expect(nav).toHaveAttribute('data-testid', 'toc')
    await expect(nav.style.maxWidth).toBe('180px')
    await expect(nav).not.toHaveTextContent('Sections')
    await expect(nav).not.toHaveAttribute('aria-labelledby')
  },
}

export const DocsDemo = docsDemo('table-of-contents')
