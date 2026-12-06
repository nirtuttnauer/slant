import type { Meta, StoryObj } from '@storybook/react-vite'
import { Slant, Sources, Stack, Text, type SourceItem } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const items: SourceItem[] = [
  { href: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/', title: 'Disclosure pattern', description: 'How a button shows and hides a section.' },
  { href: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/ol', title: 'The ordered list element' },
  { href: '/lab/slant/docs/disclosure', title: 'Slant Disclosure', site: 'Slant docs' },
]

const meta = {
  title: 'Slant/Chat/Sources',
  component: Sources,
  tags: ['slant'],
  ...slantStory,
  args: { items, onOpenChange: fn() },
} satisfies Meta<typeof Sources>
export default meta
type Story = StoryObj<typeof meta>

const toggleOf = (canvasElement: HTMLElement) => {
  const toggle = canvasElement.querySelector<HTMLButtonElement>('.sl-sources-toggle')
  if (!toggle) throw new Error('No Sources toggle')
  return toggle
}
// The panel the toggle controls.
const panelOf = (button: HTMLElement) => button.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '')
// Each entry's site as shown, or null where there is none.
const sitesOf = (root: ParentNode) => Array.from(root.querySelectorAll('.sl-sources-item'), item => item.querySelector('.sl-sources-site')?.textContent ?? null)

export const Playground: Story = {}

// Folded by default under the count, in Disclosure's button inside an h3. The
// initials of the first sites lead the title, hidden from screen readers, so
// the button is named by the count alone. One source is singular.
export const Folded: Story = {
  name: 'Folded under the count',
  render: args => <Stack gap={12}>
    <Sources {...args} />
    <Sources items={items.slice(0, 1)} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: '3 sources' })
    await expect(toggle).toHaveClass('sl-sources-toggle')
    await expect(toggle.parentElement?.tagName).toBe('H3')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
    // A quiet toggle, as wide as its title rather than the row.
    await expect(toggle.getBoundingClientRect().width).toBeLessThan((toggle.closest('.sl-sources') as Element).getBoundingClientRect().width)
    const chips = toggle.querySelector('.sl-sources-chips')
    await expect(chips).toHaveAttribute('aria-hidden', 'true')
    await expect(Array.from(toggle.querySelectorAll('.sl-sources-chip'), chip => chip.textContent)).toEqual(['W', 'D', 'S'])
    await expect(canvas.getByRole('button', { name: '1 source' })).toHaveAttribute('aria-expanded', 'false')
  },
}

// Open, it is a numbered list in the order given: each entry a link named by
// its title, its site muted beside it (the host of href, or `site`), and the
// description under it. Enter opens it, and Tab moves on to the first link.
export const Opens: Story = {
  name: 'Opens and lists numbered links with sites',
  play: async ({ canvasElement, args }) => {
    const toggle = toggleOf(canvasElement)
    toggle.focus()
    await press('{Enter}')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    const panel = panelOf(toggle) as HTMLElement
    await expect(panel).not.toHaveAttribute('hidden')
    const list = within(panel).getByRole('list')
    await expect(list.tagName).toBe('OL')
    await expect(list).toHaveClass('sl-sources-list')
    const entries = within(list).getAllByRole('listitem')
    await expect(entries).toHaveLength(3)
    await expect(getComputedStyle(entries[0]).listStyleType).toBe('decimal')
    const links = within(list).getAllByRole('link')
    await expect(links.map(link => link.getAttribute('href'))).toEqual(items.map(item => item.href))
    await expect(links[0]).toHaveAccessibleName('Disclosure pattern')
    await expect(links[2]).toHaveAccessibleName('Slant Disclosure')
    await expect(links[0]).not.toHaveAttribute('target')
    await expect(links[0]).not.toHaveAttribute('rel')
    await expect(sitesOf(list)).toEqual(['www.w3.org', 'developer.mozilla.org', 'Slant docs'])
    await expect(getComputedStyle(entries[0].querySelector('.sl-sources-site') as Element).color).toBe(getComputedStyle(entries[0].querySelector('.sl-sources-description') as Element).color)
    await expect(entries[0].querySelector('.sl-sources-description')).toHaveTextContent('How a button shows and hides a section.')
    await expect(entries[1].querySelector('.sl-sources-description')).toBeNull()
    await userEvent.tab()
    await expect(links[0]).toHaveFocus()
  },
}

// external opens each link in a new tab without a referrer, says so in
// hidden text, and adds a hidden arrow after the title.
export const External: Story = {
  args: { external: true, defaultOpen: true },
  play: async ({ canvasElement }) => {
    const links = within(panelOf(toggleOf(canvasElement)) as HTMLElement).getAllByRole('link')
    for (const link of links) {
      await expect(link).toHaveAttribute('target', '_blank')
      await expect(link).toHaveAttribute('rel', 'noreferrer')
      await expect(link.querySelector('.sl-sources-external')).toHaveAttribute('aria-hidden', 'true')
      await expect(link.querySelector('.sl-sr')).toHaveTextContent('(opens in a new tab)')
    }
    await expect(links[0]).toHaveAccessibleName('Disclosure pattern (opens in a new tab)')
  },
}

// The site falls back to the host only for an absolute URL with one. A
// malformed, relative or mailto: href shows no site, unless `site` names it;
// a port stays part of the host. The chips skip the entries without a site.
export const BadUrl: Story = {
  name: 'Bad URL falls back',
  args: {
    defaultOpen: true,
    items: [
      { href: 'not a url', title: 'Notes' },
      { href: '/lab/slant/docs/thread', title: 'Thread' },
      { href: 'mailto:team@example.com', title: 'Write to the team' },
      { href: 'https://example.com:8080/report', title: 'Report' },
      { href: '/lab/slant/docs/message', title: 'Message', site: 'Docs' },
    ],
  },
  play: async ({ canvasElement }) => {
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAccessibleName('5 sources')
    await expect(sitesOf(panelOf(toggle) as HTMLElement)).toEqual([null, null, null, 'example.com:8080', 'Docs'])
    await expect(Array.from(toggle.querySelectorAll('.sl-sources-chip'), chip => chip.textContent)).toEqual(['E', 'D'])
    await expect(within(canvasElement).getByRole('link', { name: 'Notes' })).toHaveAttribute('href', 'not a url')
  },
}

// Controlled, `open` alone decides: a press asks through onOpenChange, and the
// list stays folded until the parent opens it.
export const Controlled: Story = {
  args: { open: false },
  play: async ({ canvasElement, args }) => {
    const toggle = toggleOf(canvasElement)
    await userEvent.click(toggle)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
  },
}

// Under RTL the numbers sit on the right, the site follows the link to its
// left, and the new-tab arrow turns to point the way the text runs.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { external: true, defaultOpen: true },
  render: args => <Slant dir="rtl"><Sources {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector('.sl-sources-list') as HTMLElement
    const style = getComputedStyle(list)
    await expect(Number.parseFloat(style.paddingRight)).toBeGreaterThan(0)
    await expect(Number.parseFloat(style.paddingLeft)).toBe(0)
    const first = list.querySelector('.sl-sources-item') as HTMLElement
    const link = first.querySelector('.sl-sources-link') as HTMLElement
    const site = first.querySelector('.sl-sources-site') as HTMLElement
    await expect(site.getBoundingClientRect().right).toBeLessThanOrEqual(link.getBoundingClientRect().left)
    await expect(getComputedStyle(link.querySelector('.sl-sources-external') as Element).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    const toggle = toggleOf(canvasElement)
    const chips = toggle.querySelector('.sl-sources-chips') as HTMLElement
    const title = toggle.querySelector('.sl-sources-title') as HTMLElement
    await expect(chips.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().left)
  },
}

// The ref reaches the root div, with className, style and other attributes;
// heading and toggleProps reach Disclosure's heading and button, title
// replaces the count, and children follow the list.
const sourcesRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Sources {...args} ref={sourcesRef} className="citations" data-testid="sources" style={{ maxWidth: 480 }}
    title="Read more" defaultOpen heading="h4" toggleProps={{ id: 'sources-toggle', className: 'mine' }}>
    <Text variant="hint">Searched 14 pages.</Text>
  </Sources>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('sources')
    await expect(sourcesRef.current).toBe(root)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveClass('sl-disclosure', 'sl-sources', 'citations')
    await expect(root.style.maxWidth).toBe('480px')
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAccessibleName('Read more')
    await expect(toggle).toHaveAttribute('id', 'sources-toggle')
    await expect(toggle).toHaveClass('sl-disclosure-toggle', 'sl-sources-toggle', 'mine')
    await expect(toggle.parentElement?.tagName).toBe('H4')
    const panel = panelOf(toggle) as HTMLElement
    await expect(panel.lastElementChild).toHaveTextContent('Searched 14 pages.')
    await expect(panel.lastElementChild?.previousElementSibling).toHaveClass('sl-sources-list')
  },
}

export const DocsDemo = docsDemo('sources')
