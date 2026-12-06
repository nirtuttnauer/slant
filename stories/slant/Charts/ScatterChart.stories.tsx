import type { Meta, StoryObj } from '@storybook/react-vite'
import { ScatterChart, Slant } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, chartTooltip, expectAnnounced, expectNoTooltip, expectTooltip } from '../../support/charts'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Retrieval quality per query: recall against precision, for two retrievers.
// Listed out of order on purpose: the walk goes by x.
const bm25 = [
  { x: 0.61, y: 0.69, label: 'Q3' }, { x: 0.42, y: 0.81, label: 'Q1' }, { x: 0.74, y: 0.58, label: 'Q5' },
  { x: 0.55, y: 0.74, label: 'Q2' }, { x: 0.68, y: 0.62, label: 'Q4' },
]
const dense = [
  { x: 0.48, y: 0.86, label: 'Q1' }, { x: 0.63, y: 0.8, label: 'Q2' }, { x: 0.71, y: 0.77, label: 'Q3' },
  { x: 0.79, y: 0.7, label: 'Q4' }, { x: 0.88, y: 0.64, label: 'Q5' },
]
const retrievers = [{ id: 'bm25', label: 'BM25', points: bm25 }, { id: 'dense', label: 'Dense', points: dense }]
const twoPlaces = (value: number) => value.toFixed(2)

const meta = {
  title: 'Slant/Charts/ScatterChart',
  component: ScatterChart,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Retrieval quality', xLabel: 'Recall', yLabel: 'Precision', formatX: twoPlaces, formatY: twoPlaces, data: bm25 },
} satisfies Meta<typeof ScatterChart>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// The tick step is smaller than the representable increment at this offset.
export const NarrowLargeDomain: Story = {
  name: 'Narrow domain at a large offset',
  args: {
    data: [{ x: 1e16, y: -1e16, label: 'First' }, { x: 1e16 + 2, y: -1e16 + 2, label: 'Last' }],
    formatX: String, formatY: String,
  },
  play: async ({ canvasElement }) => {
    const dots = points(canvasElement)
    await expect(dots).toHaveLength(2)
    const x = dots.map(dot => Number(dot.getAttribute('x')))
    const y = dots.map(dot => Number(dot.getAttribute('y')))
    await expect([...x, ...y].every(Number.isFinite)).toBe(true)
    await expect(x[1]).toBeGreaterThan(x[0])
    await expect(y[1]).toBeLessThan(y[0])
  },
}

const marks = (canvasElement: HTMLElement, selector: string) => Array.from(canvasElement.querySelectorAll<SVGElement>(selector))
const points = (canvasElement: HTMLElement) => marks(canvasElement, '.sl-scatter-point:not([data-shown])')
const markColor = (element: Element | null) => (element as SVGElement | null)?.style.getPropertyValue('--sl-chart-mark')
const centre = (element: Element) => { const box = element.getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 } }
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

// The plot is one tab stop, named by the label and described by the point
// count and each axis' range. The walk goes through the points by x: Right
// and Left step without wrapping, Home and End jump, and each step reads the
// point's label, then x and y by the axes' names. One series draws in the
// accent, with no legend; Up and Down have no other series to go to.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('5 points. Recall from 0.42 to 0.74. Precision from 0.58 to 0.81.')
    await expect(points(canvasElement)).toHaveLength(5)
    await expect(markColor(canvasElement.querySelector('.sl-chart-series'))).toBe('var(--sl-accent)')
    await expect(within(canvasElement).queryByRole('group', { name: 'Show series' })).toBeNull()
    await expect(chartTooltip(canvasElement)).toBeNull()
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, 'Q10.42Recall0.81Precision')
    await expect(canvasElement.querySelector('.sl-scatter-point[data-shown]')).toHaveAttribute('data-cursor')
    await press('{ArrowLeft}')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Q2, Recall 0.55, Precision 0.74')
    await expectTooltip(canvasElement, 'Q20.55Recall0.74Precision')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await press('{ArrowDown}{ArrowUp}')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(1)
    await press('{End}')
    await expectAnnounced(canvasElement, 'Q5, Recall 0.74, Precision 0.58')
    await press('{ArrowRight}')
    await expectTooltip(canvasElement, 'Q50.74Recall')
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Q4, Recall 0.68, Precision 0.62')
    await press('{Home}')
    await expectAnnounced(canvasElement, 'Q1, Recall 0.42, Precision 0.81')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(0)
    // The cursor's point is drawn again on top, ringed, where the data says.
    const shown = canvasElement.querySelector('.sl-scatter-point[data-shown]') as SVGElement
    const q1 = points(canvasElement)[1]
    await expect(centre(shown).x).toBeCloseTo(centre(q1).x, 0)
    await expect(centre(shown).y).toBeCloseTo(centre(q1).y, 0)
    await press('{Escape}')
    await expectNoTooltip(canvasElement)
    await press('{ArrowRight}')
    await expectTooltip(canvasElement, 'Q2')
    plot.blur()
    await expectNoTooltip(canvasElement)
  },
}

// Several series: the legend names them, each takes its colour slot, the
// walk interleaves them by x, and Up and Down jump to the nearest point by x
// in the next or previous series. Announcements lead with the series.
export const Series: Story = {
  args: { data: undefined, series: retrievers },
  play: async ({ canvasElement }) => {
    await expect(legendButtons(canvasElement).map(button => button.textContent)).toEqual(['BM25', 'Dense'])
    await expect(within(canvasElement).getByRole('list').querySelector('.sl-chart-key')).toHaveAttribute('data-shape', 'rect')
    await expect(marks(canvasElement, '.sl-chart-series').map(markColor)).toEqual(['var(--sl-chart-1)', 'var(--sl-chart-2)'])
    await expect(points(canvasElement)).toHaveLength(10)
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    await expect(plot).toHaveAccessibleDescription('10 points. Recall from 0.42 to 0.88. Precision from 0.58 to 0.86.')
    plot.focus()
    await expectTooltip(canvasElement, 'BM25 · Q10.42Recall0.81Precision')
    // At the leftmost point the tooltip lines up with the plot's side instead of spilling past it.
    await expect((chartTooltip(canvasElement) as HTMLElement).getBoundingClientRect().left).toBeGreaterThanOrEqual(plot.getBoundingClientRect().left)
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Dense, Q1, Recall 0.48, Precision 0.86')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'BM25, Q2, Recall 0.55, Precision 0.74')
    // Down: Dense's nearest by x to 0.55 is Q1 at 0.48, not Q2 at 0.63.
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Dense, Q1, Recall 0.48, Precision 0.86')
    await waitFor(() => expect(canvasElement.querySelector('.sl-scatter-point[data-cursor]')).toHaveAttribute('data-series', '1'))
    // Dense is the last series: Down stays.
    await press('{ArrowDown}')
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).toHaveTextContent('Dense, Q1')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, 'BM25, Q1, Recall 0.42, Precision 0.81')
    await press('{End}')
    await expectAnnounced(canvasElement, 'Dense, Q5, Recall 0.88, Precision 0.64')
    await press('{ArrowUp}')
    await expectAnnounced(canvasElement, 'BM25, Q5, Recall 0.74, Precision 0.58')
    plot.blur()
  },
}

// Hovering shows the point nearest the pointer within 16px, without moving
// the keyboard cursor or speaking; away from every point, nothing shows, and
// leaving the plot hides it.
export const Hover: Story = {
  args: { data: undefined, series: retrievers, onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    const target = points(canvasElement).find(point => point.closest('[data-series="1"]') && centre(point).x === Math.max(...points(canvasElement).map(each => centre(each).x))) as SVGElement
    const at = centre(target), box = plot.getBoundingClientRect()
    // A few pixels off the point still finds it.
    await hoverAt(plot, at.x - box.left + 6, at.y - box.top + 5)
    await expectTooltip(canvasElement, 'Dense · Q50.88Recall0.64Precision')
    await expect(canvasElement.querySelector('.sl-scatter-point[data-shown]')).not.toHaveAttribute('data-cursor')
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')).not.toHaveTextContent('Q5')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    // The plot's top-right corner is far from every point.
    await hoverAt(plot, box.width - 4, 4)
    await expectNoTooltip(canvasElement)
    await hoverAt(plot, at.x - box.left, at.y - box.top)
    await expectTooltip(canvasElement, 'Dense · Q5')
    await userEvent.unhover(plot)
    await expectNoTooltip(canvasElement)
  },
}

// With two or more series the legend's names are toggle buttons. A hidden
// series leaves the drawing, the scales, the walk and the summary, and its
// key goes hollow; the table keeps every point. The last one can't be hidden.
export const LegendToggles: Story = {
  name: 'Legend toggles',
  args: { data: undefined, series: retrievers, onHiddenChange: fn() },
  play: async ({ args, canvasElement }) => {
    const [bm25Button, denseButton] = legendButtons(canvasElement)
    await realClick(denseButton)
    await waitFor(() => expect(denseButton).toHaveAttribute('aria-pressed', 'false'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith(['dense'])
    await expect(denseButton.querySelector('.sl-chart-key')).toHaveAttribute('data-hollow')
    await expect(canvasElement.querySelector('.sl-chart-series[data-series="1"]')).toBeNull()
    await expect(points(canvasElement)).toHaveLength(5)
    await expect(bm25Button).toHaveAttribute('aria-disabled', 'true')
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    await expect(plot).toHaveAccessibleDescription('5 points. Recall from 0.42 to 0.74. Precision from 0.58 to 0.81.')
    await expect(within(canvasElement).getAllByRole('row')).toHaveLength(11)
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'BM25, Q2, Recall 0.55, Precision 0.74')
    await press('{End}')
    await expectAnnounced(canvasElement, 'BM25, Q5, Recall 0.74, Precision 0.58')
    await realClick(denseButton)
    await waitFor(() => expect(denseButton).toHaveAttribute('aria-pressed', 'true'))
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith([])
    await expect(points(canvasElement)).toHaveLength(10)
    await expect(bm25Button).not.toHaveAttribute('aria-disabled')
  },
}

// `defaultHidden` starts with a series hidden; a controlled `hidden` only
// reports a press through onHiddenChange.
export const HiddenSeries: Story = {
  name: 'Hidden series, controlled and uncontrolled',
  args: { data: undefined, series: retrievers, onHiddenChange: fn() },
  render: args => <>
    <ScatterChart {...args} label="Uncontrolled" defaultHidden={['bm25']} />
    <ScatterChart {...args} label="Fixed" hidden={['dense']} />
  </>,
  play: async ({ args, canvasElement }) => {
    const [uncontrolled, fixed] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-chart'))
    await expect(legendButtons(uncontrolled).map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    await expect(points(uncontrolled)).toHaveLength(5)
    const [, fixedDense] = legendButtons(fixed)
    await realClick(fixedDense)
    await expect(args.onHiddenChange).toHaveBeenLastCalledWith([])
    await expect(fixedDense).toHaveAttribute('aria-pressed', 'false')
    await expect(points(fixed)).toHaveLength(5)
  },
}

// Fixed domains are used exactly, with the nice ticks inside them written in
// formatX and formatY. A point outside them isn't drawn or walked; the table
// keeps it.
export const FixedDomains: Story = {
  name: 'Fixed domains',
  args: { data: [...bm25, { x: 1.2, y: 0.5, label: 'Q6' }], xDomain: [0, 1], yDomain: [0, 1] },
  play: async ({ canvasElement }) => {
    const xTicks = marks(canvasElement, '.sl-chart-tick').map(tick => tick.textContent)
    const yTicks = marks(canvasElement, '.sl-chart-value-tick').map(tick => tick.textContent)
    await expect(xTicks[0]).toBe('0.00')
    await expect(xTicks[xTicks.length - 1]).toBe('1.00')
    await expect(yTicks[0]).toBe('0.00')
    await expect(yTicks[yTicks.length - 1]).toBe('1.00')
    // Vertical gridlines at the x ticks, horizontal at the y ticks.
    await expect(marks(canvasElement, '.sl-chart-gridline[data-axis="x"]')).toHaveLength(xTicks.length)
    await expect(marks(canvasElement, '.sl-chart-gridline:not([data-axis])')).toHaveLength(yTicks.length)
    await expect(points(canvasElement)).toHaveLength(5)
    // The domain's ends are the grid's edges: x 0.42 sits 42% of the way across.
    const [left, right] = [marks(canvasElement, '.sl-chart-gridline[data-axis="x"]')[0], marks(canvasElement, '.sl-chart-gridline[data-axis="x"]').at(-1) as SVGElement].map(line => centre(line).x)
    const q1 = points(canvasElement)[1]
    await expect((centre(q1).x - left) / (right - left)).toBeCloseTo(0.42, 2)
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    await expect(plot).toHaveAccessibleDescription('5 points. Recall from 0.42 to 0.74. Precision from 0.58 to 0.81.')
    await expect(within(canvasElement).getByRole('row', { name: 'Q6 1.20 0.50' })).toBeInTheDocument()
    plot.focus()
    await press('{End}')
    await expectAnnounced(canvasElement, 'Q5, Recall 0.74, Precision 0.58')
    plot.blur()
  },
}

// `table` shows the data under the chart: every point of every series, with
// the series, the point's label (or its place), then x and y by the axes' names.
export const Table: Story = {
  args: { data: undefined, series: [retrievers[0], { id: 'dense', label: 'Dense', points: dense.map(({ x, y }) => ({ x, y })) }], table: true },
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table', { name: 'Retrieval quality: data' })
    await expect(table).toBeVisible()
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Series', 'Point', 'Recall', 'Precision'])
    await expect(within(table).getAllByRole('row')).toHaveLength(11)
    await expect(within(table).getByRole('row', { name: 'BM25 Q3 0.61 0.69' })).toBeVisible()
    // An unlabelled point is named by its place in its series.
    await expect(within(table).getByRole('row', { name: 'Dense 2 0.63 0.80' })).toBeVisible()
    // And reads by its series alone.
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Dense, Recall 0.48, Precision 0.86')
    await expectTooltip(canvasElement, 'Dense0.48Recall')
    plot.blur()
  },
}

// Without points the chart draws its empty grid with "No data." over it, says
// so as its description, and the keys do nothing.
export const Empty: Story = {
  args: { data: [], onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    await expect(plot).toHaveAccessibleDescription('No data.')
    await expect(canvasElement.querySelector('.sl-scatter-empty')).toHaveTextContent('No data.')
    await expect(points(canvasElement)).toHaveLength(0)
    plot.focus()
    await press('{ArrowRight}{End}')
    await expect(chartTooltip(canvasElement)).toBeNull()
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    plot.blur()
  },
}

// `active` controls the cursor: a step reports the next index through
// onActiveChange, and the cursor stays where `active` says.
export const ControlledActive: Story = {
  name: 'Controlled active',
  args: { active: 2, onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    plot.focus()
    await expectTooltip(canvasElement, 'Q30.61Recall0.69Precision')
    await press('{ArrowRight}')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(3)
    await expectTooltip(canvasElement, 'Q30.61Recall')
    plot.blur()
  },
}

// Axis titles sit in rows of their own and never touch a tick label, even at 320px.
export const AxisTitles: Story = {
  name: 'Axis titles',
  args: { data: undefined, series: retrievers, xLabel: 'Recall at 10', yLabel: 'Precision at 10' },
  render: args => <div style={{ inlineSize: 320 }}><ScatterChart {...args} /></div>,
  play: async ({ canvasElement }) => {
    const titles = marks(canvasElement, '.sl-chart-axis-title').map(title => title.getBoundingClientRect())
    await expect(titles).toHaveLength(2)
    const labels = marks(canvasElement, '.sl-chart-tick, .sl-chart-value-tick').map(tick => tick.getBoundingClientRect())
    for (const title of titles) for (const tick of labels) {
      await expect(title.left < tick.right && tick.left < title.right && title.top < tick.bottom && tick.top < title.bottom).toBe(false)
    }
    // No two x tick labels touch.
    const xTicks = marks(canvasElement, '.sl-chart-tick').map(tick => tick.getBoundingClientRect())
    for (let index = 1; index < xTicks.length; index++) await expect(xTicks[index].left).toBeGreaterThan(xTicks[index - 1].right)
    const root = canvasElement.querySelector('.sl-chart') as HTMLElement
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
  },
}

// Under RTL the chart stays physical: the smallest x is on the left, the
// ticks rise left to right, and Right moves to the next point by x. The
// legend around the plot follows the page's direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { data: undefined, series: retrievers },
  render: args => <Slant dir="rtl"><ScatterChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const xs = points(canvasElement).filter(point => point.closest('[data-series="1"]')).map(point => centre(point).x)
    await expect(xs).toEqual([...xs].sort((a, b) => a - b))
    const ticks = marks(canvasElement, '.sl-chart-tick').map(tick => tick.getBoundingClientRect().left)
    await expect(ticks).toEqual([...ticks].sort((a, b) => a - b))
    const [first, second] = legendButtons(canvasElement)
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(second.getBoundingClientRect().left)
    const plot = chartPlot(canvasElement, 'Retrieval quality')
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Dense, Q1, Recall 0.48, Precision 0.86')
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'BM25, Q1, Recall 0.42, Precision 0.81')
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <ScatterChart {...args} ref={chartRef} className="quality-chart" data-testid="quality" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('quality')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'quality-chart')
    await expect(root).toHaveAttribute('data-kind', 'scatter')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Retrieval quality'))
  },
}

export const DocsDemo = docsDemo('scatter-chart')
