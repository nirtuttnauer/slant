import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Menu, Row, Slant, type MenuProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Navigation/Menu',
  component: Menu,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Task actions',
    trigger: 'Actions',
    onSelect: fn(),
    items: [
      { id: 'rename', label: 'Rename' },
      { id: 'duplicate', label: 'Duplicate' },
      { separator: true },
      { id: 'list', label: 'List', kind: 'radio', checked: true, group: 'View' },
      { id: 'board', label: 'Board', kind: 'radio', group: 'View' },
      { separator: true },
      { id: 'archive', label: 'Archive', disabled: true },
    ],
  },
} satisfies Meta<typeof Menu>
export default meta
type Story = StoryObj<typeof meta>

// The list is portaled to the end of the body, so its roles are found on the
// whole page; the trigger stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
// Longer than useRovingFocus's half-second typeahead window, so the next letters start a new search.
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// Controlled open: the menu stays as `open` says and reports Escape through
// onOpenChange. Rendered open from the start, focus is on the first item: the
// checked-radio rule only runs when the trigger opens it.
export const Open: Story = {
  args: { open: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    const item = page(canvasElement).getByRole('menuitem', { name: 'Rename' })
    await waitFor(() => expect(item).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(page(canvasElement).getByRole('menu', { name: 'Task actions' })).toBeInTheDocument()
  },
}

// Uncontrolled from defaultOpen: it starts open on the first item, and Escape
// closes it, reports it, and returns focus to the trigger.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    await waitFor(() => expect(page(canvasElement).getByRole('menuitem', { name: 'Rename' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await expect(within(canvasElement).getByRole('button', { name: 'Actions' })).toHaveFocus()
  },
}

// The trigger announces a menu; a click opens it on the checked radio item,
// with radios, separators and a labelled group; a second click closes it.
export const Opens: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(body.queryByRole('menu')).toBeNull()
    await userEvent.click(trigger)
    const menu = body.getByRole('menu', { name: 'Task actions' })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(trigger).toHaveAttribute('aria-controls', menu.id)
    await waitFor(() => expect(within(menu).getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Rename', 'Duplicate', 'Archive'])
    await expect(within(menu).getByRole('menuitemradio', { name: 'List' })).toHaveAttribute('aria-checked', 'true')
    await expect(within(menu).getByRole('menuitemradio', { name: 'Board' })).toHaveAttribute('aria-checked', 'false')
    await expect(within(menu).getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('aria-disabled', 'true')
    await expect(within(menu).getAllByRole('separator')).toHaveLength(2)
    await expect(within(within(menu).getByRole('group', { name: 'View' })).getAllByRole('menuitemradio')).toHaveLength(2)
    await userEvent.click(trigger)
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  },
}

// ArrowDown on the trigger opens on the checked item, ArrowUp on the last
// enabled one; inside, the arrows wrap and skip disabled items, Home and End jump.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    const item = (name: string) => body.getByRole(name === 'List' || name === 'Board' ? 'menuitemradio' : 'menuitem', { name })
    const focused = (name: string) => waitFor(() => expect(item(name)).toHaveFocus())
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    await focused('List')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Board')
    await userEvent.keyboard('{ArrowDown}')
    await focused('Rename')
    await userEvent.keyboard('{ArrowUp}')
    await focused('Board')
    await userEvent.keyboard('{Home}')
    await focused('Rename')
    await userEvent.keyboard('{End}')
    await focused('Board')
    await expect(item('Board')).toHaveAttribute('tabindex', '0')
    await expect(item('Rename')).toHaveAttribute('tabindex', '-1')
    await userEvent.keyboard('{Escape}')
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await focused('Board')
  },
}

// Enter chooses the active item: onSelect gets its id, the menu closes and
// focus goes back to the trigger.
export const EnterSelects: Story = {
  name: 'Enter selects',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    trigger.focus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(body.getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await userEvent.keyboard('{Home}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Rename' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onSelect).toHaveBeenLastCalledWith('rename')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toHaveFocus()
  },
}

// Escape closes it and returns focus to the trigger, choosing nothing.
export const EscapeCloses: Story = {
  name: 'Escape closes',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await waitFor(() => expect(body.getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveFocus()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// Tab closes it and carries on from the trigger, as if the list were not
// there: to the next control, and with Shift to the one before. Nothing is chosen.
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Button>Before</Button><Menu {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    await waitFor(() => expect(body.getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.click(trigger)
    await waitFor(() => expect(body.getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// A pointer-down outside the trigger and the list closes the menu.
export const OutsideCloses: Story = {
  name: 'Outside closes',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await expect(body.getByRole('menu')).toBeInTheDocument()
    await userEvent.pointer({ keys: '[MouseLeft]', target: canvasElement.ownerDocument.body })
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// A checkbox item reports its id and leaves the menu open; a disabled item
// ignores clicks.
export const CheckboxStaysOpen: Story = {
  name: 'Checkbox stays open',
  args: {
    items: [
      { id: 'pin', label: 'Pin to top', kind: 'checkbox', checked: false },
      { id: 'mute', label: 'Mute', kind: 'checkbox', checked: true },
      { separator: true },
      { id: 'archive', label: 'Archive', disabled: true },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    const pin = body.getByRole('menuitemcheckbox', { name: 'Pin to top' })
    await waitFor(() => expect(pin).toHaveFocus())
    await expect(pin).toHaveAttribute('aria-checked', 'false')
    await expect(body.getByRole('menuitemcheckbox', { name: 'Mute' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(pin)
    await expect(args.onSelect).toHaveBeenLastCalledWith('pin')
    await expect(body.getByRole('menu')).toBeInTheDocument()
    await userEvent.click(body.getByRole('menuitem', { name: 'Archive' }))
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(body.getByRole('menu')).toBeInTheDocument()
  },
}

// Typing jumps to the next item whose label starts with the letters typed
// within half a second, skipping disabled items; a space inside a search is
// part of it, not a choice.
export const Typeahead: Story = {
  args: {
    items: [
      { id: 'cut', label: 'Cut' },
      { id: 'copy', label: 'Copy' },
      { id: 'copy-link', label: 'Copy link' },
      { id: 'paste', label: 'Paste' },
      { id: 'delete', label: 'Delete', disabled: true },
      { id: 'duplicate', label: 'Duplicate' },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const focused = (name: string) => waitFor(() => expect(body.getByRole('menuitem', { name })).toHaveFocus())
    canvas.getByRole('button', { name: 'Actions' }).focus()
    await userEvent.keyboard('{ArrowDown}')
    await focused('Cut')
    await userEvent.keyboard('p')
    await focused('Paste')
    await pause(600)
    await userEvent.keyboard('d')
    await focused('Duplicate')
    await pause(600)
    await userEvent.keyboard('cop')
    await focused('Copy')
    await pause(600)
    await userEvent.keyboard('copy l')
    await focused('Copy link')
    await expect(body.getByRole('menuitem', { name: 'Copy link' })).toHaveAttribute('tabindex', '0')
    await expect(args.onSelect).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenLastCalledWith('copy-link')
  },
}

// The list renders in a host at the end of the body, outside the story's
// canvas, and the host carries the story root's theme, so the tokens resolve
// the same as they would in place.
export const Portaled: Story = {
  name: 'Portal keeps the theme',
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.slant')
    await expect(root?.dataset.theme).toBeTruthy()
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }))
    const menu = page(canvasElement).getByRole('menu', { name: 'Task actions' })
    await expect(canvasElement).not.toContainElement(menu)
    const host = menu.closest<HTMLElement>('.sl-portal')
    await expect(host?.parentElement).toBe(canvasElement.ownerDocument.body)
    await expect(host).toHaveClass('slant')
    await expect(host?.dataset.theme).toBe(root?.dataset.theme)
    const token = (element: Element, name: string) => getComputedStyle(element).getPropertyValue(name)
    for (const name of ['--sl-surface', '--sl-text', '--sl-line-strong']) await expect(token(menu, name)).toBe(root && token(root, name))
  },
}

// At the bottom of the viewport the list has no room below, so it flips above
// the trigger. Fixed to the viewport's bottom edge, so it stays off the docs page.
export const FlipsAbove: Story = {
  name: 'Flips above',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 12, insetInlineStart: 24 }}><Menu {...args} /></div>,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    const menu = page(canvasElement).getByRole('menu', { name: 'Task actions' })
    await expect(menu).toHaveAttribute('data-side', 'top')
    await waitFor(() => expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(trigger.getBoundingClientRect().top))
    await expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(0)
  },
}

// Inside a short box with overflow: hidden, the open list still shows whole:
// the last item sits below the box and is what the pointer would hit there.
// The box also has a transform, which makes it the container of fixed
// descendants too, so only the portal gets the list out. From the first frame
// the list hangs from the trigger's start edge (bottom-start).
export const NotClipped: Story = {
  name: 'Not clipped by overflow',
  render: args => <div data-testid="clip" style={{ overflow: 'hidden', transform: 'translateZ(0)', height: 56, padding: 8, border: '1px dashed var(--sl-line-strong)', borderRadius: 8 }}>
    <Menu {...args} />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    const menu = page(canvasElement).getByRole('menu', { name: 'Task actions' })
    await expect(menu).toHaveAttribute('data-side', 'bottom')
    await expect(Math.round(menu.getBoundingClientRect().left)).toBe(Math.round(trigger.getBoundingClientRect().left))
    const box = canvas.getByTestId('clip').getBoundingClientRect()
    const last = within(menu).getByRole('menuitem', { name: 'Archive' })
    const rect = last.getBoundingClientRect()
    await expect(rect.top).toBeGreaterThan(box.bottom)
    const hit = canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    await expect(last.contains(hit)).toBe(true)
  },
}

// The compound form: parts in place of `items`, with the same roles, keys and
// choosing. Opening lands on the checked radio inside the group.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ label, trigger, onSelect }) => <Menu label={label} trigger={trigger} onSelect={onSelect}>
    <Menu.Item id="rename">Rename</Menu.Item>
    <Menu.CheckboxItem id="pin" checked>Pin to top</Menu.CheckboxItem>
    <Menu.Separator />
    <Menu.Group label="View">
      <Menu.RadioItem id="list" checked>List</Menu.RadioItem>
      <Menu.RadioItem id="board">Board</Menu.RadioItem>
    </Menu.Group>
    <Menu.Separator />
    <Menu.Item id="archive" disabled>Archive</Menu.Item>
  </Menu>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    const menu = body.getByRole('menu', { name: 'Task actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitemradio', { name: 'List' })).toHaveFocus())
    await expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Rename', 'Archive'])
    await expect(within(menu).getByRole('menuitemcheckbox', { name: 'Pin to top' })).toHaveAttribute('aria-checked', 'true')
    await expect(within(menu).getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('aria-disabled', 'true')
    await expect(within(menu).getAllByRole('separator')).toHaveLength(2)
    await expect(within(within(menu).getByRole('group', { name: 'View' })).getAllByRole('menuitemradio')).toHaveLength(2)
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(within(menu).getByRole('menuitemradio', { name: 'Board' })).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toHaveFocus())
    await userEvent.keyboard('p')
    await waitFor(() => expect(within(menu).getByRole('menuitemcheckbox', { name: 'Pin to top' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenLastCalledWith('pin')
    await expect(menu).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Board' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('board')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveFocus()
  },
}

// Shortcut hints sit at the item's inline end as a hint only: hidden from
// assistive technology, so the item's name stays its label, while the binding
// is announced through aria-keyshortcuts. Items without one show none.
export const ShortcutHints: Story = {
  name: 'Shortcut hints',
  args: {
    items: [
      { id: 'duplicate', label: 'Duplicate', shortcut: '⌘D', keyshortcuts: 'Meta+D' },
      { id: 'rename', label: 'Rename', shortcut: 'F2', keyshortcuts: 'F2' },
      { id: 'archive', label: 'Archive' },
    ],
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }))
    const menu = page(canvasElement).getByRole('menu', { name: 'Task actions' })
    const duplicate = within(menu).getByRole('menuitem', { name: 'Duplicate' })
    await expect(duplicate).toHaveAttribute('aria-keyshortcuts', 'Meta+D')
    const hint = duplicate.querySelector('.sl-menu-shortcut') as HTMLElement
    await expect(hint).toHaveTextContent('⌘D')
    await expect(hint).toHaveAttribute('aria-hidden', 'true')
    // The item's end padding is 10px; the hint ends there, after the label.
    await expect(Math.abs(duplicate.getBoundingClientRect().right - 10 - hint.getBoundingClientRect().right)).toBeLessThanOrEqual(1)
    await expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toHaveAttribute('aria-keyshortcuts', 'F2')
    const archive = within(menu).getByRole('menuitem', { name: 'Archive' })
    await expect(archive).not.toHaveAttribute('aria-keyshortcuts')
    await expect(archive.querySelector('.sl-menu-shortcut')).toBeNull()
  },
}

// A menu with a submenu, which nests another.
const withSub = ({ label, trigger, onSelect }: MenuProps) => <Menu label={label} trigger={trigger} onSelect={onSelect}>
  <Menu.Item id="rename">Rename</Menu.Item>
  <Menu.Sub label="Move to">
    <Menu.Item id="inbox">Inbox</Menu.Item>
    <Menu.Item id="archive">Archive</Menu.Item>
    <Menu.Sub label="Team">
      <Menu.Item id="design">Design</Menu.Item>
      <Menu.Item id="engineering">Engineering</Menu.Item>
    </Menu.Sub>
  </Menu.Sub>
  <Menu.Item id="delete" shortcut="⌘⌫" keyshortcuts="Meta+Backspace">Delete</Menu.Item>
</Menu>
const focused = (element: HTMLElement) => waitFor(() => expect(element).toHaveFocus())

// By keyboard: ArrowRight, Enter or Space opens the submenu beside its parent
// item, on its first item; ArrowLeft and Escape close only that submenu and
// return to the parent item. Choosing anywhere in the tree calls onSelect,
// closes it all and returns focus to the trigger.
export const SubmenuKeys: Story = {
  name: 'Submenu keys',
  render: withSub,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const trigger = within(canvasElement).getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    const root = body.getByRole('menu', { name: 'Task actions' })
    await focused(within(root).getByRole('menuitem', { name: 'Rename' }))
    await userEvent.keyboard('{ArrowDown}')
    const move = within(root).getByRole('menuitem', { name: 'Move to' })
    await focused(move)
    await expect(move).toHaveAttribute('aria-haspopup', 'menu')
    await expect(move).toHaveAttribute('aria-expanded', 'false')
    await expect(move).not.toHaveAttribute('aria-controls')

    await userEvent.keyboard('{ArrowRight}')
    const sub = body.getByRole('menu', { name: 'Move to' })
    await focused(within(sub).getByRole('menuitem', { name: 'Inbox' }))
    await expect(move).toHaveAttribute('aria-expanded', 'true')
    await expect(move).toHaveAttribute('aria-controls', sub.id)
    await expect(sub).toHaveAttribute('aria-labelledby', move.id)
    await expect(sub).toHaveAttribute('data-side', 'right')
    await expect(sub.getBoundingClientRect().left).toBeGreaterThanOrEqual(move.getBoundingClientRect().right)
    await expect(canvasElement).not.toContainElement(sub)

    await userEvent.keyboard('{ArrowLeft}')
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()
    await expect(root).toBeInTheDocument()
    await focused(move)
    await userEvent.keyboard('{Enter}')
    await focused(body.getByRole('menuitem', { name: 'Inbox' }))
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()
    await expect(root).toBeInTheDocument()
    await focused(move)

    await userEvent.keyboard(' ')
    await focused(body.getByRole('menuitem', { name: 'Inbox' }))
    await userEvent.keyboard('{ArrowUp}')
    const team = body.getByRole('menuitem', { name: 'Team' })
    await focused(team)
    await userEvent.keyboard('{ArrowRight}')
    await focused(body.getByRole('menuitem', { name: 'Design' }))
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('menu', { name: 'Team' })).toBeNull()
    await expect(body.getByRole('menu', { name: 'Move to' })).toBeInTheDocument()
    await focused(team)

    await userEvent.keyboard('{ArrowRight}')
    await focused(body.getByRole('menuitem', { name: 'Design' }))
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onSelect).toHaveBeenLastCalledWith('engineering')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveFocus()
  },
}

// Tab inside a submenu closes the whole tree and moves on from the trigger,
// as it does from the top list.
export const SubmenuTab: Story = {
  name: 'Submenu Tab',
  render: args => <Row><Button>Before</Button>{withSub(args)}<Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Actions' }))
    await focused(body.getByRole('menuitem', { name: 'Rename' }))
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    await focused(body.getByRole('menuitem', { name: 'Inbox' }))
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// By pointer: resting on the parent item opens the submenu after a short
// delay with focus left on the item; a quick pass opens nothing. Moving into
// the submenu focuses its items, a press inside any list keeps the tree, and
// moving to another item of the parent list closes the submenu. A press
// outside every list closes the whole tree; a click in the submenu chooses.
export const SubmenuHover: Story = {
  name: 'Submenu hover',
  render: withSub,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const trigger = within(canvasElement).getByRole('button', { name: 'Actions' })
    await userEvent.click(trigger)
    const move = body.getByRole('menuitem', { name: 'Move to' })
    await userEvent.hover(move)
    await expect(move).toHaveFocus()
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()
    const sub = await body.findByRole('menu', { name: 'Move to' })
    await expect(move).toHaveFocus()

    const inbox = within(sub).getByRole('menuitem', { name: 'Inbox' })
    await userEvent.hover(inbox)
    await expect(inbox).toHaveFocus()
    await userEvent.pointer({ keys: '[MouseLeft]', target: sub })
    await expect(sub).toBeInTheDocument()
    await expect(body.getByRole('menu', { name: 'Task actions' })).toBeInTheDocument()

    await userEvent.hover(body.getByRole('menuitem', { name: 'Rename' }))
    await waitFor(() => expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull())
    await userEvent.hover(move)
    await userEvent.hover(body.getByRole('menuitem', { name: 'Delete' }))
    await pause(250)
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()

    await userEvent.hover(move)
    await body.findByRole('menu', { name: 'Move to' })
    await userEvent.pointer({ keys: '[MouseLeft]', target: canvasElement.ownerDocument.body })
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(args.onSelect).not.toHaveBeenCalled()

    await userEvent.click(trigger)
    await userEvent.hover(body.getByRole('menuitem', { name: 'Move to' }))
    await userEvent.click(await body.findByRole('menuitem', { name: 'Archive' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('archive')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(trigger).toHaveFocus()
  },
}

// Right to left, the inline end is the left: ArrowLeft opens the submenu on
// that side, ArrowRight is the way back, and the chevron points left.
export const SubmenuRightToLeft: Story = {
  name: 'Submenu right to left',
  render: args => <Slant dir="rtl">{withSub(args)}</Slant>,
  play: async ({ canvasElement }) => {
    const body = page(canvasElement)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }))
    await focused(body.getByRole('menuitem', { name: 'Rename' }))
    await userEvent.keyboard('{ArrowDown}')
    const move = body.getByRole('menuitem', { name: 'Move to' })
    await focused(move)
    await expect(getComputedStyle(move.querySelector('.sl-menu-chevron') as Element).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    await userEvent.keyboard('{ArrowRight}')
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()
    await userEvent.keyboard('{ArrowLeft}')
    const sub = body.getByRole('menu', { name: 'Move to' })
    await focused(within(sub).getByRole('menuitem', { name: 'Inbox' }))
    await expect(sub).toHaveAttribute('data-side', 'left')
    await expect(sub.getBoundingClientRect().right).toBeLessThanOrEqual(move.getBoundingClientRect().left)
    await userEvent.keyboard('{ArrowLeft}')
    await expect(sub).toBeInTheDocument()
    await userEvent.keyboard('{ArrowRight}')
    await expect(body.queryByRole('menu', { name: 'Move to' })).toBeNull()
    await focused(move)
  },
}

// Near the viewport's inline end there is no room beside the parent item, so
// the submenu flips to the other side. Fixed to that edge, so it stays off
// the docs page.
export const SubmenuFlips: Story = {
  name: 'Submenu flips',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockStart: 12, insetInlineEnd: 12 }}>{withSub(args)}</div>,
  play: async ({ canvasElement }) => {
    const body = page(canvasElement)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }))
    await focused(body.getByRole('menuitem', { name: 'Rename' }))
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    const sub = body.getByRole('menu', { name: 'Move to' })
    await focused(within(sub).getByRole('menuitem', { name: 'Inbox' }))
    const move = body.getByRole('menuitem', { name: 'Move to' })
    await expect(sub).toHaveAttribute('data-side', 'left')
    await expect(sub.getBoundingClientRect().right).toBeLessThanOrEqual(move.getBoundingClientRect().left)
    await expect(sub.getBoundingClientRect().left).toBeGreaterThanOrEqual(0)
  },
}

const recent = ['main.tsx', 'App.tsx', 'theme.ts', 'README.md']
const allFiles = ['api.ts', 'Button.tsx', 'cx.ts', 'Dialog.tsx', 'icons.tsx', 'index.ts', 'Menu.tsx', 'Popover.tsx', 'Tabs.tsx', 'utils.ts']
const rect = (element: Element) => element.getBoundingClientRect()
const scrolled = (menu: HTMLElement) => new Promise(resolve => menu.addEventListener('scroll', resolve, { once: true }))

// A long menu capped at 200px, with two sticky groups. Each group shows its
// label as a heading (hidden from assistive technology: the group keeps its
// name) that stays at the top of the list while the group's items scroll
// under it, until the next group's heading takes its place. The arrows skip
// the headings, and an item they reach scrolls clear of the heading above it.
export const StickyGroups: Story = {
  name: 'Sticky group headings',
  render: ({ trigger, onSelect }) => <Menu label="Open file" trigger={trigger} onSelect={onSelect} maxHeight={200}>
    <Menu.Group label="Recent" sticky>
      {recent.map(name => <Menu.Item key={name} id={`recent:${name}`}>{name}</Menu.Item>)}
    </Menu.Group>
    <Menu.Group label="All files" sticky>
      {allFiles.map(name => <Menu.Item key={name} id={name}>{name}</Menu.Item>)}
    </Menu.Group>
  </Menu>,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }))
    const menu = body.getByRole('menu', { name: 'Open file' })
    const first = within(menu).getByRole('menuitem', { name: 'main.tsx' })
    await focused(first)
    await expect(menu).toHaveAttribute('data-scroll')
    await expect(getComputedStyle(menu).overflowY).toBe('auto')
    await expect(rect(menu).height).toBeLessThanOrEqual(200)
    await expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight)

    const recentGroup = within(menu).getByRole('group', { name: 'Recent' })
    const allGroup = within(menu).getByRole('group', { name: 'All files' })
    const recentLabel = recentGroup.querySelector('.sl-menu-group-label') as HTMLElement
    const allLabel = allGroup.querySelector('.sl-menu-group-label') as HTMLElement
    await expect(recentGroup).toHaveAttribute('data-sticky')
    await expect(recentLabel).toHaveTextContent('Recent')
    await expect(recentLabel).toHaveAttribute('aria-hidden', 'true')
    await expect(allLabel).toHaveTextContent('All files')
    await expect(getComputedStyle(recentLabel).position).toBe('sticky')
    // The heading paints the surface's background, so items pass under it unseen.
    await expect(getComputedStyle(recentLabel).backgroundColor).toBe(getComputedStyle(menu).backgroundColor)
    // The headings are not items: the item names stay as they were.
    await expect(within(menu).getAllByRole('menuitem')).toHaveLength(recent.length + allFiles.length)
    // The heading is at the top of the open list, above the first item.
    const top = () => rect(menu).top + menu.clientTop
    await expect(rect(recentLabel).top).toBeGreaterThanOrEqual(top() - 0.5)
    await expect(rect(first).top).toBeGreaterThanOrEqual(rect(recentLabel).bottom - 0.5)

    // Scrolled partway into the first group: its heading stays pinned at the
    // list's top edge, over the items that have gone under it.
    let moved = scrolled(menu)
    menu.scrollTop = 40
    await moved
    await waitFor(() => expect(Math.abs(rect(recentLabel).top - top())).toBeLessThanOrEqual(1))
    await expect(rect(first).top).toBeLessThan(rect(recentLabel).bottom)
    await expect(rect(recentLabel).bottom).toBeLessThanOrEqual(rect(menu).bottom)

    // Scrolled into the second group: its heading has taken the top, and the
    // first group's has gone up with its group.
    moved = scrolled(menu)
    menu.scrollTop = allGroup.offsetTop + 80
    await moved
    await waitFor(() => expect(Math.abs(rect(allLabel).top - top())).toBeLessThanOrEqual(1))
    await expect(rect(recentLabel).bottom).toBeLessThanOrEqual(top() + 0.5)
    await expect(rect(allLabel).bottom).toBeLessThanOrEqual(rect(menu).bottom)

    // End goes to the last item, scrolled to the bottom, the heading still pinned.
    await userEvent.keyboard('{End}')
    await focused(within(menu).getByRole('menuitem', { name: 'utils.ts' }))
    await waitFor(() => expect(Math.abs(rect(allLabel).top - top())).toBeLessThanOrEqual(1))
    // Up the list, every item the arrows reach shows whole below the pinned heading.
    for (const name of [...allFiles].reverse().slice(1)) {
      await userEvent.keyboard('{ArrowUp}')
      const item = within(menu).getByRole('menuitem', { name })
      await focused(item)
      await waitFor(() => expect(rect(item).top).toBeGreaterThanOrEqual(rect(allLabel).bottom - 0.5))
    }
    // On into the first group, whose heading comes back to the top.
    await userEvent.keyboard('{ArrowUp}')
    const last = within(menu).getByRole('menuitem', { name: 'README.md' })
    await focused(last)
    await waitFor(() => expect(rect(last).top).toBeGreaterThanOrEqual(rect(recentLabel).bottom - 0.5))
    await expect(rect(recentLabel).top).toBeGreaterThanOrEqual(top() - 1)
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenLastCalledWith('recent:README.md')
  },
}

// The shorthand: `stickyGroup` on any entry of a run makes its group sticky.
// A menu with a sticky group scrolls even without maxHeight, capped at the
// viewport's height; a menu without one, and a group without the flag, stay
// as they were: no heading, no scrolling.
export const StickyGroupsFromItems: Story = {
  name: 'Sticky groups from items',
  render: ({ onSelect }) => <Row>
    <Menu label="Branches" trigger="Branch" onSelect={onSelect} items={[
      { id: 'main', label: 'main', group: 'Pinned' },
      { id: 'next', label: 'next', group: 'Pinned', stickyGroup: true },
      ...allFiles.map(name => ({ id: `b:${name}`, label: name, group: 'Recent' })),
    ]} />
    <Menu label="Plain" trigger="Plain" onSelect={onSelect} items={[{ id: 'a', label: 'A', group: 'Letters' }, { id: 'b', label: 'B', group: 'Letters' }]} />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Branch' }))
    const menu = body.getByRole('menu', { name: 'Branches' })
    const pinned = within(menu).getByRole('group', { name: 'Pinned' })
    await expect(pinned).toHaveAttribute('data-sticky')
    await expect(pinned.querySelector('.sl-menu-group-label')).toHaveTextContent('Pinned')
    const other = within(menu).getByRole('group', { name: 'Recent' })
    await expect(other).not.toHaveAttribute('data-sticky')
    await expect(other.querySelector('.sl-menu-group-label')).toBeNull()
    await expect(menu).not.toHaveAttribute('data-scroll')
    await expect(getComputedStyle(menu).overflowY).toBe('auto')
    await expect(parseFloat(getComputedStyle(menu).maxBlockSize)).toBe(window.innerHeight - 16)
    await userEvent.keyboard('{Escape}')

    await userEvent.click(canvas.getByRole('button', { name: 'Plain' }))
    const plain = body.getByRole('menu', { name: 'Plain' })
    await expect(within(plain).getByRole('group', { name: 'Letters' })).not.toHaveAttribute('data-sticky')
    await expect(plain.querySelector('.sl-menu-group-label')).toBeNull()
    await expect(getComputedStyle(plain).overflowY).toBe('visible')
    await expect(getComputedStyle(plain).maxBlockSize).toBe('none')
  },
}

export const DocsDemo = docsDemo('menu')
