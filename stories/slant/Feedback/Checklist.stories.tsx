import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Checklist, type ChecklistItem, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const release: ChecklistItem[] = [
  { id: 'tests', label: 'Tests pass', status: 'pass', evidence: { href: '#run-42', label: 'Run 42' } },
  { id: 'budget', label: 'Entry JS under budget', status: 'fail', reason: '108 KB of 107 KB', next: 'Lazy-load CodeBlock in the docs' },
]

const everyStatus: ChecklistItem[] = [
  { id: 'pass', label: 'Types check', status: 'pass' },
  { id: 'fail', label: 'Entry JS under budget', status: 'fail' },
  { id: 'warn', label: 'Every image has alt text', status: 'warn' },
  { id: 'pending', label: 'Lighthouse score', status: 'pending' },
  { id: 'skipped', label: 'Translations up to date', status: 'skipped' },
]

const meta = {
  title: 'Slant/Feedback/Checklist',
  component: Checklist,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Release checks', items: release },
} satisfies Meta<typeof Checklist>
export default meta
type Story = StoryObj<typeof meta>

const rows = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('.sl-checklist-item'))

// A group named by its label: the count, then a list with a row per check,
// each with its status read after its label.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Release checks' })
    await expect(root).toHaveClass('sl-checklist')
    await expect(root.querySelector('.sl-checklist-summary')).toHaveTextContent('1 passed, 1 failed')
    await expect(root.querySelector('.sl-checklist-summary')).not.toHaveAttribute('role')
    const items = within(root).getAllByRole('listitem')
    await expect(items).toHaveLength(2)
    await expect(items.map(item => item.getAttribute('data-status'))).toEqual(['pass', 'fail'])
    await expect(items[0].querySelector('.sl-checklist-label')).toHaveTextContent('Tests pass, Passed')
    await expect(items[0].querySelector('.sl-checklist-label .sl-sr')).toHaveTextContent(', Passed')
    await expect(items[0].querySelector('.sl-checklist-mark')).toHaveAttribute('aria-hidden', 'true')
    await expect(items[1].querySelector('.sl-checklist-reason')).toHaveTextContent('108 KB of 107 KB')
    await expect(items[1].querySelector('.sl-checklist-next')).toHaveTextContent('Next step: Lazy-load CodeBlock in the docs')
    await expect(items[1].querySelector('.sl-checklist-next-lead')).toHaveTextContent('Next step:')
    // The evidence link names its run and is described by its check.
    const evidence = within(items[0]).getByRole('link', { name: 'Run 42' })
    await expect(evidence).toHaveClass('sl-checklist-evidence')
    await expect(evidence).toHaveAttribute('href', '#run-42')
    await expect(evidence).toHaveAccessibleDescription(/^Tests pass ?, Passed$/)
  },
}

// Each status has its mark in its tone, and a skipped check's label is muted.
export const EveryStatus: Story = {
  name: 'Every status',
  args: { items: everyStatus },
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Release checks' })
    await expect(root.querySelector('.sl-checklist-summary')).toHaveTextContent('1 passed, 1 failed, 1 warning, 1 pending, 1 skipped')
    const items = rows(root)
    await expect(items.map(item => item.querySelector('.sl-checklist-mark')?.getAttribute('data-tone'))).toEqual(['success', 'danger', 'warning', 'neutral', 'neutral'])
    for (const item of items) await expect(item.querySelector('.sl-checklist-mark svg')).not.toBeNull()
    await expect(items.map(item => item.querySelector('.sl-sr')?.textContent)).toEqual([', Passed', ', Failed', ', Warning', ', Pending', ', Skipped'])
    const muted = getComputedStyle(root.querySelector('.sl-checklist-summary') as Element).color
    await expect(getComputedStyle(items[4].querySelector('.sl-checklist-label') as Element).color).toBe(muted)
    await expect(getComputedStyle(items[0].querySelector('.sl-checklist-label') as Element).color).not.toBe(muted)
  },
}

// Groups: each a section under its heading (h3 by default) with its own
// count, its list named by the heading; the summary counts them all.
export const Groups: Story = {
  args: {
    items: undefined,
    groups: [
      { id: 'build', label: 'Build', items: release },
      { label: 'Content', items: [{ id: 'alt', label: 'Every image has alt text', status: 'warn', reason: '2 images have none' }] },
    ],
  },
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Release checks' })
    await expect(root.querySelector('.sl-checklist-summary')).toHaveTextContent('1 passed, 1 failed, 1 warning')
    const headings = within(root).getAllByRole('heading', { level: 3 })
    await expect(headings.map(heading => heading.textContent)).toEqual(['Build', 'Content'])
    const build = within(root).getByRole('list', { name: 'Build' })
    const content = within(root).getByRole('list', { name: 'Content' })
    await expect(within(build).getAllByRole('listitem')).toHaveLength(2)
    await expect(within(content).getAllByRole('listitem')).toHaveLength(1)
    const sections = root.querySelectorAll('section.sl-checklist-group')
    await expect(sections).toHaveLength(2)
    await expect(sections[0].querySelector('.sl-checklist-group-count')).toHaveTextContent('1 passed, 1 failed')
    await expect(sections[1].querySelector('.sl-checklist-group-count')).toHaveTextContent('1 warning')
  },
}

// headingLevel moves the groups' headings in the outline.
export const HeadingLevel: Story = {
  name: 'Heading level',
  args: { items: undefined, headingLevel: 5, groups: [{ label: 'Build', items: release }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { level: 5, name: 'Build' })).toHaveClass('sl-checklist-group-label')
  },
}

// live: the summary is a polite status region and pending checks spin. As
// checks finish, the count changes in place.
function Running() {
  const [items, setItems] = useState<ChecklistItem[]>(everyStatus.map(item => ({ ...item, status: 'pending' })))
  const finish = () => setItems(current => {
    const index = current.findIndex(item => item.status === 'pending')
    return index < 0 ? current : current.map((item, at) => at === index ? everyStatus[at] : item)
  })
  return <Stack gap={12}>
    <Checklist label="Release checks" items={items} live />
    <div><Button size="sm" onClick={finish}>Finish one</Button></div>
  </Stack>
}

export const Live: Story = {
  render: () => <Running />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const status = canvas.getByRole('status')
    await expect(status).toHaveClass('sl-checklist-summary')
    await expect(status).toHaveTextContent('5 pending')
    await expect(rows(canvasElement)[0].querySelector('.sl-checklist-mark .sl-spinner')).not.toBeNull()
    await realClick(canvas.getByRole('button', { name: 'Finish one' }))
    await waitFor(() => expect(status).toHaveTextContent('1 passed, 4 pending'))
    await realClick(canvas.getByRole('button', { name: 'Finish one' }))
    await waitFor(() => expect(status).toHaveTextContent('1 passed, 1 failed, 3 pending'))
    await expect(rows(canvasElement)[0].querySelector('.sl-checklist-mark .sl-spinner')).toBeNull()
    await expect(rows(canvasElement)[2].querySelector('.sl-checklist-mark .sl-spinner')).not.toBeNull()
  },
}

// Not live: pending is a muted circle, and the summary is plain text.
export const NotLive: Story = {
  name: 'Not live',
  args: { items: [{ id: 'lighthouse', label: 'Lighthouse score', status: 'pending' }] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('status')).toBeNull()
    await expect(rows(canvasElement)[0].querySelector('.sl-checklist-mark .sl-spinner')).toBeNull()
    await expect(rows(canvasElement)[0].querySelector('.sl-checklist-mark svg')).not.toBeNull()
  },
}

// summary={false}: no count; and without a label, no group role.
export const NoSummary: Story = {
  name: 'No summary, no label',
  args: { summary: false, label: undefined },
  render: args => <Checklist {...args} data-testid="checks" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('checks')
    await expect(root.querySelector('.sl-checklist-summary')).toBeNull()
    await expect(root).not.toHaveAttribute('role')
    await expect(root).not.toHaveAttribute('aria-label')
  },
}

const rerunSpy = fn()
function ActionList() {
  return <Stack gap={12}>
    <div><Button size="sm">Before</Button></div>
    <Checklist label="Release checks" items={[
      release[0],
      { ...release[1], action: <Button size="sm" onClick={rerunSpy}>Re-run</Button> },
    ]} />
  </Stack>
}

// Actions by pointer and keyboard; Tab walks the evidence links and actions in order.
export const Actions: Story = {
  render: () => <ActionList />,
  play: async ({ canvasElement }) => {
    rerunSpy.mockClear()
    const canvas = within(canvasElement)
    const rerun = canvas.getByRole('button', { name: 'Re-run' })
    await realClick(rerun)
    await expect(rerunSpy).toHaveBeenCalledTimes(1)
    await press('{Enter}')
    await waitFor(() => expect(rerunSpy).toHaveBeenCalledTimes(2))
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(canvas.getByRole('link', { name: 'Run 42' })))
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(rerun))
    // The action sits at the row's inline end.
    const row = rows(canvasElement)[1]
    const body = row.querySelector('.sl-checklist-body')?.getBoundingClientRect()
    const action = row.querySelector('.sl-checklist-action')?.getBoundingClientRect()
    if (!body || !action) throw new Error('A part is missing.')
    await expect(action.left).toBeGreaterThanOrEqual(body.right)
  },
}

// The ref, className, style and other attributes reach the root.
const checklistRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Checklist {...args} ref={checklistRef} className="release-checks" style={{ maxWidth: 520 }} data-testid="checks" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('checks')
    await expect(checklistRef.current).toBe(root)
    await expect(root).toHaveClass('sl-checklist', 'release-checks')
    await expect(root.style.maxWidth).toBe('520px')
  },
}

// Under RTL the row mirrors: the mark at the right, the action at the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><ActionList /></Slant>,
  play: async ({ canvasElement }) => {
    const row = rows(canvasElement)[1]
    const mark = row.querySelector('.sl-checklist-mark')?.getBoundingClientRect()
    const body = row.querySelector('.sl-checklist-body')?.getBoundingClientRect()
    const action = row.querySelector('.sl-checklist-action')?.getBoundingClientRect()
    if (!mark || !body || !action) throw new Error('A part is missing.')
    await expect(mark.left).toBeGreaterThanOrEqual(body.right)
    await expect(action.right).toBeLessThanOrEqual(body.left)
  },
}

export const DocsDemo = docsDemo('checklist')
