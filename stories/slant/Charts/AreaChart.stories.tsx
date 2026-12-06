import type { Meta, StoryObj } from '@storybook/react-vite'
import { AreaChart, Slant } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, chartTooltip, expectAnnounced, expectNoTooltip, expectTooltip } from '../../support/charts'
import { docsDemo, slantStory } from '../../support/slant'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const perDay = [120, 132, 101, 134, 90, 46, 58]

const meta = {
  title: 'Slant/Charts/AreaChart',
  component: AreaChart,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Requests per day',
    unit: 'requests',
    data: days.map((label, index) => ({ label, value: perDay[index] })),
  },
} satisfies Meta<typeof AreaChart>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const requests = [
  { id: 'ok', label: 'Succeeded', values: [120, 132, 101, 134, 90, 46, 58] },
  { id: 'retried', label: 'Retried', values: [22, 18, 31, 12, 25, 8, 10] },
  { id: 'failed', label: 'Failed', values: [4, 9, 2, 6, 3, 1, 2] },
]
const marks = (canvasElement: HTMLElement, selector: string) => Array.from(canvasElement.querySelectorAll<SVGElement>(selector))
const markColor = (element: Element | null) => (element as SVGElement | null)?.style.getPropertyValue('--sl-chart-mark')
// The shown dot of each series, by series, top edges in screen pixels.
const shownTops = (canvasElement: HTMLElement) => marks(canvasElement, '.sl-chart-dot[data-shown]')
  .sort((a, b) => Number(a.dataset.series) - Number(b.dataset.series))
  .map(dot => dot.getBoundingClientRect().top)

// One tab stop, walked like LineChart: Right and Left without wrapping, Home
// and End, each step announced, the tooltip following. One series fills its
// area in the accent under its line.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Requests per day')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('7 points, Mon to Sun. Highest 134 requests at Thu, lowest 46 requests at Sat.')
    await expect(marks(canvasElement, '.sl-chart-area')).toHaveLength(1)
    await expect(markColor(canvasElement.querySelector('.sl-chart-area'))).toBe('var(--sl-accent)')
    await expect(marks(canvasElement, '.sl-chart-line')).toHaveLength(1)
    await expect(canvasElement.querySelector('[data-kind="area"]')).not.toHaveAttribute('data-variant')
    await expect(chartTooltip(canvasElement)).toBeNull()
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, 'Mon120')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, 132 requests')
    await expectTooltip(canvasElement, 'Tue132')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Sun, 58 requests')
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, 'Sun58')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Sat, 46 requests')
    await userEvent.keyboard('{Home}')
    await expectAnnounced(canvasElement, 'Mon, 120 requests')
    await userEvent.keyboard('{Escape}')
    await expectNoTooltip(canvasElement)
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, 'Tue132')
    plot.blur()
    await expectNoTooltip(canvasElement)
  },
}

// Several series overlap by default: each area fills down to the zero line,
// so they cross freely. A legend names them with block keys, Up and Down move
// between the series, and the tooltip lists them all.
export const Series: Story = {
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests },
  play: async ({ canvasElement }) => {
    const legend = within(canvasElement).getByRole('list')
    await expect(within(legend).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Succeeded', 'Retried', 'Failed'])
    await expect(legend.querySelector('.sl-chart-key')).toHaveAttribute('data-shape', 'rect')
    await expect(canvasElement.querySelector('[data-kind="area"]')).toHaveAttribute('data-variant', 'overlap')
    await expect(marks(canvasElement, '.sl-chart-area').map(markColor)).toEqual(['var(--sl-chart-1)', 'var(--sl-chart-2)', 'var(--sl-chart-3)'])
    // Every fill sits under every line.
    const [lastArea] = marks(canvasElement, '.sl-chart-area').slice(-1)
    await expect(lastArea.compareDocumentPosition(marks(canvasElement, '.sl-chart-line')[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    chartPlot(canvasElement, 'Requests by day').focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded22Retried4Failed')
    await userEvent.keyboard('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Mon, Retried: 22 requests')
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, Retried: 18 requests')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Tue, Failed: 9 requests')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Tue, Succeeded: 132 requests')
    await waitFor(() => expect(canvasElement.querySelector('.sl-chart-tooltip-row[data-active]')).toHaveTextContent('132Succeeded'))
    // Overlapping, each series is drawn at its own value: Failed sits lowest.
    const [ok, retried, failed] = shownTops(canvasElement)
    await expect(ok).toBeLessThan(retried)
    await expect(retried).toBeLessThan(failed)
    chartPlot(canvasElement, 'Requests by day').blur()
  },
}

// Stacked: each series sits on the ones before it, so the top line is the
// total. The tooltip, the table and the announcements still give each
// series' own value.
export const Stacked: Story = {
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests, variant: 'stacked', table: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-kind="area"]')).toHaveAttribute('data-variant', 'stacked')
    const plot = chartPlot(canvasElement, 'Requests by day')
    plot.focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded22Retried4Failed')
    // Piled from the baseline in series order: Failed is on top.
    const [ok, retried, failed] = shownTops(canvasElement)
    await expect(failed).toBeLessThan(retried)
    await expect(retried).toBeLessThan(ok)
    // Each band is as tall as its own value: on Tue, Retried (18) is twice Failed (9).
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, Succeeded: 132 requests')
    const [tueOk, tueRetried, tueFailed] = shownTops(canvasElement)
    await expect((tueOk - tueRetried) / (tueRetried - tueFailed)).toBeCloseTo(2, 1)
    const table = within(canvasElement).getByRole('table', { name: 'Requests by day: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Category', 'Succeeded', 'Retried', 'Failed'])
    await expect(within(table).getByRole('row', { name: 'Wed 101 requests 31 requests 2 requests' })).toBeVisible()
    await userEvent.keyboard('{End}{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Sun, Failed: 2 requests')
    await expectTooltip(canvasElement, 'Sun58Succeeded10Retried2Failed')
    plot.blur()
  },
}

// Hovering a category's column shows every series there, without moving the
// keyboard cursor or speaking; leaving the plot hides it.
export const Hover: Story = {
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests, variant: 'stacked', onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const columns = marks(canvasElement, '.sl-chart-hit')
    await expect(columns).toHaveLength(7)
    await userEvent.hover(columns[2])
    await expectTooltip(canvasElement, 'Wed101Succeeded31Retried2Failed')
    await waitFor(() => expect(columns[2]).toHaveAttribute('data-shown'))
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).not.toBeNull()
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).not.toHaveTextContent('Wed')
    await userEvent.unhover(columns[2])
    await expectNoTooltip(canvasElement)
  },
}

// A null breaks the line and the area under it: one run of fill per stretch
// of values, and a dot on a point the gaps leave alone.
export const Gaps: Story = {
  args: { data: days.map((label, index) => ({ label, value: [120, 132, null, 134, 90, null, 58][index] })) },
  play: async ({ canvasElement }) => {
    const area = canvasElement.querySelector('.sl-chart-area')
    await expect(area?.getAttribute('d')?.match(/M/g)).toHaveLength(3)
    await expect(canvasElement.querySelector('.sl-chart-line')?.getAttribute('d')?.match(/M/g)).toHaveLength(3)
    // Sun stands alone, and ends the line.
    await expect(marks(canvasElement, '.sl-chart-dot')).toHaveLength(1)
    const plot = chartPlot(canvasElement, 'Requests per day')
    plot.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expectAnnounced(canvasElement, 'Wed, no value')
    await expectTooltip(canvasElement, 'Wedno value')
    plot.blur()
  },
}

// Under RTL the chart stays physical: the first point is still on the left
// and Right still moves to the next one.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { ticks: ['Mon', 'Thu', 'Sun'], markers: true },
  render: args => <Slant dir="rtl"><AreaChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const dots = marks(canvasElement, '.sl-chart-dot').map(dot => dot.getBoundingClientRect().left)
    await expect(dots).toHaveLength(7)
    await expect(dots).toEqual([...dots].sort((a, b) => a - b))
    const plot = chartPlot(canvasElement, 'Requests per day')
    plot.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, 132 requests')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Mon, 120 requests')
    const ticks = marks(canvasElement, '.sl-chart-tick').map(tick => tick.getBoundingClientRect().left)
    await expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <AreaChart {...args} ref={chartRef} className="requests-chart" data-testid="requests" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('requests')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'requests-chart')
    await expect(root).toHaveAttribute('data-kind', 'area')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Requests per day'))
  },
}

export const DocsDemo = docsDemo('area-chart')
