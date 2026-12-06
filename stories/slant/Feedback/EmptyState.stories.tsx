import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, EmptyState, InboxIcon, Slant, Stack } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const onCreate = fn()

const meta = {
  title: 'Slant/Feedback/EmptyState',
  component: EmptyState,
  tags: ['slant'],
  ...slantStory,
  args: {
    title: 'No checkpoints yet',
    children: 'A checkpoint saves the workspace before each agent run, so you can roll back.',
    actions: <>
      <Button size="sm" variant="primary" onClick={onCreate}>Create checkpoint</Button>
      <Button size="sm" variant="ghost">Learn more</Button>
    </>,
  },
} satisfies Meta<typeof EmptyState>
export default meta
type Story = StoryObj<typeof meta>

const pixels = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('.sl-empty-state-pixel'))

// An h3 title, a muted description, the default mark hidden from screen
// readers, and the actions in the tab order in the order given.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const title = canvas.getByRole('heading', { level: 3, name: 'No checkpoints yet' })
    const root = title.closest<HTMLElement>('.sl-empty-state')
    await expect(root).toHaveAttribute('data-size', 'md')
    await expect(canvas.getByText(/saves the workspace/)).toHaveClass('sl-empty-state-description')
    const icon = root?.querySelector('.sl-empty-state-icon')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    await expect(pixels(canvasElement)).toHaveLength(4)
    // The lit pixel waits over the slot at the inline end: on the right in LTR.
    const [lit, first] = pixels(canvasElement).map(pixel => pixel.getBoundingClientRect())
    await expect(lit.left).toBeGreaterThan(first.left)
    await expect(lit.bottom).toBeLessThanOrEqual(first.top)

    onCreate.mockClear()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Create checkpoint' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(onCreate).toHaveBeenCalledTimes(1)
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Learn more' })).toHaveFocus()
  },
}

// titleAs fits the title to the page's outline; `p` drops the heading.
export const TitleLevels: Story = {
  name: 'Title levels',
  args: { actions: undefined },
  render: args => <Stack gap={10}>
    <EmptyState {...args} titleAs="h2" title="No projects" />
    <EmptyState {...args} title="No branches" />
    <EmptyState {...args} titleAs="h4" title="No commits" />
    <EmptyState {...args} titleAs="p" title="No tags" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('heading', { name: 'No projects' }).tagName).toBe('H2')
    await expect(canvas.getByRole('heading', { name: 'No branches' }).tagName).toBe('H3')
    await expect(canvas.getByRole('heading', { name: 'No commits' }).tagName).toBe('H4')
    await expect(canvas.queryByRole('heading', { name: 'No tags' })).toBeNull()
    const tags = canvas.getByText('No tags')
    await expect(tags.tagName).toBe('P')
    await expect(tags).toHaveClass('sl-empty-state-title')
    await expect(getComputedStyle(tags).fontSize).toBe(getComputedStyle(canvas.getByText('No projects')).fontSize)
  },
}

// Your own icon replaces the pixels, takes the muted colour, and stays decorative.
export const CustomIcon: Story = {
  name: 'Custom icon',
  args: { icon: <InboxIcon size={22} />, title: 'Inbox zero', children: 'Nothing waiting on you.', actions: undefined },
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector<HTMLElement>('.sl-empty-state-icon')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    await expect(icon?.querySelector('svg')).not.toBeNull()
    await expect(pixels(canvasElement)).toHaveLength(0)
    await expect(icon?.querySelector('svg')).toHaveAttribute('stroke', 'currentColor')
    await expect(within(canvasElement).getByRole('heading', { name: 'Inbox zero' })).toBeVisible()
  },
}

// sm for a list or a narrow column: smaller type, tighter padding.
export const Sizes: Story = {
  render: args => <Stack gap={10}>
    <EmptyState {...args} data-testid="md" />
    <EmptyState {...args} size="sm" title="No results" data-testid="sm">Try a shorter search.</EmptyState>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const md = canvas.getByTestId('md'), sm = canvas.getByTestId('sm')
    await expect(sm).toHaveAttribute('data-size', 'sm')
    const titleSize = (root: HTMLElement) => Number.parseFloat(getComputedStyle(root.querySelector('.sl-empty-state-title') as Element).fontSize)
    await expect(titleSize(sm)).toBeLessThan(titleSize(md))
    await expect(Number.parseFloat(getComputedStyle(sm).paddingTop)).toBeLessThan(Number.parseFloat(getComputedStyle(md).paddingTop))
    const pixelSize = (root: HTMLElement) => pixels(root)[1].getBoundingClientRect().height
    await expect(pixelSize(sm)).toBeLessThan(pixelSize(md))
  },
}

// Logical: under RTL the actions run from the right, and the mark mirrors,
// so the lit pixel waits on the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><EmptyState {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const create = canvas.getByRole('button', { name: 'Create checkpoint' }).getBoundingClientRect()
    const more = canvas.getByRole('button', { name: 'Learn more' }).getBoundingClientRect()
    await expect(create.left).toBeGreaterThan(more.left)
    const [lit, first] = pixels(canvasElement).map(pixel => pixel.getBoundingClientRect())
    await expect(lit.left).toBeLessThan(first.left)
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Create checkpoint' })).toHaveFocus()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const emptyRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <EmptyState {...args} ref={emptyRef} className="checkpoints-empty" data-testid="empty" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('empty')
    await expect(emptyRef.current).toBe(root)
    await expect(root).toHaveClass('sl-empty-state', 'checkpoints-empty')
    await expect(root).toContainElement(within(canvasElement).getByRole('heading', { name: 'No checkpoints yet' }))
  },
}

export const DocsDemo = docsDemo('empty-state')
