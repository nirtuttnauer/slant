import type { Meta, StoryObj } from '@storybook/react-vite'
import { BarChart, Button, Slant, Stack, Text, type BarChartProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, chartTooltip, expectAnnounced, expectNoTooltip, expectTooltip } from '../../support/charts'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/BarChart',
  component: BarChart,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Sessions by hour',
    unit: 'sessions',
    data: [{ label: '9', value: 12 }, { label: '10', value: 30 }, { label: '11', value: 24 }, { label: '12', value: 8 }, { label: '13', value: 18 }, { label: '14', value: 27 }],
  },
} satisfies Meta<typeof BarChart>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const requests = [
  { id: 'ok', label: 'Succeeded', values: [120, 132, 101, 134, 90] },
  { id: 'retried', label: 'Retried', values: [22, 18, 31, 12, 25] },
  { id: 'failed', label: 'Failed', values: [4, 9, 2, 6, 3] },
]

// The plot is one tab stop, named by the label and described by the summary.
// Right and Left step without wrapping, Home and End jump, each step is
// announced, and the tooltip follows the cursor. Escape hides the tooltip;
// leaving the plot does too. (Before 0.8 each bar was its own tab stop.)
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Sessions by hour')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('6 points, 9 to 14. Highest 30 sessions at 10, lowest 8 sessions at 12.')
    await expect(canvasElement.querySelectorAll('.sl-chart-bar')).toHaveLength(6)
    await expect(chartTooltip(canvasElement)).toBeNull()
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, '912')
    await userEvent.keyboard('{ArrowLeft}')
    await expectTooltip(canvasElement, '912')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, '10, 30 sessions')
    await expectTooltip(canvasElement, '1030')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, '14, 27 sessions')
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, '1427')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, '13, 18 sessions')
    await userEvent.keyboard('{Home}')
    await expectAnnounced(canvasElement, '9, 12 sessions')
    await expect(plot).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expectNoTooltip(canvasElement)
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, '1030')
    plot.blur()
    await expectNoTooltip(canvasElement)
  },
}

// The hidden data table sits in a 1px box, so a wide table never widens the
// page: a table ignores width: 1px on itself and keeps its content's width.
export const HiddenTable: Story = {
  name: 'Hidden table',
  args: { label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests },
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table', { name: 'Requests by day: data' })
    await expect(table.parentElement).toHaveClass('sl-sr')
    await expect(table.parentElement?.getBoundingClientRect().width).toBeLessThanOrEqual(1)
    await expect(table.parentElement?.scrollWidth).toBeGreaterThan(1)
  },
}

// Hovering a bar's band shows its tooltip without moving the keyboard cursor; leaving hides it.
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelectorAll('.sl-chart-bar')[2]
    await userEvent.hover(bar)
    await expectTooltip(canvasElement, '1124')
    await waitFor(() => expect(bar.closest('.sl-chart-group')).toHaveAttribute('data-shown'))
    await userEvent.unhover(bar)
    await expectNoTooltip(canvasElement)
  },
}

// A key press takes over from a pointer resting on the plot: the tooltip
// follows the cursor the keys moved, not the bar under the pointer.
export const KeysOverHover: Story = {
  name: 'Keys over hover',
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Sessions by hour')
    await userEvent.hover(canvasElement.querySelectorAll('.sl-chart-bar')[4])
    await expectTooltip(canvasElement, '1318')
    plot.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, '10, 30 sessions')
    await expectTooltip(canvasElement, '1030')
    plot.blur()
  },
}

// Several series side by side: a legend names them, Up and Down move between
// the series in a category, and the tooltip lists every series there.
export const Grouped: Story = {
  args: { label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests, yAxis: true },
  play: async ({ canvasElement }) => {
    const legend = within(canvasElement).getByRole('list')
    await expect(within(legend).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Succeeded', 'Retried', 'Failed'])
    await expect(canvasElement.querySelectorAll('.sl-chart-bar')).toHaveLength(15)
    // Bars in a group sit side by side, in series order.
    const [first, second] = Array.from(canvasElement.querySelectorAll('.sl-chart-group')[0].querySelectorAll('.sl-chart-bar'), bar => bar.getBoundingClientRect())
    await expect(first.left).toBeLessThan(second.left)
    await expect(canvasElement.querySelectorAll('.sl-chart-value-tick').length).toBeGreaterThan(1)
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
    chartPlot(canvasElement, 'Requests by day').blur()
  },
}

// Stacked: one bar per category, the series piled in order from the
// baseline, each segment separated by a gap. The table lists every value.
export const Stacked: Story = {
  args: { label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests, variant: 'stacked', table: true },
  play: async ({ canvasElement }) => {
    const group = canvasElement.querySelectorAll('.sl-chart-group')[0]
    const [ok, retried, failed] = Array.from(group.querySelectorAll('.sl-chart-bar'), bar => bar.getBoundingClientRect())
    await expect(ok.left).toBeCloseTo(retried.left, 0)
    await expect(retried.bottom).toBeLessThan(ok.top)
    await expect(failed.bottom).toBeLessThan(retried.top)
    const table = within(canvasElement).getByRole('table', { name: 'Requests by day: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Category', 'Succeeded', 'Retried', 'Failed'])
    await expect(within(table).getByRole('row', { name: 'Wed 101 requests 31 requests 2 requests' })).toBeVisible()
    chartPlot(canvasElement, 'Requests by day').focus()
    await userEvent.keyboard('{End}{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Fri, Failed: 3 requests')
    chartPlot(canvasElement, 'Requests by day').blur()
  },
}

// Under RTL the chart stays physical: SVG never mirrors, so the first bar is
// still on the left, Right still moves to the next bar, and the axis labels
// keep their left-to-right order under the bars.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { ticks: ['9', '11', '14'] },
  render: args => <Slant dir="rtl"><BarChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const bars = Array.from(canvasElement.querySelectorAll('.sl-chart-bar'), bar => bar.getBoundingClientRect().left)
    await expect(bars).toEqual([...bars].sort((a, b) => a - b))
    const plot = chartPlot(canvasElement, 'Sessions by hour')
    plot.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, '10, 30 sessions')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, '9, 12 sessions')
    const ticks = Array.from(canvasElement.querySelectorAll('.sl-chart-tick'), tick => tick.getBoundingClientRect().left)
    await expect(ticks).toHaveLength(3)
    await expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <BarChart {...args} ref={chartRef} className="sessions-chart" data-testid="sessions" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('sessions')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'sessions-chart')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Sessions by hour'))
  },
}

// Geometry in the drawing's own units (one per pixel), before the grow-in
// animation's transform: getBBox ignores it, getBoundingClientRect doesn't.
const bbox = (element: Element) => (element as SVGGraphicsElement).getBBox()
const bars = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll('.sl-chart-bar'), bbox)
const texts = (canvasElement: HTMLElement, selector: string) => Array.from(canvasElement.querySelectorAll(selector), text => text.textContent)

// Horizontal: a row per category, top to bottom, each bar growing rightward
// from the same zero with its name at the left, and 28px per row by default.
// Up and Down walk the rows (Left and Right the series, of which there is
// one here, so they do nothing); the value axis runs along the bottom.
export const Horizontal: Story = {
  args: { orientation: 'horizontal', yAxis: true, onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const root = canvasElement.querySelector('.sl-chart')
    await expect(root).toHaveAttribute('data-orientation', 'horizontal')
    await expect(canvasElement.querySelector('.sl-chart-svg')).toHaveAttribute('height', String(6 * 28 + 18))
    const rows = bars(canvasElement)
    await expect(rows).toHaveLength(6)
    for (const [index, row] of rows.entries()) {
      await expect(row.x).toBeCloseTo(rows[0].x, 3)
      if (index) await expect(row.y).toBeGreaterThan(rows[index - 1].y + rows[index - 1].height)
    }
    await expect(rows[1].width / rows[0].width).toBeCloseTo(30 / 12, 2)
    // The names sit at the left of their rows, level with their bars.
    const names = Array.from(canvasElement.querySelectorAll('.sl-chart-row-label'), bbox)
    await expect(texts(canvasElement, '.sl-chart-row-label')).toEqual(['9', '10', '11', '12', '13', '14'])
    for (const [index, name] of names.entries()) {
      await expect(name.x + name.width).toBeLessThan(rows[index].x)
      await expect(Math.abs(name.y + name.height / 2 - (rows[index].y + rows[index].height / 2))).toBeLessThan(3)
    }
    // The value axis: round ticks under the last row.
    const ticks = Array.from(canvasElement.querySelectorAll('.sl-chart-value-tick'), bbox)
    await expect(ticks.length).toBeGreaterThan(1)
    for (const tick of ticks) await expect(tick.y).toBeGreaterThan(rows[5].y + rows[5].height)

    // The pointer: hovering a row (its name included) shows its tooltip without moving the cursor.
    const hit = canvasElement.querySelectorAll('.sl-chart-hit')[3]
    await userEvent.hover(hit)
    await expectTooltip(canvasElement, '128')
    await waitFor(() => expect(hit.closest('.sl-chart-group')).toHaveAttribute('data-shown'))
    await userEvent.unhover(hit)
    await expectNoTooltip(canvasElement)
    await expect(args.onActiveChange).not.toHaveBeenCalled()

    const plot = chartPlot(canvasElement, 'Sessions by hour')
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, '912')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, '10, 30 sessions')
    await expectTooltip(canvasElement, '1030')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await press('{ArrowRight}')
    await press('{ArrowLeft}')
    await expectTooltip(canvasElement, '1030')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(1)
    await press('{End}')
    await expectAnnounced(canvasElement, '14, 27 sessions')
    await press('{ArrowDown}')
    await expectTooltip(canvasElement, '1427')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, '13, 18 sessions')
    await press('{Home}')
    await expectAnnounced(canvasElement, '9, 12 sessions')
    await press('{Escape}')
    await expectNoTooltip(canvasElement)
    await expect(args.onActiveChange).toHaveBeenCalledTimes(4)
    plot.blur()
  },
}

// Several series lying down: each row's bars sit one under another in series
// order. Up and Down walk the categories, Left and Right the series.
export const HorizontalGrouped: Story = {
  name: 'Horizontal, grouped',
  args: { orientation: 'horizontal', label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests },
  play: async ({ canvasElement }) => {
    await expect(within(within(canvasElement).getByRole('list')).getAllByRole('listitem')).toHaveLength(3)
    const [ok, retried, failed] = Array.from(canvasElement.querySelectorAll('.sl-chart-group')[0].querySelectorAll('.sl-chart-bar'), bbox)
    await expect(retried.y).toBeGreaterThan(ok.y + ok.height)
    await expect(failed.y).toBeGreaterThan(retried.y + retried.height)
    await expect(retried.x).toBeCloseTo(ok.x, 3)
    const plot = chartPlot(canvasElement, 'Requests by day')
    plot.focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded22Retried4Failed')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Mon, Retried: 22 requests')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Tue, Retried: 18 requests')
    await press('{ArrowRight}{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, Failed: 9 requests')
    await press('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Tue, Succeeded: 132 requests')
    await waitFor(() => expect(canvasElement.querySelector('.sl-chart-tooltip-row[data-active]')).toHaveTextContent('132Succeeded'))
    await press('{End}')
    await expectAnnounced(canvasElement, 'Fri, Succeeded: 90 requests')
    plot.blur()
  },
}

// Stacked and lying down: the series pile rightward from zero, a 2px gap between.
export const HorizontalStacked: Story = {
  name: 'Horizontal, stacked',
  args: { orientation: 'horizontal', label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests, variant: 'stacked' },
  play: async ({ canvasElement }) => {
    const [ok, retried, failed] = Array.from(canvasElement.querySelectorAll('.sl-chart-group')[0].querySelectorAll('.sl-chart-bar'), bbox)
    await expect(retried.y).toBeCloseTo(ok.y, 3)
    await expect(retried.x).toBeCloseTo(ok.x + ok.width + 2, 1)
    await expect(failed.x).toBeCloseTo(retried.x + retried.width + 2, 1)
  },
}

// A name longer than about 40% of the width is cut with an ellipsis; the
// announcement, the tooltip and the table still read it whole.
const endpoints = [
  { label: 'POST /api/v2/projects/{id}/deployments/rollback', value: 420 },
  { label: 'GET /health', value: 12 },
]
export const LongNames: Story = {
  name: 'Long names',
  args: { orientation: 'horizontal', label: 'Latency by endpoint', unit: 'ms', data: endpoints },
  render: args => <div style={{ width: 360 }}><BarChart {...args} /></div>,
  play: async ({ canvasElement }) => {
    const [long, short] = texts(canvasElement, '.sl-chart-row-label')
    await expect(long).toMatch(/^POST \/api\/v2.*…$/)
    await expect(long?.length).toBeLessThan(endpoints[0].label.length)
    await expect(short).toBe('GET /health')
    await expect(bbox(canvasElement.querySelector('.sl-chart-row-label') as Element).width).toBeLessThanOrEqual(360 * 0.4)
    await expect(within(canvasElement).getByRole('rowheader', { name: endpoints[0].label })).toBeInTheDocument()
    const plot = chartPlot(canvasElement, 'Latency by endpoint')
    plot.focus()
    await expectTooltip(canvasElement, `${endpoints[0].label}420`)
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'GET /health, 12 ms')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, `${endpoints[0].label}, 420 ms`)
    plot.blur()
  },
}

// Below zero, a bar grows downward from the zero line, rounded at its data
// end, and the zero line is drawn stronger than the grid. With valueLabels, a
// negative bar's value sits under it.
const change = [{ label: 'Mon', value: 12 }, { label: 'Tue', value: -8 }, { label: 'Wed', value: 5 }, { label: 'Thu', value: -14 }, { label: 'Fri', value: 9 }]
export const Negatives: Story = {
  args: { label: 'Change in runs', unit: 'runs', data: change, yAxis: true, valueLabels: true },
  play: async ({ canvasElement }) => {
    const zero = canvasElement.querySelector('.sl-chart-zero') as SVGLineElement
    await expect(zero).not.toBeNull()
    const y = zero.y1.baseVal.value
    const drawn = bars(canvasElement)
    const marks = Array.from(canvasElement.querySelectorAll('.sl-chart-bar'))
    for (const [index, datum] of change.entries()) {
      if (datum.value > 0) {
        await expect(Math.abs(drawn[index].y + drawn[index].height - y)).toBeLessThanOrEqual(1)
        await expect(marks[index]).not.toHaveAttribute('data-negative')
      } else {
        await expect(Math.abs(drawn[index].y - y)).toBeLessThanOrEqual(1)
        await expect(marks[index]).toHaveAttribute('data-negative')
      }
    }
    await expect(drawn[3].height / drawn[1].height).toBeCloseTo(14 / 8, 2)
    const gridline = canvasElement.querySelector('.sl-chart-gridline:not([data-zero])') as Element
    await expect(getComputedStyle(zero).stroke).not.toBe(getComputedStyle(gridline).stroke)
    // Each value label sits past its bar's end: above a positive bar, under a negative one.
    const labels = Array.from(canvasElement.querySelectorAll('.sl-chart-value-label'), bbox)
    await expect(texts(canvasElement, '.sl-chart-value-label')).toEqual(['12', '-8', '5', '-14', '9'])
    await expect(labels[0].y + labels[0].height).toBeLessThanOrEqual(drawn[0].y)
    await expect(labels[1].y).toBeGreaterThanOrEqual(drawn[1].y + drawn[1].height)
    const plot = chartPlot(canvasElement, 'Change in runs')
    await expect(plot).toHaveAccessibleDescription('5 points, Mon to Fri. Highest 12 runs at Mon, lowest -14 runs at Thu.')
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, -8 runs')
    plot.blur()
  },
}

// Lying down, a negative bar grows leftward from zero.
export const NegativesHorizontal: Story = {
  name: 'Negatives, horizontal',
  args: { orientation: 'horizontal', label: 'Change in runs', unit: 'runs', data: change, yAxis: true },
  play: async ({ canvasElement }) => {
    const x = (canvasElement.querySelector('.sl-chart-zero') as SVGLineElement).x1.baseVal.value
    const drawn = bars(canvasElement)
    for (const [index, datum] of change.entries()) {
      if (datum.value > 0) await expect(Math.abs(drawn[index].x - x)).toBeLessThanOrEqual(1)
      else await expect(Math.abs(drawn[index].x + drawn[index].width - x)).toBeLessThanOrEqual(1)
    }
    // The bars below zero stay clear of the names.
    const names = Array.from(canvasElement.querySelectorAll('.sl-chart-row-label'), bbox)
    await expect(drawn[3].x).toBeGreaterThan(Math.max(...names.map(name => name.x + name.width)))
  },
}

// Whiskers: a hairline from low to high with caps, across the bar's centre.
// The tooltip, the table and the announcement read the value, then the interval.
const models = [
  { label: 'Model A', value: 0.82, low: 0.78, high: 0.86 },
  { label: 'Model B', value: 0.74, low: 0.69, high: 0.8 },
  { label: 'Model C', value: 0.61, low: 0.52, high: 0.7 },
  { label: 'Model D', value: 0.55 },
]
const accuracy = { label: 'Accuracy by model', data: models, format: (value: number) => value.toFixed(2) }
export const Whiskers: Story = {
  render: () => <BarChart {...accuracy} yAxis table />,
  play: async ({ canvasElement }) => {
    const whiskers = Array.from(canvasElement.querySelectorAll('.sl-chart-whisker'), bbox)
    await expect(whiskers).toHaveLength(3)
    const drawn = bars(canvasElement)
    for (const [index, whisker] of whiskers.entries()) {
      await expect(whisker.y).toBeLessThan(drawn[index].y)
      await expect(whisker.y + whisker.height).toBeGreaterThan(drawn[index].y)
      await expect(Math.abs(whisker.x + whisker.width / 2 - (drawn[index].x + drawn[index].width / 2))).toBeLessThanOrEqual(1)
    }
    const table = within(canvasElement).getByRole('table', { name: 'Accuracy by model: data' })
    await expect(within(table).getByRole('row', { name: 'Model A 0.82, 0.78 to 0.86' })).toBeVisible()
    await expect(within(table).getByRole('row', { name: 'Model D 0.55' })).toBeVisible()
    const plot = chartPlot(canvasElement, 'Accuracy by model')
    plot.focus()
    await expectTooltip(canvasElement, 'Model A0.82, 0.78 to 0.86')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Model B, 0.74, 0.69 to 0.80')
    await press('{End}')
    await expectAnnounced(canvasElement, 'Model D, 0.55')
    plot.blur()
  },
}

// With several series, ChartSeries.intervals carries the whiskers, and the
// scale reaches the highest interval end, not only the highest value.
export const WhiskersGrouped: Story = {
  name: 'Whiskers, grouped',
  args: {
    label: 'Latency by day', unit: 'ms', data: undefined, categories: ['Mon', 'Tue', 'Wed'], yAxis: true, series: [
      { id: 'p50', label: 'p50', values: [120, 132, 101], intervals: [[104, 151], [118, 260], null] },
      { id: 'p95', label: 'p95', values: [248, 231, 226], intervals: [[220, 340], null, [200, 240]] },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.sl-chart-whisker')).toHaveLength(4)
    // The values alone top out at 248, whose nice axis ends at 300; the whisker's 340 takes it to 400.
    await expect(texts(canvasElement, '.sl-chart-value-tick').at(-1)).toBe('400')
    const plot = chartPlot(canvasElement, 'Latency by day')
    plot.focus()
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Mon, p95: 248 ms, 220 to 340')
    await press('{ArrowRight}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Tue, p50: 132 ms, 118 to 260')
    await waitFor(() => expect(canvasElement.querySelector('.sl-chart-tooltip-row[data-active]')).toHaveTextContent('132, 118 to 260p50'))
    plot.blur()
  },
}

// Horizontal whiskers run along the row, through the bar's middle.
export const WhiskersHorizontal: Story = {
  name: 'Whiskers, horizontal',
  render: () => <BarChart {...accuracy} orientation="horizontal" valueLabels />,
  play: async ({ canvasElement }) => {
    const whiskers = Array.from(canvasElement.querySelectorAll('.sl-chart-whisker'), bbox)
    const drawn = bars(canvasElement)
    for (const [index, whisker] of whiskers.entries()) {
      await expect(whisker.x + whisker.width).toBeGreaterThan(drawn[index].x + drawn[index].width)
      await expect(Math.abs(whisker.y + whisker.height / 2 - (drawn[index].y + drawn[index].height / 2))).toBeLessThanOrEqual(1)
    }
    // A value label clears its whisker too.
    const labels = Array.from(canvasElement.querySelectorAll('.sl-chart-value-label'), bbox)
    await expect(labels).toHaveLength(4)
    await expect(labels[0].x).toBeGreaterThan(whiskers[0].x + whiskers[0].width)
  },
}

// valueLabels: each bar's formatted value, above it when upright and past its
// end when lying down, where it fits. Stacked, each stack's total.
export const ValueLabels: Story = {
  name: 'Value labels',
  args: { valueLabels: true },
  play: async ({ canvasElement }) => {
    await expect(texts(canvasElement, '.sl-chart-value-label')).toEqual(['12', '30', '24', '8', '18', '27'])
    const drawn = bars(canvasElement)
    const labels = Array.from(canvasElement.querySelectorAll('.sl-chart-value-label'), bbox)
    for (const [index, text] of labels.entries()) {
      await expect(text.y + text.height).toBeLessThanOrEqual(drawn[index].y)
      await expect(Math.abs(text.x + text.width / 2 - (drawn[index].x + drawn[index].width / 2))).toBeLessThan(1)
      await expect(text.y).toBeGreaterThanOrEqual(0)
    }
  },
}

export const ValueLabelsHorizontal: Story = {
  name: 'Value labels, horizontal',
  args: { valueLabels: true, orientation: 'horizontal', label: 'Requests by day', unit: 'requests', data: undefined, categories: days, series: requests, variant: 'stacked' },
  play: async ({ canvasElement }) => {
    await expect(texts(canvasElement, '.sl-chart-value-label')).toEqual(['146', '159', '134', '152', '118'])
    const groups = canvasElement.querySelectorAll('.sl-chart-group')
    const width = Number(canvasElement.querySelector('.sl-chart-svg')?.getAttribute('viewBox')?.split(' ')[2])
    for (const group of groups) {
      const stackEnd = Math.max(...Array.from(group.querySelectorAll('.sl-chart-bar'), bar => bbox(bar).x + bbox(bar).width))
      const text = bbox(group.querySelector('.sl-chart-value-label') as Element)
      await expect(text.x).toBeGreaterThan(stackEnd)
      await expect(text.x + text.width).toBeLessThanOrEqual(width)
    }
  },
}

// Under RTL a horizontal chart stays physical too: the names stay at the
// left, the bars grow rightward, and Down still moves to the next row.
export const HorizontalRightToLeft: Story = {
  name: 'Horizontal, right to left',
  args: { orientation: 'horizontal', yAxis: true },
  render: args => <Slant dir="rtl"><BarChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const names = Array.from(canvasElement.querySelectorAll('.sl-chart-row-label'), name => name.getBoundingClientRect())
    const marks = Array.from(canvasElement.querySelectorAll('.sl-chart-bar'), bar => bar.getBoundingClientRect())
    for (const [index, name] of names.entries()) {
      await expect(name.right).toBeLessThan(marks[index].left)
      await expect(marks[index].left).toBeCloseTo(marks[0].left, 0)
    }
    const ticks = Array.from(canvasElement.querySelectorAll('.sl-chart-value-tick'), tick => tick.getBoundingClientRect().left)
    await expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
    const plot = chartPlot(canvasElement, 'Sessions by hour')
    plot.focus()
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, '10, 30 sessions')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, '9, 12 sessions')
    plot.blur()
  },
}

// Controlled: the cursor is `active`, moved by the keys through
// onActiveChange and by anything else that sets it.
function ControlledBars(args: BarChartProps) {
  const [active, setActive] = useState(2)
  return <Stack gap={10}>
    <BarChart {...args} active={active} onActiveChange={setActive} />
    <Text data-testid="active">{`Row ${active}`}</Text>
    <Button size="sm" onClick={() => setActive(0)}>First row</Button>
  </Stack>
}
export const Controlled: Story = {
  args: { orientation: 'horizontal' },
  render: args => <ControlledBars {...args} />,
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Sessions by hour')
    plot.focus()
    await expectTooltip(canvasElement, '1124')
    await press('{ArrowDown}')
    await waitFor(() => expect(within(canvasElement).getByTestId('active')).toHaveTextContent('Row 3'))
    await expectTooltip(canvasElement, '128')
    await realClick(within(canvasElement).getByRole('button', { name: 'First row' }))
    await waitFor(() => expect(within(canvasElement).getByTestId('active')).toHaveTextContent('Row 0'))
    plot.focus()
    await expectTooltip(canvasElement, '912')
    plot.blur()
  },
}

export const DocsDemo = docsDemo('bar-chart')
