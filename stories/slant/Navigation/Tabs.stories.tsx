import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Slant, Tabs, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const items = [
  { id: 'overview', label: 'Overview', content: <Text>What the project is.</Text> },
  { id: 'activity', label: 'Activity', content: <Text>What changed this week.</Text> },
  { id: 'settings', label: 'Settings', content: <Text>Who can see it.</Text> },
]

const meta = {
  title: 'Slant/Navigation/Tabs',
  component: Tabs,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Project sections',
    onValueChange: fn(),
    items,
  },
} satisfies Meta<typeof Tabs>
export default meta
type Story = StoryObj<typeof meta>

// The indicator's measured box, as the list wrote it, and the tab it should sit on.
const indicatorIn = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-tab-indicator') as HTMLElement
const box = (indicator: HTMLElement, axis: 'x' | 'y') => axis === 'x'
  ? [indicator.style.getPropertyValue('--x'), indicator.style.getPropertyValue('--w')]
  : [indicator.style.getPropertyValue('--y'), indicator.style.getPropertyValue('--h')]
const tabBox = (tab: HTMLElement, axis: 'x' | 'y') => axis === 'x'
  ? [`${tab.offsetLeft}px`, `${tab.offsetWidth}px`]
  : [`${tab.offsetTop}px`, `${tab.offsetHeight}px`]

export const Playground: Story = {}

// Automatic activation: the arrows select as they move, Home and End jump.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const overview = canvas.getByRole('tab', { name: 'Overview' })
    await expect(overview).toHaveAttribute('aria-selected', 'true')
    overview.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('activity')
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('What changed this week.')
    await userEvent.keyboard('{End}')
    await expect(canvas.getByRole('tab', { name: 'Settings' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(overview).toHaveAttribute('aria-selected', 'true')
  },
}

// The arrows wrap at both ends, moving focus and selection together.
export const ArrowsWrap: Story = {
  name: 'Arrows wrap',
  play: async ({ canvasElement, args }) => {
    const tablist = within(canvasElement).getByRole('tablist', { name: 'Project sections' })
    const tab = (name: string) => within(tablist).getByRole('tab', { name })
    tab('Overview').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Settings')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Settings')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('settings')
    await userEvent.keyboard('{ArrowRight}')
    await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Overview')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('overview')
  },
}

// A click selects; only the selected tab is in the tab order. Every tab has a
// panel, labelled by and controlled from its tab; all stay mounted and the
// unselected ones are hidden, so only the selected one is exposed.
export const ClickAndPanel: Story = {
  name: 'Click and panel',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tabStops = () => canvas.getAllByRole('tab').filter(tab => tab.tabIndex === 0)
    await expect(tabStops()).toEqual([canvas.getByRole('tab', { name: 'Overview' })])
    const settings = canvas.getByRole('tab', { name: 'Settings' })
    await userEvent.click(settings)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('settings')
    await expect(settings).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'false')
    await expect(tabStops()).toEqual([settings])
    const panels = canvas.getAllByRole('tabpanel')
    await expect(panels).toHaveLength(1)
    await expect(canvas.getByRole('tabpanel', { name: 'Settings' })).toHaveTextContent('Who can see it.')
    await expect(panels[0]).toHaveAttribute('aria-labelledby', settings.id)
    await expect(settings).toHaveAttribute('aria-controls', panels[0].id)
    await expect(panels[0]).toHaveAttribute('tabindex', '0')
    const mounted = canvas.getAllByRole('tabpanel', { hidden: true })
    await expect(mounted).toHaveLength(3)
    await expect(mounted.filter(panel => panel.hidden)).toHaveLength(2)
    await expect(panels[0]).not.toHaveAttribute('hidden')
    for (const tab of canvas.getAllByRole('tab')) {
      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '')
      await expect(panel).toHaveAttribute('aria-labelledby', tab.id)
    }
  },
}

const refs = {
  root: createRef<HTMLDivElement>(),
  list: createRef<HTMLDivElement>(),
  tab: createRef<HTMLButtonElement>(),
  panel: createRef<HTMLDivElement>(),
}

// The compound form, for rich tabs: Tabs.List, Tabs.Tab and Tabs.Panel, each
// forwarding its ref. Without a defaultValue the first enabled tab is selected.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ onValueChange }) => <Tabs ref={refs.root} onValueChange={onValueChange}>
    <Tabs.List ref={refs.list} label="Project sections">
      <Tabs.Tab value="overview">Overview</Tabs.Tab>
      <Tabs.Tab ref={refs.tab} value="activity">Activity <Badge mono>3</Badge></Tabs.Tab>
      <Tabs.Tab value="settings">Settings</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="overview"><Text>What the project is.</Text></Tabs.Panel>
    <Tabs.Panel ref={refs.panel} value="activity"><Text>What changed this week.</Text></Tabs.Panel>
    <Tabs.Panel value="settings"><Text>Who can see it.</Text></Tabs.Panel>
  </Tabs>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const overview = canvas.getByRole('tab', { name: 'Overview' })
    const activity = canvas.getByRole('tab', { name: 'Activity 3' })
    await expect(overview).toHaveAttribute('aria-selected', 'true')
    await expect(overview).toHaveAttribute('tabindex', '0')
    await expect(canvas.getByRole('tabpanel', { name: 'Overview' })).toHaveTextContent('What the project is.')
    await expect(canvas.getAllByRole('tabpanel', { hidden: true })).toHaveLength(3)
    await expect(args.onValueChange).not.toHaveBeenCalled()

    await userEvent.click(activity)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('activity')
    await expect(canvas.getByRole('tabpanel', { name: 'Activity 3' })).toHaveTextContent('What changed this week.')
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('tab', { name: 'Settings' })).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('settings')

    await expect(refs.root.current).toHaveClass('sl-tabs')
    await expect(refs.list.current).toBe(canvas.getByRole('tablist', { name: 'Project sections' }))
    await expect(refs.tab.current).toBe(activity)
    await expect(refs.panel.current).toHaveAttribute('aria-labelledby', activity.id)
  },
}

// Vertical: a column of tabs beside the panel, walked with up and down (left
// and right do nothing); the indicator runs down the inline-start edge.
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tablist = canvas.getByRole('tablist', { name: 'Project sections' })
    const tab = (name: string) => canvas.getByRole('tab', { name })
    await expect(tablist).toHaveAttribute('aria-orientation', 'vertical')
    await expect(tab('Activity').offsetTop).toBeGreaterThan(tab('Overview').offsetTop)
    tab('Overview').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tab('Activity')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Activity')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('activity')
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('What changed this week.')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Activity')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(box(indicatorIn(canvasElement), 'y')).toEqual(tabBox(tab('Activity'), 'y')))
    const bar = indicatorIn(canvasElement).getBoundingClientRect(), list = tablist.getBoundingClientRect()
    await expect(Math.abs(bar.left - list.left)).toBeLessThanOrEqual(1)
    await expect(bar.width).toBe(2)
    await expect(canvas.getByRole('tabpanel').getBoundingClientRect().left).toBeGreaterThanOrEqual(list.right)
    await userEvent.keyboard('{ArrowUp}')
    await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowUp}')
    await expect(tab('Settings')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('settings')
  },
}

// Right to left: the tabs run from the right, so ArrowLeft moves forward and
// ArrowRight back, and the indicator still sits under the selected tab.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Tabs {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tab = (name: string) => canvas.getByRole('tab', { name })
    await expect(tab('Activity').getBoundingClientRect().left).toBeLessThan(tab('Overview').getBoundingClientRect().left)
    tab('Overview').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Activity')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Activity')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('activity')
    await waitFor(() => expect(box(indicatorIn(canvasElement), 'x')).toEqual(tabBox(tab('Activity'), 'x')))
    await userEvent.keyboard('{ArrowRight}')
    await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('overview')
  },
}

// A disabled tab can't be chosen: the arrows, Home and End step over it, and
// its panel stays hidden.
export const DisabledTab: Story = {
  name: 'Disabled tab',
  args: { items: items.map(item => item.id === 'activity' ? { ...item, disabled: true } : item) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tab = (name: string) => canvas.getByRole('tab', { name })
    await expect(tab('Activity')).toBeDisabled()
    tab('Overview').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tab('Settings')).toHaveAttribute('aria-selected', 'true')
    await expect(tab('Settings')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Overview')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('activity')
    await expect(tab('Activity')).toHaveAttribute('aria-selected', 'false')
    await expect(document.getElementById(tab('Activity').getAttribute('aria-controls') ?? '')).toHaveAttribute('hidden')
  },
}

// The indicator follows the selected tab when a label changes size without a
// React render (a web font landing, say): the list observes every tab.
export const IndicatorResize: Story = {
  name: 'Indicator follows a resize',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const indicator = indicatorIn(canvasElement)
    const overview = canvas.getByRole('tab', { name: 'Overview' })
    const activity = canvas.getByRole('tab', { name: 'Activity' })
    await userEvent.click(activity)
    await waitFor(() => expect(box(indicator, 'x')).toEqual(tabBox(activity, 'x')))
    const before = activity.offsetWidth
    activity.textContent = 'Activity this week'
    await expect(activity.offsetWidth).toBeGreaterThan(before)
    await waitFor(() => expect(box(indicator, 'x')).toEqual(tabBox(activity, 'x')))
    await waitFor(() => expect(indicator.offsetWidth).toBe(activity.offsetWidth))
    // A tab before it grows: the selected tab moves without resizing.
    const left = activity.offsetLeft
    overview.textContent = 'Overview of the project'
    await expect(activity.offsetLeft).toBeGreaterThan(left)
    await waitFor(() => expect(box(indicator, 'x')).toEqual(tabBox(activity, 'x')))
  },
}

export const DocsDemo = docsDemo('tabs')
