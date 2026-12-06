import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Slant, Stepper, Text, type SlantProps, type StepperStep } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Navigation/Stepper',
  component: Stepper,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Release progress',
    current: 1,
    steps: [{ name: 'Build', detail: '2m 14s' }, { name: 'Test', detail: 'Running' }, { name: 'Ship' }],
  },
} satisfies Meta<typeof Stepper>
export default meta
type Story = StoryObj<typeof meta>

// Steps before `current` are complete, and the current one is aria-current;
// each step's state is read out after its name.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Release progress' })
    const steps = within(list).getAllByRole('listitem')
    await expect(steps[0]).toHaveTextContent('Build, complete')
    await expect(steps[1]).toHaveTextContent('Test, current')
    await expect(steps[1]).toHaveAttribute('aria-current', 'step')
    await expect(steps[2]).toHaveTextContent('Ship, upcoming')
  },
}
export const Complete: Story = { args: { current: 3 } }

const words: SlantProps['messages'] = { stepComplete: 'done', stepCurrent: 'in progress', stepUpcoming: 'next' }

// The state words come from the root's messages.
export const Messages: Story = {
  render: args => <Slant messages={words}><Stepper {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getAllByRole('listitem')
    await expect(steps[0]).toHaveTextContent('Build, done')
    await expect(steps[1]).toHaveTextContent('Test, in progress')
    await expect(steps[2]).toHaveTextContent('Ship, next')
  },
}

// The colour a token resolves to where `inside` sits, for comparing with a
// computed style in any theme.
function tokenColor(inside: Element, token: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  inside.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}
const stepsOf = (canvasElement: HTMLElement, name: string) =>
  within(within(canvasElement).getByRole('list', { name })).getAllByRole('listitem')
const markOf = (step: HTMLElement) => step.querySelector<HTMLElement>('.sl-step-mark')
const nameOf = (step: HTMLElement) => step.querySelector<HTMLElement>('.sl-step-name')
const connector = (step: HTMLElement) => getComputedStyle(step, '::before').backgroundColor

// Steps that finish out of order, with no `current`: each step's own status
// sets its state, its spoken word and its mark, and a step without a status
// is upcoming. No step is current here, so none carries aria-current.
const site: StepperStep[] = [
  { name: 'Connect the domain', status: 'complete' },
  { name: 'Import posts', status: 'failed', detail: '3 posts had no title' },
  { name: 'Invite editors', status: 'skipped' },
  { name: 'Write the about page' },
  { name: 'Choose a theme', status: 'complete' },
]
export const Statuses: Story = {
  name: 'Statuses out of order',
  render: () => <Stepper label="Set up the site" steps={site} />,
  play: async ({ canvasElement }) => {
    const steps = stepsOf(canvasElement, 'Set up the site')
    await expect(steps.map(step => step.dataset.state)).toEqual(['complete', 'failed', 'skipped', 'upcoming', 'complete'])
    await expect(steps[0]).toHaveTextContent('Connect the domain, complete')
    await expect(steps[1]).toHaveTextContent('Import posts, failed')
    await expect(steps[2]).toHaveTextContent('Invite editors, skipped')
    await expect(steps[3]).toHaveTextContent('Write the about page, upcoming')
    await expect(steps[4]).toHaveTextContent('Choose a theme, complete')
    for (const step of steps) await expect(step).not.toHaveAttribute('aria-current')
    // Complete, failed and skipped steps draw an icon; an upcoming one is empty.
    for (const index of [0, 1, 2, 4]) await expect(markOf(steps[index])?.querySelector('svg')).not.toBeNull()
    await expect(markOf(steps[3])).toBeEmptyDOMElement()
    for (const step of steps) await expect(markOf(step)).toHaveAttribute('aria-hidden', 'true')
  },
}

// A failed step: an X on a danger fill, its name still in the text colour,
// and its action at the end of its body. Tab reaches the action like any
// other control; Enter, Space and a click press it.
const retry = fn()
const publish = fn()
export const FailedWithAction: Story = {
  name: 'Failed, with an action',
  render: () => <Stepper label="Import" steps={[
    { name: 'Connect the domain', status: 'complete' },
    { name: 'Import posts', status: 'failed', detail: '3 posts had no title',
      body: <Text>Give each post a title, then import again.</Text>, action: <Button size="sm" onClick={retry}>Retry</Button> },
    { name: 'Publish', status: 'current', action: <Button size="sm" variant="primary" onClick={publish}>Publish</Button> },
  ]} />,
  play: async ({ canvasElement }) => {
    retry.mockClear()
    publish.mockClear()
    const canvas = within(canvasElement)
    const steps = stepsOf(canvasElement, 'Import')
    const failed = steps[1]
    await expect(failed).toHaveAttribute('data-state', 'failed')
    await expect(failed).toHaveTextContent('Import posts, failed')
    const mark = markOf(failed)
    if (!mark) throw new Error('No mark')
    await expect(getComputedStyle(mark).backgroundColor).toBe(tokenColor(failed, '--sl-danger'))
    await expect(getComputedStyle(mark).borderTopColor).toBe(tokenColor(failed, '--sl-danger'))
    await expect(getComputedStyle(nameOf(failed) as HTMLElement).color).toBe(tokenColor(failed, '--sl-text'))
    // The connector after a failed step is the plain line; after a complete one, accent.
    await expect(connector(failed)).toBe(tokenColor(failed, '--sl-line'))
    await expect(connector(steps[0])).toBe(tokenColor(failed, '--sl-accent'))

    // The body then the action, after the name and the detail, inside .sl-step-body.
    const body = failed.querySelector('.sl-step-body')
    await expect([...(body?.children ?? [])].map(child => child.classList[child.classList.length - 1]))
      .toEqual(['sl-step-name', 'sl-step-detail', 'sl-step-content', 'sl-step-action'])
    const retryButton = canvas.getByRole('button', { name: 'Retry' })
    await expect(failed.querySelector('.sl-step-action')).toContainElement(retryButton)
    await expect(failed.querySelector('.sl-step-content')).toHaveTextContent('Give each post a title, then import again.')

    // Tab moves between the actions; the steps themselves take no focus.
    retryButton.focus()
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Publish' })).toHaveFocus())
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(retryButton).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(1))
    await press(' ')
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(2))
    await realClick(retryButton)
    await waitFor(() => expect(retry).toHaveBeenCalledTimes(3))
    await realClick(canvas.getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1))
  },
}

// A skipped step: a dash, muted, and its name muted; the connector after it is
// the plain line.
export const Skipped: Story = {
  render: () => <Stepper label="Onboarding" steps={[
    { name: 'Create a task', status: 'complete' },
    { name: 'Invite your team', status: 'skipped', detail: 'You can invite them later' },
    { name: 'See a saved update', status: 'current' },
  ]} />,
  play: async ({ canvasElement }) => {
    const steps = stepsOf(canvasElement, 'Onboarding')
    const skipped = steps[1]
    await expect(skipped).toHaveAttribute('data-state', 'skipped')
    await expect(skipped).toHaveTextContent('Invite your team, skipped')
    await expect(skipped).not.toHaveAttribute('aria-current')
    const mark = markOf(skipped)
    if (!mark) throw new Error('No mark')
    await expect(mark.querySelector('svg')).not.toBeNull()
    await expect(getComputedStyle(mark).color).toBe(tokenColor(skipped, '--sl-muted'))
    await expect(getComputedStyle(nameOf(skipped) as HTMLElement).color).toBe(tokenColor(skipped, '--sl-muted'))
    await expect(connector(skipped)).toBe(tokenColor(skipped, '--sl-line'))
    await expect(connector(steps[0])).toBe(tokenColor(skipped, '--sl-accent'))
    // The current step's name keeps the text colour, as a failed one does.
    await expect(getComputedStyle(nameOf(steps[2]) as HTMLElement).color).toBe(tokenColor(skipped, '--sl-text'))
  },
}

// Content under a step's name and detail: instructions, a form, a link. It
// reads after the name, its state and the detail, in that order.
export const BodyContent: Story = {
  name: 'Body content',
  render: () => <Stepper label="Hand off" steps={[
    { name: 'Create a task', status: 'complete', detail: 'Saved 2 min ago' },
    { name: 'Approve and copy', status: 'current', detail: 'Set the task to Ready',
      body: <Text>Copy a paste-ready hand-off for the agent. Copying does not record that it ran.</Text> },
    { name: 'See a saved update', body: <Text muted>This step completes when an update is saved.</Text> },
  ]} />,
  play: async ({ canvasElement }) => {
    const steps = stepsOf(canvasElement, 'Hand off')
    await expect(steps[1].textContent).toBe('Approve and copy, currentSet the task to ReadyCopy a paste-ready hand-off for the agent. Copying does not record that it ran.')
    await expect(steps[0].querySelector('.sl-step-content')).toBeNull()
    await expect(steps[0].querySelector('.sl-step-action')).toBeNull()
    // A body without a detail still sits under the name.
    const content = steps[2].querySelector('.sl-step-content')
    await expect(content).toHaveTextContent('This step completes when an update is saved.')
    await expect(steps[2].querySelector('.sl-step-detail')).toBeNull()
    const name = nameOf(steps[2])?.getBoundingClientRect()
    const box = content?.getBoundingClientRect()
    if (!name || !box) throw new Error('No name or body')
    await expect(box.top).toBeGreaterThanOrEqual(name.bottom)
    await expect(Math.abs(box.left - name.left)).toBeLessThan(1)
  },
}

// The two words a step's own status adds come from the root's messages too.
const statusWords: SlantProps['messages'] = { stepComplete: 'terminé', stepFailed: 'échoué', stepSkipped: 'ignoré', stepCurrent: 'en cours' }
export const SpokenStates: Story = {
  name: 'Spoken states',
  render: () => <Slant messages={statusWords}>
    <Stepper label="Mise en ligne" steps={[
      { name: 'Domaine', status: 'complete' },
      { name: 'Import', status: 'failed' },
      { name: 'Équipe', status: 'skipped' },
      { name: 'Publication', status: 'current' },
    ]} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const steps = stepsOf(canvasElement, 'Mise en ligne')
    await expect(steps.map(step => step.textContent)).toEqual(['Domaine, terminé', 'Import, échoué', 'Équipe, ignoré', 'Publication, en cours'])
  },
}

// `current` and per-step statuses together: a step's own status wins, the
// rest follow `current`, and every step whose state is current is
// aria-current="step".
export const MixedWithCurrent: Story = {
  name: 'Mixing current with a status per step',
  render: () => <Stepper label="Release run" current={2} steps={[
    { name: 'Lint', status: 'skipped' },
    { name: 'Build' },
    { name: 'Test' },
    { name: 'Docs', status: 'current', detail: 'Running beside the tests' },
    { name: 'Bundle size', status: 'failed' },
    { name: 'Ship' },
  ]} />,
  play: async ({ canvasElement }) => {
    const steps = stepsOf(canvasElement, 'Release run')
    await expect(steps.map(step => step.dataset.state)).toEqual(['skipped', 'complete', 'current', 'current', 'failed', 'upcoming'])
    await expect(steps.map(step => step.getAttribute('aria-current'))).toEqual([null, null, 'step', 'step', null, null])
    await expect(steps[0]).toHaveTextContent('Lint, skipped')
    await expect(steps[2]).toHaveTextContent('Test, current')
    await expect(steps[3]).toHaveTextContent('Docs, current')
    await expect(steps[4]).toHaveTextContent('Bundle size, failed')
    await expect(markOf(steps[2])?.querySelector('.sl-pixel')).not.toBeNull()
    await expect(markOf(steps[3])?.querySelector('.sl-pixel')).not.toBeNull()
  },
}

// The ref reaches the <ol>, and className, style and other attributes land on it.
const listRef = createRef<HTMLOListElement>()
export const Ref: Story = {
  render: args => <Stepper {...args} ref={listRef} id="release-steps" className="release" data-testid="steps" style={{ maxWidth: 360 }} />,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Release progress' })
    await expect(listRef.current).toBe(list)
    await expect(list.tagName).toBe('OL')
    await expect(list).toHaveClass('sl-steps', 'release')
    await expect(list).toHaveAttribute('id', 'release-steps')
    await expect(list).toHaveAttribute('data-testid', 'steps')
    await expect(list.style.maxWidth).toBe('360px')
  },
}

// Under RTL the marks and their connector sit at the right edge, the names
// start from the right, and a step's action starts there too.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl">
    <Stepper label="הגדרת האתר" steps={[
      { name: 'חיבור הדומיין', status: 'complete' },
      { name: 'ייבוא פוסטים', status: 'failed', detail: 'לשלושה פוסטים אין כותרת', action: <Button size="sm">נסה שוב</Button> },
      { name: 'פרסום', status: 'current' },
    ]} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'הגדרת האתר' })
    await expect(getComputedStyle(list).direction).toBe('rtl')
    const box = list.getBoundingClientRect()
    const steps = within(list).getAllByRole('listitem')
    for (const step of steps) {
      const mark = markOf(step)?.getBoundingClientRect()
      const name = nameOf(step)?.getBoundingClientRect()
      if (!mark || !name) throw new Error('No mark or name')
      await expect(Math.abs(mark.right - box.right)).toBeLessThan(1)
      await expect(name.right).toBeLessThan(mark.left)
    }
    const action = steps[1].querySelector('.sl-step-action')?.getBoundingClientRect()
    const button = within(steps[1]).getByRole('button', { name: 'נסה שוב' }).getBoundingClientRect()
    const name = nameOf(steps[1])?.getBoundingClientRect()
    if (!action || !name) throw new Error('No action')
    await expect(Math.abs(button.right - action.right)).toBeLessThan(1)
    await expect(Math.abs(action.right - name.right)).toBeLessThan(1)
  },
}

export const DocsDemo = docsDemo('stepper')
