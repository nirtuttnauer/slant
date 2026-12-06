import type { Meta, StoryObj } from '@storybook/react-vite'
import { LineChart, type LineChartProps, Slant } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, chartTooltip, expectAnnounced, expectNoTooltip, expectTooltip } from '../../support/charts'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const perDay = [120, 132, 101, 134, 90, 46, 58]

const meta = {
  title: 'Slant/Charts/LineChart',
  component: LineChart,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Requests per day',
    unit: 'requests',
    data: days.map((label, index) => ({ label, value: perDay[index] })),
  },
} satisfies Meta<typeof LineChart>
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

// The plot is one tab stop, named by the label and described by the summary.
// Right and Left step without wrapping, Home and End jump, each step is
// announced, and the tooltip, a crosshair and the shown dot follow the
// cursor. Escape hides the tooltip; leaving the plot does too.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Requests per day')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('7 points, Mon to Sun. Highest 134 requests at Thu, lowest 46 requests at Sat.')
    // One series: one line in the accent, a dot only on its last point, and no legend.
    await expect(marks(canvasElement, '.sl-chart-line')).toHaveLength(1)
    await expect(markColor(canvasElement.querySelector('.sl-chart-series'))).toBe('var(--sl-accent)')
    await expect(marks(canvasElement, '.sl-chart-dot')).toHaveLength(1)
    await expect(within(canvasElement).queryByRole('list')).toBeNull()
    await expect(chartTooltip(canvasElement)).toBeNull()
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).toBeNull()
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, 'Mon120')
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).not.toBeNull()
    await expect(canvasElement.querySelector('.sl-chart-dot[data-shown]')).toHaveAttribute('data-cursor')
    await userEvent.keyboard('{ArrowLeft}')
    await expectTooltip(canvasElement, 'Mon120')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, 132 requests')
    await expectTooltip(canvasElement, 'Tue132')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    // Up and Down have no other series to move to.
    await userEvent.keyboard('{ArrowDown}{ArrowUp}')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Sun, 58 requests')
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, 'Sun58')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Sat, 46 requests')
    await userEvent.keyboard('{Home}')
    await expectAnnounced(canvasElement, 'Mon, 120 requests')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(0)
    await expect(plot).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expectNoTooltip(canvasElement)
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).toBeNull()
    await userEvent.keyboard('{ArrowRight}')
    await expectTooltip(canvasElement, 'Tue132')
    plot.blur()
    await expectNoTooltip(canvasElement)
  },
}

// Several series: a legend names them with line keys, each line takes its
// colour slot, Up and Down move between the series at a category, and the
// tooltip lists every series there with the cursor's row marked.
export const Series: Story = {
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests },
  play: async ({ canvasElement }) => {
    const legend = within(canvasElement).getByRole('list')
    await expect(within(legend).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Succeeded', 'Retried', 'Failed'])
    await expect(legend.querySelector('.sl-chart-key')).toHaveAttribute('data-shape', 'line')
    await expect(marks(canvasElement, '.sl-chart-line')).toHaveLength(3)
    await expect(marks(canvasElement, '.sl-chart-series').map(markColor)).toEqual(['var(--sl-chart-1)', 'var(--sl-chart-2)', 'var(--sl-chart-3)'])
    await expect(chartPlot(canvasElement, 'Requests by day')).toHaveAccessibleDescription(
      '7 points, Mon to Sun. Succeeded: highest 134 requests at Thu, lowest 46 requests at Sat. Retried: highest 31 requests at Wed, lowest 8 requests at Sat. Failed: highest 9 requests at Tue, lowest 1 requests at Sat.')
    chartPlot(canvasElement, 'Requests by day').focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded22Retried4Failed')
    await expect(marks(canvasElement, '.sl-chart-dot[data-shown]')).toHaveLength(3)
    await userEvent.keyboard('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Mon, Retried: 22 requests')
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, Retried: 18 requests')
    await waitFor(() => expect(canvasElement.querySelector('.sl-chart-dot[data-cursor]')).toHaveAttribute('data-series', '1'))
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Tue, Failed: 9 requests')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Tue, Succeeded: 132 requests')
    await waitFor(() => expect(canvasElement.querySelector('.sl-chart-tooltip-row[data-active]')).toHaveTextContent('132Succeeded'))
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Sun, Succeeded: 58 requests')
    chartPlot(canvasElement, 'Requests by day').blur()
  },
}

// Hovering anywhere in a category's column shows every series' value there,
// with the crosshair, without moving the keyboard cursor or speaking.
// Leaving the plot hides it.
export const Hover: Story = {
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests, onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const columns = marks(canvasElement, '.sl-chart-hit')
    await expect(columns).toHaveLength(7)
    // The columns meet at the midpoints between categories, left to right.
    const boxes = columns.map(column => column.getBoundingClientRect())
    for (let index = 1; index < boxes.length; index++) await expect(boxes[index].left).toBeCloseTo(boxes[index - 1].right, 0)
    await userEvent.hover(columns[3])
    await expectTooltip(canvasElement, 'Thu134Succeeded12Retried6Failed')
    await waitFor(() => expect(columns[3]).toHaveAttribute('data-shown'))
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).not.toBeNull()
    await expect(marks(canvasElement, '.sl-chart-dot[data-shown]')).toHaveLength(3)
    // A hovered column picks no series, and nothing is said.
    await expect(canvasElement.querySelector('.sl-chart-tooltip-row[data-active]')).toBeNull()
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).not.toHaveTextContent('Thu')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await userEvent.hover(columns[5])
    await expectTooltip(canvasElement, 'Sat46Succeeded8Retried1Failed')
    await userEvent.unhover(columns[5])
    await expectNoTooltip(canvasElement)
  },
}

// A null value breaks the line. A point the gaps leave alone gets a dot, as
// the last point always does, and the walk and the table read the gap as
// "no value". The summary skips it.
export const Gaps: Story = {
  args: { data: days.map((label, index) => ({ label, value: [120, null, 101, null, 90, 46, 58][index] })), table: true },
  play: async ({ canvasElement }) => {
    const line = canvasElement.querySelector('.sl-chart-line')
    await expect(line?.getAttribute('d')?.match(/M/g)).toHaveLength(3)
    // Mon and Wed stand alone; Sun ends the line.
    await expect(marks(canvasElement, '.sl-chart-dot')).toHaveLength(3)
    const plot = chartPlot(canvasElement, 'Requests per day')
    await expect(plot).toHaveAccessibleDescription('7 points, Mon to Sun. Highest 120 requests at Mon, lowest 46 requests at Sat.')
    const table = within(canvasElement).getByRole('table', { name: 'Requests per day: data' })
    await expect(within(table).getByRole('row', { name: 'Tue no value' })).toBeVisible()
    plot.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Tue, no value')
    await expectTooltip(canvasElement, 'Tueno value')
    // No value, no dot: the crosshair alone marks the category.
    await expect(canvasElement.querySelector('.sl-chart-dot[data-shown]')).toBeNull()
    await expect(canvasElement.querySelector('.sl-chart-crosshair')).not.toBeNull()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Wed, 101 requests')
    plot.blur()
  },
}

// `markers` puts a dot on every point; `yAxis={false}` drops the value axis.
export const Markers: Story = {
  args: { markers: true, yAxis: false },
  play: async ({ canvasElement }) => {
    await expect(marks(canvasElement, '.sl-chart-dot')).toHaveLength(7)
    await expect(canvasElement.querySelector('.sl-chart-value-tick')).toBeNull()
    await expect(canvasElement.querySelector('.sl-chart-gridline')).toBeNull()
  },
}

// Under RTL the chart stays physical: SVG never mirrors, so the first point
// is still on the left, Right still moves to the next one, and the axis
// labels keep their left-to-right order under the line.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { ticks: ['Mon', 'Thu', 'Sun'], markers: true },
  render: args => <Slant dir="rtl"><LineChart {...args} /></Slant>,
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
    await expect(ticks).toHaveLength(3)
    await expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <LineChart {...args} ref={chartRef} className="requests-chart" data-testid="requests" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('requests')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'requests-chart')
    await expect(root).toHaveAttribute('data-kind', 'line')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Requests per day'))
  },
}

// Numeric x: training loss against step, unevenly spaced.
const steps = [0, 50, 100, 200, 400, 800, 1600]
const loss = [
  { id: 'train', label: 'Train', values: [2.41, 1.92, 1.63, 1.31, 1.02, 0.84, 0.71] },
  { id: 'eval', label: 'Eval', values: [2.45, 2.01, 1.74, 1.46, 1.21, 1.08, 1.03] },
]
const thousands = (value: number) => value.toLocaleString('en')
const centre = (element: Element) => { const box = element.getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 } }
const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const readout = (canvasElement: HTMLElement, axis: 'x' | 'y') => canvasElement.querySelector<HTMLElement>(`.sl-chart-readout[data-axis="${axis}"]`)
const legendButtons = (canvasElement: HTMLElement) => within(within(canvasElement).getByRole('group', { name: 'Show series' })).getAllByRole('button')

// A real pointer move to a point inside an element, from the browser itself
// in the vitest run (Playwright's mouse); in Storybook's UI, a synthetic one.
async function hoverAt(element: Element, x: number, y: number) {
  if (!inVitest()) {
    const box = element.getBoundingClientRect()
    return userEvent.pointer({ target: element, coords: { clientX: box.left + x, clientY: box.top + y } })
  }
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element, { position: { x, y } })
}

// With `x`, the points sit at their numbers on a linear axis instead of
// evenly: 50 is as far from 0 as 100 is from 50. The ticks are nice numbers
// in formatX, the categories are named by the formatted x, and the walk
// reads "Step 100, Loss 1.63". The table's first column is the x-axis'.
export const NumericX: Story = {
  name: 'Numeric x',
  args: {
    label: 'Loss by step', unit: undefined, data: undefined, series: [loss[0]], x: steps, formatX: thousands,
    xLabel: 'Step', yLabel: 'Loss', markers: true, table: true, onActiveChange: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const dots = marks(canvasElement, '.sl-chart-dot').map(dot => centre(dot).x)
    await expect(dots).toHaveLength(7)
    const span = dots[6] - dots[0]
    for (let index = 1; index < 6; index++) await expect((dots[index] - dots[0]) / span).toBeCloseTo(steps[index] / 1600, 2)
    // The ticks are round numbers, left to right, each at its value (the last may slide inside the edge).
    const ticks = marks(canvasElement, '.sl-chart-tick')
    await expect(ticks.length).toBeGreaterThan(2)
    const values = ticks.map(tick => Number(tick.textContent?.replace(/,/g, '')))
    await expect(values).toEqual([...values].sort((a, b) => a - b))
    await expect(values[0]).toBe(0)
    for (const [index, tick] of ticks.slice(0, -1).entries()) await expect(centre(tick).x).toBeCloseTo(dots[0] + (values[index] / 1600) * span, 0)
    const plot = chartPlot(canvasElement, 'Loss by step')
    await expect(plot).toHaveAccessibleDescription('7 points, 0 to 1,600. Highest 2.41 at 0, lowest 0.71 at 1,600.')
    plot.focus()
    await expectTooltip(canvasElement, '02.41')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Step 50, Loss 1.92')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Step 100, Loss 1.63')
    await expect(canvasElement.querySelector('.sl-chart-tooltip-label')).toHaveTextContent('100')
    await press('{End}')
    await expectAnnounced(canvasElement, 'Step 1,600, Loss 0.71')
    await press('{Home}')
    await expectAnnounced(canvasElement, 'Step 0, Loss 2.41')
    const table = within(canvasElement).getByRole('table', { name: 'Loss by step: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Step', 'Train'])
    await expect(within(table).getByRole('row', { name: '1,600 0.71' })).toBeVisible()
    plot.blur()
  },
}

// Named categories and `x` together: the walk reads the category, the series,
// then the x and the value, and the table gains an x column after the category.
export const NumericXWithCategories: Story = {
  name: 'Numeric x with categories',
  args: {
    label: 'Loss by phase', unit: undefined, data: undefined, series: loss, x: steps, formatX: thousands, xLabel: 'Step', yLabel: 'Loss', table: true,
    categories: ['Warm-up', 'Ramp', 'Ramp', 'Steady', 'Steady', 'Decay', 'Decay'],
  },
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Loss by phase')
    plot.focus()
    await expectTooltip(canvasElement, 'Warm-up2.41Train2.45Eval')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Warm-up, Eval, Step 0, Loss 2.45')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Ramp, Eval, Step 50, Loss 2.01')
    const table = within(canvasElement).getByRole('table', { name: 'Loss by phase: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Category', 'Step', 'Train', 'Eval'])
    await expect(within(table).getByRole('row', { name: 'Steady 400 1.02 1.21' })).toBeVisible()
    plot.blur()
  },
}

// Axis titles sit in rows of their own: x centred under the tick labels, y
// over the value ticks at the top-left. At 320px neither touches a tick label.
export const AxisTitles: Story = {
  name: 'Axis titles',
  args: { label: 'Loss by step', unit: undefined, data: undefined, series: loss, x: steps, xLabel: 'Training step', yLabel: 'Cross-entropy loss' },
  render: args => <div style={{ inlineSize: 320 }}><LineChart {...args} /></div>,
  play: async ({ canvasElement }) => {
    const xTitle = canvasElement.querySelector('.sl-chart-axis-title[data-axis="x"]')
    const yTitle = canvasElement.querySelector('.sl-chart-axis-title[data-axis="y"]')
    await expect(xTitle).toHaveTextContent('Training step')
    await expect(yTitle).toHaveTextContent('Cross-entropy loss')
    const titles = [xTitle, yTitle].map(title => (title as Element).getBoundingClientRect())
    const labels = marks(canvasElement, '.sl-chart-tick, .sl-chart-value-tick').map(tick => tick.getBoundingClientRect())
    await expect(labels.length).toBeGreaterThan(4)
    for (const title of titles) for (const tick of labels) await expect(overlaps(title, tick)).toBe(false)
    // The x title is under every x tick; the y title over every value tick.
    for (const tick of marks(canvasElement, '.sl-chart-tick')) await expect(tick.getBoundingClientRect().bottom).toBeLessThanOrEqual(titles[0].top)
    for (const tick of marks(canvasElement, '.sl-chart-value-tick')) await expect(tick.getBoundingClientRect().top).toBeGreaterThanOrEqual(titles[1].bottom)
    // Nothing spills out of the chart sideways.
    const root = canvasElement.querySelector('.sl-chart') as HTMLElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
  },
}

// With two or more series the legend's names are toggle buttons in a group:
// pressed while the series shows. Hiding one takes it out of the drawing, the
// walk (Up and Down skip it), the tooltip and the summary, but not the table.
// The last series showing can't be hidden.
export const LegendToggles: Story = {
  name: 'Legend toggles',
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests, onHiddenChange: fn() },
  play: async ({ args, canvasElement }) => {
    const [ok, retried, failed] = legendButtons(canvasElement)
    await expect([ok, retried, failed].map(button => button.textContent)).toEqual(['Succeeded', 'Retried', 'Failed'])
    for (const button of [ok, retried, failed]) await expect(button).toHaveAttribute('aria-pressed', 'true')
    await realClick(retried)
    await waitFor(() => expect(retried).toHaveAttribute('aria-pressed', 'false'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith(['retried'])
    await expect(retried.querySelector('.sl-chart-key')).toHaveAttribute('data-hollow')
    await expect(marks(canvasElement, '.sl-chart-line')).toHaveLength(2)
    await expect(marks(canvasElement, '.sl-chart-series').map(series => series.dataset.series)).toEqual(['0', '2'])
    // Colour follows the series, so Failed keeps its slot.
    await expect(marks(canvasElement, '.sl-chart-series').map(markColor)).toEqual(['var(--sl-chart-1)', 'var(--sl-chart-3)'])
    const plot = chartPlot(canvasElement, 'Requests by day')
    await expect(plot).toHaveAccessibleDescription(
      '7 points, Mon to Sun. Succeeded: highest 134 requests at Thu, lowest 46 requests at Sat. Failed: highest 9 requests at Tue, lowest 1 requests at Sat.')
    const table = within(canvasElement).getByRole('table', { name: 'Requests by day: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Category', 'Succeeded', 'Retried', 'Failed'])
    plot.focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded4Failed')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Mon, Failed: 4 requests')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, 'Mon, Succeeded: 120 requests')
    await realClick(failed)
    await waitFor(() => expect(failed).toHaveAttribute('aria-pressed', 'false'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith(['retried', 'failed'])
    // Succeeded is the last one showing: it can't be hidden.
    await expect(ok).toHaveAttribute('aria-disabled', 'true')
    // (A synthetic click: the browser's own won't press an aria-disabled button at all.)
    await userEvent.click(ok)
    await expect(ok).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onHiddenChange).toHaveBeenCalledTimes(2)
    await expect(marks(canvasElement, '.sl-chart-line')).toHaveLength(1)
    await realClick(retried)
    await waitFor(() => expect(retried).toHaveAttribute('aria-pressed', 'true'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith(['failed'])
    await expect(ok).not.toHaveAttribute('aria-disabled')
    plot.focus()
    await expectTooltip(canvasElement, 'Mon120Succeeded22Retried')
    plot.blur()
  },
}

// A LineChart whose hidden series are kept in state, with a button outside that shows them all.
function ControlledHidden(props: LineChartProps) {
  const [hidden, setHidden] = useState<string[]>(['failed'])
  return <>
    <LineChart {...props} label="Controlled" hidden={hidden} onHiddenChange={next => { props.onHiddenChange?.(next); setHidden(next) }} />
    <button type="button" onClick={() => setHidden([])}>Show every series</button>
  </>
}

// `defaultHidden` starts with series hidden; `hidden` controls them, so a
// press only asks: the chart follows `hidden`, not the press.
export const HiddenSeries: Story = {
  name: 'Hidden series, controlled and uncontrolled',
  args: { label: 'Requests by day', data: undefined, categories: days, series: requests, onHiddenChange: fn() },
  render: args => <>
    <LineChart {...args} label="Uncontrolled" defaultHidden={['ok']} />
    <LineChart {...args} label="Fixed" hidden={['retried']} />
    <ControlledHidden {...args} />
  </>,
  play: async ({ args, canvasElement }) => {
    const [uncontrolled, fixed, controlled] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-chart'))
    await expect(legendButtons(uncontrolled).map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'true'])
    await expect(marks(uncontrolled, '.sl-chart-line')).toHaveLength(2)
    // Fixed: the press reports, and nothing changes.
    const [, fixedRetried] = legendButtons(fixed)
    await realClick(fixedRetried)
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith([])
    await expect(fixedRetried).toHaveAttribute('aria-pressed', 'false')
    await expect(marks(fixed, '.sl-chart-line')).toHaveLength(2)
    // Controlled with state: it follows the press, and the outside.
    const [, controlledRetried, controlledFailed] = legendButtons(controlled)
    await expect(controlledFailed).toHaveAttribute('aria-pressed', 'false')
    await realClick(controlledRetried)
    await waitFor(() => expect(controlledRetried).toHaveAttribute('aria-pressed', 'false'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith(['retried', 'failed'])
    await realClick(within(canvasElement).getByRole('button', { name: 'Show every series' }))
    await waitFor(() => expect(marks(controlled, '.sl-chart-line')).toHaveLength(3))
  },
}

// `crosshair` adds a level hairline at the shown point's value and readouts
// on the axes: the x (here the formatted step) at the bottom, the value at the
// left. They follow the keyboard cursor, Up and Down included, and hovering
// picks the line nearest the pointer. Visual only: hidden from screen readers.
export const Crosshair: Story = {
  args: {
    label: 'Loss by step', unit: undefined, data: undefined, series: loss, x: steps, formatX: thousands, xLabel: 'Step', yLabel: 'Loss', crosshair: true,
  },
  play: async ({ canvasElement }) => {
    await expect(readout(canvasElement, 'x')).toBeNull()
    const plot = chartPlot(canvasElement, 'Loss by step')
    plot.focus()
    await waitFor(() => expect(readout(canvasElement, 'y')).toHaveTextContent('2.41'))
    await expect(readout(canvasElement, 'x')).toHaveTextContent('0')
    await expect(readout(canvasElement, 'x')).toHaveAttribute('aria-hidden', 'true')
    const level = () => canvasElement.querySelector('.sl-chart-crosshair[data-axis="y"]') as SVGLineElement
    const cursorDot = () => canvasElement.querySelector('.sl-chart-dot[data-cursor]') as SVGElement
    await expect(centre(level()).y).toBeCloseTo(centre(cursorDot()).y, 0)
    // The value readout sits in the gutter, clear of the first point.
    await expect((readout(canvasElement, 'y') as HTMLElement).getBoundingClientRect().right).toBeLessThanOrEqual(cursorDot().getBoundingClientRect().left)
    await press('{ArrowDown}')
    await waitFor(() => expect(readout(canvasElement, 'y')).toHaveTextContent('2.45'))
    await expect(centre(level()).y).toBeCloseTo(centre(cursorDot()).y, 0)
    await press('{ArrowRight}{ArrowRight}')
    await waitFor(() => expect(readout(canvasElement, 'x')).toHaveTextContent('100'))
    await expect(readout(canvasElement, 'y')).toHaveTextContent('1.74')
    // The readouts sit on the axes: x centred under the point, y level with it.
    await expect(centre(readout(canvasElement, 'x') as HTMLElement).x).toBeCloseTo(centre(cursorDot()).x, -1)
    await expect(centre(readout(canvasElement, 'y') as HTMLElement).y).toBeCloseTo(centre(cursorDot()).y, 0)
    // At the right end the x readout stays inside the plot.
    await press('{End}')
    await waitFor(() => expect(readout(canvasElement, 'x')).toHaveTextContent('1,600'))
    await expect((readout(canvasElement, 'x') as HTMLElement).getBoundingClientRect().right).toBeLessThanOrEqual(plot.getBoundingClientRect().right + 0.5)
    await press('{Escape}')
    await waitFor(() => expect(readout(canvasElement, 'x')).toBeNull())
    await expect(level()).toBeNull()
    // Hovering near the Eval line at 200 puts the crosshair on it.
    await press('{Home}{ArrowRight}{ArrowRight}{ArrowRight}')
    await expectAnnounced(canvasElement, 'Eval, Step 200, Loss 1.46')
    const evalY = centre(cursorDot()).y
    plot.blur()
    await expectNoTooltip(canvasElement)
    const column = marks(canvasElement, '.sl-chart-hit')[3]
    const box = column.getBoundingClientRect()
    await hoverAt(column, box.width / 2, evalY - box.top + 2)
    await waitFor(() => expect(readout(canvasElement, 'y')).toHaveTextContent('1.46'))
    await expect(centre(level()).y).toBeCloseTo(evalY, 0)
    await userEvent.unhover(column)
    await expectNoTooltip(canvasElement)
  },
}

// Numeric x under RTL: still physical. The smallest step is on the left, the
// ticks rise left to right, and Right moves to the next step; the legend
// around the plot follows the page's direction.
export const NumericRightToLeft: Story = {
  name: 'Numeric x, right to left',
  args: { label: 'Loss by step', unit: undefined, data: undefined, series: loss, x: steps, formatX: thousands, xLabel: 'Step', markers: true },
  render: args => <Slant dir="rtl"><LineChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const dots = marks(canvasElement, '.sl-chart-series[data-series="0"] .sl-chart-dot').map(dot => centre(dot).x)
    await expect(dots).toHaveLength(7)
    await expect(dots).toEqual([...dots].sort((a, b) => a - b))
    const ticks = marks(canvasElement, '.sl-chart-tick')
    const lefts = ticks.map(tick => tick.getBoundingClientRect().left)
    await expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
    const [train, evals] = legendButtons(canvasElement)
    await expect(train.getBoundingClientRect().left).toBeGreaterThan(evals.getBoundingClientRect().left)
    const plot = chartPlot(canvasElement, 'Loss by step')
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Train, Step 50, y 1.92')
    plot.blur()
  },
}

export const DocsDemo = docsDemo('line-chart')
