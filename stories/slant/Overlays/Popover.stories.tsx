import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Calendar, Input, Menu, Popover, Row, Slant, Stack, Switch, Text, type PopoverProps } from '@tutn/slant'
import { useRef } from 'react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// The panel most stories open: a field, a switch, and Done.
const fields = <Stack gap={12}>
  <Input aria-label="Assignee" placeholder="Anyone" />
  <Switch aria-label="Only open tasks" />
  <Row justify="end"><Popover.Close variant="primary">Done</Popover.Close></Row>
</Stack>

const filters = (args: PopoverProps) => <Popover {...args}>
  <Popover.Trigger>Filters</Popover.Trigger>
  <Popover.Content>{fields}</Popover.Content>
</Popover>

const meta = {
  title: 'Slant/Overlays/Popover',
  component: Popover,
  tags: ['slant'],
  ...slantStory,
  args: { onOpenChange: fn() },
  render: filters,
} satisfies Meta<typeof Popover>
export default meta
type Story = StoryObj<typeof meta>

// The panel is portaled to the end of the body, so it is found on the whole
// page; the trigger stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const trigger = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: 'Filters' })
const field = (canvasElement: HTMLElement) => page(canvasElement).getByRole('textbox', { name: 'Assignee' })
const near = (a: number, b: number) => Math.abs(a - b) <= 1
// The panel rises 3px into place as it opens; measure where it rests.
const settled = (element: HTMLElement) => Promise.all(element.getAnimations().map(animation => animation.finished))

export const Playground: Story = {}

// The trigger announces a dialog; a click opens the panel named by the
// trigger, moves focus to its first field and points aria-controls at it; a
// second click closes it, with focus on the trigger.
export const Opens: Story = {
  play: async ({ canvasElement, args }) => {
    const button = trigger(canvasElement), body = page(canvasElement)
    await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).not.toHaveAttribute('aria-controls')
    await expect(body.queryByRole('dialog')).toBeNull()
    await userEvent.click(button)
    const dialog = body.getByRole('dialog', { name: 'Filters' })
    await expect(dialog).toHaveAttribute('aria-labelledby', button.id)
    await expect(dialog).not.toHaveAttribute('aria-modal')
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', dialog.id)
    await expect(canvasElement).not.toContainElement(dialog)
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(dialog).toHaveAttribute('data-side', 'bottom')
    await expect(near(dialog.getBoundingClientRect().left, button.getBoundingClientRect().left)).toBe(true)
    await userEvent.click(button)
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Enter on the trigger opens it; Escape closes it and returns focus to the trigger.
export const EscapeCloses: Story = {
  name: 'Escape closes',
  play: async ({ canvasElement, args }) => {
    const button = trigger(canvasElement)
    button.focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(page(canvasElement).queryByRole('dialog')).toBeNull()
    await expect(button).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Popover.Close closes the panel and returns focus to the trigger.
export const CloseButton: Story = {
  name: 'Close button',
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement), body = page(canvasElement)
    await userEvent.click(button)
    await userEvent.click(body.getByRole('button', { name: 'Done' }))
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(button).toHaveFocus()
  },
}

// The caller's onClick runs first on the trigger and on Popover.Close, and
// preventDefault stops the toggle or the close.
export const HandlersFirst: Story = {
  name: 'Handlers run first',
  args: { onOpenChange: fn() },
  render: args => {
    const guard = (event: { preventDefault: () => void }) => event.preventDefault()
    return <Row>
      <Popover {...args}>
        <Popover.Trigger>Filters</Popover.Trigger>
        <Popover.Content>
          <Row><Popover.Close onClick={guard}>Keep open</Popover.Close><Popover.Close>Done</Popover.Close></Row>
        </Popover.Content>
      </Popover>
      <Popover><Popover.Trigger onClick={guard}>Locked</Popover.Trigger><Popover.Content>Never shown</Popover.Content></Popover>
    </Row>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Locked' }))
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Locked' })).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(trigger(canvasElement))
    await userEvent.click(body.getByRole('button', { name: 'Keep open' }))
    await expect(body.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
    await userEvent.click(body.getByRole('button', { name: 'Done' }))
    await expect(body.queryByRole('dialog')).toBeNull()
  },
}

// A press outside closes it. Focus goes where the press put it (another
// button here); a press on nothing focusable, with focus still inside, hands
// focus back to the trigger instead of dropping it on the body.
export const OutsideCloses: Story = {
  name: 'Outside closes',
  render: args => <Row>{filters(args)}<Button>Elsewhere</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const button = trigger(canvasElement), body = page(canvasElement)
    const elsewhere = within(canvasElement).getByRole('button', { name: 'Elsewhere' })
    await userEvent.click(button)
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.click(elsewhere)
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull())
    await expect(elsewhere).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await userEvent.click(button)
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    fireEvent.pointerDown(canvasElement.ownerDocument.body)
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull())
    await expect(button).toHaveFocus()
  },
}

// Tab moves through the panel as usual; past the last tabbable it closes the
// panel and moves on to the control after the trigger, as if the panel sat
// right after it. Shift+Tab before the first goes to the control before the trigger.
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Button>Before</Button>{filters(args)}<Button>After</Button></Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(trigger(canvasElement))
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await expect(body.getByRole('switch', { name: 'Only open tasks' })).toHaveFocus()
    await userEvent.keyboard('{Tab}')
    await expect(body.getByRole('button', { name: 'Done' })).toHaveFocus()
    await expect(body.getByRole('dialog')).toBeInTheDocument()
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.click(trigger(canvasElement))
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
  },
}

// A Calendar inside is one tab stop for all its days: the focused day has
// tabIndex 0, the others -1, so they aren't stops. Tab from the focused day,
// here after an arrow has moved it, is past the panel's last stop: it closes
// the panel and moves on to the control after the trigger. Real keys, so the
// browser's own Tab would show a panel that let focus leave the page.
export const CalendarInside: Story = {
  name: 'Calendar inside',
  render: args => <Row><Button>Before</Button>
    <Popover {...args}>
      <Popover.Trigger>Due date</Popover.Trigger>
      <Popover.Content><Calendar locale="en-US" today={new Date(2026, 9, 14)} defaultValue={{ from: new Date(2026, 9, 14) }} /></Popover.Content>
    </Popover>
    <Button>After</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Due date' }))
    const panel = body.getByRole('dialog', { name: 'Due date' })
    await waitFor(() => expect(within(panel).getByRole('button', { name: 'Previous month' })).toHaveFocus())
    await press('{Tab}')
    await expect(within(panel).getByRole('button', { name: 'Next month' })).toHaveFocus()
    await press('{Tab}')
    await expect(within(panel).getByRole('button', { name: 'Wednesday, October 14' })).toHaveFocus()
    await press('{ArrowRight}')
    await expect(within(panel).getByRole('button', { name: 'Thursday, October 15' })).toHaveFocus()
    await press('{Tab}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// With nothing tabbable inside, the panel itself takes focus, and Tab or
// Shift+Tab leaves it at once.
export const NothingTabbable: Story = {
  name: 'Nothing tabbable',
  render: args => <Row><Button>Before</Button>
    <Popover {...args}><Popover.Trigger>Filters</Popover.Trigger><Popover.Content><Text>No filters yet.</Text></Popover.Content></Popover>
    <Button>After</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(trigger(canvasElement))
    await waitFor(() => expect(body.getByRole('dialog', { name: 'Filters' })).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.click(trigger(canvasElement))
    await waitFor(() => expect(body.getByRole('dialog', { name: 'Filters' })).toHaveFocus())
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
  },
}

function WithInitialFocus(args: PopoverProps) {
  const done = useRef<HTMLButtonElement>(null)
  return <Popover {...args}>
    <Popover.Trigger>Filters</Popover.Trigger>
    <Popover.Content label="Task filters" initialFocus={done}>
      <Stack gap={12}>
        <Input aria-label="Assignee" placeholder="Anyone" />
        <Row justify="end"><Popover.Close ref={done} variant="primary">Done</Popover.Close></Row>
      </Stack>
    </Popover.Content>
  </Popover>
}

// initialFocus picks where focus lands; `label` names the panel in place of the trigger.
export const InitialFocus: Story = {
  name: 'Initial focus and label',
  render: args => <WithInitialFocus {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(canvasElement))
    const dialog = page(canvasElement).getByRole('dialog', { name: 'Task filters' })
    await expect(dialog).not.toHaveAttribute('aria-labelledby')
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Done' })).toHaveFocus())
  },
}

// Controlled: rendered open, it stays as `open` says and reports Escape and
// an outside press through onOpenChange.
export const Controlled: Story = {
  args: { open: true },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(body.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
    await expect(trigger(canvasElement)).toHaveAttribute('aria-expanded', 'true')
  },
}

// Uncontrolled from defaultOpen: it starts open with focus inside, and Escape
// closes it and returns focus to the trigger.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(page(canvasElement).queryByRole('dialog')).toBeNull()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger(canvasElement)).toHaveFocus()
  },
}

// At the bottom of the viewport the panel has no room below, so it flips
// above the trigger. Fixed to the viewport's edge, so it stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24 }}>{filters(args)}</div>,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement)
    await userEvent.click(button)
    const dialog = page(canvasElement).getByRole('dialog', { name: 'Filters' })
    await expect(dialog).toHaveAttribute('data-side', 'top')
    await settled(dialog)
    await expect(near(dialog.getBoundingClientRect().bottom, button.getBoundingClientRect().top - 6)).toBe(true)
    await expect(dialog.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  },
}

// The trigger sits in a short scrolling box with a transform, which makes the
// box the container of fixed descendants too; only the portal gets the panel
// out whole. Its last control hangs below the box and still takes the
// pointer, and when the box scrolls the panel follows the trigger.
export const InScrollingBox: Story = {
  name: 'Inside a scrolling box',
  render: args => <div data-testid="box" style={{ overflow: 'auto', transform: 'translateZ(0)', height: 72, padding: 8, border: '1px dashed var(--sl-line-strong)', borderRadius: 8 }}>
    <div style={{ height: 240 }}>{filters(args)}</div>
  </div>,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement)
    const box = within(canvasElement).getByTestId('box')
    await userEvent.click(button)
    const dialog = page(canvasElement).getByRole('dialog', { name: 'Filters' })
    const done = within(dialog).getByRole('button', { name: 'Done' })
    const rect = done.getBoundingClientRect()
    await expect(rect.top).toBeGreaterThan(box.getBoundingClientRect().bottom)
    const hit = canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    await expect(done.contains(hit)).toBe(true)
    await settled(dialog)
    const before = dialog.getBoundingClientRect().top
    box.scrollTop = 24
    await waitFor(() => expect(near(dialog.getBoundingClientRect().top, before - 24)).toBe(true))
    await expect(near(dialog.getBoundingClientRect().top, button.getBoundingClientRect().bottom + 6)).toBe(true)
    await expect(dialog).toBeInTheDocument()
  },
}

// Right to left, bottom-start lines the panel up with the trigger's right
// edge, and the panel's host carries the direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl">{filters(args)}</Slant>,
  play: async ({ canvasElement }) => {
    const button = trigger(canvasElement)
    await userEvent.click(button)
    const dialog = page(canvasElement).getByRole('dialog', { name: 'Filters' })
    await expect(dialog.closest('.sl-portal')).toHaveAttribute('dir', 'rtl')
    await expect(near(dialog.getBoundingClientRect().right, button.getBoundingClientRect().right)).toBe(true)
    await waitFor(() => expect(field(canvasElement)).toHaveFocus())
  },
}

// A Menu inside the panel portals into the panel's host, so its list counts as
// inside: a press on an item, and focus moving into the list, leave the
// popover open. Escape closes the menu first, then the popover.
export const MenuInside: Story = {
  name: 'Menu inside',
  render: args => <Popover {...args}>
    <Popover.Trigger>Filters</Popover.Trigger>
    <Popover.Content>
      <Menu label="Sort by" trigger="Sort" items={[{ id: 'recent', label: 'Recent' }, { id: 'owner', label: 'Owner' }]} onSelect={() => {}} />
    </Popover.Content>
  </Popover>,
  play: async ({ canvasElement }) => {
    const body = page(canvasElement)
    await realClick(trigger(canvasElement))
    const panel = body.getByRole('dialog', { name: 'Filters' })
    const sort = within(panel).getByRole('button', { name: 'Sort' })
    await waitFor(() => expect(sort).toHaveFocus())
    await realClick(sort)
    const menu = body.getByRole('menu', { name: 'Sort by' })
    await expect(panel.parentElement).toContainElement(menu)
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Recent' })).toHaveFocus())
    await expect(body.getByRole('dialog', { name: 'Filters' })).toBe(panel)
    await press('{Escape}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(sort).toHaveFocus()
    await realClick(sort)
    await realClick(within(body.getByRole('menu', { name: 'Sort by' })).getByRole('menuitem', { name: 'Owner' }))
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(body.getByRole('dialog', { name: 'Filters' })).toBe(panel)
    await press('{Escape}')
    await expect(body.queryByRole('dialog')).toBeNull()
    await expect(trigger(canvasElement)).toHaveFocus()
  },
}

export const DocsDemo = docsDemo('popover')
