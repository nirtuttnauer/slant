import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ContextMenu, Dialog, Row, Slant, Stack } from '@tutn/slant'
import { createRef, type CSSProperties } from 'react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const rowStyle: CSSProperties = {
  inlineSize: 240, paddingBlock: 'var(--sl-space-sm)', paddingInline: 'var(--sl-space-md)',
  border: '1px solid var(--sl-line-strong)', borderRadius: 'var(--sl-radius-small)', background: 'var(--sl-surface)',
}
// A focusable row, as in a file list: Shift+F10 and the menu key open the menu
// from the focused element, and focus returns to it.
// biome-ignore lint/a11y/noNoninteractiveTabindex: the focusable row is what the keyboard opening needs
const row = (name: string) => <div tabIndex={0} style={rowStyle}>{name}</div>

const meta = {
  title: 'Slant/Overlays/ContextMenu',
  component: ContextMenu,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'File actions',
    onSelect: fn(),
    items: [
      { id: 'open', label: 'Open' },
      { id: 'rename', label: 'Rename' },
      { separator: true },
      { id: 'delete', label: 'Delete' },
    ],
    children: row('report.pdf'),
  },
} satisfies Meta<typeof ContextMenu>
export default meta
type Story = StoryObj<typeof meta>

// The list is portaled to the end of the body, so it is found on the whole
// page; the region stays in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1)
// The list rises 3px into place as it opens; measure where it rests.
const settled = (element: HTMLElement) => Promise.all(element.getAnimations().map(animation => animation.finished))
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Right-clicks `target` the way a mouse does: the press focuses what it hits,
// then contextmenu fires at the point. `dx` and `dy` place the point inside it.
async function rightClick(target: HTMLElement, dx = 20, dy?: number) {
  const box = target.getBoundingClientRect()
  const x = Math.round(box.left + dx), y = Math.round(box.top + (dy ?? box.height / 2))
  await userEvent.pointer({ keys: '[MouseRight]', target, coords: { clientX: x, clientY: y } })
  return { x, y }
}

export const Playground: Story = {}

// A right-click opens the menu at the pointer: the list's top-left corner is
// on the point, focus is on the first item, and the region shows data-open.
// Escape closes it and returns focus to the row the press focused.
export const OpensAtPointer: Story = {
  name: 'Opens at the pointer',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const file = canvas.getByText('report.pdf')
    const region = file.parentElement as HTMLElement
    await expect(region).toHaveClass('sl-context-menu')
    await expect(body.queryByRole('menu')).toBeNull()
    const { x, y } = await rightClick(file)
    const menu = await body.findByRole('menu', { name: 'File actions' })
    await expect(canvasElement).not.toContainElement(menu)
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await settled(menu)
    near(menu.getBoundingClientRect().left, x)
    near(menu.getBoundingClientRect().top, y)
    await expect(menu).toHaveAttribute('data-side', 'bottom')
    await expect(region).toHaveAttribute('data-open')
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()
    await expect(region).not.toHaveAttribute('data-open')
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// Shift+F10 and the menu key open it from the focused row, hanging below the
// row from its start edge, on the first item; Escape returns focus to the row.
// A contextmenu event right after the key (some platforms send both) is
// cancelled and moves nothing.
export const KeyboardOpens: Story = {
  name: 'Keyboard opens',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const file = canvas.getByText('report.pdf')
    const below = async (menu: HTMLElement) => {
      await settled(menu)
      const list = menu.getBoundingClientRect(), box = file.getBoundingClientRect()
      near(list.left, box.left)
      await expect(list.top).toBeGreaterThanOrEqual(box.bottom)
      await expect(list.top - box.bottom).toBeLessThanOrEqual(8)
    }
    file.focus()
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    const menu = await body.findByRole('menu', { name: 'File actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await below(menu)
    await userEvent.keyboard('{Escape}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()

    await userEvent.keyboard('{ContextMenu}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await below(body.getByRole('menu'))
    await userEvent.keyboard('{Escape}')
    await expect(file).toHaveFocus()

    await expect(fireEvent.keyDown(file, { key: 'F10', shiftKey: true })).toBe(false)
    await expect(fireEvent.contextMenu(file, { clientX: 1, clientY: 1 })).toBe(false)
    const reopened = await body.findByRole('menu')
    await below(reopened)
    await userEvent.keyboard('{Escape}')
    await expect(file).toHaveFocus()
  },
}

// Choosing an item calls onSelect with its id, closes the menu and returns
// focus to the row; Enter on an item does the same.
export const Choosing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const file = canvas.getByText('report.pdf')
    await rightClick(file)
    await userEvent.click(await body.findByRole('menuitem', { name: 'Rename' }))
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onSelect).toHaveBeenLastCalledWith('rename')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()
    await rightClick(file)
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Delete' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenLastCalledWith('delete')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()
  },
}

// A press outside the list closes it, choosing nothing.
export const OutsideCloses: Story = {
  name: 'Outside closes',
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await rightClick(within(canvasElement).getByText('report.pdf'))
    await body.findByRole('menu')
    await userEvent.pointer({ keys: '[MouseLeft]', target: canvasElement.ownerDocument.body })
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// A second right-click elsewhere in the region closes the menu and opens it
// again at the new point: still one list, on its first item, and focus now
// returns to the second row.
export const SecondRightClick: Story = {
  name: 'Second right-click moves it',
  render: args => <ContextMenu {...args}><Stack gap={8}>{row('report.pdf')}{row('roadmap.key')}</Stack></ContextMenu>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const first = canvas.getByText('report.pdf'), second = canvas.getByText('roadmap.key')
    const a = await rightClick(first)
    const menu = await body.findByRole('menu')
    await settled(menu)
    near(menu.getBoundingClientRect().top, a.y)
    const b = await rightClick(second, 120)
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await expect(body.getAllByRole('menu')).toHaveLength(1)
    const moved = body.getByRole('menu')
    await settled(moved)
    near(moved.getBoundingClientRect().left, b.x)
    near(moved.getBoundingClientRect().top, b.y)
    await userEvent.keyboard('{Escape}')
    await expect(second).toHaveFocus()
  },
}

// Tab closes it and carries on from the row, as if the list were not there:
// to the next control, and with Shift to the one before.
export const TabMovesOn: Story = {
  name: 'Tab moves on',
  render: args => <Row><Button>Before</Button><ContextMenu {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const file = canvas.getByText('report.pdf')
    await rightClick(file)
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    file.focus()
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// Controlled open: opened without an event, it hangs below the region on its
// first item, and stays as `open` says while reporting Escape.
export const Controlled: Story = {
  args: { open: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const region = canvasElement.querySelector('.sl-context-menu') as HTMLElement
    const menu = body.getByRole('menu', { name: 'File actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await settled(menu)
    near(menu.getBoundingClientRect().left, region.getBoundingClientRect().left)
    await expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(region.getBoundingClientRect().bottom)
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(body.getByRole('menu', { name: 'File actions' })).toBeInTheDocument()
  },
}

// Uncontrolled from defaultOpen: it starts open on the first item, and Escape
// closes it and reports it.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(body.queryByRole('menu')).toBeNull()
  },
}

// The compound form through `menu`: Menu's own parts, with the same roles.
// A checkbox item reports its id and stays open; a radio closes it.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ label, onSelect, children }) => <ContextMenu label={label} onSelect={onSelect} menu={<>
    <ContextMenu.Item id="open">Open</ContextMenu.Item>
    <ContextMenu.CheckboxItem id="pin" checked>Pin</ContextMenu.CheckboxItem>
    <ContextMenu.Separator />
    <ContextMenu.Group label="Sort by">
      <ContextMenu.RadioItem id="name" checked>Name</ContextMenu.RadioItem>
      <ContextMenu.RadioItem id="date">Date</ContextMenu.RadioItem>
    </ContextMenu.Group>
  </>}>{children}</ContextMenu>,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const file = within(canvasElement).getByText('report.pdf')
    await rightClick(file)
    const menu = await body.findByRole('menu', { name: 'File actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await expect(within(menu).getByRole('menuitemcheckbox', { name: 'Pin' })).toHaveAttribute('aria-checked', 'true')
    await expect(within(menu).getByRole('separator')).toBeInTheDocument()
    await expect(within(within(menu).getByRole('group', { name: 'Sort by' })).getAllByRole('menuitemradio')).toHaveLength(2)
    await userEvent.click(within(menu).getByRole('menuitemcheckbox', { name: 'Pin' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('pin')
    await expect(menu).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('menuitemradio', { name: 'Date' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('date')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()
  },
}

// A submenu from the data form: ArrowRight opens it on its first item,
// choosing in it closes the whole menu and returns focus to the row.
export const Submenu: Story = {
  args: {
    items: [
      { id: 'open', label: 'Open' },
      { id: 'move', label: 'Move to', items: [{ id: 'inbox', label: 'Inbox' }, { id: 'archive', label: 'Archive' }] },
      { separator: true },
      { id: 'delete', label: 'Delete', shortcut: 'Del', keyshortcuts: 'Delete' },
    ],
  },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    const file = within(canvasElement).getByText('report.pdf')
    await rightClick(file)
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Open' })).toHaveFocus())
    await expect(body.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute('aria-keyshortcuts', 'Delete')
    await userEvent.keyboard('{ArrowDown}')
    const parent = body.getByRole('menuitem', { name: 'Move to' })
    await waitFor(() => expect(parent).toHaveFocus())
    await expect(parent).toHaveAttribute('aria-haspopup', 'menu')
    await expect(parent).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{ArrowRight}')
    const sub = await body.findByRole('menu', { name: 'Move to' })
    await expect(parent).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(within(sub).getByRole('menuitem', { name: 'Inbox' })).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onSelect).toHaveBeenLastCalledWith('archive')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(file).toHaveFocus()
  },
}

// A right-click in the bottom-end corner: no room below or after the point,
// so the list flips above it and slides back inside the viewport, whole.
// Fixed to that corner, so it stays off the docs page.
export const FlipsAtCorner: Story = {
  name: 'Flips at the corner',
  tags: ['!autodocs'],
  render: args => <div style={{ position: 'fixed', insetBlockEnd: 8, insetInlineEnd: 8 }}><ContextMenu {...args} /></div>,
  play: async ({ canvasElement }) => {
    const file = within(canvasElement).getByText('report.pdf')
    const box = file.getBoundingClientRect()
    const { y } = await rightClick(file, box.width - 4, box.height - 4)
    const menu = await page(canvasElement).findByRole('menu', { name: 'File actions' })
    await settled(menu)
    const list = menu.getBoundingClientRect(), view = canvasElement.ownerDocument.defaultView as Window
    await expect(menu).toHaveAttribute('data-side', 'top')
    near(list.bottom, y)
    await expect(list.top).toBeGreaterThanOrEqual(0)
    await expect(list.left).toBeGreaterThanOrEqual(0)
    await expect(list.right).toBeLessThanOrEqual(view.innerWidth - 8 + 1)
  },
}

// Inside a short scrolling box with a transform (which would capture a fixed
// element left in place): the list opens at the pointer anyway, shows whole
// past the box's edge, and moves with the row when the box scrolls.
export const InScrollingBox: Story = {
  name: 'Inside a scrolling box',
  render: args => <div data-testid="scroller" style={{ overflow: 'auto', transform: 'translateZ(0)', height: 64, padding: 8, border: '1px dashed var(--sl-line-strong)', borderRadius: 8 }}>
    <div style={{ height: 400 }}><ContextMenu {...args} /></div>
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const file = canvas.getByText('report.pdf'), scroller = canvas.getByTestId('scroller')
    const { x, y } = await rightClick(file)
    const menu = await page(canvasElement).findByRole('menu', { name: 'File actions' })
    await settled(menu)
    near(menu.getBoundingClientRect().left, x)
    near(menu.getBoundingClientRect().top, y)
    const last = within(menu).getByRole('menuitem', { name: 'Delete' })
    const rect = last.getBoundingClientRect()
    await expect(rect.top).toBeGreaterThan(scroller.getBoundingClientRect().bottom)
    const hit = canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    await expect(last.contains(hit)).toBe(true)
    scroller.scrollTop = 24
    await waitFor(() => near(menu.getBoundingClientRect().top, y - 24))
    near(menu.getBoundingClientRect().left, x)
    await expect(within(menu).getByRole('menuitem', { name: 'Open' })).toHaveFocus()
  },
}

// Right to left, the list hangs the other way from the point: its right
// edge, the inline start, is on the point.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><ContextMenu {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const file = within(canvasElement).getByText('report.pdf')
    const { x, y } = await rightClick(file, file.getBoundingClientRect().width - 20)
    const menu = await page(canvasElement).findByRole('menu', { name: 'File actions' })
    await settled(menu)
    const list = menu.getBoundingClientRect()
    near(list.right, x)
    near(list.top, y)
    await expect(list.left).toBeLessThan(x)
  },
}

// Disabled, right-clicks and the menu keys go to the browser: the events are
// not cancelled and nothing opens. An enabled region cancels the same event,
// which is what keeps the browser's own menu away.
export const Disabled: Story = {
  render: args => <Stack gap={8}>
    <ContextMenu {...args}>{row('report.pdf')}</ContextMenu>
    <ContextMenu {...args} disabled>{row('archive.zip')}</ContextMenu>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const on = canvas.getByText('report.pdf'), off = canvas.getByText('archive.zip')
    await expect(fireEvent.contextMenu(off, { clientX: 10, clientY: 10 })).toBe(true)
    off.focus()
    await expect(fireEvent.keyDown(off, { key: 'F10', shiftKey: true })).toBe(true)
    await expect(fireEvent.keyDown(off, { key: 'ContextMenu' })).toBe(true)
    await pause(50)
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(off).toHaveFocus()
    await expect(fireEvent.contextMenu(on, { clientX: 10, clientY: 10 })).toBe(false)
    await body.findByRole('menu', { name: 'File actions' })
  },
}

// asChild: the list item itself is the region, with no wrapper, so it stays
// a direct child of its list. It takes the handlers, the ref, className,
// other attributes and data-open.
const asChildRef = createRef<HTMLDivElement>()
export const AsChild: Story = {
  name: 'As child',
  render: args => <ul aria-label="Files" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
    <ContextMenu {...args} ref={asChildRef} asChild className="file-row" data-testid="row">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the focusable row is what the keyboard opening needs */}
      <li tabIndex={0} style={rowStyle}>report.pdf</li>
    </ContextMenu>
  </ul>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const item = canvas.getByText('report.pdf')
    await expect(item.tagName).toBe('LI')
    await expect(item.parentElement).toBe(canvas.getByRole('list', { name: 'Files' }))
    await expect(canvasElement.querySelector('.sl-context-menu')).toBeNull()
    await expect(item).toHaveClass('file-row')
    await expect(item).toHaveAttribute('data-testid', 'row')
    await expect(asChildRef.current).toBe(item)
    const { x, y } = await rightClick(item)
    const menu = await body.findByRole('menu', { name: 'File actions' })
    await settled(menu)
    near(menu.getBoundingClientRect().left, x)
    near(menu.getBoundingClientRect().top, y)
    await expect(item).toHaveAttribute('data-open')
    await userEvent.keyboard('{Escape}')
    await expect(item).toHaveFocus()
    await expect(item).not.toHaveAttribute('data-open')
  },
}

// Inside an open Dialog the list portals into the <dialog>, in the top layer:
// it opens at the pointer, a real click on an item reaches it though the page
// outside is inert, and Escape closes the menu before the dialog.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Files" defaultOpen>
    <Dialog.Body><ContextMenu {...args} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Files' }) as HTMLDialogElement
    const target = within(dialog).getByText('report.pdf')
    const point = await rightClick(target)
    const menu = page(canvasElement).getByRole('menu', { name: 'File actions' })
    await expect(dialog).toContainElement(menu)
    await settled(menu)
    near(menu.getBoundingClientRect().left, point.x)
    near(menu.getBoundingClientRect().top, point.y)
    await realClick(within(menu).getByRole('menuitem', { name: 'Rename' }))
    await expect(args.onSelect).toHaveBeenLastCalledWith('rename')
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await expect(dialog.open).toBe(true)
    await rightClick(target)
    // The real click left the browser's pointer over the list's old spot, and
    // the list reopens there, so hover may have moved focus past the first item.
    await waitFor(() => expect(page(canvasElement).getByRole('menu')).toContainElement(canvasElement.ownerDocument.activeElement as HTMLElement))
    await press('{Escape}')
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await expect(dialog.open).toBe(true)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
  },
}

export const DocsDemo = docsDemo('context-menu')
