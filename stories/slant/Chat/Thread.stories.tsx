import { createRef, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Message, Slant, Stack, Thread, type ThreadProps } from '@tutn/slant'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Chat/Thread',
  component: Thread,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Conversation', maxHeight: 210 },
  render: args => <Thread {...args}>
    <Message author="assistant">Hi. What should the next session pick up?</Message>
    <Message author="user">Persist checkpoints for TASK-24.</Message>
    <Message author="assistant" typing />
  </Thread>,
} satisfies Meta<typeof Thread>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// A short log that overflows, and a button that adds one message to it.
function Growing(props: Partial<ThreadProps>) {
  const [lines, setLines] = useState([1, 2, 3, 4, 5, 6])
  return <Stack gap={12}>
    <Thread label="Conversation" maxHeight={120} {...props}>
      {lines.map(line => <Message key={line} author={line % 2 ? 'assistant' : 'user'}>Message {line}</Message>)}
    </Thread>
    <Button onClick={() => setLines(list => [...list, list.length + 1])}>Add message</Button>
  </Stack>
}

// How far the log's bottom edge is below what the reader sees.
const below = (log: HTMLElement) => log.scrollHeight - log.scrollTop - log.clientHeight

// Scrolls the log as a reader would, and waits for the scroll event.
async function scrollLog(log: HTMLElement, top: number) {
  const scrolled = new Promise(resolve => log.addEventListener('scroll', resolve, { once: true }))
  log.scrollTop = top
  await scrolled
}

// The log opens at the newest message and follows new ones while the reader
// is at the bottom (or within 24px of it). A reader who scrolled up stays put.
export const StickToBottom: Story = {
  name: 'Stick to bottom',
  render: () => <Growing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Conversation' })
    const add = canvas.getByRole('button', { name: 'Add message' })
    // It overflows, opens at the newest message, and a keyboard can reach it to scroll.
    await expect(log.scrollHeight).toBeGreaterThan(log.clientHeight)
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    await expect(log).toHaveAttribute('tabindex', '0')

    // At the bottom: the new message scrolls into view.
    await userEvent.click(add)
    await expect(log).toHaveTextContent('Message 7')
    await waitFor(() => expect(below(log)).toBeLessThan(2))

    // Scrolled up: the new message arrives below, and the reader stays at the top.
    await scrollLog(log, 0)
    await userEvent.click(add)
    await expect(log).toHaveTextContent('Message 8')
    await expect(log.scrollTop).toBe(0)
    await expect(below(log)).toBeGreaterThan(24)

    // Back within 24px of the bottom: it follows again.
    await scrollLog(log, log.scrollHeight - log.clientHeight - 20)
    await userEvent.click(add)
    await expect(log).toHaveTextContent('Message 9')
    await waitFor(() => expect(below(log)).toBeLessThan(2))
  },
}

const jumpButton = (canvasElement: HTMLElement, name = 'Jump to latest') => within(canvasElement).queryByRole('button', { name })

function StreamingMessage({ append, initialLines }: { append: { current: () => void }; initialLines: number }) {
  const [lines, setLines] = useState(initialLines)
  append.current = () => setLines(count => count + 10)
  return <Message author="assistant"><span style={{ whiteSpace: 'pre-wrap' }}>
    {Array.from({ length: lines }, (_, index) => `Streamed line ${index + 1}`).join('\n')}
  </span></Message>
}

// The append updates only StreamingMessage; Thread receives the same children.
function Streaming({ autoScroll = true, initialLines = 8 }: { autoScroll?: boolean; initialLines?: number }) {
  const append = useRef(() => {})
  return <Stack gap={12}>
    <Thread label="Streaming conversation" maxHeight={120} autoScroll={autoScroll}>
      <StreamingMessage append={append} initialLines={initialLines} />
    </Thread>
    <Button onClick={() => append.current()}>Append response</Button>
  </Stack>
}

export const StreamingChild: Story = {
  name: 'Streaming child follows the reader',
  render: () => <Streaming />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Streaming conversation' })
    const append = canvas.getByRole('button', { name: 'Append response' })
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    const height = log.scrollHeight
    await userEvent.click(append)
    await expect(log).toHaveTextContent('Streamed line 18')
    await expect(log.scrollHeight).toBeGreaterThan(height)
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    await expect(jumpButton(canvasElement)).toBeNull()
    await scrollLog(log, 0)
    await userEvent.click(append)
    await expect(log).toHaveTextContent('Streamed line 28')
    await expect(log.scrollTop).toBe(0)
    await canvas.findByRole('button', { name: 'Jump to latest' })
  },
}

export const StreamingWithoutAutoScroll: Story = {
  name: 'Streaming without auto scroll',
  render: () => <Streaming autoScroll={false} initialLines={1} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Streaming conversation' })
    await expect(jumpButton(canvasElement)).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Append response' }))
    await expect(log).toHaveTextContent('Streamed line 11')
    await expect(log.scrollTop).toBe(0)
    await expect(below(log)).toBeGreaterThan(24)
    await canvas.findByRole('button', { name: 'Jump to latest' })
  },
}

// Jump to latest shows only while the reader is scrolled up, as the log's
// sibling in its frame, never inside the live region. It stays while new
// messages arrive below, and pressing it scrolls to the newest message and
// puts focus on the log, since the button then goes.
export const JumpToLatest: Story = {
  name: 'Jump to latest',
  render: () => <Growing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Conversation' })
    const add = canvas.getByRole('button', { name: 'Add message' })
    // At the bottom: no button.
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    await expect(jumpButton(canvasElement)).toBeNull()

    // Scrolled up: it appears, beside the log in the frame, not in it.
    await scrollLog(log, 0)
    const jump = await canvas.findByRole('button', { name: 'Jump to latest' })
    await expect(log.contains(jump)).toBe(false)
    await expect(log.parentElement).toHaveClass('sl-thread-frame')
    await expect(jump.parentElement).toBe(log.parentElement)
    await expect(jump).toHaveClass('sl-thread-jump')
    // Floating over the log's foot, centred across it.
    const frame = log.getBoundingClientRect(), box = jump.getBoundingClientRect()
    await expect(box.bottom).toBeLessThanOrEqual(frame.bottom)
    await expect(box.top).toBeGreaterThan(frame.top)
    await expect(Math.abs((box.left + box.right) / 2 - (frame.left + frame.right) / 2)).toBeLessThan(1)

    // A new message while scrolled up: the reader stays, and so does the button.
    await userEvent.click(add)
    await expect(log).toHaveTextContent('Message 7')
    await expect(log.scrollTop).toBe(0)
    await expect(jumpButton(canvasElement)).toBe(jump)

    // Pressing it: focus on the log, the log at the bottom, the button gone.
    await realClick(jump)
    await expect(log).toHaveFocus()
    await waitFor(() => expect(below(log)).toBeLessThan(2), { timeout: 3000 })
    await waitFor(() => expect(jumpButton(canvasElement)).toBeNull())

    // Within the 24px stickiness it stays hidden; further up it comes back.
    await scrollLog(log, log.scrollHeight - log.clientHeight - 20)
    await expect(jumpButton(canvasElement)).toBeNull()
    await scrollLog(log, log.scrollHeight - log.clientHeight - 60)
    await canvas.findByRole('button', { name: 'Jump to latest' })
  },
}

// From the keyboard: Tab goes from the log to the button, and Enter jumps and
// puts focus back on the log.
export const JumpByKeyboard: Story = {
  name: 'Jump by keyboard',
  render: () => <Growing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Conversation' })
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    await scrollLog(log, 0)
    const jump = await canvas.findByRole('button', { name: 'Jump to latest' })
    log.focus()
    await press('{Tab}')
    await expect(jump).toHaveFocus()
    await press('{Enter}')
    await expect(log).toHaveFocus()
    await waitFor(() => expect(below(log)).toBeLessThan(2), { timeout: 3000 })
    await waitFor(() => expect(jumpButton(canvasElement)).toBeNull())
  },
}

// jumpLabel renames the button for one log; jumpToLatest={false} never shows it.
export const JumpOptions: Story = {
  name: 'Jump label, and off',
  render: () => <Stack gap={16}>
    <Growing label="Renamed" jumpLabel="New messages" />
    <Growing label="Without" jumpToLatest={false} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const renamed = canvas.getByRole('log', { name: 'Renamed' })
    const without = canvas.getByRole('log', { name: 'Without' })
    await waitFor(() => expect(below(renamed)).toBeLessThan(2))
    await scrollLog(renamed, 0)
    await canvas.findByRole('button', { name: 'New messages' })
    await expect(jumpButton(canvasElement)).toBeNull()

    await scrollLog(without, 0)
    await expect(below(without)).toBeGreaterThan(24)
    await expect(without.parentElement?.querySelector('.sl-thread-jump')).toBeNull()
  },
}

// Under RTL the button still floats centred over the log's foot, and jumps.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Growing /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Conversation' })
    await waitFor(() => expect(below(log)).toBeLessThan(2))
    await scrollLog(log, 0)
    const jump = await canvas.findByRole('button', { name: 'Jump to latest' })
    const frame = log.getBoundingClientRect(), box = jump.getBoundingClientRect()
    await expect(Math.abs((box.left + box.right) / 2 - (frame.left + frame.right) / 2)).toBeLessThan(1)
    // Messages still line up by author: the assistant's at the inline start, now the right.
    const first = canvas.getByText('Message 1').closest('.sl-message')
    if (!first) throw new Error('No message')
    await expect(Math.abs(first.getBoundingClientRect().right - frame.right)).toBeLessThan(1)
    await realClick(jump)
    await expect(log).toHaveFocus()
    await waitFor(() => expect(below(log)).toBeLessThan(2), { timeout: 3000 })
  },
}

// The ref, className, style and other attributes reach the log, not the frame around it.
const threadRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Thread {...args} ref={threadRef} className="chat" style={{ minHeight: 60 }} data-testid="thread">
    <Message author="assistant">Hi.</Message>
  </Thread>,
  play: async ({ canvasElement }) => {
    const log = within(canvasElement).getByRole('log', { name: 'Conversation' })
    await expect(threadRef.current).toBe(log)
    await expect(log).toHaveClass('sl-thread', 'chat')
    await expect(log).toHaveAttribute('data-testid', 'thread')
    await expect(log.style.minHeight).toBe('60px')
    await expect(log.style.maxHeight).toBe('210px')
    await expect(log.parentElement).toHaveClass('sl-thread-frame')
    await expect(log.parentElement?.className).toBe('sl-thread-frame')
  },
}

export const DocsDemo = docsDemo('thread')
