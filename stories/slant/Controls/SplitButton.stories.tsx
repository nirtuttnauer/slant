import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ButtonGroup, Row, Slant, SplitButton, Text, type SplitButtonItem } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const targets: SplitButtonItem[] = [
  { id: 'finder', label: 'Reveal in Finder' },
  { id: 'terminal', label: 'Open in Terminal' },
  { separator: true },
  { id: 'copy', label: 'Copy path' },
  { id: 'archive', label: 'Archive', disabled: true },
]

const meta = {
  title: 'Slant/Controls/SplitButton',
  component: SplitButton,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Open in Editor', items: targets, onClick: fn(), onSelect: fn() },
} satisfies Meta<typeof SplitButton>
export default meta
type Story = StoryObj<typeof meta>

// The list is portaled to the end of the body, so its roles are found on the
// whole page; the buttons stay in the story's canvas.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const action = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: 'Open in Editor' })
const menuButton = (canvasElement: HTMLElement, name = 'More actions') => within(canvasElement).getByRole('button', { name })
const focused = (element: HTMLElement) => waitFor(() => expect(element).toHaveFocus())

export const Playground: Story = {}

// One attached group of two buttons: the action, named by its text, and the
// menu button, named "More actions", announcing a closed menu.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group')
    await expect(group).toHaveClass('sl-split-button', 'sl-btn-group')
    await expect(group).toHaveAttribute('data-attached')
    const [main, more] = within(group).getAllByRole('button')
    await expect(main).toBe(action(canvasElement))
    await expect(main).toHaveClass('sl-split-button-action')
    await expect(more).toBe(menuButton(canvasElement))
    await expect(more).toHaveClass('sl-split-button-menu')
    await expect(more).toHaveAttribute('aria-haspopup', 'menu')
    await expect(more).toHaveAttribute('aria-expanded', 'false')
    await expect(more).not.toHaveAttribute('aria-controls')
    for (const button of [main, more]) await expect(button).toHaveAttribute('data-attached', 'horizontal')
    await expect(getComputedStyle(main).borderStartEndRadius).toBe('0px')
    await expect(getComputedStyle(more).marginInlineStart).toBe('-1px')
    // The menu half is narrower than it is tall.
    await expect(more.getBoundingClientRect().width).toBeLessThan(more.getBoundingClientRect().height)
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
  },
}

// A click on the action runs it and opens nothing; Enter and Space run it too.
export const ActionRuns: Story = {
  name: 'Action runs',
  play: async ({ canvasElement, args }) => {
    const main = action(canvasElement)
    await realClick(main)
    await waitFor(() => expect(args.onClick).toHaveBeenCalledTimes(1))
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await focused(main)
    await press('{Enter}')
    await waitFor(() => expect(args.onClick).toHaveBeenCalledTimes(2))
    await press(' ')
    await waitFor(() => expect(args.onClick).toHaveBeenCalledTimes(3))
    // ArrowDown alone stays with the browser: no menu.
    await press('{ArrowDown}')
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// By pointer: the menu button opens the menu, named by the button, on its
// first item; a click on an item chooses it, closes the menu and puts focus
// back on the menu button. A second press on the button closes it.
export const MenuByPointer: Story = {
  name: 'Menu by pointer',
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement), more = menuButton(canvasElement)
    await realClick(more)
    const menu = await body.findByRole('menu', { name: 'More actions' })
    await expect(canvasElement).not.toContainElement(menu)
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    await expect(more).toHaveAttribute('aria-controls', menu.id)
    await expect(menu).toHaveAttribute('aria-labelledby', more.id)
    await focused(within(menu).getByRole('menuitem', { name: 'Reveal in Finder' }))
    await expect(within(menu).getAllByRole('separator')).toHaveLength(1)
    await expect(within(menu).getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('aria-disabled', 'true')
    await realClick(more)
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(more).toHaveAttribute('aria-expanded', 'false')

    await realClick(more)
    await realClick(await body.findByRole('menuitem', { name: 'Open in Terminal' }))
    await waitFor(() => expect(args.onSelect).toHaveBeenLastCalledWith('terminal'))
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onClick).not.toHaveBeenCalled()
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(more)
  },
}

// A press outside closes the menu; a press on the action closes it and runs the action.
export const OutsideCloses: Story = {
  name: 'Outside closes',
  render: args => <Row><SplitButton {...args} /><Text>Outside</Text></Row>,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await realClick(menuButton(canvasElement))
    await body.findByRole('menu')
    await realClick(within(canvasElement).getByText('Outside'))
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await realClick(menuButton(canvasElement))
    await body.findByRole('menu')
    await realClick(action(canvasElement))
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await waitFor(() => expect(args.onClick).toHaveBeenCalledTimes(1))
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// The menu button's keys are Menu's trigger's: ArrowDown opens on the first
// item (or the checked radio), ArrowUp on the last, Enter and Space open it.
// Inside, Menu's keys move and choose; Escape returns to the menu button.
export const MenuKeys: Story = {
  name: 'Menu keys',
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement), more = menuButton(canvasElement)
    const item = (name: string) => body.getByRole('menuitem', { name })
    more.focus()
    await press('{ArrowDown}')
    await focused(item('Reveal in Finder'))
    await press('{ArrowDown}')
    await focused(item('Open in Terminal'))
    await press('{End}')
    await focused(item('Copy path'))
    await press('{ArrowDown}')
    await focused(item('Reveal in Finder'))
    await press('{Home}')
    await press('o')
    await focused(item('Open in Terminal'))
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(more)
    await press('{ArrowUp}')
    await focused(item('Copy path'))
    await press('{Escape}')
    await focused(more)
    await press('{Enter}')
    await focused(item('Reveal in Finder'))
    await press('{Escape}')
    await focused(more)
    await press(' ')
    await focused(item('Reveal in Finder'))
    await press('{ArrowUp}')
    await focused(item('Copy path'))
    await press('{Enter}')
    await waitFor(() => expect(args.onSelect).toHaveBeenLastCalledWith('copy'))
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(more)
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Alt+ArrowDown on the action opens the menu on its first item; Escape then
// puts focus on the menu button, as Menu returns it to its trigger.
export const AltArrowDown: Story = {
  name: 'Alt+ArrowDown on the action',
  args: { items: [{ id: 'list', label: 'List', kind: 'radio', group: 'View' }, { id: 'board', label: 'Board', kind: 'radio', checked: true, group: 'View' }] },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    action(canvasElement).focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    const menu = await body.findByRole('menu', { name: 'More actions' })
    // The first item, not the checked one.
    await focused(within(menu).getByRole('menuitemradio', { name: 'List' }))
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(menuButton(canvasElement))
    await expect(args.onClick).not.toHaveBeenCalled()
    // From the menu button, ArrowDown lands on the checked radio.
    await press('{ArrowDown}')
    await focused(body.getByRole('menuitemradio', { name: 'Board' }))
  },
}

// Two tab stops, the action and then the menu button. Tab in the open menu
// closes it and moves on from the menu button; Shift+Tab lands on the action.
export const TabStops: Story = {
  name: 'Tab stops',
  render: args => <Row><Button>Before</Button><SplitButton {...args} /><Button>After</Button></Row>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await focused(action(canvasElement))
    await press('{Tab}')
    await focused(menuButton(canvasElement))
    await press('{Tab}')
    await focused(canvas.getByRole('button', { name: 'After' }))

    await realClick(menuButton(canvasElement))
    await focused(await body.findByRole('menuitem', { name: 'Reveal in Finder' }))
    await press('{Tab}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(canvas.getByRole('button', { name: 'After' }))
    await realClick(menuButton(canvasElement))
    await focused(await body.findByRole('menuitem', { name: 'Reveal in Finder' }))
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(action(canvasElement))
    await expect(args.onSelect).not.toHaveBeenCalled()
  },
}

// actionDisabled holds back only the action: aria-disabled, so it keeps its
// tab stop, and a click or Enter runs nothing; the menu still opens from it
// and from the menu button, and still chooses.
export const ActionDisabled: Story = {
  name: 'Action disabled',
  args: { actionDisabled: true },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement), main = action(canvasElement), more = menuButton(canvasElement)
    await expect(main).toHaveAttribute('aria-disabled', 'true')
    await expect(main).not.toBeDisabled()
    await expect(more).not.toHaveAttribute('aria-disabled')
    // Playwright won't click an aria-disabled element (it waits for it to be
    // enabled), so this one click is storybook/test's.
    await userEvent.click(main)
    await focused(main)
    await press('{Enter}')
    await expect(args.onClick).not.toHaveBeenCalled()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await focused(await body.findByRole('menuitem', { name: 'Reveal in Finder' }))
    await press('{Escape}')
    await focused(more)
    await realClick(more)
    await realClick(await body.findByRole('menuitem', { name: 'Reveal in Finder' }))
    await waitFor(() => expect(args.onSelect).toHaveBeenLastCalledWith('finder'))
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// disabled disables both halves natively: no tab stops, no menu.
export const Disabled: Story = {
  render: args => <Row><Button>Before</Button><SplitButton {...args} /><Button>After</Button></Row>,
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(action(canvasElement)).toBeDisabled()
    await expect(menuButton(canvasElement)).toBeDisabled()
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await focused(canvas.getByRole('button', { name: 'After' }))
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Controlled: the menu stays as `open` says, and Escape and choosing report
// through onOpenChange. Rendered open, focus is on the first item.
export const Controlled: Story = {
  args: { open: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await focused(body.getByRole('menuitem', { name: 'Reveal in Finder' }))
    await press('{Escape}')
    await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false))
    await expect(body.getByRole('menu', { name: 'More actions' })).toBeInTheDocument()
  },
}

// A parent that owns the state: the menu opens and closes through it.
function Owned(args: Story['args']) {
  const [open, setOpen] = useState(false)
  return <Row>
    <SplitButton {...args} open={open} onOpenChange={setOpen}>Open in Editor</SplitButton>
    <Text>{open ? 'Menu open' : 'Menu closed'}</Text>
  </Row>
}
export const ControlledByParent: Story = {
  name: 'Controlled by a parent',
  render: args => <Owned {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    await realClick(menuButton(canvasElement))
    await canvas.findByText('Menu open')
    await realClick(await body.findByRole('menuitem', { name: 'Copy path' }))
    await canvas.findByText('Menu closed')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(args.onSelect).toHaveBeenLastCalledWith('copy')
  },
}

// Uncontrolled from defaultOpen: it starts open, and Escape closes it, reports
// it, and puts focus on the menu button.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true, onOpenChange: fn() },
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await focused(body.getByRole('menuitem', { name: 'Reveal in Finder' }))
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await focused(menuButton(canvasElement))
  },
}

// The parts form: Menu's parts under SplitButton's name, in `menu`, after any
// items, with a checkbox item that leaves the menu open and a submenu.
export const Parts: Story = {
  name: 'Compound parts',
  args: {
    items: [{ id: 'preview', label: 'Deploy a preview' }],
    menu: <>
      <SplitButton.CheckboxItem id="notify" checked>Notify the team</SplitButton.CheckboxItem>
      <SplitButton.Separator />
      <SplitButton.Sub label="Roll back to">
        <SplitButton.Item id="v41">v41</SplitButton.Item>
        <SplitButton.Item id="v40">v40</SplitButton.Item>
      </SplitButton.Sub>
    </>,
  },
  render: args => <SplitButton {...args}>Deploy</SplitButton>,
  play: async ({ canvasElement, args }) => {
    const body = page(canvasElement)
    await realClick(menuButton(canvasElement))
    const menu = await body.findByRole('menu', { name: 'More actions' })
    await expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Deploy a preview', 'Roll back to'])
    await focused(within(menu).getByRole('menuitem', { name: 'Deploy a preview' }))
    await press('{ArrowDown}')
    await focused(within(menu).getByRole('menuitemcheckbox', { name: 'Notify the team' }))
    await press('{Enter}')
    await waitFor(() => expect(args.onSelect).toHaveBeenLastCalledWith('notify'))
    await expect(menu).toBeInTheDocument()
    await press('{ArrowDown}{ArrowRight}')
    const sub = await body.findByRole('menu', { name: 'Roll back to' })
    await focused(within(sub).getByRole('menuitem', { name: 'v41' }))
    await press('{ArrowDown}{Enter}')
    await waitFor(() => expect(args.onSelect).toHaveBeenLastCalledWith('v40'))
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await focused(menuButton(canvasElement))
  },
}

// The menu hangs from the whole control: below it, its end edge on the menu
// button's by default, its start edge on the action's with bottom-start. The
// default sits at a row's end, so it has room to hang back from it.
export const Placement: Story = {
  render: args => <>
    <Row justify="end"><SplitButton {...args} menuLabel="End" /></Row>
    <Row><SplitButton {...args} menuLabel="Start" placement="bottom-start" /></Row>
  </>,
  play: async ({ canvasElement }) => {
    const body = page(canvasElement)
    const [end, start] = within(canvasElement).getAllByRole('group')
    await realClick(menuButton(canvasElement, 'End'))
    const menu = await body.findByRole('menu', { name: 'End' })
    await expect(menu).toHaveAttribute('data-side', 'bottom')
    await waitFor(() => expect(Math.round(menu.getBoundingClientRect().right)).toBe(Math.round(end.getBoundingClientRect().right)))
    await expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(end.getBoundingClientRect().bottom)
    await press('{Escape}')
    await realClick(menuButton(canvasElement, 'Start'))
    const other = await body.findByRole('menu', { name: 'Start' })
    await waitFor(() => expect(Math.round(other.getBoundingClientRect().left)).toBe(Math.round(start.getBoundingClientRect().left)))
  },
}

// Right to left, the end is the left: the menu's left edge lines up with the
// control's, and the menu half sits at the control's left. Set at the row's
// end (its left), so the menu has room to hang to the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Row justify="end"><SplitButton {...args} /></Row></Slant>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group')
    const more = menuButton(canvasElement)
    await expect(more.getBoundingClientRect().right).toBeLessThanOrEqual(action(canvasElement).getBoundingClientRect().left + 1)
    await realClick(more)
    const menu = await page(canvasElement).findByRole('menu', { name: 'More actions' })
    await waitFor(() => expect(Math.round(menu.getBoundingClientRect().left)).toBe(Math.round(group.getBoundingClientRect().left)))
  },
}

// The halves share variant, tone and size. Secondary halves share a border;
// ghost and primary ones get a seam on the menu half. In a ButtonGroup, a
// split button takes the group's size and variant.
export const Variants: Story = {
  render: args => <Row>
    <SplitButton {...args} menuLabel="Secondary options">Secondary</SplitButton>
    <SplitButton {...args} menuLabel="Ghost options" variant="ghost" size="sm">Ghost</SplitButton>
    <SplitButton {...args} menuLabel="Primary options" variant="primary" tone="danger" size="lg">Primary</SplitButton>
    <ButtonGroup size="sm" variant="ghost" label="Toolbar"><SplitButton {...args} menuLabel="In a group options">In a group</SplitButton></ButtonGroup>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const seam = (element: HTMLElement) => getComputedStyle(element, '::before').content
    const halves = (name: string) => [canvas.getByRole('button', { name }), menuButton(canvasElement, `${name} options`)] as const
    for (const [name, variant, size, tone, seamed] of [
      ['Secondary', 'secondary', 'md', 'accent', false],
      ['Ghost', 'ghost', 'sm', 'accent', true],
      ['Primary', 'primary', 'lg', 'danger', true],
      ['In a group', 'ghost', 'sm', 'accent', true],
    ] as const) {
      for (const half of halves(name)) {
        await expect(half).toHaveAttribute('data-variant', variant)
        await expect(half).toHaveAttribute('data-size', size)
        await expect(half).toHaveAttribute('data-tone', tone)
      }
      const [main, more] = halves(name)
      await expect(Math.round(more.getBoundingClientRect().height)).toBe(Math.round(main.getBoundingClientRect().height))
      await expect(seam(more)).toBe(seamed ? '""' : 'none')
    }
  },
}

// The ref reaches the group; className, style and other attributes land on it.
const ref = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <SplitButton {...args} ref={ref} className="opener" style={{ marginInlineStart: 4 }} data-testid="opener" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group')
    await expect(ref.current).toBe(group)
    await expect(group).toHaveClass('sl-split-button', 'opener')
    await expect(group).toHaveAttribute('data-testid', 'opener')
    await expect(group.style.marginInlineStart).toBe('4px')
  },
}

// menuLabel names the menu button and, through it, the menu.
export const MenuLabel: Story = {
  name: 'Menu label',
  args: { menuLabel: 'More ways to open' },
  play: async ({ canvasElement }) => {
    const more = menuButton(canvasElement, 'More ways to open')
    await realClick(more)
    await expect(await page(canvasElement).findByRole('menu', { name: 'More ways to open' })).toBeInTheDocument()
  },
}

export const DocsDemo = docsDemo('split-button')
