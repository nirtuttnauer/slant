import type { Meta, StoryObj } from '@storybook/react-vite'
import { PieChart, Slant, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, expectAnnounced } from '../../support/charts'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Charts/PieChart',
  component: PieChart,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Requests by model',
    unit: 'requests',
    data: [{ label: 'Opus', value: 120 }, { label: 'Sonnet', value: 50 }, { label: 'Haiku', value: 30 }],
  },
} satisfies Meta<typeof PieChart>
export default meta
type Story = StoryObj<typeof meta>

// The readout in the hole: the total, or the shown slice's value, name and share.
const centre = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLElement>('.sl-pie-center')
const expectCentre = (canvasElement: HTMLElement, text: string) => waitFor(() => expect(centre(canvasElement)).toHaveTextContent(text))
const slices = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<SVGPathElement>('.sl-pie-slice'))
const legend = (canvasElement: HTMLElement) => within(canvasElement).getByRole('list')

export const Playground: Story = {}

// The plot is one tab stop, named by the label and described by the summary
// (the total, then every slice). Right and Left step clockwise and back
// without wrapping, Home and End jump, Up and Down do nothing (the walk is
// one-dimensional), and each step is announced. The shown slice lifts, the
// others fade, and the centre reads it; Escape and leaving put the total back.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Requests by model')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('Total 200 requests. Opus, 120 requests, 60%. Sonnet, 50 requests, 25%. Haiku, 30 requests, 15%.')
    await expect(slices(canvasElement)).toHaveLength(3)
    await expect(centre(canvasElement)).toHaveAttribute('aria-hidden', 'true')
    await expectCentre(canvasElement, '200requests')
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectCentre(canvasElement, '120Opus60%')
    await waitFor(() => expect(slices(canvasElement)[0]).toHaveAttribute('data-shown'))
    await expect(canvasElement.querySelector('.sl-pie')).toHaveAttribute('data-showing')
    await userEvent.keyboard('{ArrowLeft}')
    await expectCentre(canvasElement, '120Opus60%')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Sonnet, 50 requests, 25%')
    await expectCentre(canvasElement, '50Sonnet25%')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith(1)
    await expect(slices(canvasElement)[0]).not.toHaveAttribute('data-shown')
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Haiku, 30 requests, 15%')
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowUp}')
    await expectCentre(canvasElement, '30Haiku15%')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(2)
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Sonnet, 50 requests, 25%')
    await userEvent.keyboard('{Home}')
    await expectAnnounced(canvasElement, 'Opus, 120 requests, 60%')
    await expect(plot).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expectCentre(canvasElement, '200requests')
    await expect(canvasElement.querySelector('.sl-pie')).not.toHaveAttribute('data-showing')
    await userEvent.keyboard('{ArrowRight}')
    await expectCentre(canvasElement, '50Sonnet25%')
    plot.blur()
    await expectCentre(canvasElement, '200requests')
  },
}

// Hovering a slice, its wider hit target or its legend entry shows it
// without moving the keyboard cursor; the hole and leaving show nothing.
export const Hover: Story = {
  play: async ({ canvasElement }) => {
    const slice = slices(canvasElement)[1]
    await userEvent.hover(slice)
    await expectCentre(canvasElement, '50Sonnet25%')
    await waitFor(() => expect(slice).toHaveAttribute('data-shown'))
    await expect(within(legend(canvasElement)).getAllByRole('listitem')[1]).toHaveAttribute('data-shown')
    // The hole is the SVG itself, outside every slice.
    await userEvent.hover(canvasElement.querySelector('.sl-chart-svg') as SVGSVGElement)
    await expectCentre(canvasElement, '200requests')
    await userEvent.hover(canvasElement.querySelectorAll('.sl-pie-hit')[2])
    await expectCentre(canvasElement, '30Haiku15%')
    await userEvent.unhover(canvasElement.querySelectorAll('.sl-pie-hit')[2])
    await expectCentre(canvasElement, '200requests')
    const opus = within(legend(canvasElement)).getAllByRole('listitem')[0]
    await userEvent.hover(opus)
    await expectCentre(canvasElement, '120Opus60%')
    await waitFor(() => expect(slices(canvasElement)[0]).toHaveAttribute('data-shown'))
    await userEvent.unhover(opus)
    await expectCentre(canvasElement, '200requests')
    // Hovering spoke nothing: only the keyboard walk announces.
    await expect(canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent).toBe('')
  },
}

const models = [
  { label: 'Opus', value: 40 }, { label: 'Sonnet', value: 25 }, { label: 'Haiku', value: 15 }, { label: 'Embeddings', value: 8 },
  { label: 'Moderation', value: 5 }, { label: 'Vision', value: 4 }, { label: 'Audio', value: 3 },
]

// Past five entries the first four keep their slices (slots 1–4) and the
// rest fold into one "Other" in the muted colour, so colour never repeats.
// The legend, the walk and the summary see the folded slices; the table
// lists every entry.
export const FoldIntoOther: Story = {
  name: 'Fold into Other',
  args: { data: models, table: true },
  play: async ({ canvasElement }) => {
    await expect(slices(canvasElement)).toHaveLength(5)
    await expect(within(legend(canvasElement)).getAllByRole('listitem').map(item => item.textContent))
      .toEqual(['Opus40%', 'Sonnet25%', 'Haiku15%', 'Embeddings8%', 'Other12%'])
    await expect(slices(canvasElement).map(slice => slice.style.getPropertyValue('--sl-chart-mark')))
      .toEqual(['var(--sl-chart-1)', 'var(--sl-chart-2)', 'var(--sl-chart-3)', 'var(--sl-chart-4)', 'var(--sl-muted)'])
    const plot = chartPlot(canvasElement, 'Requests by model')
    await expect(plot).toHaveAccessibleDescription(/Embeddings, 8 requests, 8%\. Other, 12 requests, 12%\.$/)
    const table = within(canvasElement).getByRole('table', { name: 'Requests by model: data' })
    await expect(within(table).getAllByRole('columnheader').map(cell => cell.textContent)).toEqual(['Category', 'requests'])
    await expect(within(table).getAllByRole('row')).toHaveLength(8)
    await expect(within(table).getByRole('row', { name: 'Audio 3 requests' })).toBeVisible()
    plot.focus()
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Other, 12 requests, 12%')
    await expectCentre(canvasElement, '12Other12%')
    plot.blur()
  },
}

// `center` replaces the total while nothing is shown; a shown slice still
// takes the hole over, and the custom centre comes back after.
export const CustomCentre: Story = {
  name: 'Custom centre',
  args: { center: <Text variant="mono">3 models</Text>, size: 200, thickness: 32 },
  play: async ({ canvasElement }) => {
    await expectCentre(canvasElement, '3 models')
    await expect(centre(canvasElement)).not.toHaveTextContent('200')
    const plot = chartPlot(canvasElement, 'Requests by model')
    await expect(plot.getBoundingClientRect().width).toBeCloseTo(200, 0)
    // The summary still says the total.
    await expect(plot).toHaveAccessibleDescription(/^Total 200 requests\./)
    plot.focus()
    await expectCentre(canvasElement, '120Opus60%')
    await userEvent.keyboard('{Escape}')
    await expectCentre(canvasElement, '3 models')
    plot.blur()
  },
}

// Under RTL the donut stays physical: SVG never mirrors, so the slices still
// run clockwise from 12 o'clock and Right still steps clockwise. The layout
// around it is logical: the legend moves to the donut's left.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { data: [{ label: 'Opus', value: 25 }, { label: 'Sonnet', value: 25 }, { label: 'Haiku', value: 50 }] },
  render: args => <Slant dir="rtl"><PieChart {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Requests by model')
    const box = plot.getBoundingClientRect()
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2
    const [first, second, third] = slices(canvasElement).map(slice => slice.getBoundingClientRect())
    // The first quarter is 12 to 3 o'clock, the second 3 to 6, the half 6 round to 12.
    await expect(first.left).toBeGreaterThanOrEqual(cx)
    await expect(first.bottom).toBeLessThanOrEqual(cy)
    await expect(second.left).toBeGreaterThanOrEqual(cx)
    await expect(second.top).toBeGreaterThanOrEqual(cy)
    await expect(third.right).toBeLessThanOrEqual(cx)
    await expect(legend(canvasElement).getBoundingClientRect().right).toBeLessThan(box.left)
    plot.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Sonnet, 25 requests, 25%')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Opus, 25 requests, 25%')
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <PieChart {...args} ref={chartRef} className="model-chart" data-testid="models" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('models')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'sl-pie', 'model-chart')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Requests by model'))
  },
}

export const DocsDemo = docsDemo('pie-chart')
