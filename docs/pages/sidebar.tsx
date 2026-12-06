import { useState } from 'react'
import {
  Avatar, CalendarIcon, FileIcon, FolderIcon, HomeIcon, Row, Segmented, SettingsIcon, Sidebar, Stack, Text, UsersIcon, type SidebarMode,
} from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const modes = [{ value: 'open', label: 'Open' }, { value: 'icons', label: 'Icons' }, { value: 'hidden', label: 'Hidden' }] as const
const routes = [
  { id: 'overview', label: 'Overview', icon: <HomeIcon /> },
  { id: 'content', label: 'Content', icon: <FileIcon />, count: 128 },
  { id: 'scheduled', label: 'Scheduled', icon: <CalendarIcon />, count: 3 },
  { id: 'assets', label: 'Assets', icon: <FolderIcon /> },
] as const

// A workspace's navigation beside its page, in a frame: the mode switched
// from the app's own control, the current page held by the demo. Narrower
// than 900px, the column gives way to a Menu button and a drawer.
function Demo() {
  const [mode, setMode] = useState<SidebarMode>('open')
  const [route, setRoute] = useState('content')
  const rail = mode === 'icons'
  const title = [...routes, { id: 'team', label: 'Team' }, { id: 'settings', label: 'Settings' }].find(item => item.id === route)?.label
  return <Stack gap={14}>
    <Segmented options={modes} value={mode} onValueChange={setMode} label="Sidebar mode" size="sm" />
    <div style={{ display: 'flex', flexWrap: 'wrap', minHeight: 300, border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)', overflow: 'hidden' }}>
      <Sidebar label="Workspace" mode={mode}>
        <Sidebar.Header><Row gap={8} align="center" style={{ flexWrap: 'nowrap' }}>
          <Avatar name="Moss" tone="accent" size={26} />{!rail && <Text as="span" variant="title">Moss</Text>}
        </Row></Sidebar.Header>
        <Sidebar.Section label="Workspace">
          {routes.map(item => <Sidebar.Item key={item.id} icon={item.icon} count={'count' in item ? item.count : undefined}
            current={route === item.id} onClick={() => setRoute(item.id)}>{item.label}</Sidebar.Item>)}
        </Sidebar.Section>
        <Sidebar.Section label="Admin">
          <Sidebar.Item icon={<UsersIcon />} current={route === 'team'} onClick={() => setRoute('team')}>Team</Sidebar.Item>
          <Sidebar.Item icon={<SettingsIcon />} current={route === 'settings'} onClick={() => setRoute('settings')}>Settings</Sidebar.Item>
        </Sidebar.Section>
        <Sidebar.Footer><Row gap={8} align="center" style={{ flexWrap: 'nowrap' }}>
          <Avatar name="Ada Lovelace" size={26} />{!rail && <Text as="span">Ada Lovelace</Text>}
        </Row></Sidebar.Footer>
      </Sidebar>
      <div style={{ flex: '1 1 160px', padding: 16 }}>
        <Text variant="title">{title}</Text>
        <Text muted>Pick a page, or switch the mode above. On the rail, hover or focus an icon for its name.</Text>
      </div>
    </div>
  </Stack>
}

// Sidebar: an app's main navigation column, open, a rail of icons or hidden, with a drawer on narrow screens.
const page: DocPage = {
  Demo,
  piece: pieceById('app-shell'),
  usage: `import { Avatar, Button, FileIcon, GridIcon, MenuIcon, Sidebar, SidebarIcon, UsersIcon, type SidebarMode } from '@tutn/slant'

// Uncontrolled: open at wide widths, a Menu button and a drawer at 900px and below.
<Sidebar label="Workspace">
  <Sidebar.Header><Brand /></Sidebar.Header>
  <Sidebar.Section label="Workspace">
    <Sidebar.Item href="/overview" icon={<GridIcon />} current={route === 'overview'}>Overview</Sidebar.Item>
    <Sidebar.Item href="/content" icon={<FileIcon />} count={128}>Content</Sidebar.Item>
    <Sidebar.Item icon={<UsersIcon />} onClick={openTeam}>Team</Sidebar.Item>
  </Sidebar.Section>
  <Sidebar.Footer><Avatar name={me.name} /> {me.name}</Sidebar.Footer>
</Sidebar>

// Controlled: the app's own button (in its header or tab strip) cycles the mode.
const [mode, setMode] = useState<SidebarMode>('open')
<Button icon aria-label="Toggle sidebar" onClick={() => setMode(next[mode])}><SidebarIcon /></Button>
<Sidebar label="Workspace" mode={mode} onModeChange={setMode} collapse="sm">…</Sidebar>

// A router's Link as the item, and the drawer held by the app.
<Sidebar label="Workspace" drawerOpen={open} onDrawerOpenChange={setOpen}
  trigger={<Button variant="ghost"><MenuIcon /> Browse</Button>} drawerTitle="Go to">
  <Sidebar.Section>
    <Sidebar.Item asChild icon={<FileIcon />} current={path === '/content'}><Link to="/content">Content</Link></Sidebar.Item>
  </Sidebar.Section>
</Sidebar>

/* Your stylesheet: the header and footer follow the mode in effect. */
.app-sidebar[data-mode="icons"] .brand-name { display: none; }
.app-sidebar { --sl-sidebar-width: 260px; height: 100dvh; }`,
  components: ['Sidebar'],
  props: [
    { name: 'Sidebar.Section label', type: 'ReactNode', description: 'The section\'s visible heading (a div with an id), which names its list through aria-labelledby. Visually hidden on the rail, where a hairline separates the sections.' },
    { name: 'Sidebar.Section …rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the section\'s div. Its Items go in a ul inside.' },
    { name: 'Sidebar.Item href', type: 'string', description: 'Makes the item a link. Without it (and without asChild), the item is a button with type="button".' },
    { name: 'Sidebar.Item asChild', type: 'boolean', description: 'Renders the single child, such as a router\'s Link, as the item: the class, icon, label, count and handlers go onto it.' },
    { name: 'Sidebar.Item icon', type: 'ReactNode', description: 'A leading glyph, aria-hidden. On the rail it is all that shows, so give every item one there.' },
    { name: 'Sidebar.Item count', type: 'ReactNode', description: 'A number or short text at the inline end, monospace and muted, read as part of the item\'s name. On the rail it becomes a pixel on the icon\'s corner, and the number stays in the name.' },
    { name: 'Sidebar.Item current', type: 'boolean', description: 'The current page: aria-current="page" and the accent marker. The column scrolls to keep it in view.' },
    { name: 'Sidebar.Item disabled', type: 'boolean', description: 'A button gets disabled; a link gets aria-disabled and no href (and keeps role="link"). Either way it leaves the tab order.' },
    { name: 'Sidebar.Item textValue', type: 'string', description: 'The label as plain text, for the rail\'s tooltip when the label isn\'t a string.' },
    { name: 'Sidebar.Item …rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, other attributes and the ref go on the link or button (or your asChild element), inside an li.' },
    { name: 'Sidebar.Header / Sidebar.Footer', type: 'HTMLAttributes<HTMLDivElement>', description: 'The brand or workspace switch above the nav, and the account below it, as divs (className, style, the ref and other attributes go there). Sidebar places them outside the <nav>, wherever they\'re written, in the column and in the drawer alike.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root div, which carries data-mode (the mode in effect, open while collapsed), data-collapse and, once collapsed, data-collapsed.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the items in order, like any links and buttons; disabled items are skipped' },
    { keys: 'Enter', does: 'follows a link item, or presses a button item (Space too)' },
    { keys: 'Escape', does: 'closes the drawer and puts focus back on its trigger' },
  ],
  a11y: [
    'The items sit in a `<nav>` named by `label` ("Navigation" by default); give each Sidebar on a page its own name. The root is a plain div, never an `<aside>`, so it adds no complementary landmark, and the Header and Footer sit outside the nav.',
    'Each section is a list named by its label through `aria-labelledby`. The current item has `aria-current="page"`, and the marker is drawn, never the only cue.',
    'A count is part of the item\'s name ("Content 128"); icons are `aria-hidden`. On the rail the label and count are only visually hidden, so the name stays, and a Tooltip shows the label on hover and on keyboard focus.',
    'There are no arrow keys: a navigation list is a list of tab stops. In hidden mode the column is `hidden`, so nothing in it takes focus.',
    'Collapsed, the trigger has `aria-haspopup="dialog"` and `aria-expanded`. The drawer is a modal Drawer titled by `drawerTitle` (else `label`), focused on the current item, and the rest of the page is inert while it\'s open.',
  ],
  notes: <>
    <h3>Modes</h3>
    <p><code>mode</code> is <code>open</code> (240px, <code>--sl-sidebar-width</code>), <code>icons</code> (a rail about one control wide, <code>--sl-sidebar-rail</code>) or <code>hidden</code>. Both widths are custom properties you can set on the root or above it. Sidebar has no toggle of its own: the app's button, in its header or tab strip, passes a new <code>mode</code>. Uncontrolled, it stays at <code>defaultMode</code>. The root's <code>data-mode</code> is the mode in effect (<code>open</code> while collapsed, since the drawer shows everything), so your CSS can shrink the Header's and Footer's content on the rail.</p>
    <h3>Collapse</h3>
    <p>At and below <code>collapse</code>'s width (<code>sm</code> 640px, <code>md</code> 900px, the default, <code>lg</code> 1200px; <code>always</code> or <code>never</code>), the CSS hides the column and shows the trigger, so a server-rendered page is right before it hydrates, and <code>mode</code> is ignored. The trigger is your <code>trigger</code> element or a ghost Menu button, with the class <code>sl-sidebar-trigger</code>. It opens a floating Drawer from the start edge (the right, right to left) holding the Header, the nav and the Footer. Once hydrated, a media query decides where the content renders: in the column at wide widths, in the drawer while collapsed, never both; the drawer's content mounts the first time it opens, so the page's HTML carries every link once. A click on an item in the drawer closes it, and so does widening the window past the breakpoint.</p>
    <h3>The current item</h3>
    <p>When an item mounts as the current one, when it becomes current, and when the column comes back from hidden or collapsed, the nav's body scrolls (never the page) to bring it into view, centred in the part of the body the window shows, which matters when the column is sticky and taller than the window. An item already in view stays put, and a render that leaves the current item alone leaves your scroll alone. The body's <code>scroll-padding-block</code> is the margin it keeps from the edges.</p>
    <h3>Layout</h3>
    <p>The root is a flex column: give it a height (or put it in a grid row) and the column fills it, with the nav's body scrolling between the Header and the Footer. Items go inside a <code>Sidebar.Section</code>, which holds their list; use one without a <code>label</code> for an unnamed group. Header, Footer and Sections are found among Sidebar's direct children, so don't wrap them in a fragment or a component of your own. The docs' own contents column on the left of this page is a Sidebar.</p>
  </>,
  related: ['tree', 'table-of-contents', 'drawer', 'tooltip', 'tabs'],
}

export default page
