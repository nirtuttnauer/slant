import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Breadcrumb, type BreadcrumbEntry, Button, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Links up to the project, then folders as buttons, then the current page.
const items: BreadcrumbEntry[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'tutn', label: 'TUTN' },
  { id: 'design', label: 'Design' },
  { id: 'slant', label: 'Slant' },
  { id: 'breadcrumb', label: 'Breadcrumb' },
]

const meta = {
  title: 'Slant/Navigation/Breadcrumb',
  component: Breadcrumb,
  subcomponents: { 'Breadcrumb.Item': Breadcrumb.Item },
  tags: ['slant'],
  ...slantStory,
  args: {
    items,
    onSelect: fn(),
  },
} satisfies Meta<typeof Breadcrumb>
export default meta
type Story = StoryObj<typeof meta>

// The separator CSS draws before a crumb: its rotation, as a signed sine.
const lean = (crumb: Element) => {
  const transform = getComputedStyle(crumb, '::before').transform
  const match = /^matrix\(([^)]+)\)$/.exec(transform)
  return match ? Number(match[1].split(',')[1]) : 0
}
const box = (element: Element) => element.getBoundingClientRect()

export const Playground: Story = {}

// A named nav around an ordered list. Entries with href are links, the rest
// buttons, and the last is the current page: plain text with
// aria-current="page", neither a link nor a button. The separators are drawn,
// so the list reads as the labels alone.
export const Structure: Story = {
  name: 'Links, buttons and the current page',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'Breadcrumb' })
    const list = within(nav).getByRole('list')
    await expect(list.tagName).toBe('OL')
    await expect(within(list).getAllByRole('listitem')).toHaveLength(6)
    await expect(within(nav).getAllByRole('link').map(link => link.textContent)).toEqual(['Home', 'Projects'])
    await expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '#projects')
    await expect(within(nav).getAllByRole('button').map(button => button.textContent)).toEqual(['TUTN', 'Design', 'Slant'])
    const current = within(nav).getByText('Breadcrumb')
    await expect(current).toHaveAttribute('aria-current', 'page')
    await expect(current.tagName).toBe('SPAN')
    await expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1)
    await expect(list).toHaveTextContent(/^HomeProjectsTUTNDesignSlantBreadcrumb$/)
    const crumbs = within(list).getAllByRole('listitem')
    await expect(getComputedStyle(crumbs[0], '::before').content).toBe('none')
    await expect(getComputedStyle(crumbs[1], '::before').content).toBe('""')
  },
}

// Every link and button is a tab stop, in order, and the current page isn't.
// Enter or Space on a button calls onSelect with its entry's id.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('link', { name: 'Home' }).focus()
    await userEvent.tab()
    await expect(canvas.getByRole('link', { name: 'Projects' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'TUTN' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenLastCalledWith('tutn')
    await userEvent.tab()
    await userEvent.keyboard(' ')
    await expect(args.onSelect).toHaveBeenLastCalledWith('design')
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Slant' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvasElement.contains(document.activeElement)).toBe(false)
    await userEvent.click(canvas.getByRole('button', { name: 'Slant' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('slant')
    await expect(args.onSelect).toHaveBeenCalledTimes(3)
  },
}

// maxItems 3 keeps the first crumb and the last two, with a "…" button for
// the three between. Pressing it shows every crumb and focuses the first one
// it revealed; it selects nothing.
export const Collapsed: Story = {
  name: 'Collapsed middle',
  args: { maxItems: 3 },
  play: async ({ canvasElement, args }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Breadcrumb' })
    await expect(within(nav).getAllByRole('listitem')).toHaveLength(4)
    await expect(within(nav).queryByRole('link', { name: 'Projects' })).toBeNull()
    const more = within(nav).getByRole('button', { name: 'Show 3 more' })
    await expect(more).toHaveTextContent('…')
    await expect(within(nav).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Home', '…', 'Slant', 'Breadcrumb'])
    more.focus()
    await userEvent.keyboard('{Enter}')
    await expect(within(nav).queryByRole('button', { name: 'Show 3 more' })).toBeNull()
    await expect(within(nav).getAllByRole('listitem')).toHaveLength(6)
    await expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveFocus()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// A file browser: the path is state, a crumb's button goes up to that folder,
// and "Open" goes one deeper. A revealed path collapses again once it changes.
function Folders({ onSelect }: { onSelect?: (id: string) => void }) {
  const [depth, setDepth] = useState(5)
  return <Stack gap={12}>
    <Breadcrumb label="Folder" items={items.slice(0, depth)} maxItems={3}
      onSelect={id => { onSelect?.(id); setDepth(items.findIndex(item => item.id === id) + 1) }} />
    <Button size="sm" disabled={depth === items.length} onClick={() => setDepth(depth + 1)}>Open</Button>
  </Stack>
}

export const PathChanges: Story = {
  name: 'A new path collapses again',
  render: ({ onSelect }) => <Folders onSelect={onSelect} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'Folder' })
    await expect(within(nav).getByText('Slant')).toHaveAttribute('aria-current', 'page')
    await userEvent.click(within(nav).getByRole('button', { name: 'Show 2 more' }))
    await expect(within(nav).getAllByRole('listitem')).toHaveLength(5)
    await userEvent.click(within(nav).getByRole('button', { name: 'TUTN' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('tutn')
    await expect(within(nav).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Home', 'Projects', 'TUTN'])
    await expect(within(nav).getByText('TUTN')).toHaveAttribute('aria-current', 'page')
    // Four crumbs, one more than maxItems: a new path, so collapsed again.
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }))
    await expect(within(nav).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Home', '…', 'TUTN', 'Design'])
    await expect(within(nav).getByRole('button', { name: 'Show 1 more' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }))
    await expect(within(nav).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Home', '…', 'Design', 'Slant'])
    await expect(within(nav).getByRole('button', { name: 'Show 2 more' })).toBeInTheDocument()
  },
}

const refs = { nav: createRef<HTMLElement>(), item: createRef<HTMLLIElement>(), link: createRef<HTMLAnchorElement>() }

// The compound form: Breadcrumb.Item with href, current, or asChild (here a
// link standing in for a router's Link). Both parts forward their refs and
// attributes; asChild merges the crumb's class onto the child.
export const Compound: Story = {
  name: 'Compound parts',
  render: () => <Breadcrumb ref={refs.nav} label="Docs" data-testid="docs-trail">
    <Breadcrumb.Item href="#docs">Docs</Breadcrumb.Item>
    <Breadcrumb.Item ref={refs.item} asChild className="custom-item">
      <a ref={refs.link} href="#navigation" data-router="">Navigation</a>
    </Breadcrumb.Item>
    <Breadcrumb.Item href="#breadcrumb" current>Breadcrumb</Breadcrumb.Item>
  </Breadcrumb>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'Docs' })
    await expect(refs.nav.current).toBe(nav)
    await expect(nav).toHaveAttribute('data-testid', 'docs-trail')
    await expect(nav).toHaveClass('sl-breadcrumb')
    const navigation = canvas.getByRole('link', { name: 'Navigation' })
    await expect(refs.link.current).toBe(navigation)
    await expect(navigation).toHaveClass('sl-breadcrumb-link')
    await expect(navigation).toHaveAttribute('data-router', '')
    await expect(navigation).not.toHaveAttribute('aria-current')
    await expect(refs.item.current?.tagName).toBe('LI')
    await expect(refs.item.current).toHaveClass('sl-breadcrumb-item', 'custom-item')
    await expect(refs.item.current).toContainElement(navigation)
    // A current crumb with href stays a link, marked as the page.
    await expect(canvas.getByRole('link', { name: 'Breadcrumb' })).toHaveAttribute('aria-current', 'page')
    await expect(canvas.getAllByRole('link')).toHaveLength(3)
  },
}

const long = 'Quarterly planning notes for the design system migration'

// Long labels truncate with an ellipsis, and a string label becomes the
// tooltip (textValue for any other label); the current crumb keeps its full
// text and wraps instead.
export const LongLabels: Story = {
  name: 'Long labels',
  args: {
    items: [
      { id: 'home', label: 'Home', href: '#home' },
      { id: 'notes', label: long, href: '#notes' },
      { id: 'draft', label: <strong>{long}</strong>, textValue: long },
      { id: 'current', label: `${long}, final review` },
    ],
  },
  render: args => <div style={{ maxWidth: 360 }}><Breadcrumb {...args} /></div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const notes = canvas.getByRole('link', { name: long })
    await expect(notes.scrollWidth).toBeGreaterThan(notes.clientWidth)
    await expect(getComputedStyle(notes).textOverflow).toBe('ellipsis')
    await expect(notes).toHaveAttribute('title', long)
    const draft = canvas.getByRole('button', { name: long })
    await expect(draft.scrollWidth).toBeGreaterThan(draft.clientWidth)
    await expect(draft).toHaveAttribute('title', long)
    const current = canvas.getByText(`${long}, final review`)
    await expect(current.scrollWidth).toBeLessThanOrEqual(current.clientWidth)
    await expect(current.getBoundingClientRect().height).toBeGreaterThan(notes.getBoundingClientRect().height)
    await expect(current.getBoundingClientRect().right).toBeLessThanOrEqual(canvasElement.querySelector('nav')?.getBoundingClientRect().right ?? 0)
  },
}

// Right to left: the path runs from the right, and the separators lean the
// other way. There are no arrow keys to swap; Tab still follows the path.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Stack gap={12}>
    <Breadcrumb {...args} label="Left to right" />
    <Slant dir="rtl"><Breadcrumb {...args} /></Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const ltr = within(canvas.getByRole('navigation', { name: 'Left to right' })).getAllByRole('listitem')
    const nav = canvas.getByRole('navigation', { name: 'Breadcrumb' })
    const rtl = within(nav).getAllByRole('listitem')
    await expect(rtl[1].getBoundingClientRect().right).toBeLessThanOrEqual(rtl[0].getBoundingClientRect().left)
    await expect(ltr[1].getBoundingClientRect().left).toBeGreaterThanOrEqual(ltr[0].getBoundingClientRect().right)
    await expect(lean(ltr[1])).toBeGreaterThan(0)
    await expect(lean(rtl[1])).toBeLessThan(0)
    within(nav).getByRole('link', { name: 'Home' }).focus()
    await userEvent.tab()
    await expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveFocus()
  },
}

// The status: a span after the list, inside the nav, with role="status". It
// isn't a crumb (the list keeps its six), it sits after the last one behind
// the same drawn slash, muted like the crumbs on the way. Without a status
// there's no span, and the nav lays out as it always did.
export const Status: Story = {
  name: 'Status segment',
  render: args => <Stack gap={12}>
    <Breadcrumb {...args} status="Saved" />
    <Breadcrumb {...args} label="Without status" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'Breadcrumb' })
    const status = within(nav).getByRole('status')
    await expect(status.tagName).toBe('SPAN')
    await expect(status).toHaveClass('sl-breadcrumb-status')
    await expect(status).toHaveTextContent(/^Saved$/)
    await expect(status.parentElement).toBe(nav)
    await expect(status.previousElementSibling?.tagName).toBe('OL')
    const crumbs = within(nav).getAllByRole('listitem')
    await expect(crumbs).toHaveLength(6)
    await expect(within(nav).getByRole('list')).not.toContainElement(status)
    await expect(getComputedStyle(status, '::before').content).toBe('""')
    await expect(lean(status)).toBeCloseTo(lean(crumbs[1]))
    await expect(getComputedStyle(status).color).toBe(getComputedStyle(within(nav).getByRole('link', { name: 'Home' })).color)
    // After the last crumb, on its line.
    const last = box(crumbs[5])
    await expect(box(status).left).toBeGreaterThanOrEqual(last.right)
    await expect(box(status).top).toBeLessThan(last.bottom)
    await expect(box(status).bottom).toBeGreaterThan(last.top)
    const plain = canvas.getByRole('navigation', { name: 'Without status' })
    await expect(within(plain).queryByRole('status')).toBeNull()
    await expect(plain.querySelector('.sl-breadcrumb-status')).toBeNull()
    await expect(getComputedStyle(plain).display).toBe('block')
  },
}

// The compound form takes a status too, here a Badge.
export const StatusCompound: Story = {
  name: 'Status with compound parts',
  render: () => <Breadcrumb label="Docs" status={<Badge tone="success">Published</Badge>}>
    <Breadcrumb.Item href="#docs">Docs</Breadcrumb.Item>
    <Breadcrumb.Item current>Release notes</Breadcrumb.Item>
  </Breadcrumb>,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Docs' })
    const status = within(nav).getByRole('status')
    const crumbs = within(nav).getAllByRole('listitem')
    await expect(crumbs).toHaveLength(2)
    await expect(status.querySelector('.sl-badge')).toHaveTextContent('Published')
    await expect(status.previousElementSibling).toHaveClass('sl-breadcrumb-list')
    await expect(box(status).left).toBeGreaterThanOrEqual(box(crumbs[1]).right)
  },
}

// An editor's save state. The status starts as '', so the live region is
// there before its first message and draws no slash; Save walks it through
// "Saving…" to "Saved" in the same element, which is what gets announced.
function Saving() {
  const [status, setStatus] = useState('')
  return <Stack gap={12}>
    <Breadcrumb label="Entry" items={items.slice(0, 3)} status={status} />
    <Button size="sm" onClick={() => { setStatus('Saving…'); setTimeout(() => setStatus('Saved'), 300) }}>Save</Button>
  </Stack>
}
export const StatusUpdates: Story = {
  name: 'Status updates in one live region',
  render: () => <Saving />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const nav = canvas.getByRole('navigation', { name: 'Entry' })
    const status = within(nav).getByRole('status')
    await expect(status.textContent).toBe('')
    await expect(getComputedStyle(status, '::before').content).toBe('none')
    await realClick(canvas.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(status).toHaveTextContent('Saving…'))
    await expect(getComputedStyle(status, '::before').content).toBe('""')
    await waitFor(() => expect(status).toHaveTextContent('Saved'))
    await expect(within(nav).getByRole('status')).toBe(status)
    await expect(nav.querySelectorAll('[role="status"]')).toHaveLength(1)
  },
}

// In a narrow nav the crumbs wrap and truncate, but the status keeps its
// whole text, wrapping onto a line of its own when the crumbs fill theirs.
export const StatusNarrow: Story = {
  name: 'Status in a narrow nav',
  render: args => <div style={{ inlineSize: 240 }}><Breadcrumb {...args} status="All changes saved" /></div>,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Breadcrumb' })
    const status = within(nav).getByRole('status')
    await expect(status.scrollWidth).toBeLessThanOrEqual(status.clientWidth)
    await expect(getComputedStyle(status).textOverflow).not.toBe('ellipsis')
    await expect(box(status).right).toBeLessThanOrEqual(box(nav).right + 0.5)
    await expect(box(status).left).toBeGreaterThanOrEqual(box(nav).left - 0.5)
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth)
  },
}

// Right to left, the status sits to the left of the last crumb, and its
// slash leans the other way.
export const StatusRightToLeft: Story = {
  name: 'Status, right to left',
  render: args => <Slant dir="rtl"><Breadcrumb {...args} items={items.slice(0, 3)} status="Saved" /></Slant>,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Breadcrumb' })
    const status = within(nav).getByRole('status')
    const crumbs = within(nav).getAllByRole('listitem')
    await expect(box(status).right).toBeLessThanOrEqual(box(crumbs[2]).left)
    await expect(lean(status)).toBeLessThan(0)
  },
}

export const DocsDemo = docsDemo('breadcrumb')
