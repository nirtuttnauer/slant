import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { AgentPlan, Button, Slant, Stack, type SlantProps } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const steps = [
  { name: 'Read the failing test', detail: 'src/checkout.test.ts' },
  { name: 'Patch the rounding bug' },
  { name: 'Run the suite', detail: 'npm test' },
]

const meta = {
  title: 'Slant/Chat/AgentPlan',
  component: AgentPlan,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Fix the checkout total', description: 'About five minutes. Nothing is pushed until you review it.', steps, current: 1 },
} satisfies Meta<typeof AgentPlan>
export default meta
type Story = StoryObj<typeof meta>

// The plan as a region named by its title, its steps as the list inside it,
// and the parts of it.
const planOf = (canvasElement: HTMLElement, name = 'Fix the checkout total') => within(canvasElement).getByRole('region', { name })
const stepsOf = (plan: HTMLElement, name = 'Fix the checkout total') => within(within(plan).getByRole('list', { name })).getAllByRole('listitem')
const progressOf = (plan: HTMLElement) => plan.querySelector('.sl-plan-progress')

export const Playground: Story = {}

// A plan that waits for approval: Approve starts it at the first step.
function Approving() {
  const [current, setCurrent] = useState(-1)
  return <Stack>
    <button type="button">Before</button>
    <AgentPlan title="Fix the checkout total" steps={steps} current={current} actions={<>
      <Button variant="primary" size="sm" onClick={() => setCurrent(0)}>Approve</Button>
      <Button variant="ghost" size="sm">Edit</Button>
    </>} />
  </Stack>
}

// Proposed (current -1): every step upcoming, none current, nothing counted
// done, and the actions in a row after the steps. The plan takes no focus, so
// Tab goes straight to the buttons; pressing Approve starts the first step.
export const Proposed: Story = {
  name: 'Proposed with actions',
  render: () => <Approving />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const plan = planOf(canvasElement)
    await expect(plan.tagName).toBe('SECTION')
    await expect(plan).toHaveAttribute('data-state', 'proposed')
    await expect(progressOf(plan)).toHaveTextContent('0 of 3 done')
    const items = stepsOf(plan)
    await expect(items).toHaveLength(3)
    for (const [index, item] of items.entries()) {
      await expect(item).toHaveTextContent(`${steps[index].name}, upcoming`)
      await expect(item).toHaveAttribute('data-state', 'upcoming')
    }
    await expect(plan.querySelector('[aria-current]')).toBeNull()

    const actions = plan.querySelector('.sl-plan-actions')
    const approve = canvas.getByRole('button', { name: 'Approve' })
    const edit = canvas.getByRole('button', { name: 'Edit' })
    await expect(actions).toContainElement(approve)
    await expect(actions).toContainElement(edit)
    await expect(actions).toHaveClass('sl-row')
    const list = within(plan).getByRole('list')
    await expect(list.compareDocumentPosition(approve) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(approve).toHaveFocus()
    await press('{Tab}')
    await expect(edit).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(approve).toHaveFocus()
    await press('{Enter}')
    await expect(plan).toHaveAttribute('data-state', 'running')
    await expect(stepsOf(plan)[0]).toHaveAttribute('aria-current', 'step')
    await expect(progressOf(plan)).toHaveTextContent('0 of 3 done')
    await expect(approve).toHaveFocus()
  },
}

// Running: steps before `current` are complete, the current one carries
// aria-current="step", and the progress line counts the complete ones.
export const Running: Story = {
  name: 'Running marks the current step',
  play: async ({ canvasElement }) => {
    const plan = planOf(canvasElement)
    await expect(plan).toHaveAttribute('data-state', 'running')
    await expect(progressOf(plan)).toHaveTextContent('1 of 3 done')
    const [read, patch, run] = stepsOf(plan)
    await expect(read).toHaveTextContent('Read the failing test, complete')
    await expect(read).toHaveAttribute('data-state', 'complete')
    await expect(patch).toHaveTextContent('Patch the rounding bug, current')
    await expect(patch).toHaveAttribute('aria-current', 'step')
    await expect(run).toHaveTextContent('Run the suite, upcoming')
    await expect(plan.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
    await expect(within(plan).getByText('About five minutes. Nothing is pushed until you review it.')).toHaveClass('sl-plan-description')
  },
}

// Done: current at steps.length checks every step. Past it, or below -1, the
// count stays within the steps.
export const Done: Story = {
  render: args => <Stack>
    <AgentPlan {...args} current={steps.length} />
    <AgentPlan {...args} title="Past the end" current={7} />
    <AgentPlan {...args} title="Before the start" current={-4} />
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const name of ['Fix the checkout total', 'Past the end']) {
      const plan = planOf(canvasElement, name)
      await expect(plan).toHaveAttribute('data-state', 'done')
      await expect(progressOf(plan)).toHaveTextContent('3 of 3 done')
      await expect(stepsOf(plan, name).every(item => item.getAttribute('data-state') === 'complete')).toBe(true)
      await expect(plan.querySelector('[aria-current]')).toBeNull()
    }
    const early = planOf(canvasElement, 'Before the start')
    await expect(early).toHaveAttribute('data-state', 'proposed')
    await expect(progressOf(early)).toHaveTextContent('0 of 3 done')
  },
}

// The heading names the section and the list of steps, at the level `heading`
// sets (h3 by default); the description and the progress stay out of the
// name. An aria-label of the caller's names the section instead.
export const NamedByHeading: Story = {
  name: 'Named by its heading',
  render: args => <Stack>
    <AgentPlan {...args} heading="h2" title={<>Fix the <em>checkout</em> total</>} />
    <AgentPlan {...args} title="Release 2.4" />
    <AgentPlan {...args} title="Clean up" aria-label="Cleanup plan" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const plan = planOf(canvasElement)
    const heading = canvas.getByRole('heading', { level: 2, name: 'Fix the checkout total' })
    await expect(plan).toContainElement(heading)
    await expect(plan).toHaveAttribute('aria-labelledby', heading.id)
    await expect(within(plan).getByRole('list')).toHaveAttribute('aria-labelledby', heading.id)
    await expect(heading).toHaveClass('sl-plan-title')

    const release = planOf(canvasElement, 'Release 2.4')
    await expect(within(release).getByRole('heading', { name: 'Release 2.4' }).tagName).toBe('H3')
    await expect(within(release).getByRole('list', { name: 'Release 2.4' })).toBeInTheDocument()

    const cleanup = planOf(canvasElement, 'Cleanup plan')
    await expect(cleanup).not.toHaveAttribute('aria-labelledby')
    await expect(within(cleanup).getByRole('list', { name: 'Clean up' })).toBeInTheDocument()
  },
}

const words: SlantProps['messages'] = { planProgress: (done, total) => `${done}/${total} terminées`, stepCurrent: 'en cours' }

// The progress line and the step states come from the root's messages.
export const Messages: Story = {
  render: args => <Slant messages={words}><AgentPlan {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const plan = planOf(canvasElement)
    await expect(progressOf(plan)).toHaveTextContent('1/3 terminées')
    await expect(stepsOf(plan)[1]).toHaveTextContent('Patch the rounding bug, en cours')
  },
}

// Under RTL the plan mirrors: the title starts on the right with the progress
// at the row's far end, the step marks sit at the right edge, and the
// actions run from the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><AgentPlan {...args} actions={<>
    <Button variant="primary" size="sm">Approve</Button>
    <Button variant="ghost" size="sm">Edit</Button>
  </>} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const plan = planOf(canvasElement)
    await expect(getComputedStyle(plan).direction).toBe('rtl')
    const head = plan.querySelector('.sl-plan-head')?.getBoundingClientRect()
    const title = canvas.getByRole('heading', { name: 'Fix the checkout total' }).getBoundingClientRect()
    const progress = progressOf(plan)?.getBoundingClientRect()
    if (!head || !progress) throw new Error('No plan header')
    await expect(Math.abs(title.right - head.right)).toBeLessThan(1)
    await expect(Math.abs(progress.left - head.left)).toBeLessThan(1)
    await expect(progress.right).toBeLessThan(title.left)

    const list = within(plan).getByRole('list').getBoundingClientRect()
    const mark = plan.querySelector('.sl-step-mark')?.getBoundingClientRect()
    if (!mark) throw new Error('No step mark')
    await expect(Math.abs(mark.right - list.right)).toBeLessThan(1)

    const approve = canvas.getByRole('button', { name: 'Approve' }).getBoundingClientRect()
    const edit = canvas.getByRole('button', { name: 'Edit' }).getBoundingClientRect()
    await expect(edit.right).toBeLessThan(approve.left)
  },
}

// The ref reaches the <section>, and className, style and other attributes land on it.
const planRef = createRef<HTMLElement>()
export const Ref: Story = {
  render: args => <AgentPlan {...args} ref={planRef} id="checkout-plan" className="release" data-testid="plan" style={{ maxWidth: 420 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('plan')
    await expect(planRef.current).toBe(root)
    await expect(root).toBe(planOf(canvasElement))
    await expect(root).toHaveClass('sl-plan', 'release')
    await expect(root).toHaveAttribute('id', 'checkout-plan')
    await expect(root.style.maxWidth).toBe('420px')
    await expect(root).toHaveAttribute('data-state', 'running')
  },
}

export const DocsDemo = docsDemo('agent-plan')
