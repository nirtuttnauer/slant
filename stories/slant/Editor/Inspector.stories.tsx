import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  CodeIcon, GridIcon, Inspector, Input, PencilIcon, Segmented, SettingsIcon, Slant, Switch, Text,
  type InspectorPage,
} from '@tutn/slant'
import { createRef, useId, useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const kinds = [{ value: 'input', label: 'In' }, { value: 'step', label: 'Step' }, { value: 'output', label: 'Out' }] as const
const tones = [{ value: 'neutral', label: 'None' }, { value: 'accent', label: 'Accent' }] as const

// Each page builds its own ids, so two inspectors in one story never share one.
function NodePage() {
  const id = useId()
  return <>
    <Inspector.Section title="Identity">
      <Inspector.Row title="Name" htmlFor={`${id}-name`} hint="Shown on the canvas."><Input id={`${id}-name`} defaultValue="Parse" /></Inspector.Row>
      <Inspector.Row title="Kind"><Segmented size="sm" options={kinds} defaultValue="step" label="Kind" /></Inspector.Row>
    </Inspector.Section>
    <Inspector.Section title="Advanced" collapsible defaultOpen={false}>
      <Inspector.Row title="Cache results" htmlFor={`${id}-cache`}><Switch id={`${id}-cache`} size="sm" /></Inspector.Row>
    </Inspector.Section>
  </>
}
function StylePage() {
  return <Inspector.Section title="Appearance">
    <Inspector.Row title="Tone"><Segmented size="sm" options={tones} defaultValue="accent" label="Tone" /></Inspector.Row>
  </Inspector.Section>
}
function LayoutPage() {
  const id = useId()
  return <Inspector.Section title="Position" actions={<Switch size="sm" defaultChecked aria-label="Snap to grid" />}>
    <Inspector.Row title="X" htmlFor={`${id}-x`}><Input id={`${id}-x`} type="number" mono defaultValue={240} /></Inspector.Row>
    <Inspector.Row title="Y" htmlFor={`${id}-y`}><Input id={`${id}-y`} type="number" mono defaultValue={120} /></Inspector.Row>
  </Inspector.Section>
}

type Page = 'node' | 'style' | 'layout' | 'script'
const pages: InspectorPage<Page>[] = [
  { value: 'node', label: 'Node', icon: <SettingsIcon />, content: <NodePage /> },
  { value: 'style', label: 'Style', icon: <PencilIcon />, content: <StylePage />, title: 'Node style' },
  { value: 'layout', label: 'Layout', icon: <GridIcon />, content: <LayoutPage /> },
]
// The same pages with Style switched off, and a Script page that never opens.
const withDisabled: InspectorPage<Page>[] = [
  ...pages.map(page => page.value === 'style' ? { ...page, disabled: true } : page),
  { value: 'script', label: 'Script', icon: <CodeIcon />, content: <Text>Not yet.</Text>, disabled: true },
]

const meta = {
  title: 'Slant/Editor/Inspector',
  component: Inspector,
  tags: ['slant'],
  ...slantStory,
  args: {
    pages,
    onValueChange: fn(),
    style: { maxInlineSize: 380 },
  },
} satisfies Meta<typeof Inspector>
export default meta
type Story = StoryObj<typeof meta>

// Called by the sections and wrappers that the stories render themselves.
const onOpenChange = fn()
const onPageChange = fn()

export const Playground: Story = {}

// The rail is a vertical tablist named "Inspector" by default. Up and Down
// open the next page as they move, wrapping at both ends; Left and Right do
// nothing.
export const UpAndDown: Story = {
  name: 'Up and Down along the rail',
  play: async ({ canvasElement, args }) => {
    const rail = within(canvasElement).getByRole('tablist', { name: 'Inspector' })
    const tab = (name: string) => within(rail).getByRole('tab', { name })
    await expect(rail).toHaveAttribute('aria-orientation', 'vertical')
    await expect(tab('Style').offsetTop).toBeGreaterThan(tab('Node').offsetTop)
    await expect(tab('Node')).toHaveAttribute('aria-selected', 'true')
    tab('Node').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Style')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Style')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('style')
    await expect(within(canvasElement).getByRole('tabpanel', { name: 'Style' })).toHaveTextContent('Appearance')
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Layout')).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Node')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Node')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(tab('Layout')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('layout')
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Layout')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
  },
}

// Home and End jump to the first and last page.
export const HomeAndEnd: Story = {
  name: 'Home and End',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('tab', { name: 'Node' }).focus()
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('tab', { name: 'Layout' })).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tab', { name: 'Layout' })).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('layout')
    await expect(canvas.getByRole('heading', { level: 3, name: 'Layout' })).toBeInTheDocument()
    await userEvent.keyboard('{Home}')
    await expect(canvas.getByRole('tab', { name: 'Node' })).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tab', { name: 'Node' })).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('node')
  },
}

// A disabled page can't be opened: the arrows, Home and End pass over it, and
// its panel stays hidden. A disabled last page leaves End on the one before.
export const DisabledPage: Story = {
  name: 'Disabled page',
  args: { pages: withDisabled },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tab = (name: string) => canvas.getByRole('tab', { name })
    await expect(tab('Style')).toBeDisabled()
    await expect(tab('Script')).toBeDisabled()
    tab('Node').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Layout')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Layout')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Node')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(tab('Layout')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(tab('Node')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(tab('Layout')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(tab('Node')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('style')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('script')
    await expect(document.getElementById(tab('Style').getAttribute('aria-controls') ?? '')).toHaveAttribute('hidden')
  },
}

// A click on a rail icon opens its page. Each icon is named by its page's
// label, which is also its tooltip; only the selected icon is in the tab
// order, and it controls the panel named after it.
export const ClickIcon: Story = {
  name: 'Click a rail icon',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tabStops = () => canvas.getAllByRole('tab').filter(tab => tab.tabIndex === 0)
    const layout = canvas.getByRole('tab', { name: 'Layout' })
    await expect(layout).toHaveAttribute('title', 'Layout')
    await expect(layout.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    await expect(tabStops()).toEqual([canvas.getByRole('tab', { name: 'Node' })])
    await userEvent.click(layout)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('layout')
    await expect(layout).toHaveAttribute('aria-selected', 'true')
    await expect(tabStops()).toEqual([layout])
    const panel = canvas.getByRole('tabpanel', { name: 'Layout' })
    await expect(layout).toHaveAttribute('aria-controls', panel.id)
    await expect(within(panel).getByRole('heading', { level: 3, name: 'Layout' })).toBeInTheDocument()
    await expect(within(panel).getByRole('switch', { name: 'Snap to grid' })).toBeChecked()
    await expect(canvas.getAllByRole('tabpanel')).toHaveLength(1)
    await expect(canvas.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3)
  },
}

// The page title is a heading at level 3, or the page's `title` when it has
// one; each section is a group named by its title, a heading one level deeper.
export const Headings: Story = {
  name: 'Page and section headings',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const node = canvas.getByRole('tabpanel', { name: 'Node' })
    await expect(within(node).getByRole('heading', { level: 3 })).toHaveTextContent('Node')
    await expect(within(node).getByRole('heading', { level: 4, name: 'Identity' })).toBeInTheDocument()
    await expect(within(node).getByRole('heading', { level: 4, name: 'Advanced' })).toBeInTheDocument()
    await expect(within(node).getByRole('group', { name: 'Identity' })).toContainElement(within(node).getByRole('textbox', { name: 'Name' }))
    await userEvent.click(canvas.getByRole('tab', { name: 'Style' }))
    const style = canvas.getByRole('tabpanel', { name: 'Style' })
    await expect(within(style).getByRole('heading', { level: 3, name: 'Node style' })).toBeInTheDocument()
    await expect(within(style).getByRole('heading', { level: 4, name: 'Appearance' })).toBeInTheDocument()
  },
}

// headingLevel moves the page title, and the sections follow one level under
// it. A section outside an Inspector is a level 4 heading.
export const HeadingLevel: Story = {
  name: 'Heading level',
  args: { headingLevel: 2, label: 'Node settings' },
  render: args => <>
    <Inspector {...args} />
    <Inspector.Section title="Loose section"><Text>On its own, outside any inspector.</Text></Inspector.Section>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('tablist', { name: 'Node settings' })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { level: 2, name: 'Node' })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { level: 3, name: 'Identity' })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { level: 3, name: 'Advanced' })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { level: 4, name: 'Loose section' })).toBeInTheDocument()
    await expect(canvas.getByRole('group', { name: 'Loose section' })).toHaveTextContent('On its own, outside any inspector.')
  },
}

// A collapsible section's heading holds a button with aria-expanded and
// aria-controls; Enter and Space open and close it, and the body is hidden
// while it's closed.
export const CollapsibleSection: Story = {
  name: 'Collapsible section',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = canvas.getByRole('button', { name: 'Advanced' })
    const body = document.getElementById(toggle.getAttribute('aria-controls') ?? '') as HTMLElement
    await expect(toggle.closest('[role="heading"]')).toHaveAttribute('aria-level', '4')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(body).toHaveAttribute('hidden')
    await expect(canvas.queryByRole('switch', { name: 'Cache results' })).toBeNull()
    toggle.focus()
    await userEvent.keyboard('{Enter}')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(body).not.toHaveAttribute('hidden')
    await expect(canvas.getByRole('switch', { name: 'Cache results' })).toBeInTheDocument()
    await expect(toggle.closest('.sl-inspector-section')).toHaveAttribute('data-open')
    await userEvent.keyboard(' ')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(body).toHaveAttribute('hidden')
    await expect(toggle.closest('.sl-inspector-section')).not.toHaveAttribute('data-open')
    await userEvent.keyboard(' ')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    // A section that isn't collapsible has a plain heading and no toggle.
    await expect(canvas.queryByRole('button', { name: 'Identity' })).toBeNull()
  },
}

// Controlled: `open` alone decides. A click asks through onOpenChange and the
// section stays as the parent holds it; uncontrolled, defaultOpen (true) rules.
export const ControlledSection: Story = {
  name: 'Controlled section',
  render: () => <>
    <Inspector.Section title="Held shut" collapsible open={false} onOpenChange={onOpenChange}><Text>Never shown.</Text></Inspector.Section>
    <Inspector.Section title="Open by default" collapsible><Text>Shown first.</Text></Inspector.Section>
  </>,
  play: async ({ canvasElement }) => {
    onOpenChange.mockClear()
    const canvas = within(canvasElement)
    const held = canvas.getByRole('button', { name: 'Held shut' })
    await userEvent.click(held)
    await expect(onOpenChange).toHaveBeenCalledTimes(1)
    await expect(onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(held).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.queryByText('Never shown.')).not.toBeVisible()
    const open = canvas.getByRole('button', { name: 'Open by default' })
    await expect(open).toHaveAttribute('aria-expanded', 'true')
    await expect(canvas.getByText('Shown first.')).toBeVisible()
  },
}

// Uncontrolled: no `value`, so the inspector keeps its own page, starting
// from `defaultValue`, or from the first enabled page without one.
export const Uncontrolled: Story = {
  render: () => <>
    <Inspector pages={pages} defaultValue="layout" onValueChange={onPageChange} label="Node settings" style={{ maxInlineSize: 380 }} />
    <Inspector pages={withDisabled.map(page => page.value === 'node' ? { ...page, disabled: true } : page)} label="Locked" variant="plain" />
  </>,
  play: async ({ canvasElement }) => {
    onPageChange.mockClear()
    const canvas = within(canvasElement)
    const settings = canvas.getByRole('tablist', { name: 'Node settings' })
    await expect(within(settings).getByRole('tab', { name: 'Layout' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(within(settings).getByRole('tab', { name: 'Node' }))
    await expect(within(settings).getByRole('tab', { name: 'Node' })).toHaveAttribute('aria-selected', 'true')
    await expect(onPageChange).toHaveBeenLastCalledWith('node')
    await userEvent.keyboard('{ArrowDown}')
    await expect(within(settings).getByRole('tab', { name: 'Style' })).toHaveAttribute('aria-selected', 'true')
    await expect(onPageChange).toHaveBeenCalledTimes(2)
    // Node and Style are disabled here, so Layout opens first.
    const locked = canvas.getByRole('tablist', { name: 'Locked' })
    await expect(within(locked).getByRole('tab', { name: 'Layout' })).toHaveAttribute('aria-selected', 'true')
    await expect(within(locked).getAllByRole('tab').filter(tab => tab.tabIndex === 0)).toEqual([within(locked).getByRole('tab', { name: 'Layout' })])
  },
}

// Controlled: `value` alone decides. A click asks through onValueChange and
// the page stays put until the parent passes the new value.
export const Controlled: Story = {
  args: { value: 'style' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('tab', { name: 'Style' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(canvas.getByRole('tab', { name: 'Layout' }))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('layout')
    await expect(canvas.getByRole('tab', { name: 'Style' })).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tabpanel', { name: 'Style' })).toBeInTheDocument()
  },
}

function HeldPage() {
  const [page, setPage] = useState<Page>('layout')
  return <>
    <Inspector pages={pages} value={page} onValueChange={next => { setPage(next); onPageChange(next) }} style={{ maxInlineSize: 380 }} />
    <Text variant="mono">open: {page}</Text>
  </>
}

// Controlled by a parent's state: each change comes back as the new value. A
// value that names no page shows the first enabled one.
export const ControlledByState: Story = {
  name: 'Controlled by state',
  render: () => <>
    <HeldPage />
    <Inspector pages={pages} value={'missing' as Page} label="Fallback" />
  </>,
  play: async ({ canvasElement }) => {
    onPageChange.mockClear()
    const canvas = within(canvasElement)
    const rail = canvas.getByRole('tablist', { name: 'Inspector' })
    within(rail).getByRole('tab', { name: 'Layout' }).focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(within(rail).getByRole('tab', { name: 'Style' })).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByText('open: style')).toBeInTheDocument()
    await userEvent.keyboard('{Home}')
    await expect(canvas.getByText('open: node')).toBeInTheDocument()
    await expect(onPageChange.mock.calls).toEqual([['style'], ['node']])
    const fallback = canvas.getByRole('tablist', { name: 'Fallback' })
    await expect(within(fallback).getByRole('tab', { name: 'Node' })).toHaveAttribute('aria-selected', 'true')
  },
}

// Inspector.Row with htmlFor renders a <label for>, which names its control
// and focuses it on a click; without htmlFor the label is plain text. The hint
// sits under the control.
export const RowLabel: Story = {
  name: 'Row title names its control',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const name = canvas.getByRole('textbox', { name: 'Name' })
    const label = canvas.getByText('Name', { selector: 'label' })
    await expect(label).toHaveAttribute('for', name.id)
    await expect(label).toHaveClass('sl-inspector-row-label')
    await userEvent.click(label)
    await expect(name).toHaveFocus()
    const row = name.closest('.sl-inspector-row') as HTMLElement
    await expect(within(row).getByText('Shown on the canvas.')).toHaveClass('sl-inspector-row-hint')
    // The hint sits under the control, in the second column.
    await expect(within(row).getByText('Shown on the canvas.').getBoundingClientRect().top).toBeGreaterThanOrEqual(name.getBoundingClientRect().bottom)
    await expect(Math.abs(within(row).getByText('Shown on the canvas.').getBoundingClientRect().left - name.getBoundingClientRect().left)).toBeLessThanOrEqual(1)
    const kind = canvas.getByText('Kind', { selector: '.sl-inspector-row-label' })
    await expect(kind.tagName).toBe('SPAN')
    await expect(kind.getBoundingClientRect().right).toBeLessThanOrEqual(canvas.getByRole('radiogroup', { name: 'Kind' }).getBoundingClientRect().left)
    // A label for a switch names that switch.
    await userEvent.click(canvas.getByRole('button', { name: 'Advanced' }))
    await expect(canvas.getByRole('switch', { name: 'Cache results' })).not.toBeChecked()
    await userEvent.click(canvas.getByText('Cache results', { selector: 'label' }))
    await expect(canvas.getByRole('switch', { name: 'Cache results' })).toBeChecked()
  },
}

// Right to left: the rail sits on the right and the page beside it on its
// left; Up and Down work the same.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Inspector {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const rail = canvas.getByRole('tablist', { name: 'Inspector' })
    await expect(canvas.getByRole('tabpanel').getBoundingClientRect().right).toBeLessThanOrEqual(rail.getBoundingClientRect().left + 1)
    canvas.getByRole('tab', { name: 'Node' }).focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('tab', { name: 'Style' })).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('style')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(canvas.getByRole('tab', { name: 'Style' })).toHaveFocus()
  },
}

const refs = {
  root: createRef<HTMLDivElement>(),
  section: createRef<HTMLDivElement>(),
  row: createRef<HTMLDivElement>(),
}

// The ref reaches the root (Tabs' root, with the inspector's class), and
// className and other attributes land on it; Section and Row forward theirs
// to their own elements.
export const Ref: Story = {
  render: () => <Inspector ref={refs.root} className="node-inspector" data-testid="inspector" variant="plain" label="Node settings" pages={[
    { value: 'node', label: 'Node', icon: <SettingsIcon />, content: <Inspector.Section ref={refs.section} className="identity" data-testid="identity" title="Identity">
      <Inspector.Row ref={refs.row} className="name-row" data-testid="name-row" title="Kind"><Segmented size="sm" options={kinds} label="Kind" /></Inspector.Row>
    </Inspector.Section> },
  ]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(refs.root.current).toBe(canvas.getByTestId('inspector'))
    await expect(refs.root.current).toHaveClass('sl-tabs', 'sl-inspector', 'node-inspector')
    await expect(refs.root.current).toHaveAttribute('data-variant', 'plain')
    await expect(refs.root.current).toContainElement(canvas.getByRole('tablist', { name: 'Node settings' }))
    await expect(refs.section.current).toBe(canvas.getByRole('group', { name: 'Identity' }))
    await expect(refs.section.current).toHaveClass('sl-inspector-section', 'identity')
    await expect(refs.section.current).toHaveAttribute('data-testid', 'identity')
    await expect(refs.row.current).toBe(canvas.getByTestId('name-row'))
    await expect(refs.row.current).toHaveClass('sl-inspector-row', 'name-row')
  },
}

export const DocsDemo = docsDemo('inspector')
