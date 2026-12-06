import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { AgentTask, Button, Row, Slant, Stack, type AgentSubtask, type AgentTaskProps, type AgentTaskStatus, type SlantProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const steps = [
  { id: 'collect', title: 'Collected 42 tests', meta: '6 files', done: true },
  { id: 'unit', title: 'Ran the unit tests', meta: '41 passed', done: true },
  { id: 'e2e', title: 'Running checkout', meta: '1 of 3' },
]

const meta = {
  title: 'Slant/Chat/AgentTask',
  component: AgentTask,
  tags: ['slant'],
  ...slantStory,
  args: { title: 'Run the tests', status: 'running', detail: 'npm test', steps, children: '41 passed, 1 running', onOpenChange: fn() },
} satisfies Meta<typeof AgentTask>
export default meta
type Story = StoryObj<typeof meta>

// The task's root, its output toggle, and the panel the toggle controls.
const taskOf = (element: Element) => element.closest<HTMLElement>('.sl-task')
const toggleOf = (canvasElement: HTMLElement, name = 'Output') => within(canvasElement).getByRole('button', { name })
const panelOf = (button: HTMLElement) => button.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '')
const polite = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
const assertive = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="assertive"]')
// The title with its status read after it. The status is visually hidden
// text, which the name computation sets off with a space, as a pause.
const said = (title: string, status: string) => new RegExp(`^${title} ?, ${status}$`)
// Long enough for the announcer's 50ms beat; used only to show nothing was said.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))

// A token's colour as the browser resolves it on the story's Slant root.
function token(canvasElement: HTMLElement, name: string) {
  const root = canvasElement.querySelector('.slant')
  if (!root) throw new Error('No Slant root')
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  root.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

export const Playground: Story = {}

const statuses: { status: AgentTaskStatus; title: string; word: string; tone: string; color: string }[] = [
  { status: 'pending', title: 'Deploy the preview', word: 'Pending', tone: 'neutral', color: '--sl-muted' },
  { status: 'running', title: 'Run the tests', word: 'Running', tone: 'accent', color: '--sl-accent' },
  { status: 'done', title: 'Patch the bug', word: 'Done', tone: 'success', color: '--sl-success' },
  { status: 'failed', title: 'Push the branch', word: 'Failed', tone: 'danger', color: '--sl-danger' },
]

// The status is read after the title, in the heading `heading` sets (a div
// by default). The mark is hidden from screen readers and drawn in the
// status's tone: a spinner while running, a circle otherwise.
export const EachStatus: Story = {
  name: 'Each status reads after the title',
  render: () => <Stack>
    {statuses.map(({ status, title }) => <AgentTask key={status} title={title} status={status} heading="h4" />)}
    <AgentTask title="Plain title" status="done" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const { status, title, word, tone, color } of statuses) {
      const heading = canvas.getByRole('heading', { level: 4, name: said(title, word) })
      await expect(heading).toHaveClass('sl-task-title')
      const task = taskOf(heading)
      await expect(task).toHaveAttribute('data-status', status)
      const mark = task?.querySelector<HTMLElement>('.sl-task-mark')
      if (!mark) throw new Error(`No mark on ${title}`)
      await expect(mark).toHaveAttribute('aria-hidden', 'true')
      await expect(mark).toHaveAttribute('data-tone', tone)
      await expect(getComputedStyle(mark).color).toBe(token(canvasElement, color))
      await expect(mark.querySelector('.sl-spinner') !== null).toBe(status === 'running')
      await expect(mark.querySelector('svg') !== null).toBe(status !== 'running')
    }
    const plain = canvas.getByText('Plain title')
    await expect(plain.tagName).toBe('DIV')
    await expect(plain).toHaveTextContent('Plain title, Done')
    await expect(canvas.queryByRole('heading', { name: /Plain title/ })).toBeNull()
  },
}

// steps render as a Timeline named by the title, done entries filled; a task
// without steps has no list.
export const Steps: Story = {
  name: 'Steps as a timeline',
  render: args => <Stack>
    <AgentTask {...args} />
    <AgentTask title="Read the failing test" status="done" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const list = canvas.getByRole('list', { name: said('Run the tests', 'Running') })
    await expect(list).toHaveClass('sl-timeline', 'sl-task-steps')
    const items = within(list).getAllByRole('listitem')
    await expect(items).toHaveLength(3)
    await expect(items[0]).toHaveTextContent('Collected 42 tests')
    await expect(items[0]).toHaveAttribute('data-done')
    await expect(items[2]).not.toHaveAttribute('data-done')
    await expect(canvas.getAllByRole('list')).toHaveLength(1)
    await expect(taskOf(canvas.getByText('Read the failing test'))?.querySelector('.sl-timeline')).toBeNull()
  },
}

// The output starts folded under a toggle named "Output" and described by
// the title. A click, Enter and Space toggle it; a task with no output has no toggle.
export const Output: Story = {
  name: 'Output folds and opens',
  args: { status: 'done', steps: undefined, children: '42 passed in 3.1s' },
  render: args => <Stack>
    <AgentTask {...args} />
    <AgentTask title="Read the failing test" status="done" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const toggle = toggleOf(canvasElement)
    await expect(within(canvasElement).getAllByRole('button')).toHaveLength(1)
    await expect(toggle).toHaveClass('sl-disclosure-toggle', 'sl-task-toggle')
    await expect(toggle).toHaveAccessibleDescription(said('Run the tests', 'Done'))
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
    await expect(panelOf(toggle)).toHaveTextContent('42 passed in 3.1s')
    await expect(toggle.closest('.sl-disclosure')).toHaveClass('sl-task-output')

    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(toggle)).not.toHaveAttribute('hidden')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)

    toggle.focus()
    await press('{Enter}')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
    await press(' ')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onOpenChange).toHaveBeenCalledTimes(3)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
  },
}

// A task that fails while its output arrives.
function Failing() {
  const [failed, setFailed] = useState(false)
  return <Stack>
    <AgentTask title="Deploy the preview" status={failed ? 'failed' : 'running'}>{failed ? 'Timed out after 30s' : undefined}</AgentTask>
    <Button onClick={() => setFailed(true)}>Fail the deploy</Button>
  </Stack>
}

// Uncontrolled, a failed task's output starts open unless defaultOpen says
// otherwise; a done one starts folded. It is read when the output first
// appears, so output that arrives with the failure opens too.
export const FailedOpen: Story = {
  name: 'Failed starts open',
  render: () => <Stack>
    <AgentTask title="Push the branch" status="failed">Permission denied</AgentTask>
    <AgentTask title="Push the tag" status="failed" defaultOpen={false}>Tag exists</AgentTask>
    <AgentTask title="Run the tests" status="done">42 passed</AgentTask>
    <Failing />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggles = canvas.getAllByRole('button', { name: 'Output' })
    await expect(toggles).toHaveLength(3)
    const [push, tag, tests] = toggles
    await expect(push).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(push)).toHaveTextContent('Permission denied')
    await expect(panelOf(push)).not.toHaveAttribute('hidden')
    await expect(tag).toHaveAttribute('aria-expanded', 'false')
    await expect(tests).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(canvas.getByRole('button', { name: 'Fail the deploy' }))
    const deploy = await waitFor(() => canvas.getByRole('button', { name: 'Output', description: said('Deploy the preview', 'Failed') }))
    await expect(deploy).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(deploy)).toHaveTextContent('Timed out after 30s')
  },
}

// Two tasks the story finishes, one titled with a string and one with an element.
function Finishing() {
  const [tests, setTests] = useState<AgentTaskStatus>('running')
  const [deploy, setDeploy] = useState<AgentTaskStatus>('running')
  return <Stack>
    <AgentTask title="Run the tests" status={tests} />
    <AgentTask title={<>Deploy <code>main</code></>} status={deploy} />
    <AgentTask title="Read the failing test" status="done" />
    <Row>
      <Button onClick={() => setTests('done')}>Pass</Button>
      <Button onClick={() => setTests('failed')}>Fail</Button>
      <Button onClick={() => setTests('running')}>Rerun</Button>
      <Button onClick={() => setDeploy('done')}>Finish deploy</Button>
    </Row>
  </Stack>
}

// A change to done or failed is spoken politely: "<title>, <status>". Nothing
// is said for a task that mounts finished, a change to running, or a title
// that is not a string.
export const Announces: Story = {
  name: 'Announces on finish',
  render: () => <Finishing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = polite(canvasElement)
    if (!region) throw new Error('No announcer')
    await settle()
    await expect(region).toBeEmptyDOMElement()

    await userEvent.click(canvas.getByRole('button', { name: 'Finish deploy' }))
    await expect(taskOf(canvas.getByText('main'))).toHaveAttribute('data-status', 'done')
    await settle()
    await expect(region).toBeEmptyDOMElement()

    await userEvent.click(canvas.getByRole('button', { name: 'Pass' }))
    await waitFor(() => expect(region.textContent).toBe('Run the tests, Done'))

    region.textContent = ''
    await userEvent.click(canvas.getByRole('button', { name: 'Rerun' }))
    await settle()
    await expect(region).toBeEmptyDOMElement()

    await userEvent.click(canvas.getByRole('button', { name: 'Fail' }))
    await waitFor(() => expect(region.textContent).toBe('Run the tests, Failed'))
    await expect(assertive(canvasElement)).toBeEmptyDOMElement()
  },
}

// A parent that opens the output when asked.
function Opening(args: AgentTaskProps) {
  const [open, setOpen] = useState(false)
  return <AgentTask {...args} title="Deploy the preview" open={open} onOpenChange={next => { args.onOpenChange?.(next); setOpen(next) }} />
}

// Controlled: `open` alone decides, whatever the status. A press asks through
// onOpenChange and the output stays folded until the parent passes open.
export const Controlled: Story = {
  args: { status: 'failed', open: false, steps: undefined, children: 'Exited with code 1' },
  render: args => <Stack>
    <AgentTask {...args} />
    <Opening {...args} open={undefined} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const refused = canvas.getByRole('button', { name: 'Output', description: said('Run the tests', 'Failed') })
    await expect(refused).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(refused)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(refused).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(refused)).toHaveAttribute('hidden')

    const opening = canvas.getByRole('button', { name: 'Output', description: said('Deploy the preview', 'Failed') })
    await expect(opening).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(opening)
    await expect(opening).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(opening)).toHaveTextContent('Exited with code 1')
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
  },
}

const words: SlantProps['messages'] = { taskStatus: status => ({ pending: 'en attente', running: 'en cours', done: 'terminée', failed: 'échouée' })[status], taskOutput: 'Journal' }

// The status words and the toggle's name come from the root's messages.
export const Messages: Story = {
  render: args => <Slant messages={words}><AgentTask {...args} title="Lancer les tests" /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Lancer les tests')).toHaveTextContent('Lancer les tests, en cours')
    await expect(canvas.getByRole('button', { name: 'Journal' })).toHaveAccessibleDescription(said('Lancer les tests', 'en cours'))
  },
}

// Under RTL the mark sits at the right of the title, the timeline lines up
// under the title from the right, and the toggle's icon moves to the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><AgentTask {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const title = within(canvasElement).getByText('Run the tests')
    const task = taskOf(title)
    if (!task) throw new Error('No task')
    await expect(getComputedStyle(task).direction).toBe('rtl')
    const mark = task.querySelector('.sl-task-mark')?.getBoundingClientRect()
    const timeline = task.querySelector('.sl-task-steps')?.getBoundingClientRect()
    const node = task.querySelector('.sl-timeline-node')?.getBoundingClientRect()
    const toggle = toggleOf(canvasElement)
    const icon = toggle.querySelector('.sl-disclosure-icon')?.getBoundingClientRect()
    if (!mark || !timeline || !node || !icon) throw new Error('Missing a part')
    const heading = title.getBoundingClientRect()
    await expect(mark.left).toBeGreaterThanOrEqual(heading.right - 1)
    await expect(Math.abs(timeline.right - heading.right)).toBeLessThan(1)
    await expect(node.left).toBeGreaterThan(timeline.left + timeline.width / 2)
    await expect(icon.right).toBeLessThan(toggle.getBoundingClientRect().left + toggle.getBoundingClientRect().width / 2)
  },
}

// The ref reaches the root <div>, and className, style and other attributes land on it.
const taskRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <AgentTask {...args} ref={taskRef} id="tests" className="ci" data-testid="task" style={{ maxWidth: 420 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('task')
    await expect(taskRef.current).toBe(root)
    await expect(root).toHaveClass('sl-task', 'ci')
    await expect(root).toHaveAttribute('id', 'tests')
    await expect(root).toHaveAttribute('data-status', 'running')
    await expect(root).toHaveAttribute('data-output', '')
    await expect(root.style.maxWidth).toBe('420px')
  },
}

// Subtasks: the tool calls a task made, three levels deep. Two of the six are done.
const tree: AgentSubtask[] = [
  { id: 'read', title: 'Read package.json', status: 'done', detail: '0.1s' },
  { id: 'tests', title: 'Run the tests', status: 'running', detail: 'npm test', subtasks: [
    { id: 'unit', title: 'Unit tests', status: 'done', detail: '41 passed' },
    { id: 'e2e', title: 'Browser tests', status: 'failed', detail: 'checkout', subtasks: [
      { id: 'chromium', title: 'Chromium', status: 'failed', detail: 'Timed out after 30s' },
      { id: 'webkit', title: 'WebKit', status: 'pending' },
    ] },
  ] },
]
const pair: AgentSubtask[] = [
  { id: 'read', title: 'Read the failing test', status: 'done' },
  { id: 'grep', title: 'Search for the total', status: 'running' },
]

const subtasksToggle = (canvasElement: HTMLElement, title: string, status: string) =>
  within(canvasElement).getByRole('button', { name: /^Subtasks, /, description: said(title, status) })
// A row's own mark, title and nested list (not its children's).
const rowOf = (item: Element) => ({
  mark: item.querySelector<HTMLElement>(':scope > .sl-task-subtask-row .sl-task-subtask-mark'),
  title: item.querySelector<HTMLElement>(':scope > .sl-task-subtask-row .sl-task-subtask-title'),
  detail: item.querySelector<HTMLElement>(':scope > .sl-task-subtask-row .sl-task-subtask-detail'),
  list: item.querySelector<HTMLElement>(':scope > .sl-task-tree'),
})
const itemsOf = (list: Element) => Array.from(list.children) as HTMLElement[]

// The subtasks fold under a toggle that counts them over the whole tree,
// described by the task's title, between the steps and the output. A task
// without subtasks (or with none) has no toggle. The count's words come from
// the root's messages.
export const Subtasks: Story = {
  name: 'Subtasks counted over the tree',
  render: () => <Stack>
    <AgentTask title="Fix the checkout" status="running" steps={steps} subtasks={tree}>41 passed, 1 failed</AgentTask>
    <AgentTask title="Open the logs" status="done" subtasks={[]} />
    <Slant messages={{ taskSubtasks: (done, total) => `Sous-tâches : ${done} sur ${total}` }}>
      <AgentTask title="Corriger le panier" status="done" subtasks={pair} />
    </Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: 'Subtasks, 2 of 6 done' })
    await expect(toggle).toHaveClass('sl-disclosure-toggle', 'sl-task-toggle')
    await expect(toggle).toHaveAccessibleDescription(said('Fix the checkout', 'Running'))
    const task = taskOf(toggle)
    if (!task) throw new Error('No task')
    await expect(task).toHaveAttribute('data-subtasks', '')
    // In order: the head, the steps, the subtasks, then the output.
    const parts = Array.from(task.children)
    await expect(parts).toHaveLength(4)
    await expect(parts[1]).toHaveClass('sl-task-steps')
    await expect(parts[2]).toHaveClass('sl-disclosure', 'sl-task-subtasks')
    await expect(parts[2]).toContainElement(toggle)
    await expect(parts[3]).toHaveClass('sl-disclosure', 'sl-task-output')

    const empty = taskOf(canvas.getByText('Open the logs'))
    await expect(empty).not.toHaveAttribute('data-subtasks')
    await expect(empty?.querySelector('.sl-task-subtasks')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Sous-tâches : 1 sur 2' })).toHaveAccessibleDescription(said('Corriger le panier', 'Done'))
  },
}

// Three levels: the outer list is named by the task's title, and each level
// below steps in under a hairline guide down its inline start, which runs
// under the parent row's mark. Details are muted.
export const Nesting: Story = {
  name: 'Subtasks nest',
  render: () => <AgentTask title="Fix the checkout" status="running" subtasks={tree} style={{ maxWidth: 480 }} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const outer = canvas.getByRole('list', { name: said('Fix the checkout', 'Running') })
    await expect(outer).toHaveClass('sl-task-tree')
    const top = itemsOf(outer)
    await expect(top).toHaveLength(2)
    const second = rowOf(top[1]).list
    if (!second) throw new Error('No second level')
    await expect(second).toHaveAttribute('role', 'list')
    await expect(second).not.toHaveAttribute('aria-labelledby')
    const middle = itemsOf(second)
    await expect(middle.map(item => rowOf(item).title?.textContent)).toEqual(['Unit tests, Done', 'Browser tests, Failed'])
    const third = rowOf(middle[1]).list
    if (!third) throw new Error('No third level')
    const bottom = itemsOf(third)
    await expect(bottom.map(item => rowOf(item).title?.textContent)).toEqual(['Chromium, Failed', 'WebKit, Pending'])
    await expect(rowOf(bottom[0]).list).toBeNull()
    // Every row is a list item, six in all.
    await expect(within(outer).getAllByRole('listitem')).toHaveLength(6)

    const markAt = (item: HTMLElement) => {
      const mark = rowOf(item).mark
      if (!mark) throw new Error('No mark')
      return mark.getBoundingClientRect()
    }
    const [one, two, three] = [markAt(top[1]), markAt(middle[1]), markAt(bottom[0])]
    await expect(two.left).toBeGreaterThan(one.left + 8)
    await expect(three.left).toBeGreaterThan(two.left + 8)
    for (const [list, parent] of [[second, one], [third, two]] as const) {
      const style = getComputedStyle(list)
      await expect(style.borderLeftStyle).toBe('solid')
      await expect(style.borderLeftWidth).toBe('1px')
      await expect(style.borderRightWidth).toBe('0px')
      await expect(style.borderLeftColor).toBe(token(canvasElement, '--sl-line-strong'))
      const guide = list.getBoundingClientRect().left
      await expect(guide).toBeGreaterThanOrEqual(parent.left)
      await expect(guide).toBeLessThanOrEqual(parent.right)
    }
    const detail = rowOf(top[0]).detail
    await expect(detail).toHaveTextContent('0.1s')
    if (detail) await expect(getComputedStyle(detail).color).toBe(token(canvasElement, '--sl-muted'))
    await expect(rowOf(bottom[1]).detail).toBeNull()
  },
}

// A task whose first tool call arrives while it runs.
function Arriving() {
  const [subtasks, setSubtasks] = useState<AgentSubtask[]>()
  return <Stack>
    <AgentTask title="Deploy the preview" status="running" subtasks={subtasks} />
    <Button onClick={() => setSubtasks(pair)}>Start a tool call</Button>
  </Stack>
}

// Uncontrolled, the subtasks start open while the task is running or failed
// and folded when it's done or pending, unless defaultSubtasksOpen says;
// that's read when they first appear. A click, Enter and Space toggle them.
export const Folding: Story = {
  name: 'Subtasks fold',
  render: () => <Stack>
    <AgentTask title="Run the tests" status="running" subtasks={pair} />
    <AgentTask title="Push the branch" status="failed" subtasks={pair} />
    <AgentTask title="Patch the bug" status="done" subtasks={pair} />
    <AgentTask title="Wait for review" status="pending" subtasks={pair} />
    <AgentTask title="Lint the files" status="failed" subtasks={pair} defaultSubtasksOpen={false} />
    <Arriving />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const expected: [string, string, boolean][] = [
      ['Run the tests', 'Running', true], ['Push the branch', 'Failed', true], ['Patch the bug', 'Done', false],
      ['Wait for review', 'Pending', false], ['Lint the files', 'Failed', false],
    ]
    for (const [title, status, open] of expected) {
      const toggle = subtasksToggle(canvasElement, title, status)
      await expect(toggle).toHaveAttribute('aria-expanded', String(open))
      await expect(panelOf(toggle)?.hasAttribute('hidden')).toBe(!open)
    }

    const done = subtasksToggle(canvasElement, 'Patch the bug', 'Done')
    await userEvent.click(done)
    await expect(done).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(done)).not.toHaveAttribute('hidden')
    // Visible once the panel's rise-in (from opacity 0) ends.
    const list = within(panelOf(done) as HTMLElement).getByRole('list', { name: said('Patch the bug', 'Done') })
    await waitFor(() => expect(list).toBeVisible())
    done.focus()
    await press('{Enter}')
    await expect(done).toHaveAttribute('aria-expanded', 'false')
    await press(' ')
    await expect(done).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(canvas.getByRole('button', { name: 'Start a tool call' }))
    const arrived = await waitFor(() => subtasksToggle(canvasElement, 'Deploy the preview', 'Running'))
    await expect(arrived).toHaveAccessibleName('Subtasks, 1 of 2 done')
    await expect(arrived).toHaveAttribute('aria-expanded', 'true')
  },
}

// A parent that opens the subtasks when asked.
const onSubtasksOpenChange = fn()
function OpeningSubtasks() {
  const [open, setOpen] = useState(false)
  return <Stack>
    <AgentTask title="Run the tests" status="running" subtasks={pair} subtasksOpen={open}
      onSubtasksOpenChange={next => { onSubtasksOpenChange(next); setOpen(next) }} />
    <AgentTask title="Push the branch" status="failed" subtasks={pair} subtasksOpen={false} onSubtasksOpenChange={onSubtasksOpenChange} />
  </Stack>
}

// Controlled: subtasksOpen alone decides, whatever the status. A press asks
// through onSubtasksOpenChange; a parent that says no keeps them folded.
export const SubtasksControlled: Story = {
  name: 'Subtasks controlled',
  render: () => <OpeningSubtasks />,
  play: async ({ canvasElement }) => {
    onSubtasksOpenChange.mockClear()
    const opening = subtasksToggle(canvasElement, 'Run the tests', 'Running')
    await expect(opening).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(opening)
    await expect(onSubtasksOpenChange).toHaveBeenLastCalledWith(true)
    await expect(opening).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(opening)).not.toHaveAttribute('hidden')
    await userEvent.click(opening)
    await expect(onSubtasksOpenChange).toHaveBeenLastCalledWith(false)
    await expect(opening).toHaveAttribute('aria-expanded', 'false')

    const refused = subtasksToggle(canvasElement, 'Push the branch', 'Failed')
    await expect(refused).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(refused)
    await expect(onSubtasksOpenChange).toHaveBeenCalledTimes(3)
    await expect(onSubtasksOpenChange).toHaveBeenLastCalledWith(true)
    await expect(refused).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(refused)).toHaveAttribute('hidden')
  },
}

// A task whose subtask finishes while the story runs.
function SubtaskFinishing() {
  const [grep, setGrep] = useState<AgentTaskStatus>('running')
  return <Stack>
    <AgentTask title="Patch the bug" status="running" subtasks={[pair[0], { ...pair[1], status: grep }]} />
    <Button onClick={() => setGrep('done')}>Finish the search</Button>
  </Stack>
}

// Each subtask's status is read after its title, as the task's is: its mark
// is hidden and drawn in the status's tone (a spinner while running), and a
// pending title is muted. A subtask that finishes updates the count and says
// nothing: only the task itself announces.
export const SubtaskStatuses: Story = {
  name: 'Subtask statuses read',
  render: () => <Stack>
    <AgentTask title="Ship the fix" status="running" subtasks={statuses.map(({ status, title }) => ({ id: status, title, status }))} />
    <SubtaskFinishing />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const list = canvas.getByRole('list', { name: said('Ship the fix', 'Running') })
    const items = itemsOf(list)
    await expect(items).toHaveLength(statuses.length)
    for (const [i, { status, title, word, tone, color }] of statuses.entries()) {
      const { mark, title: heading } = rowOf(items[i])
      if (!mark || !heading) throw new Error(`No row for ${title}`)
      await expect(items[i]).toHaveAttribute('data-status', status)
      await expect(heading).toHaveTextContent(`${title}, ${word}`)
      await expect(heading.querySelector('.sl-sr')).toHaveTextContent(`, ${word}`)
      await expect(mark).toHaveAttribute('aria-hidden', 'true')
      await expect(mark).toHaveAttribute('data-tone', tone)
      await expect(getComputedStyle(mark).color).toBe(token(canvasElement, color))
      await expect(mark.querySelector('.sl-spinner') !== null).toBe(status === 'running')
      await expect(mark.querySelector('svg')?.getAttribute('width') ?? null).toBe(status === 'running' ? null : '12')
      await expect(getComputedStyle(heading).color).toBe(token(canvasElement, status === 'pending' ? '--sl-muted' : '--sl-text'))
    }

    const region = polite(canvasElement)
    if (!region) throw new Error('No announcer')
    const finishing = subtasksToggle(canvasElement, 'Patch the bug', 'Running')
    await expect(finishing).toHaveAccessibleName('Subtasks, 1 of 2 done')
    await userEvent.click(canvas.getByRole('button', { name: 'Finish the search' }))
    await waitFor(() => expect(finishing).toHaveAccessibleName('Subtasks, 2 of 2 done'))
    await settle()
    await expect(region).toBeEmptyDOMElement()
  },
}

// Under RTL the subtasks step in from the right, and the guide runs down the
// right edge of each nested level, still under its parent's mark.
export const SubtasksRightToLeft: Story = {
  name: 'Subtasks right to left',
  render: () => <Slant dir="rtl"><AgentTask title="Fix the checkout" status="running" subtasks={tree} style={{ maxWidth: 480 }} /></Slant>,
  play: async ({ canvasElement }) => {
    const outer = within(canvasElement).getByRole('list', { name: said('Fix the checkout', 'Running') })
    const parent = itemsOf(outer)[1]
    const nested = rowOf(parent).list
    if (!nested) throw new Error('No nested list')
    const parentMark = rowOf(parent).mark?.getBoundingClientRect()
    const childMark = rowOf(itemsOf(nested)[0]).mark?.getBoundingClientRect()
    const title = rowOf(parent).title?.getBoundingClientRect()
    if (!parentMark || !childMark || !title) throw new Error('Missing a part')
    await expect(parentMark.left).toBeGreaterThanOrEqual(title.right - 1)
    await expect(childMark.right).toBeLessThan(parentMark.right - 8)
    const style = getComputedStyle(nested)
    await expect(style.borderRightWidth).toBe('1px')
    await expect(style.borderLeftWidth).toBe('0px')
    const guide = nested.getBoundingClientRect().right
    await expect(guide).toBeGreaterThanOrEqual(parentMark.left)
    await expect(guide).toBeLessThanOrEqual(parentMark.right)
  },
}

export const DocsDemo = docsDemo('agent-task')
