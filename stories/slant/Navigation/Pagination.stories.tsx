import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Pagination, Slant, Stack, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Navigation/Pagination',
  component: Pagination,
  tags: ['slant'],
  ...slantStory,
  args: {
    count: 20,
    onValueChange: fn(),
  },
} satisfies Meta<typeof Pagination>
export default meta
type Story = StoryObj<typeof meta>

// What each slot between previous and next shows: a page number or "…".
const slots = (nav: HTMLElement) => Array.from(nav.querySelectorAll('li')).slice(1, -1).map(item => item.textContent)
const navIn = (canvasElement: HTMLElement, name = 'Pagination') => within(canvasElement).getByRole('navigation', { name })
const current = (nav: HTMLElement) => nav.querySelector('[aria-current="page"]')

export const Playground: Story = {}

// A named nav around a list. Each page is a button named "Page n" showing n;
// the current one has aria-current="page". The gaps are ellipses hidden from
// screen readers, and previous is disabled on the first page.
export const Structure: Story = {
  name: 'Pages and gaps',
  play: async ({ canvasElement }) => {
    const nav = navIn(canvasElement)
    const page = (n: number) => within(nav).getByRole('button', { name: `Page ${n}` })
    await expect(within(nav).getByRole('list').tagName).toBe('UL')
    await expect(slots(nav)).toEqual(['1', '2', '3', '4', '5', '…', '20'])
    await expect(page(1)).toHaveAttribute('aria-current', 'page')
    await expect(page(1)).toHaveTextContent(/^1$/)
    await expect(page(20)).toHaveTextContent(/^20$/)
    await expect(page(2)).not.toHaveAttribute('aria-current')
    await expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1)
    const gap = Array.from(nav.querySelectorAll('li')).find(item => item.textContent === '…')
    await expect(gap).toHaveAttribute('aria-hidden', 'true')
    await expect(within(nav).getAllByRole('listitem')).toHaveLength(8)
    await expect(within(nav).getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await expect(within(nav).getByRole('button', { name: 'Next page' })).toBeEnabled()
  },
}

// Uncontrolled from defaultValue: next, previous and the pages move it and
// report the new page. The row keeps the same number of slots wherever the
// current page is, so the controls don't jump.
export const Uncontrolled: Story = {
  args: { defaultValue: 5 },
  play: async ({ canvasElement, args }) => {
    const nav = navIn(canvasElement)
    const button = (name: string) => within(nav).getByRole('button', { name })
    await expect(slots(nav)).toEqual(['1', '…', '4', '5', '6', '…', '20'])
    await userEvent.click(button('Next page'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(6)
    await expect(current(nav)).toBe(button('Page 6'))
    await expect(slots(nav)).toEqual(['1', '…', '5', '6', '7', '…', '20'])
    await userEvent.click(button('Page 20'))
    await expect(slots(nav)).toEqual(['1', '…', '16', '17', '18', '19', '20'])
    await expect(button('Next page')).toBeDisabled()
    await userEvent.click(button('Previous page'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(19)
    await userEvent.click(button('Page 1'))
    await expect(slots(nav)).toEqual(['1', '2', '3', '4', '5', '…', '20'])
    await expect(button('Previous page')).toBeDisabled()
    // Walk every page: seven slots each time, the current one among them.
    for (let page = 2; page <= 20; page++) {
      await userEvent.click(button('Next page'))
      await expect(slots(nav)).toHaveLength(7)
      await expect(current(nav)).toHaveTextContent(String(page))
    }
    await expect(args.onValueChange).toHaveBeenCalledTimes(23)
  },
}

// No arrow keys: Tab walks the enabled controls in order, and Enter or Space
// activates one. Focus stays on the control pressed; when next disables
// itself on the last page, focus moves to the current page.
export const Keyboard: Story = {
  args: { count: 6 },
  play: async ({ canvasElement, args }) => {
    const nav = navIn(canvasElement)
    const button = (name: string) => within(nav).getByRole('button', { name })
    await expect(slots(nav)).toEqual(['1', '2', '3', '4', '5', '6'])
    button('Page 1').focus()
    await userEvent.tab()
    await expect(button('Page 2')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await expect(button('Page 2')).toHaveAttribute('aria-current', 'page')
    await expect(button('Page 2')).toHaveFocus()
    await userEvent.tab({ shift: true })
    await userEvent.tab({ shift: true })
    await expect(button('Previous page')).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    // Previous disabled itself: focus is on the current page, not lost.
    await expect(button('Previous page')).toBeDisabled()
    await expect(button('Page 1')).toHaveFocus()
    await userEvent.click(button('Page 5'))
    button('Next page').focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(6)
    await expect(button('Next page')).toBeDisabled()
    await expect(button('Page 6')).toHaveFocus()
  },
}

// Controlled: the page is the parent's. Changes are requests, so a parent
// that ignores them keeps its page.
export const Controlled: Story = {
  args: { value: 3 },
  play: async ({ canvasElement, args }) => {
    const nav = navIn(canvasElement)
    const button = (name: string) => within(nav).getByRole('button', { name })
    await expect(current(nav)).toBe(button('Page 3'))
    await userEvent.click(button('Next page'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await expect(current(nav)).toBe(button('Page 3'))
    await userEvent.click(button('Page 3'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// Controlled with state: the pagination and the rest of the page share it.
function Results({ onValueChange }: { onValueChange?: (page: number) => void }) {
  const [page, setPage] = useState(1)
  const change = (next: number) => { onValueChange?.(next); setPage(next) }
  return <Stack gap={12}>
    <Pagination label="Results" count={12} value={page} onValueChange={change} />
    <Text>Showing page {page}</Text>
    <Button size="sm" onClick={() => setPage(12)}>Last page</Button>
  </Stack>
}

export const ControlledState: Story = {
  name: 'Controlled with state',
  render: ({ onValueChange }) => <Results onValueChange={onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const nav = navIn(canvasElement, 'Results')
    const button = (name: string) => within(nav).getByRole('button', { name })
    await userEvent.click(button('Page 4'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
    await expect(canvas.getByText('Showing page 4')).toBeInTheDocument()
    await expect(current(nav)).toBe(button('Page 4'))
    await userEvent.click(canvas.getByRole('button', { name: 'Last page' }))
    await expect(current(nav)).toBe(button('Page 12'))
    await expect(slots(nav)).toEqual(['1', '…', '8', '9', '10', '11', '12'])
    await expect(button('Next page')).toBeDisabled()
  },
}

// With href, every control is a real link that works without JavaScript; a
// plain click still reports the page, a modified one (a new tab) doesn't. At
// an end the arrow keeps role="link" and aria-disabled but loses its href.
export const Links: Story = {
  args: {
    href: page => `#page-${page}`,
    // The story stays on its page: links here would only change the hash.
    onClick: event => event.preventDefault(),
  },
  play: async ({ canvasElement, args }) => {
    const nav = navIn(canvasElement)
    const link = (name: string) => within(nav).getByRole('link', { name })
    await expect(within(nav).queryAllByRole('button')).toHaveLength(0)
    await expect(link('Page 3')).toHaveAttribute('href', '#page-3')
    await expect(link('Page 1')).toHaveAttribute('aria-current', 'page')
    await expect(link('Previous page')).toHaveAttribute('aria-disabled', 'true')
    await expect(link('Previous page')).not.toHaveAttribute('href')
    await expect(link('Next page')).toHaveAttribute('href', '#page-2')
    await expect(link('Next page')).toHaveAttribute('rel', 'next')
    await userEvent.click(link('Page 3'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    await expect(link('Page 3')).toHaveAttribute('aria-current', 'page')
    await expect(link('Previous page')).toHaveAttribute('href', '#page-2')
    await expect(link('Previous page')).not.toHaveAttribute('aria-disabled')
    // One user, so the held Control reaches the click.
    const user = userEvent.setup()
    await user.keyboard('{Control>}')
    await user.click(link('Page 5'))
    await user.keyboard('{/Control}')
    await expect(args.onValueChange).not.toHaveBeenCalledWith(5)
    await expect(link('Page 3')).toHaveAttribute('aria-current', 'page')
    link('Next page').focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(4)
  },
}

// The compact form: previous, "Page 3 of 10" read politely as it changes,
// and next. When next disables itself, focus moves to previous.
export const Compact: Story = {
  args: { variant: 'compact', count: 10, defaultValue: 8 },
  play: async ({ canvasElement, args }) => {
    const nav = navIn(canvasElement)
    const button = (name: string) => within(nav).getByRole('button', { name })
    const status = within(nav).getByText('Page 8 of 10')
    await expect(status).toHaveAttribute('aria-live', 'polite')
    await expect(within(nav).queryByRole('button', { name: /^Page \d+$/ })).toBeNull()
    await expect(within(nav).getAllByRole('listitem')).toHaveLength(3)
    button('Next page').focus()
    await userEvent.keyboard('{Enter}')
    await expect(status).toHaveTextContent('Page 9 of 10')
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(10)
    await expect(status).toHaveTextContent('Page 10 of 10')
    await expect(button('Next page')).toBeDisabled()
    await expect(button('Previous page')).toHaveFocus()
  },
}

// value is clamped to 1…count, and a count of 0 or 1 still renders the nav,
// with both arrows disabled.
export const Edges: Story = {
  name: 'Clamping and empty',
  render: ({ onValueChange }) => <Stack gap={12}>
    <Pagination label="Clamped" count={10} value={50} onValueChange={onValueChange} />
    <Pagination label="Single" count={1} />
    <Pagination label="Empty" count={0} />
    <Pagination label="Empty, compact" count={0} variant="compact" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const clamped = navIn(canvasElement, 'Clamped')
    await expect(current(clamped)).toHaveTextContent(/^10$/)
    await expect(slots(clamped)).toEqual(['1', '…', '6', '7', '8', '9', '10'])
    await expect(within(clamped).getByRole('button', { name: 'Next page' })).toBeDisabled()
    await userEvent.click(within(clamped).getByRole('button', { name: 'Previous page' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(9)
    const single = navIn(canvasElement, 'Single')
    await expect(slots(single)).toEqual(['1'])
    await expect(current(single)).toHaveTextContent(/^1$/)
    const empty = navIn(canvasElement, 'Empty')
    await expect(slots(empty)).toEqual([])
    await expect(within(navIn(canvasElement, 'Empty, compact')).getByText('Page 0 of 0')).toBeInTheDocument()
    for (const nav of [single, empty, navIn(canvasElement, 'Empty, compact')]) {
      await expect(within(nav).getByRole('button', { name: 'Previous page' })).toBeDisabled()
      await expect(within(nav).getByRole('button', { name: 'Next page' })).toBeDisabled()
    }
  },
}

// siblings and boundaries widen the window: two pages either side and two at
// each end make eleven slots, whichever page is current. Everything shows
// when the pages fit.
export const SiblingsAndBoundaries: Story = {
  name: 'Siblings and boundaries',
  render: ({ onValueChange }) => <Stack gap={12}>
    <Pagination label="Wide" count={50} defaultValue={25} siblings={2} boundaries={2} onValueChange={onValueChange} />
    <Pagination label="Seven" count={7} defaultValue={4} />
    <Pagination label="Eight" count={8} defaultValue={4} />
    <Pagination label="No boundaries" count={30} defaultValue={15} boundaries={0} siblings={2} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const wide = navIn(canvasElement, 'Wide')
    await expect(slots(wide)).toEqual(['1', '2', '…', '23', '24', '25', '26', '27', '…', '49', '50'])
    await userEvent.click(within(wide).getByRole('button', { name: 'Page 1' }))
    await expect(slots(wide)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '…', '49', '50'])
    await userEvent.click(within(wide).getByRole('button', { name: 'Page 50' }))
    await expect(slots(wide)).toEqual(['1', '2', '…', '43', '44', '45', '46', '47', '48', '49', '50'])
    await expect(slots(navIn(canvasElement, 'Seven'))).toEqual(['1', '2', '3', '4', '5', '6', '7'])
    await expect(slots(navIn(canvasElement, 'Eight'))).toEqual(['1', '2', '3', '4', '5', '…', '8'])
    await expect(slots(navIn(canvasElement, 'No boundaries'))).toEqual(['…', '13', '14', '15', '16', '17', '…'])
  },
}

const ref = createRef<HTMLElement>()

// The ref, className, style and other attributes reach the nav. size moves
// the controls along the control-height scale.
export const RefAndSize: Story = {
  name: 'Ref, attributes and size',
  render: () => <Stack gap={12}>
    <Pagination ref={ref} count={5} className="custom-pages" data-testid="pages" />
    <Pagination label="Small" count={5} size="sm" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const nav = navIn(canvasElement)
    await expect(ref.current).toBe(nav)
    await expect(nav).toHaveClass('sl-pagination', 'custom-pages')
    await expect(nav).toHaveAttribute('data-testid', 'pages')
    const height = (name: string) => within(navIn(canvasElement, name)).getByRole('button', { name: 'Page 2' }).getBoundingClientRect().height
    await expect(height('Pagination')).toBe(34)
    await expect(height('Small')).toBe(28)
  },
}

// Right to left: previous sits on the right and the pages run leftward, and
// the chevrons mirror. There are no arrow keys to swap.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { defaultValue: 5 },
  render: args => <Stack gap={12}>
    <Pagination {...args} label="Left to right" />
    <Slant dir="rtl"><Pagination {...args} /></Slant>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const ltr = navIn(canvasElement, 'Left to right'), rtl = navIn(canvasElement)
    const box = (nav: HTMLElement, name: string) => within(nav).getByRole('button', { name }).getBoundingClientRect()
    await expect(box(rtl, 'Previous page').left).toBeGreaterThan(box(rtl, 'Next page').left)
    await expect(box(rtl, 'Page 6').right).toBeLessThanOrEqual(box(rtl, 'Page 5').left)
    await expect(box(ltr, 'Previous page').left).toBeLessThan(box(ltr, 'Next page').left)
    const chevron = (nav: HTMLElement) => getComputedStyle(nav.querySelector('.sl-pagination-chevron') as Element).transform
    await expect(chevron(rtl)).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    await expect(chevron(ltr)).toBe('none')
    await userEvent.click(within(rtl).getByRole('button', { name: 'Next page' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(6)
  },
}

export const DocsDemo = docsDemo('pagination')
