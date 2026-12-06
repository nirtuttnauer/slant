import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Reasoning, Slant, Stack, type ReasoningProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const thought = 'The reader asks where checkpoints live. The notes say the project folder, synced when sync is on.'

const meta = {
  title: 'Slant/Chat/Reasoning',
  component: Reasoning,
  tags: ['slant'],
  ...slantStory,
  args: { duration: 4, onOpenChange: fn(), children: thought },
} satisfies Meta<typeof Reasoning>
export default meta
type Story = StoryObj<typeof meta>

const toggleOf = (canvasElement: HTMLElement) => {
  const toggle = canvasElement.querySelector<HTMLButtonElement>('.sl-reasoning-toggle')
  if (!toggle) throw new Error('No Reasoning toggle')
  return toggle
}
// The panel the toggle controls.
const panelOf = (button: HTMLElement) => button.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '')
const shimmerOf = (button: HTMLElement) => button.querySelector('.sl-shimmer')
const polite = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
// Long enough for the announcer's 50ms beat; used only to show nothing more happened.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))

// Every message the polite region shows, in order, from now on.
function recordAnnouncements(canvasElement: HTMLElement) {
  const region = polite(canvasElement)
  if (!region) throw new Error('No polite announcer')
  const said: string[] = []
  const observer = new MutationObserver(() => { if (region.textContent) said.push(region.textContent) })
  observer.observe(region, { childList: true, characterData: true, subtree: true })
  return { said, stop: () => observer.disconnect() }
}

// A Reasoning whose thinking a button ends and starts again. Done, it took 3 seconds.
function Thinker({ startThinking = true, ...props }: Omit<ReasoningProps, 'thinking'> & { startThinking?: boolean }) {
  const [thinking, setThinking] = useState(startThinking)
  return <Stack gap={12}>
    <Reasoning {...props} thinking={thinking} duration={thinking ? undefined : 3} />
    <div><Button size="sm" onClick={() => setThinking(value => !value)}>{thinking ? 'Finish' : 'Think again'}</Button></div>
  </Stack>
}

export const Playground: Story = {}

// Done and uncontrolled, it starts folded under "Thought for 4 seconds". It is
// Disclosure's button in an h3: Enter opens it, Space folds it, and each press
// reaches onOpenChange.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAccessibleName('Thought for 4 seconds')
    await expect(toggle.parentElement?.tagName).toBe('H3')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
    toggle.focus()
    await press('{Enter}')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(toggle)).not.toHaveAttribute('hidden')
    await expect(panelOf(toggle)).toHaveTextContent(thought)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await press(' ')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
    await expect(toggle).toHaveFocus()
  },
}

// While thinking: open, the root marked data-thinking, and the title
// "Thinking…" shimmering, still real text that names the button. The sparkle
// is hidden, the reasoning sits in its own muted body, and nothing is said.
export const Thinking: Story = {
  name: 'Thinking shimmers and is open',
  args: { thinking: true },
  play: async ({ canvasElement }) => {
    const toggle = toggleOf(canvasElement)
    const root = toggle.closest('.sl-reasoning')
    await expect(root).toHaveAttribute('data-thinking', '')
    await expect(root).toHaveAttribute('data-open', '')
    await expect(toggle).toHaveAccessibleName('Thinking…')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(shimmerOf(toggle)).toHaveAttribute('data-active', '')
    await expect(getComputedStyle(shimmerOf(toggle) as Element).animationName).toBe('sl-shimmer')
    await expect(toggle.querySelector('.sl-reasoning-icon')).toHaveAttribute('aria-hidden', 'true')
    // A quiet toggle, as wide as its title rather than the row.
    await expect(toggle.getBoundingClientRect().width).toBeLessThan((root as Element).getBoundingClientRect().width)
    const body = panelOf(toggle)?.querySelector('.sl-reasoning-body')
    await expect(body).toHaveTextContent(thought)
    await expect(getComputedStyle(body as Element).borderInlineStartWidth).toBe('1px')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
  },
}

// When thinking turns false it folds itself away, the title settles into
// "Thought for 3 seconds" (no longer shimmering), and that is announced
// politely, once. Thinking again opens it again.
export const FoldsWhenDone: Story = {
  name: 'Folds itself when done and announces',
  render: args => <Thinker {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = toggleOf(canvasElement)
    const root = toggle.closest('.sl-reasoning')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const announcements = recordAnnouncements(canvasElement)

    await userEvent.click(canvas.getByRole('button', { name: 'Finish' }))
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(panelOf(toggle)).toHaveAttribute('hidden')
    await expect(root).not.toHaveAttribute('data-thinking')
    await expect(toggle).toHaveAccessibleName('Thought for 3 seconds')
    await expect(shimmerOf(toggle)).not.toHaveAttribute('data-active')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Thought for 3 seconds'))

    // Toggling it afterwards re-renders it, and says nothing more.
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(toggle)
    await settle()
    await expect(announcements.said).toEqual(['Thought for 3 seconds'])

    // A new thought opens it again, and starting says nothing.
    await userEvent.click(canvas.getByRole('button', { name: 'Think again' }))
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toHaveAccessibleName('Thinking…')
    await settle()
    await expect(announcements.said).toEqual(['Thought for 3 seconds'])
    announcements.stop()
  },
}

// defaultOpen={false} keeps it folded even while it thinks. A reader who opens
// it mid-thought keeps it open when the thought ends; one who closes it keeps
// it closed. The next thought opens it again.
export const ReaderOpened: Story = {
  name: 'Stays open if the reader opened it while thinking',
  args: { defaultOpen: false },
  render: args => <Thinker {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAccessibleName('Thinking…')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Finish' }))
    await expect(toggle).toHaveAccessibleName('Thought for 3 seconds')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Thought for 3 seconds'))

    // Closed mid-thought, it stays closed; then the next thought opens it.
    await userEvent.click(canvas.getByRole('button', { name: 'Think again' }))
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(canvas.getByRole('button', { name: 'Finish' }))
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(canvas.getByRole('button', { name: 'Think again' }))
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  },
}

// Controlled, `open` wins: when the thought ends it only asks to fold through
// onOpenChange, and the panel stays as the parent keeps it.
export const Controlled: Story = {
  args: { open: true },
  render: args => <Thinker {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Finish' }))
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(panelOf(toggle)).not.toHaveAttribute('hidden')
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Thought for 3 seconds'))
    // A press asks too, and changes nothing.
    await userEvent.click(toggle)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(2)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  },
}

// A parent that follows onOpenChange gets the same self-folding as an
// uncontrolled one: open while thinking, folded when done.
function Following({ onOpenChange }: Pick<ReasoningProps, 'onOpenChange'>) {
  const [open, setOpen] = useState(false)
  const [thinking, setThinking] = useState(false)
  return <Stack gap={12}>
    <Reasoning thinking={thinking} duration={2} open={open} onOpenChange={next => { onOpenChange?.(next); setOpen(next) }}>{thought}</Reasoning>
    <div><Button size="sm" onClick={() => setThinking(value => !value)}>{thinking ? 'Finish' : 'Think'}</Button></div>
  </Stack>
}

export const ControlledFollowing: Story = {
  name: 'Controlled, following onOpenChange',
  render: args => <Following onOpenChange={args.onOpenChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(canvas.getByRole('button', { name: 'Think' }))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(canvas.getByRole('button', { name: 'Finish' }))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(toggle).toHaveAccessibleName('Thought for 2 seconds')
  },
}

// `title` replaces both default titles and shimmers while thinking. The
// announcement at the end is still the duration.
export const CustomTitle: Story = {
  name: 'Custom title',
  args: { title: 'Planning the migration' },
  render: args => <Thinker {...args} />,
  play: async ({ canvasElement }) => {
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAccessibleName('Planning the migration')
    await expect(shimmerOf(toggle)).toHaveAttribute('data-active', '')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Finish' }))
    await expect(toggle).toHaveAccessibleName('Planning the migration')
    await expect(shimmerOf(toggle)).not.toHaveAttribute('data-active')
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Thought for 3 seconds'))
  },
}

// Under RTL the sparkle leads from the right, the hairline moves to the
// right edge of the reasoning, and the sweep runs from the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { thinking: true },
  render: args => <Slant dir="rtl"><Reasoning {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const toggle = toggleOf(canvasElement)
    const icon = toggle.querySelector('.sl-reasoning-icon') as Element
    const shimmer = shimmerOf(toggle) as Element
    await expect(icon.getBoundingClientRect().left).toBeGreaterThan(shimmer.getBoundingClientRect().left)
    await expect(getComputedStyle(shimmer).animationDirection).toBe('reverse')
    const body = getComputedStyle(panelOf(toggle)?.querySelector('.sl-reasoning-body') as Element)
    await expect(body.borderRightWidth).toBe('1px')
    await expect(body.borderLeftWidth).toBe('0px')
    await expect(Number.parseFloat(body.paddingRight)).toBeGreaterThan(0)
    await expect(Number.parseFloat(body.paddingLeft)).toBe(0)
  },
}

// The ref reaches the root div, with className, style and other attributes;
// heading and toggleProps reach Disclosure's heading and button.
const reasoningRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Reasoning {...args} ref={reasoningRef} className="thought" data-testid="reasoning" style={{ maxWidth: 420 }}
    heading="h4" toggleProps={{ id: 'thought-toggle', className: 'mine' }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('reasoning')
    await expect(reasoningRef.current).toBe(root)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveClass('sl-disclosure', 'sl-reasoning', 'thought')
    await expect(root.style.maxWidth).toBe('420px')
    const toggle = toggleOf(canvasElement)
    await expect(toggle).toHaveAttribute('id', 'thought-toggle')
    await expect(toggle).toHaveClass('sl-disclosure-toggle', 'sl-reasoning-toggle', 'mine')
    await expect(toggle.parentElement?.tagName).toBe('H4')
  },
}

export const DocsDemo = docsDemo('reasoning')
