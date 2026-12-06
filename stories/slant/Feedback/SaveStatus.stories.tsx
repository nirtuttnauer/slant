import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Row, SaveStatus, type SaveState, type SaveStatusProps, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const states: SaveState[] = ['saved', 'saving', 'unsaved', 'offline', 'conflict', 'error']
const lines: Record<SaveState, string> = { saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved changes', offline: 'Offline', conflict: 'Changed elsewhere', error: 'Couldn’t save' }
// A fixed moment: RelativeTime's words are its own business, so the stories
// only check that a time element is there.
const savedAt = new Date(2026, 9, 31, 9, 30)

const meta = {
  title: 'Slant/Feedback/SaveStatus',
  component: SaveStatus,
  tags: ['slant'],
  ...slantStory,
  args: { state: 'saved', savedAt },
} satisfies Meta<typeof SaveStatus>
export default meta
type Story = StoryObj<typeof meta>

const statusIn = (canvasElement: HTMLElement, testId = 'status') => within(canvasElement).getByTestId(testId)
const shownLine = (root: Element) => root.querySelector('.sl-save-status-label[data-shown]')
const polite = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
const clearPolite = (canvasElement: HTMLElement) => { const region = polite(canvasElement); if (region) region.textContent = '' }
// Long enough for the announcer's 50ms beat; used only to show nothing happened.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))

// A mark, the state's line with the others stacked under it hidden, and the
// time. The root is not a live region.
export const Playground: Story = {
  render: args => <SaveStatus {...args} data-testid="status" />,
  play: async ({ canvasElement }) => {
    const root = statusIn(canvasElement)
    await expect(root).toHaveClass('sl-save-status')
    await expect(root).toHaveAttribute('data-state', 'saved')
    await expect(root).toHaveAttribute('data-size', 'md')
    await expect(root).not.toHaveAttribute('aria-live')
    await expect(root).not.toHaveAttribute('role')
    await expect(root.querySelector('.sl-save-status-mark')).toHaveAttribute('aria-hidden', 'true')
    await expect(shownLine(root)).toHaveTextContent('Saved')
    await expect(shownLine(root)).not.toHaveAttribute('aria-hidden')
    const hidden = Array.from(root.querySelectorAll('.sl-save-status-label:not([data-shown])'))
    await expect(hidden).toHaveLength(5)
    for (const label of hidden) {
      await expect(label).toHaveAttribute('aria-hidden', 'true')
      await expect(getComputedStyle(label).visibility).toBe('hidden')
    }
    await expect(root.querySelector('.sl-save-status-time time')).not.toBeNull()
    await expect(root.querySelector('.sl-save-status-separator')).toHaveAttribute('aria-hidden', 'true')
  },
}

// Every state with the same props is the same width, and shows its own line,
// its own mark, and Retry only in error and offline.
const everyRetry = fn()
export const EveryState: Story = {
  name: 'Every state',
  render: () => <div style={{ display: 'grid', justifyItems: 'start', gap: 6 }}>
    {states.map(state => <SaveStatus key={state} state={state} savedAt={savedAt} onRetry={everyRetry} announce={false}
      action={<Button size="sm" variant="ghost">Details</Button>} data-testid={state} />)}
  </div>,
  play: async ({ canvasElement }) => {
    const widths = states.map(state => statusIn(canvasElement, state).getBoundingClientRect().width)
    for (const width of widths) await expect(Math.abs(width - widths[0])).toBeLessThanOrEqual(1)
    for (const state of states) {
      const root = statusIn(canvasElement, state)
      await expect(shownLine(root)).toHaveTextContent(lines[state])
      const retry = root.querySelector<HTMLElement>('.sl-save-status-retry')
      if (!retry) throw new Error('Retry is missing.')
      const shown = state === 'error' || state === 'offline'
      await expect(getComputedStyle(retry).visibility).toBe(shown ? 'visible' : 'hidden')
      await expect(retry.inert).toBe(!shown)
      await expect(retry.hasAttribute('aria-hidden')).toBe(!shown)
      await expect(within(root).queryByRole('button', { name: 'Retry' }) !== null).toBe(shown)
      await expect(within(root).getByRole('button', { name: 'Details' })).toBeVisible()
    }
    const marks = states.map(state => statusIn(canvasElement, state).querySelector('.sl-save-status-mark'))
    await expect(marks[0]?.querySelector('svg')).not.toBeNull()
    await expect(marks[1]?.querySelector('.sl-spinner')).not.toBeNull()
    await expect(marks[2]?.querySelector('.sl-pixel')).not.toBeNull()
    await expect(marks.map(mark => mark?.getAttribute('data-tone'))).toEqual(['success', 'neutral', 'accent', 'warning', 'warning', 'danger'])
  },
}

// One status moving through every state: it never changes width, and the
// button after it never moves.
function Moving(props: Partial<SaveStatusProps>) {
  const [state, setState] = useState<SaveState>(props.state ?? 'saved')
  return <Stack gap={12}>
    <Row gap={6}>{states.map(each => <Button key={each} size="sm" onClick={() => setState(each)}>{`Show ${each}`}</Button>)}</Row>
    <Row gap={8} wrap={false}>
      <SaveStatus savedAt={savedAt} onRetry={() => setState('saving')} {...props} state={state} data-testid="status" />
      <Button size="sm" data-testid="after">After</Button>
    </Row>
  </Stack>
}

export const NoLayoutShift: Story = {
  name: 'No layout shift',
  render: () => <Moving />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = statusIn(canvasElement)
    const after = canvas.getByTestId('after')
    const width = root.getBoundingClientRect().width
    const left = after.getBoundingClientRect().left
    for (const state of [...states].reverse()) {
      await realClick(canvas.getByRole('button', { name: `Show ${state}` }))
      await waitFor(() => expect(root).toHaveAttribute('data-state', state))
      await expect(Math.abs(root.getBoundingClientRect().width - width)).toBeLessThanOrEqual(1)
      await expect(Math.abs(after.getBoundingClientRect().left - left)).toBeLessThanOrEqual(1)
      await expect(shownLine(root)).toHaveTextContent(lines[state])
    }
  },
}

// Politely, on a change into saved (from saving only), offline, conflict or
// error: the line. Nothing on mount, for saving or unsaved, or for saved
// reached any other way.
export const Announcements: Story = {
  render: () => <Moving />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const show = (state: SaveState) => realClick(canvas.getByRole('button', { name: `Show ${state}` }))
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await show('saving')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await show('saved')
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Saved'))
    clearPolite(canvasElement)
    await show('unsaved')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await show('saved')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    for (const state of ['offline', 'conflict', 'error'] as const) {
      await show(state)
      await waitFor(() => expect(polite(canvasElement)).toHaveTextContent(lines[state]))
      clearPolite(canvasElement)
    }
  },
}

// announce={false}: nothing is said for any change.
export const Quiet: Story = {
  render: () => <Moving announce={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const state of ['saving', 'saved', 'offline', 'conflict', 'error'] as const) {
      await realClick(canvas.getByRole('button', { name: `Show ${state}` }))
      await waitFor(() => expect(statusIn(canvasElement)).toHaveAttribute('data-state', state))
    }
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
  },
}

// Retry by pointer and by Enter and Space. Pressing it moves the state on to
// saving, which hides it, so focus moves to the status rather than the page.
// In other states Tab passes over the hidden Retry.
export const Retry: Story = {
  args: { onRetry: fn() },
  render: args => <Stack gap={12}>
    <Button size="sm">Before</Button>
    <SaveStatus state="error" savedAt={savedAt} onRetry={args.onRetry} data-testid="error" />
    <Moving state="offline" />
  </Stack>,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const failed = statusIn(canvasElement, 'error')
    const retry = within(failed).getByRole('button', { name: 'Retry' })
    await realClick(retry)
    await expect(args.onRetry).toHaveBeenCalledTimes(1)
    await press('{Enter}')
    await waitFor(() => expect(args.onRetry).toHaveBeenCalledTimes(2))
    await press(' ')
    await waitFor(() => expect(args.onRetry).toHaveBeenCalledTimes(3))

    // Tab from Before reaches the time (RelativeTime is a stop, for its
    // full date), then the visible Retry.
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(failed.querySelector('time')))
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(retry))

    // Offline → Retry → saving: the Retry hides, and focus lands on the status.
    const moving = statusIn(canvasElement)
    const heldRetry = within(moving).getByRole('button', { name: 'Retry' })
    heldRetry.focus()
    await press('{Enter}')
    await waitFor(() => expect(moving).toHaveAttribute('data-state', 'saving'))
    await waitFor(() => expect(document.activeElement).toBe(moving))
    // Saving: Tab from the status reaches the time, then passes over the
    // hidden Retry to the next button.
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(moving.querySelector('time')))
    await press('{Tab}')
    await waitFor(() => expect(document.activeElement).toBe(canvas.getByTestId('after')))
  },
}

// children replace the state's line, stacked with the others so the width
// still holds; the mark still follows the state.
export const CustomLine: Story = {
  name: 'Custom line',
  render: () => <div style={{ display: 'grid', justifyItems: 'start', gap: 6 }}>
    {states.map(state => <SaveStatus key={state} state={state} data-testid={state}>Draft: incomplete</SaveStatus>)}
  </div>,
  play: async ({ canvasElement }) => {
    const widths = states.map(state => statusIn(canvasElement, state).getBoundingClientRect().width)
    for (const width of widths) await expect(Math.abs(width - widths[0])).toBeLessThanOrEqual(1)
    const root = statusIn(canvasElement, 'error')
    await expect(shownLine(root)).toHaveTextContent('Draft: incomplete')
    await expect(root.querySelectorAll('.sl-save-status-label[aria-hidden="true"]')).toHaveLength(6)
    await expect(root.querySelector('.sl-save-status-mark')).toHaveAttribute('data-tone', 'danger')
    // Without savedAt, no time at all.
    await expect(root.querySelector('time')).toBeNull()
  },
}

// The small size, for dense toolbars.
export const Small: Story = {
  args: { size: 'sm', state: 'unsaved' },
  render: args => <Row gap={16}><SaveStatus {...args} data-testid="small" /><SaveStatus {...args} size="md" data-testid="medium" /></Row>,
  play: async ({ canvasElement }) => {
    const small = statusIn(canvasElement, 'small')
    const medium = statusIn(canvasElement, 'medium')
    await expect(small).toHaveAttribute('data-size', 'sm')
    await expect(Number.parseFloat(getComputedStyle(small).fontSize)).toBeLessThan(Number.parseFloat(getComputedStyle(medium).fontSize))
  },
}

// The ref, className, style and other attributes reach the root.
const statusRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <SaveStatus {...args} ref={statusRef} className="editor-save" style={{ marginInlineStart: 4 }} data-testid="status" aria-label="Draft status" />,
  play: async ({ canvasElement }) => {
    const root = statusIn(canvasElement)
    await expect(statusRef.current).toBe(root)
    await expect(root).toHaveClass('sl-save-status', 'editor-save')
    await expect(root.style.marginInlineStart).toBe('4px')
    await expect(root).toHaveAttribute('aria-label', 'Draft status')
  },
}

// Under RTL the row mirrors: the mark at the right, then the line, the time and Retry.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><SaveStatus state="error" savedAt={savedAt} onRetry={() => {}} data-testid="status" /></Slant>,
  play: async ({ canvasElement }) => {
    const root = statusIn(canvasElement)
    const mark = root.querySelector('.sl-save-status-mark')?.getBoundingClientRect()
    const line = root.querySelector('.sl-save-status-line')?.getBoundingClientRect()
    const retry = root.querySelector('.sl-save-status-retry')?.getBoundingClientRect()
    if (!mark || !line || !retry) throw new Error('A part is missing.')
    await expect(mark.left).toBeGreaterThan(line.left)
    await expect(line.left).toBeGreaterThan(retry.left)
  },
}

export const DocsDemo = docsDemo('save-status')
