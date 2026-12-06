import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Avatar, Button, CalendarIcon, FileIcon, HomeIcon, InboxIcon, SettingsIcon, Sidebar, Slant, Text, UsersIcon,
  type SidebarMode, type SidebarProps,
} from '@tutn/slant'
import { createRef, forwardRef, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Links in these stories stay on the page; the Sidebar still sees the click.
const stay = (event: MouseEvent) => event.preventDefault()
const openTeam = fn()

// A workspace's navigation in a frame beside its content: a header and a
// footer (written first, to show they're placed outside the nav anyway), two
// sections of links and buttons with counts, one current, two disabled.
function Workspace({ current = 'overview', ...props }: SidebarProps & { current?: string }) {
  const rail = (props.mode ?? props.defaultMode) === 'icons'
  return <div style={{ display: 'flex', height: 380, border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)', overflow: 'hidden' }}>
    <Sidebar {...props}>
      <Sidebar.Footer><Avatar name="Ada Lovelace" size={26} />{!rail && <Text as="span" style={{ marginInlineStart: 8 }}>Ada Lovelace</Text>}</Sidebar.Footer>
      <Sidebar.Header><Text as="span" variant="title">{rail ? 'M' : 'Moss'}</Text></Sidebar.Header>
      <Sidebar.Section label="Workspace">
        <Sidebar.Item href="#overview" icon={<HomeIcon />} current={current === 'overview'} onClick={stay}>Overview</Sidebar.Item>
        <Sidebar.Item href="#content" icon={<FileIcon />} count={128} current={current === 'content'} onClick={stay}>Content</Sidebar.Item>
        <Sidebar.Item href="#inbox" icon={<InboxIcon />} count={3} onClick={stay}>Inbox</Sidebar.Item>
      </Sidebar.Section>
      <Sidebar.Section label="Admin">
        <Sidebar.Item icon={<UsersIcon />} onClick={openTeam}>Team</Sidebar.Item>
        <Sidebar.Item icon={<SettingsIcon />} disabled>Settings</Sidebar.Item>
        <Sidebar.Item href="#billing" icon={<CalendarIcon />} disabled>Billing</Sidebar.Item>
      </Sidebar.Section>
    </Sidebar>
    <div style={{ flex: 1, padding: 16 }}><Text muted>The page</Text></div>
  </div>
}

const meta = {
  title: 'Slant/Navigation/Sidebar',
  component: Sidebar,
  subcomponents: { 'Sidebar.Section': Sidebar.Section, 'Sidebar.Item': Sidebar.Item, 'Sidebar.Header': Sidebar.Header, 'Sidebar.Footer': Sidebar.Footer },
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Workspace', onModeChange: fn(), onDrawerOpenChange: fn() },
  render: args => <Workspace {...args} />,
} satisfies Meta<typeof Sidebar>
export default meta
type Story = StoryObj<typeof meta>

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const one = <T extends Element = Element>(scope: ParentNode, selector: string) => {
  const found = scope.querySelector<T>(selector)
  if (!found) throw new Error(`Nothing matches ${selector}.`)
  return found
}
const rootOf = (canvasElement: HTMLElement) => one<HTMLDivElement>(canvasElement, '.sl-sidebar')
const columnOf = (canvasElement: HTMLElement) => one<HTMLDivElement>(canvasElement, '.sl-sidebar-column')
// Visually hidden: clipped to a pixel, still in the accessibility tree.
const clipped = (element: Element) => {
  const box = element.getBoundingClientRect()
  return box.width <= 1 && box.height <= 1
}
// What Tab can reach inside an element.
const stops = (scope: Element) => Array.from(scope.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
  .filter(element => element.checkVisibility())
const px = (element: Element, name: string) => Number.parseFloat(getComputedStyle(element).getPropertyValue(name))
const before = (element: Element) => getComputedStyle(element, '::before')
const wide = (width: number) => matchMedia(`(min-width: ${width + 1}px)`).matches
// The element the trigger's aria-describedby ends with: its tooltip.
function tooltipOf(trigger: HTMLElement) {
  const ids = trigger.getAttribute('aria-describedby')?.split(' ') ?? []
  const tooltip = trigger.ownerDocument.getElementById(ids[ids.length - 1] ?? '')
  if (!tooltip) throw new Error('The item has no tooltip.')
  return tooltip
}
// Past the window in which a tooltip that just hid lets the next skip its delay.
const cool = () => pause(350)

// Open: the header, the nav and the footer in that order whatever the JSX
// order; each section a list named by its label; the current link marked by
// aria-current and the slanted pixel; counts read in the name; icons hidden.
// Items are ordinary tab stops in order, the disabled ones skipped; a button
// item runs its onClick. Above the breakpoint the trigger stays hidden.
export const Open: Story = {
  play: async ({ canvasElement }) => {
    openTeam.mockClear()
    const canvas = within(canvasElement), root = rootOf(canvasElement), column = columnOf(canvasElement)
    await expect(root).toHaveAttribute('data-mode', 'open')
    await expect(root).toHaveAttribute('data-collapse', 'md')
    const nav = canvas.getByRole('navigation', { name: 'Workspace' })
    await expect(nav).toHaveClass('sl-sidebar-nav')
    await expect(Array.from(column.children).map(child => child.className)).toEqual(['sl-sidebar-header', 'sl-sidebar-nav', 'sl-sidebar-footer'])
    await expect(nav).not.toContainElement(one<HTMLElement>(column, '.sl-sidebar-header'))
    await expect(root.closest('aside')).toBeNull()
    await expect(canvasElement.querySelector('aside')).toBeNull()

    const workspace = canvas.getByRole('list', { name: 'Workspace' })
    await expect(within(workspace).getAllByRole('listitem')).toHaveLength(3)
    await expect(canvas.getByRole('list', { name: 'Admin' })).toBeInTheDocument()
    const overview = canvas.getByRole('link', { name: 'Overview' })
    const content = canvas.getByRole('link', { name: 'Content 128' })
    await expect(overview).toHaveAttribute('aria-current', 'page')
    await expect(overview).toHaveAttribute('href', '#overview')
    await expect(content).not.toHaveAttribute('aria-current')
    await expect(one(content, '.sl-sidebar-count')).toHaveTextContent('128')
    await expect(getComputedStyle(one(content, '.sl-sidebar-count')).fontFamily).toMatch(/mono/i)
    await expect(one(content, '.sl-sidebar-icon')).toHaveAttribute('aria-hidden', 'true')
    await expect(before(overview).opacity).toBe('1')
    await expect(before(content).opacity).toBe('0')
    // The marker sits at the inline start, inside the item's padding.
    await expect(Number.parseFloat(before(overview).left)).toBeLessThan(px(overview, 'padding-left'))

    // Buttons and disabled items.
    const team = canvas.getByRole('button', { name: 'Team' })
    await expect(team).toHaveAttribute('type', 'button')
    await expect(canvas.getByRole('button', { name: 'Settings' })).toBeDisabled()
    const billing = canvas.getByRole('link', { name: 'Billing' })
    await expect(billing).toHaveAttribute('aria-disabled', 'true')
    await expect(billing).not.toHaveAttribute('href')

    // Tab walks the items in order and skips the disabled ones.
    overview.focus()
    await press('{Tab}')
    await expect(content).toHaveFocus()
    await press('{Tab}')
    await expect(canvas.getByRole('link', { name: 'Inbox 3' })).toHaveFocus()
    await press('{Tab}')
    await expect(team).toHaveFocus()
    await expect(stops(root)).toHaveLength(4)
    await realClick(team)
    await waitFor(() => expect(openTeam).toHaveBeenCalledTimes(1))

    // Above the breakpoint: the column, and no trigger.
    const trigger = one<HTMLElement>(root, '.sl-sidebar-trigger')
    if (wide(900)) {
      await expect(root).not.toHaveAttribute('data-collapsed')
      await expect(column.checkVisibility()).toBe(true)
      await expect(trigger.checkVisibility()).toBe(false)
    } else {
      await expect(column.checkVisibility()).toBe(false)
      await expect(trigger.checkVisibility()).toBe(true)
    }
  },
}

// A router's Link: an anchor that navigates on its own, preventing the browser's.
const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; onNavigate: (to: string) => void }>(
  function RouterLink({ to, onNavigate, onClick, ...rest }, ref) {
    return <a ref={ref} href={to} {...rest} onClick={event => {
      onClick?.(event)
      if (event.defaultPrevented) return
      event.preventDefault()
      onNavigate(to)
    }} />
  })
const linkRef = createRef<HTMLElement>()
function Routed(props: SidebarProps) {
  const [route, setRoute] = useState('/overview')
  return <Sidebar {...props}>
    <Sidebar.Section label="Workspace">
      <Sidebar.Item asChild icon={<HomeIcon />} current={route === '/overview'}><RouterLink to="/overview" onNavigate={setRoute}>Overview</RouterLink></Sidebar.Item>
      <Sidebar.Item asChild ref={linkRef} icon={<FileIcon />} count={12} current={route === '/content'} className="routed">
        <RouterLink to="/content" onNavigate={setRoute} data-route="content">Content</RouterLink>
      </Sidebar.Item>
      <Sidebar.Item asChild icon={<InboxIcon />} disabled><RouterLink to="/inbox" onNavigate={setRoute}>Inbox</RouterLink></Sidebar.Item>
    </Sidebar.Section>
  </Sidebar>
}

// asChild: the router's Link is the item, with the item's class, icon, label
// and count inside, and the ref and attributes on it. Its click navigates
// through the router; a disabled one is aria-disabled and goes nowhere.
export const AsChild: Story = {
  name: 'asChild',
  render: args => <Routed {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const content = canvas.getByRole('link', { name: 'Content 12' })
    await expect(linkRef.current).toBe(content)
    await expect(content).toHaveClass('sl-sidebar-item', 'routed')
    await expect(content).toHaveAttribute('href', '/content')
    await expect(content).toHaveAttribute('data-route', 'content')
    await expect(one(content, '.sl-sidebar-label')).toHaveTextContent('Content')
    await expect(one(content, '.sl-sidebar-icon')).toHaveAttribute('aria-hidden', 'true')
    await expect(canvas.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
    await realClick(content)
    await waitFor(() => expect(content).toHaveAttribute('aria-current', 'page'))
    await expect(canvas.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current')
    const inbox = canvas.getByRole('link', { name: 'Inbox' })
    await expect(inbox).toHaveAttribute('aria-disabled', 'true')
    // Playwright won't press an aria-disabled element; a person's click still lands.
    inbox.click()
    await pause(50)
    await expect(inbox).not.toHaveAttribute('aria-current')
    await expect(content).toHaveAttribute('aria-current', 'page')
  },
}

// Icons: the column shrinks to the rail. Labels, counts and section labels
// are visually hidden but still name the items and lists; a count becomes a
// pixel on the icon's corner; a hairline separates the sections. A tooltip at
// the inline end shows the label on hover and on keyboard focus.
export const Icons: Story = {
  args: { mode: 'icons' },
  play: async ({ canvasElement }) => {
    await cool()
    const canvas = within(canvasElement), root = rootOf(canvasElement), column = columnOf(canvasElement)
    await expect(root).toHaveAttribute('data-mode', 'icons')
    await waitFor(() => expect(column.getBoundingClientRect().width).toBeCloseTo(px(root, '--sl-control-md') + 2 * px(root, '--sl-space-sm'), 0))
    const overview = canvas.getByRole('link', { name: 'Overview' })
    const content = canvas.getByRole('link', { name: 'Content 128' })
    await expect(clipped(one(content, '.sl-sidebar-label'))).toBe(true)
    await expect(clipped(one(content, '.sl-sidebar-count'))).toBe(true)
    await expect(canvas.getByRole('list', { name: 'Admin' })).toBeInTheDocument()
    for (const label of Array.from(root.querySelectorAll('.sl-sidebar-section-label'))) await expect(clipped(label)).toBe(true)
    await expect(getComputedStyle(one(content, '.sl-sidebar-icon'), '::after').content).toBe('""')
    await expect(getComputedStyle(one(overview, '.sl-sidebar-icon'), '::after').content).toBe('none')
    const sections = root.querySelectorAll('.sl-sidebar-section')
    await expect(getComputedStyle(sections[1] as Element).borderTopWidth).toBe('1px')
    await expect(before(overview).opacity).toBe('1')

    // Hover: the label in a tooltip on the inline end.
    const tip = tooltipOf(content)
    await expect(tip).toHaveAttribute('hidden')
    await userEvent.hover(content)
    await waitFor(() => expect(tip).not.toHaveAttribute('hidden'))
    await expect(tip).toHaveTextContent('Content')
    await expect(tip).toHaveAttribute('data-side', 'right')
    await userEvent.unhover(content)
    await waitFor(() => expect(tip).toHaveAttribute('hidden'))

    // Keyboard focus shows it too.
    await cool()
    const inbox = canvas.getByRole('link', { name: 'Inbox 3' })
    content.focus()
    await press('{Tab}')
    await expect(inbox).toHaveFocus()
    await waitFor(() => expect(tooltipOf(inbox)).not.toHaveAttribute('hidden'))
    await expect(tooltipOf(inbox)).toHaveTextContent('Inbox')
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'Team' })).toHaveFocus()
    await expect(tooltipOf(inbox)).toHaveAttribute('hidden')
  },
}

// Hidden: the column is hidden, and nothing in it takes focus: Tab goes from
// the button before it to the one after.
export const Hidden: Story = {
  args: { mode: 'hidden' },
  render: args => <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}><Button>Before</Button><Workspace {...args} /><Button>After</Button></div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), root = rootOf(canvasElement), column = columnOf(canvasElement)
    await expect(root).toHaveAttribute('data-mode', 'hidden')
    await expect(column).toHaveAttribute('hidden')
    await expect(column.checkVisibility()).toBe(false)
    await expect(stops(root)).toHaveLength(0)
    await expect(canvas.queryByRole('navigation')).toBeNull()
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// The app's own control changes the mode: open, a rail of icons, hidden.
// Sidebar never changes it itself.
function ModeSwitch(props: SidebarProps) {
  const [mode, setMode] = useState<SidebarMode>('open')
  return <div style={{ display: 'grid', gap: 12 }}>
    <div style={{ display: 'flex', gap: 8 }}>
      {(['open', 'icons', 'hidden'] as const).map(next => <Button key={next} size="sm" aria-pressed={mode === next} onClick={() => setMode(next)}>{next}</Button>)}
    </div>
    <Workspace {...props} mode={mode} />
  </div>
}

export const ControlledMode: Story = {
  name: 'Controlled mode',
  render: args => <ModeSwitch {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), root = rootOf(canvasElement), column = columnOf(canvasElement)
    const width = column.getBoundingClientRect().width
    await expect(width).toBeCloseTo(240, 0)
    await realClick(canvas.getByRole('button', { name: 'icons' }))
    await waitFor(() => expect(root).toHaveAttribute('data-mode', 'icons'))
    await waitFor(() => expect(column.getBoundingClientRect().width).toBeLessThan(80))
    await realClick(canvas.getByRole('button', { name: 'hidden' }))
    await waitFor(() => expect(column).toHaveAttribute('hidden'))
    await realClick(canvas.getByRole('button', { name: 'open' }))
    await waitFor(() => expect(root).toHaveAttribute('data-mode', 'open'))
    await expect(column).not.toHaveAttribute('hidden')
    await waitFor(() => expect(column.getBoundingClientRect().width).toBeCloseTo(240, 0))
    await expect(args.onModeChange).not.toHaveBeenCalled()
  },
}

// Uncontrolled: it stays in defaultMode.
export const UncontrolledMode: Story = {
  name: 'Uncontrolled mode',
  args: { defaultMode: 'icons' },
  play: async ({ canvasElement }) => {
    await expect(rootOf(canvasElement)).toHaveAttribute('data-mode', 'icons')
    await expect(clipped(one(canvasElement, '.sl-sidebar-label'))).toBe(true)
  },
}

// Collapsed (`collapse="always"`): the column is gone and its links aren't in
// the page until the trigger opens the drawer from the start edge, titled by
// the label, holding the header, the nav and the footer, focused on the
// current item. Choosing an item closes it, focus back on the trigger;
// Escape closes it too. The mode is ignored while collapsed.
export const Collapsed: Story = {
  args: { collapse: 'always', mode: 'icons' },
  play: async ({ canvasElement, args }) => {
    openTeam.mockClear()
    const canvas = within(canvasElement), root = rootOf(canvasElement)
    await expect(root).toHaveAttribute('data-collapsed')
    await expect(root).toHaveAttribute('data-mode', 'open')
    await expect(columnOf(canvasElement).checkVisibility()).toBe(false)
    await expect(canvasElement.querySelectorAll('.sl-sidebar-item')).toHaveLength(0)
    const trigger = canvas.getByRole('button', { name: 'Menu' })
    await expect(trigger).toHaveClass('sl-sidebar-trigger')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')

    await realClick(trigger)
    const drawer = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await expect(drawer).toHaveClass('sl-drawer', 'sl-sidebar-drawer')
    await expect(drawer).toHaveAttribute('data-side', 'start')
    await waitFor(() => expect(within(drawer).getByRole('link', { name: 'Overview' })).toHaveFocus())
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(true)
    const nav = within(drawer).getByRole('navigation', { name: 'Workspace' })
    await expect(one(drawer, '.sl-sidebar-header')).toBeInTheDocument()
    await expect(nav).not.toContainElement(one<HTMLElement>(drawer, '.sl-sidebar-footer'))
    // The links are in the page once: in the drawer, at full width.
    await expect(canvasElement.querySelectorAll('.sl-sidebar-item')).toHaveLength(6)
    await expect(clipped(one(drawer, '.sl-sidebar-label'))).toBe(false)
    const box = drawer.getBoundingClientRect()
    await expect(box.left).toBeLessThan(canvasElement.ownerDocument.documentElement.clientWidth / 2)

    // Choosing an item closes it.
    await realClick(within(drawer).getByRole('button', { name: 'Team' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(openTeam).toHaveBeenCalledTimes(1)
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(trigger).toHaveFocus())
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    // A link closes it too, even one whose click is handled without the browser.
    await realClick(trigger)
    const again = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await realClick(within(again).getByRole('link', { name: 'Content 128' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())

    // Escape closes it, focus back on the trigger.
    await realClick(trigger)
    const third = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await waitFor(() => expect(within(third).getByRole('link', { name: 'Overview' })).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(trigger).toHaveFocus()
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// The drawer controlled, with the app's own trigger and title: the trigger
// keeps its class and gets aria-expanded; the app opens it from elsewhere
// too, and closing goes through onDrawerOpenChange.
function ControlledDrawerShell(props: SidebarProps) {
  const [open, setOpen] = useState(false)
  return <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <Button size="sm" onClick={() => setOpen(true)}>Open from elsewhere</Button>
    <Text>Drawer {open ? 'open' : 'closed'}</Text>
    <Workspace {...props} current="content" drawerOpen={open} onDrawerOpenChange={next => { props.onDrawerOpenChange?.(next); setOpen(next) }} />
  </div>
}

export const ControlledDrawer: Story = {
  name: 'Controlled drawer',
  args: { collapse: 'always', drawerTitle: 'Go to', trigger: <Button variant="secondary" className="app-trigger">Browse</Button> },
  render: args => <ControlledDrawerShell {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Browse' })
    await expect(trigger).toHaveClass('sl-btn', 'app-trigger', 'sl-sidebar-trigger')
    await realClick(trigger)
    const drawer = await waitFor(() => canvas.getByRole('dialog', { name: 'Go to' }))
    await expect(canvas.getByText('Drawer open')).toBeInTheDocument()
    await waitFor(() => expect(within(drawer).getByRole('link', { name: 'Content 128' })).toHaveFocus())
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await press('{Escape}')
    await waitFor(() => expect(canvas.getByText('Drawer closed')).toBeInTheDocument())
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(false)
    await realClick(canvas.getByRole('button', { name: 'Open from elsewhere' }))
    await waitFor(() => expect(canvas.getByRole('dialog', { name: 'Go to' })).toBeInTheDocument())
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  },
}

// Uncontrolled, starting open.
export const UncontrolledDrawer: Story = {
  name: 'Uncontrolled drawer',
  args: { collapse: 'always', defaultDrawerOpen: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const drawer = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await waitFor(() => expect(within(drawer).getByRole('link', { name: 'Overview' })).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// The window widening past the breakpoint (here, collapse going from
// `always` to `never`) closes the drawer, and the column takes the content.
function Pinnable(props: SidebarProps) {
  const [pinned, setPinned] = useState(false)
  return <Sidebar {...props} collapse={pinned ? 'never' : 'always'}>
    <Sidebar.Header><Button size="sm" onClick={() => setPinned(true)}>Pin</Button></Sidebar.Header>
    <Sidebar.Section label="Workspace">
      <Sidebar.Item icon={<HomeIcon />} current>Overview</Sidebar.Item>
    </Sidebar.Section>
  </Sidebar>
}

export const WideningCloses: Story = {
  name: 'Widening closes the drawer',
  render: args => <Pinnable {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Menu' }))
    const drawer = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await realClick(within(drawer).getByRole('button', { name: 'Pin' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onDrawerOpenChange).toHaveBeenLastCalledWith(false)
    await expect(canvas.queryByRole('button', { name: 'Menu' })).toBeNull()
    await expect(within(columnOf(canvasElement)).getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
  },
}

// `collapse="never"`: no trigger and no drawer at any width.
export const NeverCollapses: Story = {
  name: 'Never collapses',
  args: { collapse: 'never' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.sl-sidebar-trigger')).toBeNull()
    await expect(canvasElement.querySelector('dialog')).toBeNull()
    await expect(columnOf(canvasElement).checkVisibility()).toBe(true)
  },
}

// Refs and attributes: the root's on the root div; each part's on its element.
const refs = { root: createRef<HTMLDivElement>(), section: createRef<HTMLDivElement>(), link: createRef<HTMLElement>(), button: createRef<HTMLElement>(), header: createRef<HTMLDivElement>(), footer: createRef<HTMLDivElement>() }
export const Refs: Story = {
  render: args => <Sidebar {...args} ref={refs.root} className="app-nav" data-testid="sidebar" style={{ height: 260 }}>
    <Sidebar.Header ref={refs.header} className="app-header">Moss</Sidebar.Header>
    <Sidebar.Section ref={refs.section} label="Workspace" data-section="main">
      <Sidebar.Item ref={refs.link} href="#overview" current className="app-item" data-id="overview" onClick={stay}>Overview</Sidebar.Item>
      <Sidebar.Item ref={refs.button} data-id="team">Team</Sidebar.Item>
    </Sidebar.Section>
    <Sidebar.Footer ref={refs.footer}>Ada</Sidebar.Footer>
  </Sidebar>,
  play: async ({ canvasElement }) => {
    const root = rootOf(canvasElement)
    await expect(refs.root.current).toBe(root)
    await expect(root).toHaveClass('sl-sidebar', 'app-nav')
    await expect(root).toHaveAttribute('data-testid', 'sidebar')
    await expect(root.style.height).toBe('260px')
    await expect(refs.header.current).toHaveClass('sl-sidebar-header', 'app-header')
    await expect(refs.footer.current).toHaveClass('sl-sidebar-footer')
    await expect(refs.section.current).toHaveClass('sl-sidebar-section')
    await expect(refs.section.current).toHaveAttribute('data-section', 'main')
    await expect(refs.link.current?.tagName).toBe('A')
    await expect(refs.link.current).toHaveClass('sl-sidebar-item', 'app-item')
    await expect(refs.link.current).toHaveAttribute('data-id', 'overview')
    await expect(refs.button.current?.tagName).toBe('BUTTON')
    await expect(refs.button.current?.parentElement?.tagName).toBe('LI')
  },
}

// A short sidebar whose body scrolls: the current item is scrolled into view
// inside it (never the page) on mount and whenever it changes, centred when
// it was out of sight. An item already in view stays put, and a render that
// doesn't change the current item leaves the user's scroll alone.
const pages = Array.from({ length: 30 }, (_, index) => `Page ${index + 1}`)
function LongList(props: SidebarProps) {
  const [current, setCurrent] = useState('Page 24')
  const [renders, setRenders] = useState(0)
  return <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <div style={{ display: 'flex', gap: 8 }}>
      <Button size="sm" onClick={() => setCurrent('Page 3')}>Show page 3</Button>
      <Button size="sm" onClick={() => setCurrent('Page 2')}>Show page 2</Button>
      <Button size="sm" onClick={() => setCurrent('Page 28')}>Show page 28</Button>
      <Button size="sm" onClick={() => setRenders(count => count + 1)}>Render again</Button>
    </div>
    <Text>Renders: {renders}</Text>
    <Sidebar {...props} style={{ height: 240 }}>
      <Sidebar.Section label="Pages">
        {pages.map(page => <Sidebar.Item key={page} current={page === current} onClick={() => setCurrent(page)}>{page}</Sidebar.Item>)}
      </Sidebar.Section>
    </Sidebar>
  </div>
}

export const CurrentInView: Story = {
  name: 'Current item in view',
  render: args => <LongList {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), body = one<HTMLDivElement>(canvasElement, '.sl-sidebar-body')
    const page = canvasElement.ownerDocument.scrollingElement as Element
    const pageTop = page.scrollTop
    const inView = (name: string) => {
      const item = canvas.getByRole('button', { name }).getBoundingClientRect(), box = body.getBoundingClientRect()
      return item.top >= box.top && item.bottom <= box.bottom
    }
    const centred = (name: string) => {
      const item = canvas.getByRole('button', { name }).getBoundingClientRect(), box = body.getBoundingClientRect()
      return Math.abs(item.top + item.height / 2 - (box.top + box.height / 2)) <= item.height
    }
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await waitFor(() => expect(inView('Page 24')).toBe(true))
    await expect(centred('Page 24')).toBe(true)
    await expect(body.scrollTop).toBeGreaterThan(0)
    await expect(page.scrollTop).toBe(pageTop)

    await realClick(canvas.getByRole('button', { name: 'Show page 3' }))
    await waitFor(() => expect(inView('Page 3')).toBe(true))
    await expect(page.scrollTop).toBe(pageTop)
    // Page 2 is already in view: nothing moves.
    const top = body.scrollTop
    await realClick(canvas.getByRole('button', { name: 'Show page 2' }))
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page'))
    await expect(body.scrollTop).toBe(top)
    // The user scrolls away; a render with the same current item leaves it there.
    body.scrollTop = body.scrollHeight
    const scrolled = body.scrollTop
    await realClick(canvas.getByRole('button', { name: 'Render again' }))
    await waitFor(() => expect(canvas.getByText('Renders: 1')).toBeInTheDocument())
    await expect(body.scrollTop).toBe(scrolled)
    await realClick(canvas.getByRole('button', { name: 'Show page 28' }))
    await waitFor(() => expect(inView('Page 28')).toBe(true))
  },
}

// Right to left: the column sits on the right with its hairline on the left,
// and the current item's marker is on its right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Workspace {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const column = columnOf(canvasElement)
    const frame = column.closest('.sl-sidebar')?.parentElement as HTMLElement
    await expect(column.getBoundingClientRect().right).toBeCloseTo(frame.getBoundingClientRect().right - 1, 0)
    await expect(getComputedStyle(column).borderLeftWidth).toBe('1px')
    await expect(getComputedStyle(column).borderRightWidth).toBe('0px')
    const overview = within(canvasElement).getByRole('link', { name: 'Overview' })
    const marker = { left: Number.parseFloat(before(overview).left), right: Number.parseFloat(before(overview).right) }
    await expect(marker.right).toBeLessThan(px(overview, 'padding-right'))
    await expect(marker.left).toBeGreaterThan(marker.right)
  },
}

// Right to left on the rail: the tooltips open to the left.
export const RightToLeftIcons: Story = {
  name: 'Right to left, icons',
  args: { mode: 'icons' },
  render: args => <Slant dir="rtl"><Workspace {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    await cool()
    const content = within(canvasElement).getByRole('link', { name: 'Content 128' })
    await userEvent.hover(content)
    await waitFor(() => expect(tooltipOf(content)).not.toHaveAttribute('hidden'))
    await expect(tooltipOf(content)).toHaveAttribute('data-side', 'left')
    await userEvent.unhover(content)
    await waitFor(() => expect(tooltipOf(content)).toHaveAttribute('hidden'))
  },
}

// Right to left, collapsed: the drawer comes in from the right edge.
export const RightToLeftDrawer: Story = {
  name: 'Right to left, drawer',
  args: { collapse: 'always' },
  render: args => <Slant dir="rtl"><Workspace {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Menu' }))
    const drawer = await waitFor(() => canvas.getByRole('dialog', { name: 'Workspace' }))
    await waitFor(() => expect(within(drawer).getByRole('link', { name: 'Overview' })).toHaveFocus())
    await Promise.all(drawer.getAnimations().map(animation => animation.finished))
    const width = canvasElement.ownerDocument.documentElement.clientWidth
    await expect(drawer.getBoundingClientRect().left).toBeGreaterThan(width / 2)
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
  },
}

export const DocsDemo = docsDemo('sidebar')
