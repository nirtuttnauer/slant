import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, Button, HoverCard, Row, Stack, Text, type HoverCardProps } from '@tutn/slant'
import { createRef, useState, type MouseEvent } from 'react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, parkPointer, press, realClick, realHover } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Links in a sentence need more than colour to stand out (the site resets `a`).
const link = { textDecoration: 'underline', textUnderlineOffset: 2 } as const
// A router's link: the story stays on its page, and the click is counted.
const follow = fn((event: MouseEvent) => event.preventDefault())

// A person's card on a mention: who they are, and two links to tab into.
function ada(args: HoverCardProps) {
  return <HoverCard {...args}>
    <HoverCard.Trigger asChild onClick={follow}><a href="#ada" style={link}>@ada</a></HoverCard.Trigger>
    <HoverCard.Content label="Ada Lovelace">
      <Stack gap={10}>
        <Row gap={10}>
          <Avatar name="Ada Lovelace" status="online" />
          <Stack gap={0}>
            <Text variant="title" as="span">Ada Lovelace</Text>
            <Text variant="hint" as="span">Design systems</Text>
          </Stack>
        </Row>
        <Row gap={12}>
          <a href="#ada-profile" style={link}>Profile</a>
          <a href="#ada-reviews" style={link}>Reviews</a>
        </Row>
      </Stack>
    </HoverCard.Content>
  </HoverCard>
}

function grace(args: HoverCardProps = {}) {
  return <HoverCard {...args}>
    <HoverCard.Trigger asChild onClick={follow}><a href="#grace" style={link}>@grace</a></HoverCard.Trigger>
    <HoverCard.Content label="Grace Hopper">
      <Row gap={10}><Avatar name="Grace Hopper" /><Text>Compilers</Text></Row>
    </HoverCard.Content>
  </HoverCard>
}

const meta = {
  title: 'Slant/Overlays/HoverCard',
  component: HoverCard,
  tags: ['slant'],
  ...slantStory,
  args: { onOpenChange: fn() },
  render: args => <Text>Reviewed by {ada(args)} and merged into main.</Text>,
} satisfies Meta<typeof HoverCard>
export default meta
type Story = StoryObj<typeof meta>

// The card is portaled to the end of the body; the trigger stays in the canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
// Longer than the window in which a card that just closed lets the next one
// skip its delay, so a story starts cold whatever the one before it did.
const cool = () => pause(350)
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// The card rises 3px into place as it opens; measure where it rests.
const settled = (element: HTMLElement) => Promise.all(element.getAnimations().map(animation => animation.finished))
// The real pointer leaves for the page's corner; in Storybook's UI, a synthetic leave.
const away = (element: Element) => inVitest() ? parkPointer() : userEvent.unhover(element)

const mention = (canvasElement: HTMLElement, name = '@ada') => within(canvasElement).getByRole('link', { name })
const card = (canvasElement: HTMLElement, name = 'Ada Lovelace') => page(canvasElement).queryByRole('dialog', { name })
const opened = (canvasElement: HTMLElement, name?: string) => waitFor(() => expect(card(canvasElement, name)).toBeInTheDocument())
const closed = (canvasElement: HTMLElement, name?: string) => waitFor(() => expect(card(canvasElement, name)).toBeNull())
const shown = (canvasElement: HTMLElement, name?: string) => {
  const element = card(canvasElement, name)
  if (!element) throw new Error(`The ${name ?? 'Ada Lovelace'} card is not open.`)
  return element
}

export const Playground: Story = {}

// Resting the pointer on the trigger opens the card only after the delay,
// under the trigger and lined up with its start. Opening moves no focus.
export const OpensAfterDelay: Story = {
  name: 'Opens after the delay',
  play: async ({ canvasElement, args }) => {
    await cool()
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await pause(300)
    await expect(card(canvasElement)).toBeNull()
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await opened(canvasElement)
    const dialog = shown(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(dialog).toHaveClass('sl-hover-card')
    await expect(dialog).not.toHaveAttribute('aria-modal')
    await expect(canvasElement).not.toContainElement(dialog)
    await expect(dialog).toHaveAttribute('data-side', 'bottom')
    await settled(dialog)
    await expect(near(dialog.getBoundingClientRect().top, trigger.getBoundingClientRect().bottom + 6)).toBe(true)
    await expect(near(dialog.getBoundingClientRect().left, trigger.getBoundingClientRect().left)).toBe(true)
    await expect(dialog).not.toContainElement(canvasElement.ownerDocument.activeElement as HTMLElement)
    await expect(trigger).not.toHaveFocus()
  },
}

// Leaving the trigger closes the card after the close delay, not at once.
export const LeavingCloses: Story = {
  name: 'Leaving closes after the delay',
  play: async ({ canvasElement, args }) => {
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await opened(canvasElement)
    await away(trigger)
    await pause(120)
    await expect(card(canvasElement)).toBeInTheDocument()
    await closed(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// The pointer can cross the gap onto the card, which stays while hovered and
// back again on the trigger; leaving both closes it.
export const HoverableCard: Story = {
  name: 'Moving onto the card keeps it open',
  play: async ({ canvasElement }) => {
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await opened(canvasElement)
    await realHover(shown(canvasElement))
    await pause(500)
    await expect(card(canvasElement)).toBeInTheDocument()
    await realHover(trigger)
    await pause(500)
    await expect(card(canvasElement)).toBeInTheDocument()
    await realHover(shown(canvasElement))
    await away(shown(canvasElement))
    await closed(canvasElement)
  },
}

const keyboard = (args: HoverCardProps) => <Row>
  <Button>Before</Button>
  <Text>Reviewed by {ada(args)}.</Text>
  <Button>After</Button>
</Row>

// Keyboard focus on the trigger (:focus-visible) opens the card after the
// delay too, and focus stays on the trigger.
export const KeyboardFocus: Story = {
  name: 'Keyboard focus opens it',
  render: keyboard,
  play: async ({ canvasElement, args }) => {
    await cool()
    const canvas = within(canvasElement), trigger = mention(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(trigger).toHaveFocus()
    await expect(trigger.matches(':focus-visible')).toBe(true)
    await expect(card(canvasElement)).toBeNull()
    await opened(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(trigger).toHaveFocus()
  },
}

// The open card sits right after its trigger in the tab order: Tab moves into
// its links, Shift+Tab from the first goes back to the trigger with the card
// still open, and Tab past the last closes it and moves on to the control after
// the trigger. Shift+Tab off the trigger closes it once focus has left both.
export const TabIntoCard: Story = {
  name: 'Tab moves into the card',
  render: keyboard,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement), trigger = mention(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await opened(canvasElement)
    await press('{Tab}')
    await expect(body.getByRole('link', { name: 'Profile' })).toHaveFocus()
    await press('{Tab}')
    await expect(body.getByRole('link', { name: 'Reviews' })).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(body.getByRole('link', { name: 'Profile' })).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(trigger).toHaveFocus()
    await pause(400)
    await expect(card(canvasElement)).toBeInTheDocument()
    await press('{Tab}')
    await expect(body.getByRole('link', { name: 'Profile' })).toHaveFocus()
    await press('{Tab}')
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await closed(canvasElement)
    await press('{Shift>}{Tab}{/Shift}')
    await expect(trigger).toHaveFocus()
    await opened(canvasElement)
    await press('{Shift>}{Tab}{/Shift}')
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await closed(canvasElement)
  },
}

// Escape closes the card. From inside it, focus comes back to the trigger,
// and the return doesn't open it again.
export const EscapeCloses: Story = {
  name: 'Escape closes it',
  render: keyboard,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement), trigger = mention(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await opened(canvasElement)
    await press('{Escape}')
    await closed(canvasElement)
    await expect(trigger).toHaveFocus()
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await opened(canvasElement)
    await press('{Tab}')
    await expect(body.getByRole('link', { name: 'Profile' })).toHaveFocus()
    await press('{Escape}')
    await closed(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
  },
}

// Escape with the pointer resting on the card closes it, and leaves focus
// where it was. The card's removal sends no pointerleave, yet the next time it
// opens, leaving still closes it.
export const EscapeUnderPointer: Story = {
  name: 'Escape under the pointer',
  play: async ({ canvasElement }) => {
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await opened(canvasElement)
    await realHover(shown(canvasElement))
    await press('{Escape}')
    await closed(canvasElement)
    await expect(trigger).not.toHaveFocus()
    await realHover(trigger)
    await opened(canvasElement)
    await away(trigger)
    await closed(canvasElement)
  },
}

// A press on the trigger (following the link) closes the card and nothing
// reopens it while the pointer rests there; a press before the delay drops
// the pending open. The link's own click still runs, preventDefault and all.
export const PressCloses: Story = {
  name: 'A press closes it',
  play: async ({ canvasElement }) => {
    await cool()
    follow.mockClear()
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await opened(canvasElement)
    await realClick(trigger)
    await closed(canvasElement)
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
    await away(trigger)
    await cool()
    await realHover(trigger)
    await pause(200)
    await realClick(trigger)
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
    await expect(follow).toHaveBeenCalledTimes(2)
  },
}

// Moving from one card's trigger to the next opens the next at once and
// closes the first at once; once they have all been closed a while, the delay
// is back.
export const WarmPeriod: Story = {
  name: 'A second card opens at once',
  render: args => <Text>Reviewed by {ada(args)} and {grace()}.</Text>,
  play: async ({ canvasElement }) => {
    await cool()
    const first = mention(canvasElement), second = mention(canvasElement, '@grace')
    await realHover(first)
    await opened(canvasElement)
    await realHover(second)
    await waitFor(() => expect(card(canvasElement, 'Grace Hopper')).toBeInTheDocument(), { timeout: 200 })
    await expect(card(canvasElement)).toBeNull()
    await away(second)
    await closed(canvasElement, 'Grace Hopper')
    await cool()
    await realHover(first)
    await pause(300)
    await expect(card(canvasElement)).toBeNull()
    await opened(canvasElement)
  },
}

// A touch has no hover: a touch pointer entering the trigger never opens the
// card, while a mouse entering it does.
export const TouchDoesNotOpen: Story = {
  name: 'Touch does not open it',
  play: async ({ canvasElement, args }) => {
    await cool()
    const trigger = mention(canvasElement)
    fireEvent.pointerOver(trigger, { pointerType: 'touch' })
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    fireEvent.pointerOut(trigger, { pointerType: 'touch' })
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' })
    await opened(canvasElement)
  },
}

// Disabled, it never opens, by pointer or keyboard; the link still works.
export const Disabled: Story = {
  args: { disabled: true },
  render: keyboard,
  play: async ({ canvasElement, args }) => {
    await cool()
    follow.mockClear()
    const trigger = mention(canvasElement)
    await realHover(trigger)
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
    within(canvasElement).getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(trigger).toHaveFocus()
    await pause(700)
    await expect(card(canvasElement)).toBeNull()
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await realClick(trigger)
    await expect(follow).toHaveBeenCalledTimes(1)
  },
}

// Controlled: rendered open, it shows as `open` says, and reports Escape and
// the pointer leaving through onOpenChange without closing.
export const Controlled: Story = {
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const trigger = mention(canvasElement)
    await expect(shown(canvasElement)).toHaveAttribute('data-side', 'bottom')
    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(card(canvasElement)).toBeInTheDocument()
    await realHover(trigger)
    await away(trigger)
    await pause(500)
    await expect(card(canvasElement)).toBeInTheDocument()
  },
}

function OwnerClosed(args: HoverCardProps) {
  const [open, setOpen] = useState(false)
  return <Text>
    Reviewed by <HoverCard {...args} open={open} onOpenChange={next => { args.onOpenChange?.(next); setOpen(next) }}>
      <HoverCard.Trigger asChild onClick={follow}><a href="#ada" style={link}>@ada</a></HoverCard.Trigger>
      <HoverCard.Content label="Ada Lovelace">
        <Row gap={10}><Avatar name="Ada Lovelace" /><Button size="sm" onClick={() => setOpen(false)}>Hide</Button></Row>
      </HoverCard.Content>
    </HoverCard> and {grace()}.
  </Text>
}

// Controlled, with the owner closing it from a button inside: the card asks
// to open on hover and the owner agrees. Closed from inside, focus goes back to
// the trigger, the next card waits its delay again, and the next opening still
// closes when the pointer leaves.
export const ClosedByOwner: Story = {
  name: 'Closed by its owner',
  render: args => <OwnerClosed {...args} />,
  play: async ({ canvasElement, args }) => {
    await cool()
    const first = mention(canvasElement), second = mention(canvasElement, '@grace')
    await realHover(first)
    await opened(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await realClick(within(shown(canvasElement)).getByRole('button', { name: 'Hide' }))
    await closed(canvasElement)
    await expect(first).toHaveFocus()
    await cool()
    await realHover(second)
    await pause(300)
    await expect(card(canvasElement, 'Grace Hopper')).toBeNull()
    await opened(canvasElement, 'Grace Hopper')
    await away(second)
    await closed(canvasElement, 'Grace Hopper')
    await realHover(first)
    await opened(canvasElement)
    await away(first)
    await closed(canvasElement)
  },
}

// Uncontrolled from defaultOpen: it starts open, focus stays where it was,
// and Escape closes it.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    await expect(shown(canvasElement)).toBeInTheDocument()
    await expect(mention(canvasElement)).not.toHaveFocus()
    await press('{Escape}')
    await closed(canvasElement)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// At the bottom of the viewport the card has no room below, so it flips
// above the trigger. Fixed to the viewport's edge, so it stays off the docs
// page, on the theme's background, which the story's box no longer gives it.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  args: { defaultOpen: true },
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24, padding: 4, background: 'var(--sl-bg)' }}>
    <Text>Reviewed by {ada(args)}.</Text>
  </div>,
  play: async ({ canvasElement }) => {
    const trigger = mention(canvasElement), dialog = shown(canvasElement)
    await expect(dialog).toHaveAttribute('data-side', 'top')
    await settled(dialog)
    await expect(near(dialog.getBoundingClientRect().bottom, trigger.getBoundingClientRect().top - 6)).toBe(true)
    await expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  },
}

const spanRef = createRef<HTMLElement>()
const linkRef = createRef<HTMLElement>()
const cardRef = createRef<HTMLDivElement>()

// The ref, className, style and other attributes go on each part's own
// element. A bare span trigger takes focus itself and names a card without a
// label; with asChild the ref reaches the child, which keeps its own class and
// tab stop.
export const RefAndAttributes: Story = {
  name: 'Ref and attributes',
  render: args => <Text>
    <HoverCard {...args} defaultOpen>
      <HoverCard.Trigger ref={spanRef} className="story-trigger" data-testid="trigger">Ada Lovelace</HoverCard.Trigger>
      <HoverCard.Content ref={cardRef} className="story-card" style={{ maxWidth: 240 }} data-testid="card">
        <Text>Design systems</Text>
      </HoverCard.Content>
    </HoverCard>
    {' and '}
    <HoverCard>
      <HoverCard.Trigger asChild ref={linkRef} onClick={follow}><a href="#grace" style={link} className="story-link">@grace</a></HoverCard.Trigger>
      <HoverCard.Content label="Grace Hopper"><Text>Compilers</Text></HoverCard.Content>
    </HoverCard>
  </Text>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByTestId('trigger'), dialog = page(canvasElement).getByTestId('card')
    await expect(spanRef.current).toBe(trigger)
    await expect(trigger.tagName).toBe('SPAN')
    await expect(trigger).toHaveAttribute('tabindex', '0')
    await expect(trigger).toHaveClass('sl-hover-card-trigger', 'story-trigger')
    await expect(cardRef.current).toBe(dialog)
    await expect(dialog).toHaveClass('sl-hover-card', 'story-card')
    await expect(dialog.style.maxWidth).toBe('240px')
    await expect(dialog).toHaveAttribute('role', 'dialog')
    await expect(dialog).toHaveAttribute('aria-labelledby', trigger.id)
    await expect(dialog).toHaveAccessibleName('Ada Lovelace')
    await expect(trigger).not.toHaveAttribute('aria-describedby')
    const grace = mention(canvasElement, '@grace')
    await expect(linkRef.current).toBe(grace)
    await expect(grace).toHaveClass('story-link')
    await expect(grace).not.toHaveClass('sl-hover-card-trigger')
    await expect(grace).not.toHaveAttribute('tabindex')
    await expect(grace).not.toHaveAttribute('aria-expanded')
  },
}

export const DocsDemo = docsDemo('hover-card')
