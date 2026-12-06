import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, Button, IssueCard, LaneBoard, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/IssueCard',
  component: IssueCard,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Build the ticket preview', serial: 'SL-142', status: { label: 'In progress', tone: 'accent' }, priority: 'High priority', tags: ['components', 'preview'], subtasks: { done: 2, total: 4 } },
  render: args => <IssueCard {...args} data-testid="issue" style={{ maxWidth: 340 }} assignee={<Avatar name="Alex Morgan" size={24} />} due={<time dateTime="2026-11-04">Due Nov 4</time>} />,
} satisfies Meta<typeof IssueCard>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

function ActionExample() {
  const [done, setDone] = useState(false)
  return <IssueCard title={<a href="#issue-details">Build the ticket preview</a>} status={{ label: done ? 'Done' : 'In progress' }}>
    <Button onClick={() => setDone(true)}>Mark complete</Button>
    <Text role="status">{done ? 'Issue complete' : 'Issue open'}</Text>
  </IssueCard>
}

export const NativeActions: Story = {
  render: () => <ActionExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await expect(canvas.getByRole('link', { name: 'Build the ticket preview' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Mark complete' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Issue complete')
    await expect(canvas.getByText('Done')).toBeVisible()
  },
}

export const Minimal: Story = {
  render: () => <IssueCard title="Write the release notes" data-testid="issue" />,
  play: async ({ canvasElement }) => {
    const issue = within(canvasElement).getByTestId('issue')
    await expect(issue).not.toHaveAttribute('role')
    await expect(issue).not.toHaveAttribute('tabindex')
    await expect(issue.querySelector('.sl-issue-card-header')).toBeNull()
    await expect(issue.querySelector('.sl-issue-card-meta')).toBeNull()
    await expect(issue.querySelector('.sl-issue-card-progress')).toBeNull()
    await expect(issue.querySelector('.sl-issue-card-tags')).toBeNull()
  },
}

export const ProgressBounds: Story = {
  render: () => <div style={{ display: 'grid', gap: 12 }}>
    <IssueCard title="Over target" subtasks={{ done: 9, total: 4 }} data-testid="full" />
    <IssueCard title="No subtasks" subtasks={{ done: 2, total: 0 }} data-testid="empty" />
    <IssueCard title="Invalid counts" subtasks={{ done: Number.NaN, total: Number.POSITIVE_INFINITY }} data-testid="invalid" />
    <IssueCard title="Partial counts" subtasks={{ done: -1, total: 4.5, label: 'Checklist' }} data-testid="negative" />
  </div>,
  play: async ({ canvasElement }) => {
    for (const [id, text, width] of [['full', '4 / 4', '100%'], ['empty', '0 / 0', '0%'], ['invalid', '0 / 0', '0%'], ['negative', '0 / 4', '0%']]) {
      const card = within(canvasElement).getByTestId(id)
      await expect(card).toHaveTextContent(text)
      await expect(card.querySelector<HTMLElement>('.sl-issue-card-progress-track span')?.style.inlineSize).toBe(width)
      await expect(card.querySelector('.sl-issue-card-progress-track')).toHaveAttribute('aria-hidden', 'true')
    }
  },
}

export const NarrowAndLong: Story = {
  render: () => <div style={{ width: 220, maxWidth: '100%' }}>
    <IssueCard data-testid="issue" serial="PROJECT-WITH-A-VERY-LONG-REFERENCE-142" title="A long issue title with 日本語 and العربية and averylongunbrokenwordthatneedstowrap"
      priority="High priority" status={{ label: 'Waiting for a detailed review' }} tags={['a-very-long-label-without-spaces-to-wrap', 'accessibility']}
      due="Due after the next review" assignee="A person with a very long name" subtasks={{ done: 1250, total: 9999 }} />
  </div>,
  play: async ({ canvasElement }) => {
    const issue = within(canvasElement).getByTestId('issue')
    await expect(issue.scrollWidth).toBeLessThanOrEqual(issue.clientWidth)
  },
}

const issueRef = createRef<HTMLDivElement>()
export const RefAndBoard: Story = {
  render: () => <LaneBoard label="Sprint board" defaultLanes={[{ id: 'todo', title: 'To do', cards: [{ id: 'SL-142', title: 'Build the ticket preview' }] }, { id: 'done', title: 'Done', cards: [] }]}
    renderCard={card => <IssueCard ref={issueRef} serial={card.id} title={card.title} className="board-issue" data-testid="issue" style={{ padding: 0, border: 0, background: 'none' }} />} />,
  play: async ({ canvasElement }) => {
    const issue = within(canvasElement).getByTestId('issue')
    await expect(issueRef.current).toBe(issue)
    await expect(issue).toHaveClass('sl-issue-card', 'board-issue')
    await expect(issue.querySelectorAll('a, button, [tabindex]')).toHaveLength(0)
  },
}

export const DocsDemo = docsDemo('issue-card')
