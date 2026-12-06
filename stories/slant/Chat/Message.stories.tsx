import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Message, Slant, Stack, Text, Thread, type MessageRating } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Chat/Message',
  component: Message,
  tags: ['slant'],
  ...slantStory,
  args: { author: 'assistant', children: 'Saved a checkpoint after each step.' },
  render: args => <Thread label="Conversation" maxHeight={320}><Message {...args} /></Thread>,
} satisfies Meta<typeof Message>
export default meta
type Story = StoryObj<typeof meta>

const polite = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
// Long enough for the announcer's 50ms beat; used only to show nothing happened.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))

// Swaps in a clipboard for one test, and puts the browser's own back after it.
async function withClipboard(writeText: (text: string) => Promise<void>, run: () => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  try { await run() } finally { Reflect.deleteProperty(navigator, 'clipboard') }
}

const group = (canvasElement: HTMLElement) => within(canvasElement).getByRole('group', { name: 'Message actions' })

// An answer with every action: copy, retry, the two rate buttons, and one of yours.
export const Playground: Story = {
  args: {
    copyable: true, onRetry: fn(), onRatingChange: fn(),
    actions: <Button variant="ghost" size="sm">Share</Button>,
  },
  play: async ({ canvasElement }) => {
    const actions = group(canvasElement)
    const names = within(actions).getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)
    await expect(names).toEqual(['Copy', 'Retry', 'Good response', 'Bad response', 'Share'])
    // Under the bubble, in the message's root.
    const root = actions.parentElement
    if (!root) throw new Error('No root')
    await expect(root).toHaveClass('sl-message')
    const bubble = root.querySelector('.sl-message-bubble')
    if (!bubble) throw new Error('No bubble')
    await expect(actions.getBoundingClientRect().top).toBeGreaterThanOrEqual(bubble.getBoundingClientRect().bottom)
    // Tab walks them in that order.
    within(actions).getByRole('button', { name: 'Copy' }).focus()
    for (const name of ['Retry', 'Good response', 'Bad response', 'Share']) {
      await press('{Tab}')
      await expect(within(actions).getByRole('button', { name })).toHaveFocus()
    }
  },
}

// Copy writes the answer's visible text, without the hidden "Assistant: "
// prefix, shows a check for a moment, and announces "Copied" politely.
// copyText, when given, is what gets copied instead.
export const Copy: Story = {
  args: { copyable: true },
  render: args => <Thread label="Conversation" maxHeight={320}>
    <Message {...args}>Saved a checkpoint after <strong>each</strong> step.</Message>
    <Message {...args} copyText="**Done.** Step 3 is next.">Done. Step 3 is next.</Message>
  </Thread>,
  play: async ({ canvasElement }) => {
    const writeText = fn(async (_text: string) => {})
    await withClipboard(writeText, async () => {
      const [first, second] = within(canvasElement).getAllByRole('group', { name: 'Message actions' })
      const copy = within(first).getByRole('button', { name: 'Copy' })
      await expect(copy).not.toHaveAttribute('data-copied')
      await userEvent.click(copy)
      await expect(writeText).toHaveBeenCalledWith('Saved a checkpoint after each step.')
      await waitFor(() => expect(copy).toHaveAttribute('data-copied', ''))
      await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Copied'))
      // The name stays Copy; the check goes back to the copy icon after about 1.6s.
      await expect(copy).toHaveAccessibleName('Copy')
      await waitFor(() => expect(copy).not.toHaveAttribute('data-copied'), { timeout: 3000 })
      // The hidden prefix, taken out of the layout only while the text was read, is back and still reads first.
      const prefix = first.parentElement?.querySelector<HTMLElement>('.sl-message-bubble > .sl-sr')
      await expect(prefix).toHaveTextContent('Assistant:')
      await expect(prefix?.style.display).toBe('')
      await expect(first.parentElement).toHaveTextContent(/^Assistant: Saved/)

      await userEvent.click(within(second).getByRole('button', { name: 'Copy' }))
      await expect(writeText).toHaveBeenLastCalledWith('**Done.** Step 3 is next.')
    })
  },
}

// A clipboard that refuses the write: no check, and nothing announced.
export const CopyRefused: Story = {
  name: 'Copy refused',
  args: { copyable: true },
  play: async ({ canvasElement }) => {
    const writeText = fn(async (_text: string) => { throw new Error('Denied') })
    await withClipboard(writeText, async () => {
      const copy = within(group(canvasElement)).getByRole('button', { name: 'Copy' })
      await userEvent.click(copy)
      await expect(writeText).toHaveBeenCalledTimes(1)
      await settle()
      await expect(copy).not.toHaveAttribute('data-copied')
      await expect(polite(canvasElement)).toBeEmptyDOMElement()
    })
  },
}

// Retry calls onRetry, with nothing else; Enter and Space press it too.
export const Retry: Story = {
  args: { onRetry: fn() },
  play: async ({ args, canvasElement }) => {
    const retry = within(group(canvasElement)).getByRole('button', { name: 'Retry' })
    await userEvent.click(retry)
    await expect(args.onRetry).toHaveBeenCalledTimes(1)
    await expect(args.onRetry).toHaveBeenLastCalledWith()
    retry.focus()
    await press('{Enter}')
    await press(' ')
    await expect(args.onRetry).toHaveBeenCalledTimes(3)
    // Only Retry was asked for.
    await expect(within(group(canvasElement)).getAllByRole('button')).toHaveLength(1)
  },
}

// The rate buttons are toggle buttons, at most one pressed: pressing one
// replaces the other, and pressing the pressed one clears the rating to null.
export const Rate: Story = {
  name: 'Rate, exclusive and clearable',
  args: { onRatingChange: fn() },
  play: async ({ args, canvasElement }) => {
    const actions = within(group(canvasElement))
    const good = actions.getByRole('button', { name: 'Good response' })
    const bad = actions.getByRole('button', { name: 'Bad response' })
    await expect(good).toHaveAttribute('aria-pressed', 'false')
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(good)
    await expect(args.onRatingChange).toHaveBeenLastCalledWith('up')
    await expect(good).toHaveAttribute('aria-pressed', 'true')
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(bad)
    await expect(args.onRatingChange).toHaveBeenLastCalledWith('down')
    await expect(good).toHaveAttribute('aria-pressed', 'false')
    await expect(bad).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(bad)
    await expect(args.onRatingChange).toHaveBeenLastCalledWith(null)
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    // From the keyboard: Space presses, and again clears.
    good.focus()
    await press(' ')
    await expect(good).toHaveAttribute('aria-pressed', 'true')
    await press(' ')
    await expect(good).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onRatingChange).toHaveBeenCalledTimes(5)
  },
}

// defaultRating alone shows the rate buttons, starting pressed as it says.
export const DefaultRating: Story = {
  name: 'Default rating',
  args: { defaultRating: 'down' },
  play: async ({ canvasElement }) => {
    const actions = within(group(canvasElement))
    await expect(actions.getByRole('button', { name: 'Bad response' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(actions.getByRole('button', { name: 'Good response' }))
    await expect(actions.getByRole('button', { name: 'Good response' })).toHaveAttribute('aria-pressed', 'true')
    await expect(actions.getByRole('button', { name: 'Bad response' })).toHaveAttribute('aria-pressed', 'false')
  },
}

// Controlled, the parent's rating decides: a clear button outside empties it,
// and a parent that turns a change down keeps the buttons as they were.
function Rated() {
  const [rating, setRating] = useState<MessageRating>('up')
  return <Stack gap={12}>
    <Thread label="Conversation" maxHeight={320}>
      <Message author="assistant" rating={rating} onRatingChange={setRating}>Done. Step 3 is next.</Message>
      <Message author="assistant" rating="up" onRatingChange={() => {}}>Pinned as good.</Message>
    </Thread>
    <Text variant="hint" data-testid="said">{rating ?? 'none'}</Text>
    <Button onClick={() => setRating(null)}>Clear rating</Button>
  </Stack>
}

export const Controlled: Story = {
  name: 'Controlled rating',
  render: () => <Rated />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const [own, pinned] = canvas.getAllByRole('group', { name: 'Message actions' })
    const good = within(own).getByRole('button', { name: 'Good response' })
    const bad = within(own).getByRole('button', { name: 'Bad response' })
    await expect(good).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(bad)
    await expect(canvas.getByTestId('said')).toHaveTextContent('down')
    await expect(bad).toHaveAttribute('aria-pressed', 'true')
    await expect(good).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(canvas.getByRole('button', { name: 'Clear rating' }))
    await expect(canvas.getByTestId('said')).toHaveTextContent('none')
    await expect(bad).toHaveAttribute('aria-pressed', 'false')

    const pinnedBad = within(pinned).getByRole('button', { name: 'Bad response' })
    await userEvent.click(pinnedBad)
    await expect(pinnedBad).toHaveAttribute('aria-pressed', 'false')
    await expect(within(pinned).getByRole('button', { name: 'Good response' })).toHaveAttribute('aria-pressed', 'true')
  },
}

// Actions belong under an assistant's answer only: the reader's own messages
// and a typing bubble never show them, whatever they are given.
export const NoActions: Story = {
  name: 'No actions on user messages or while typing',
  render: () => {
    const every = { copyable: true, onRetry: () => {}, onRatingChange: () => {}, actions: <Button size="sm">Share</Button> }
    return <Thread label="Conversation" maxHeight={320}>
      <Message author="assistant">No actions asked for.</Message>
      <Message author="user" {...every}>Persist checkpoints for TASK-24.</Message>
      <Message author="assistant" typing {...every} />
    </Thread>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('group', { name: 'Message actions' })).toBeNull()
    await expect(canvasElement.querySelector('.sl-message-actions')).toBeNull()
    await expect(canvas.queryAllByRole('button')).toHaveLength(0)
    await expect(canvas.getByRole('img', { name: 'Assistant is typing' })).toBeInTheDocument()
  },
}

// The bubble is a <div>, so an answer can hold blocks; the copy keeps the
// line breaks between them.
export const BlockContent: Story = {
  name: 'Block content inside',
  args: {
    copyable: true,
    children: <Stack gap={6}>
      <Text>Run the migration first.</Text>
      <Text>Then restart the worker.</Text>
    </Stack>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = canvas.getByText('Run the migration first.')
    await expect(first.tagName).toBe('P')
    const bubble = first.closest('.sl-message-bubble')
    await expect(bubble?.tagName).toBe('DIV')
    await expect(bubble?.parentElement).toHaveClass('sl-message')
    await expect(bubble?.parentElement?.tagName).toBe('DIV')
    const writeText = fn(async (_text: string) => {})
    await withClipboard(writeText, async () => {
      await userEvent.click(within(group(canvasElement)).getByRole('button', { name: 'Copy' }))
      await expect(writeText).toHaveBeenCalledTimes(1)
      await expect(writeText.mock.calls[0][0]).toMatch(/^Run the migration first\.\n+Then restart the worker\.$/)
    })
  },
}

// Under RTL the answer lines up at the inline start, now the right, with its
// actions under it on the same side; the strings come from the root.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { copyable: true, onRetry: fn() },
  render: args => <Slant dir="rtl" messages={{ copy: 'העתקה', retry: 'שוב', messageActions: 'פעולות', assistant: 'העוזר: ' }}>
    <Thread label="שיחה" maxHeight={320}><Message {...args}>נשמרה נקודת ביקורת.</Message></Thread>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const actions = canvas.getByRole('group', { name: 'פעולות' })
    await expect(within(actions).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(['העתקה', 'שוב'])
    const root = actions.parentElement
    const bubble = root?.querySelector('.sl-message-bubble')
    const log = canvas.getByRole('log', { name: 'שיחה' })
    if (!root || !bubble) throw new Error('No message')
    await expect(Math.abs(root.getBoundingClientRect().right - log.getBoundingClientRect().right)).toBeLessThan(1)
    await expect(Math.abs(actions.getBoundingClientRect().right - bubble.getBoundingClientRect().right)).toBeLessThan(1)
    await expect(bubble).toHaveTextContent(/^העוזר: /)
  },
}

// The ref reaches the root <div>, and className, style and other attributes land on it.
const messageRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  name: 'Ref is the div',
  render: args => <Thread label="Conversation"><Message {...args} ref={messageRef} className="answer" style={{ marginBlockStart: 4 }} data-testid="message" copyable /></Thread>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('message')
    await expect(messageRef.current).toBe(root)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveClass('sl-message', 'answer')
    await expect(root).toHaveAttribute('data-author', 'assistant')
    await expect(root.style.marginBlockStart).toBe('4px')
    await expect(root.children[0]).toHaveClass('sl-message-bubble')
    await expect(root.children[1]).toHaveClass('sl-message-actions')
  },
}

export const DocsDemo = docsDemo('message')
