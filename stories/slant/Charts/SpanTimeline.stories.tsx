import type { Meta, StoryObj } from '@storybook/react-vite'
import { Slant, SpanTimeline, type SpanTimelineProps, type TimelineSpan } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, chartTooltip, expectAnnounced, expectNoTooltip, expectTooltip } from '../../support/charts'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A run's trace, in milliseconds from its start: the run, its steps, and the
// failed test step's own two steps.
const trace: TimelineSpan[] = [
  { id: 'run', label: 'Run', start: 0, end: 4200, children: [
    { id: 'plan', label: 'Plan', start: 0, end: 600, color: 2 },
    { id: 'test', label: 'Bash · npm test', start: 650, end: 3900, tone: 'danger', detail: 'exit 1', children: [
      { id: 'build', label: 'Build', start: 700, end: 1800 },
      { id: 'suite', label: 'Run tests', start: 1850, end: 3850 },
    ] },
    { id: 'reply', label: 'Reply', start: 3920, end: 4200, color: 3 },
  ] },
]

const meta = {
  title: 'Slant/Charts/SpanTimeline',
  component: SpanTimeline,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Run trace', unit: 'ms', spans: trace },
} satisfies Meta<typeof SpanTimeline>
export default meta
type Story = StoryObj<typeof meta>

const rows = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<SVGGElement>('.sl-span-row'))
const rowFor = (canvasElement: HTMLElement, id: string) => canvasElement.querySelector<SVGGElement>(`.sl-span-row[data-span-row="${id}"]`)
const part = (canvasElement: HTMLElement, id: string, selector: string) => {
  const element = rowFor(canvasElement, id)?.querySelector<SVGElement>(selector)
  if (!element) throw new Error(`No ${selector} in the row of ${id}`)
  return element
}
const shownLabels = (canvasElement: HTMLElement) => rows(canvasElement).map(row => row.querySelector('.sl-span-label')?.textContent)
const announcer = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')

// Pointer input at a time on the axis, read off the Run bar (0 to 4200 ms),
// dispatched on the plot so it carries the coordinates a drag needs.
function pointerAt(canvasElement: HTMLElement, plot: HTMLElement) {
  const run = part(canvasElement, 'run', '.sl-span-bar')
  const left = Number(run.getAttribute('x')), perMs = Number(run.getAttribute('width')) / 4200
  const box = plot.getBoundingClientRect()
  const y = box.top + axisRowMiddle(canvasElement)
  const clientX = (ms: number) => box.left + left + ms * perMs
  const send = (type: string, ms: number) => plot.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1,
    clientX: clientX(ms), clientY: y,
  }))
  const click = (type: 'click' | 'dblclick', ms: number) => plot.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: clientX(ms), clientY: y }))
  return { send, click }
}
// The middle of the second row (Plan), in the plot's own pixels.
const axisRowMiddle = (canvasElement: HTMLElement) => {
  const fill = part(canvasElement, 'plan', '.sl-span-row-fill')
  return Number(fill.getAttribute('y')) + Number(fill.getAttribute('height')) / 2
}

export const Playground: Story = {}

// The plot is one tab stop, named by the label and described by the summary.
// Down and Up step through the rows shown without wrapping, Home and End
// jump, each step is announced (the label, range and duration, the place in
// the tree, the detail), and the tooltip, the row highlight and the ring
// follow the cursor. Enter selects; Escape hides the tooltip; leaving the plot does too.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn(), onSpanSelect: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(plot).toHaveAccessibleDescription('6 spans, 0 ms to 4200 ms. Longest: Run, 4200 ms.')
    await expect(shownLabels(canvasElement)).toEqual(['Run', 'Plan', 'Bash · npm test', 'Build', 'Run tests', 'Reply'])
    await expect(chartTooltip(canvasElement)).toBeNull()
    await expect(canvasElement.querySelector('.sl-span-row[data-cursor]')).toBeNull()
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectTooltip(canvasElement, 'Run0 ms to 4200 ms, 4200 ms')
    await waitFor(() => expect(rowFor(canvasElement, 'run')).toHaveAttribute('data-cursor'))
    await expect(part(canvasElement, 'run', '.sl-span-bar')).toHaveAttribute('data-cursor')
    // At the top, Up stays.
    await press('{ArrowUp}')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Plan, 0 ms to 600 ms, 600 ms, level 2')
    await expectTooltip(canvasElement, 'Plan0 ms to 600 ms, 600 ms')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('plan')
    await waitFor(() => expect(part(canvasElement, 'plan', '.sl-span-bar')).toHaveAttribute('data-cursor'))
    await expect(part(canvasElement, 'run', '.sl-span-bar')).not.toHaveAttribute('data-cursor')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Bash · npm test, 650 ms to 3900 ms, 3250 ms, level 2, 2 inside, expanded, exit 1')
    // The detail follows the range in the tooltip.
    await expectTooltip(canvasElement, 'Bash · npm test650 ms to 3900 ms, 3250 msexit 1')
    await press('{Enter}')
    await expect(args.onSpanSelect).toHaveBeenLastCalledWith('test')
    await press('{End}')
    await expectAnnounced(canvasElement, 'Reply, 3920 ms to 4200 ms, 280 ms, level 2')
    // At the bottom, Down stays.
    await press('{ArrowDown}')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(3)
    await press('{Home}')
    await expectAnnounced(canvasElement, 'Run, 0 ms to 4200 ms, 4200 ms, level 1, 3 inside, expanded')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('run')
    await expect(plot).toHaveFocus()
    await press('{Escape}')
    await expectNoTooltip(canvasElement)
    await press('{ArrowDown}')
    await expectTooltip(canvasElement, 'Plan0 ms')
    plot.blur()
    await expectNoTooltip(canvasElement)
    await waitFor(() => expect(canvasElement.querySelector('.sl-span-row[data-cursor]')).toBeNull())
  },
}

// Right opens a folded span, or steps into an open one; Left folds an open
// span, or steps out to its parent. Opening and folding announce the new
// state, and a folded span's rows leave the drawing.
export const OpenAndFold: Story = {
  name: 'Open and fold',
  args: { onExpandedChange: fn(), onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    plot.focus()
    await waitFor(() => expect(part(canvasElement, 'run', '.sl-span-chevron')).toHaveAttribute('data-expanded'))
    // Run is open: Right steps to its first child.
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Plan, 0 ms to 600 ms')
    // Plan has no children: Right does nothing, Left steps out to Run.
    await press('{ArrowRight}')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(1)
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Run, 0 ms to 4200 ms')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('run')
    // Left on the open Run folds it.
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Run, level 1, 3 inside, collapsed')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['test'])
    await waitFor(() => expect(shownLabels(canvasElement)).toEqual(['Run']))
    await expect(part(canvasElement, 'run', '.sl-span-chevron')).not.toHaveAttribute('data-expanded')
    // A folded top-level span has no parent to step out to.
    await press('{ArrowLeft}')
    await expect(args.onExpandedChange).toHaveBeenCalledTimes(1)
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Run, level 1, 3 inside, expanded')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['test', 'run'])
    await waitFor(() => expect(rows(canvasElement)).toHaveLength(6))
    // Fold the test step from its row: its two steps leave, the rest stay.
    await press('{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Bash · npm test, 650 ms')
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Bash · npm test, level 2, 2 inside, collapsed')
    await waitFor(() => expect(shownLabels(canvasElement)).toEqual(['Run', 'Plan', 'Bash · npm test', 'Reply']))
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Reply, 3920 ms')
    plot.blur()
  },
}

// + (or =) halves the window around the cursor's span, - doubles it back
// (showing everything once it covers it all), 0 shows everything, and
// Shift+Left and Shift+Right pan a zoomed window by a tenth. Each zoom is
// announced and reported; bars outside the window leave the drawing; the
// ticks stay inside it. Show all, above the plot, puts focus back on the plot.
export const ZoomKeys: Story = {
  name: 'Zoom keys',
  args: { onRangeChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    const root = canvasElement.querySelector('.sl-span-timeline')
    plot.focus()
    // Nothing to pan or zoom out of yet.
    await press('{Shift>}{ArrowRight}{/Shift}')
    await press('-')
    await press('0')
    await expect(args.onRangeChange).not.toHaveBeenCalled()
    await expect(within(canvasElement).queryByRole('button', { name: 'Show all' })).toBeNull()
    // Around the test step (650 to 3900 ms, centred on 2275): half of 4200 ms.
    await press('{ArrowDown}{ArrowDown}')
    await press('+')
    await expectAnnounced(canvasElement, 'Showing 1225 ms to 3325 ms')
    await expect(args.onRangeChange).toHaveBeenLastCalledWith([1225, 3325])
    await waitFor(() => expect(root).toHaveAttribute('data-zoomed'))
    await expect(canvasElement.querySelector('.sl-span-zoom-range')).toHaveTextContent('Showing 1225 ms to 3325 ms')
    await expect(within(canvasElement).getByRole('button', { name: 'Show all' })).toBeVisible()
    // Plan (0 to 600) and Reply (3920 to 4200) lie outside the window; the rows stay.
    await expect(rows(canvasElement)).toHaveLength(6)
    await expect(canvasElement.querySelectorAll('.sl-span-bar')).toHaveLength(4)
    const ticks = Array.from(canvasElement.querySelectorAll('.sl-chart-tick'), tick => Number(tick.textContent))
    await expect(ticks.length).toBeGreaterThan(1)
    for (const tick of ticks) await expect(tick >= 1225 && tick <= 3325).toBe(true)
    await press('=')
    await expectAnnounced(canvasElement, 'Showing 1750 ms to 2800 ms')
    await press('-')
    await expectAnnounced(canvasElement, 'Showing 1225 ms to 3325 ms')
    await press('{Shift>}{ArrowRight}{/Shift}')
    await expectAnnounced(canvasElement, 'Showing 1435 ms to 3535 ms')
    await press('{Shift>}{ArrowLeft}{/Shift}')
    await expectAnnounced(canvasElement, 'Showing 1225 ms to 3325 ms')
    // Doubling 2100 ms covers everything: the whole trace shows again.
    await press('-')
    await expectAnnounced(canvasElement, 'Showing 0 ms to 4200 ms')
    await expect(args.onRangeChange).toHaveBeenLastCalledWith(null)
    await waitFor(() => expect(root).not.toHaveAttribute('data-zoomed'))
    await expect(canvasElement.querySelectorAll('.sl-span-bar')).toHaveLength(6)
    await press('+')
    await expectAnnounced(canvasElement, 'Showing 1225 ms to 3325 ms')
    await press('0')
    await expectAnnounced(canvasElement, 'Showing 0 ms to 4200 ms')
    await expect(args.onRangeChange).toHaveBeenLastCalledWith(null)
    // Show all, a button above the plot, outside its tab stop.
    await press('+')
    await expectAnnounced(canvasElement, 'Showing 1225 ms to 3325 ms')
    const showAll = within(canvasElement).getByRole('button', { name: 'Show all' })
    await expect(showAll.compareDocumentPosition(plot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await realClick(showAll)
    await expect(args.onRangeChange).toHaveBeenLastCalledWith(null)
    await waitFor(() => expect(within(canvasElement).queryByRole('button', { name: 'Show all' })).toBeNull())
    await waitFor(() => expect(plot).toHaveFocus())
    await expect(args.onRangeChange).toHaveBeenCalledTimes(10)
    plot.blur()
  },
}

// Hovering a row shows its tooltip without moving the cursor or speaking.
// A click on a bar or a label selects the span and moves the cursor there;
// a click on a chevron opens or folds it and selects nothing.
export const Pointer: Story = {
  args: { onSpanSelect: fn(), onActiveChange: fn(), onExpandedChange: fn() },
  play: async ({ args, canvasElement }) => {
    await userEvent.hover(part(canvasElement, 'plan', '.sl-span-bar'))
    await expectTooltip(canvasElement, 'Plan0 ms to 600 ms, 600 ms')
    await waitFor(() => expect(rowFor(canvasElement, 'plan')).toHaveAttribute('data-shown'))
    await expect(announcer(canvasElement)).not.toHaveTextContent('Plan')
    await userEvent.hover(part(canvasElement, 'reply', '.sl-span-label'))
    await expectTooltip(canvasElement, 'Reply3920 ms to 4200 ms, 280 ms')
    await userEvent.unhover(part(canvasElement, 'reply', '.sl-span-label'))
    await expectNoTooltip(canvasElement)
    await expect(args.onActiveChange).not.toHaveBeenCalled()

    await realClick(part(canvasElement, 'build', '.sl-span-bar'))
    await expect(args.onSpanSelect).toHaveBeenLastCalledWith('build')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('build')
    const plot = chartPlot(canvasElement, 'Run trace')
    await waitFor(() => expect(plot).toHaveFocus())
    // The keys carry on from the clicked span.
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Run tests, 1850 ms to 3850 ms')
    await realClick(part(canvasElement, 'reply', '.sl-span-label'))
    await expect(args.onSpanSelect).toHaveBeenLastCalledWith('reply')
    await expect(args.onSpanSelect).toHaveBeenCalledTimes(2)

    await realClick(part(canvasElement, 'test', '.sl-span-toggle'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['run'])
    await waitFor(() => expect(shownLabels(canvasElement)).toEqual(['Run', 'Plan', 'Bash · npm test', 'Reply']))
    await realClick(part(canvasElement, 'test', '.sl-span-toggle'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['run', 'test'])
    await waitFor(() => expect(rows(canvasElement)).toHaveLength(6))
    await expect(args.onSpanSelect).toHaveBeenCalledTimes(2)
    plot.blur()
  },
}

// Pressing in the bar area and dragging across it draws a band; releasing
// after 3px or more zooms to it. A click without a drag zooms nothing, and
// the click that ends a drag selects nothing. A double-click shows everything.
export const DragToZoom: Story = {
  name: 'Drag to zoom',
  args: { onRangeChange: fn(), onSpanSelect: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    const { send, click } = pointerAt(canvasElement, plot)
    // A press and release in place is a click: no band, no zoom.
    send('pointerdown', 1000)
    send('pointermove', 1000.1)
    send('pointerup', 1000.1)
    click('click', 1000.1)
    await expect(canvasElement.querySelector('.sl-span-brush')).toBeNull()
    await expect(args.onRangeChange).not.toHaveBeenCalled()

    send('pointerdown', 1000)
    send('pointermove', 1500)
    send('pointermove', 3000)
    await waitFor(() => expect(canvasElement.querySelector('.sl-span-brush')).not.toBeNull())
    const band = canvasElement.querySelector('.sl-span-brush')
    const run = part(canvasElement, 'run', '.sl-span-bar')
    const perMs = Number(run.getAttribute('width')) / 4200
    await expect(Number(band?.getAttribute('width'))).toBeCloseTo(2000 * perMs, 0)
    // No tooltip while a band is drawn.
    await expect(chartTooltip(canvasElement)).toBeNull()
    send('pointerup', 3000)
    // The click that ends the drag lands on a bar, and selects nothing.
    part(canvasElement, 'test', '.sl-span-bar').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await waitFor(() => expect(args.onRangeChange).toHaveBeenCalledTimes(1))
    await expect(args.onSpanSelect).not.toHaveBeenCalled()
    await expect(canvasElement.querySelector('.sl-span-brush')).toBeNull()
    const [start, end] = (args.onRangeChange as ReturnType<typeof fn>).mock.calls[0][0] as [number, number]
    await expect(Math.abs(start - 1000)).toBeLessThanOrEqual(20)
    await expect(Math.abs(end - 3000)).toBeLessThanOrEqual(20)
    await expectAnnounced(canvasElement, `Showing ${start} ms to ${end} ms`)
    await waitFor(() => expect(within(canvasElement).getByRole('button', { name: 'Show all' })).toBeVisible())

    // A double-click on the bars shows everything.
    const zoomed = pointerAt(canvasElement, plot)
    zoomed.click('dblclick', 1500)
    await waitFor(() => expect(args.onRangeChange).toHaveBeenLastCalledWith(null))
    await expectAnnounced(canvasElement, 'Showing 0 ms to 4200 ms')
    await waitFor(() => expect(within(canvasElement).queryByRole('button', { name: 'Show all' })).toBeNull())
  },
}

// Controlled: the tree, the window and the cursor each follow their prop,
// and every change comes back through its handler.
function ControlledTimeline(args: SpanTimelineProps) {
  const [expanded, setExpanded] = useState<string[]>(['run'])
  const [range, setRange] = useState<[number, number] | null>([600, 2400])
  const [active, setActive] = useState('test')
  return <div>
    <SpanTimeline {...args} expanded={expanded} onExpandedChange={setExpanded} range={range} onRangeChange={setRange}
      active={active} onActiveChange={setActive} />
    <p data-testid="state">{JSON.stringify({ expanded, range, active })}</p>
  </div>
}
export const Controlled: Story = {
  render: args => <ControlledTimeline {...args} />,
  play: async ({ canvasElement }) => {
    const state = within(canvasElement).getByTestId('state')
    const plot = chartPlot(canvasElement, 'Run trace')
    await expect(shownLabels(canvasElement)).toEqual(['Run', 'Plan', 'Bash · npm test', 'Reply'])
    await expect(canvasElement.querySelector('.sl-span-zoom-range')).toHaveTextContent('Showing 600 ms to 2400 ms')
    plot.focus()
    await expectTooltip(canvasElement, 'Bash · npm test650 ms to 3900 ms')
    await press('{ArrowRight}')
    await waitFor(() => expect(state).toHaveTextContent('"expanded":["run","test"]'))
    await waitFor(() => expect(rows(canvasElement)).toHaveLength(6))
    await press('{ArrowDown}')
    await waitFor(() => expect(state).toHaveTextContent('"active":"build"'))
    await expectTooltip(canvasElement, 'Build700 ms to 1800 ms')
    // Doubling 1800 ms around 1500: from 0, held inside the trace.
    await press('-')
    await waitFor(() => expect(state).toHaveTextContent('"range":[0,3600]'))
    await expect(canvasElement.querySelector('.sl-span-zoom-range')).toHaveTextContent('Showing 0 ms to 3600 ms')
    await realClick(within(canvasElement).getByRole('button', { name: 'Show all' }))
    await waitFor(() => expect(state).toHaveTextContent('"range":null'))
    plot.blur()
  },
}

// A controlled prop with no handler holds: the keys announce what they ask
// for, but the tree stays as the parent says.
export const Held: Story = {
  args: { expanded: [], onExpandedChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    await expect(shownLabels(canvasElement)).toEqual(['Run'])
    plot.focus()
    await press('{ArrowRight}')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['run'])
    await expectAnnounced(canvasElement, 'Run, level 1, 3 inside, expanded')
    await expect(shownLabels(canvasElement)).toEqual(['Run'])
    plot.blur()
  },
}

// Uncontrolled, with defaults: the tree starts as defaultExpanded says, the
// window as defaultRange, and the cursor on defaultActive. A cursor whose span
// is folded away sits on the nearest ancestor shown, and settles there once
// the keys act on it.
export const Defaults: Story = {
  args: { defaultExpanded: ['run'], defaultRange: [0, 2000], defaultActive: 'suite', onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    await expect(shownLabels(canvasElement)).toEqual(['Run', 'Plan', 'Bash · npm test', 'Reply'])
    await expect(canvasElement.querySelector('.sl-span-zoom-range')).toHaveTextContent('Showing 0 ms to 2000 ms')
    plot.focus()
    await expectTooltip(canvasElement, 'Bash · npm test')
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Bash · npm test, level 2, 2 inside, expanded')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('test')
    await waitFor(() => expect(rows(canvasElement)).toHaveLength(6))
    await expectTooltip(canvasElement, 'Bash · npm test')
    await press('{ArrowDown}')
    await expectAnnounced(canvasElement, 'Build, 700 ms to 1800 ms')
    plot.blur()
  },
}

// Each bar takes its colour slot, or its tone over that; a muted duration
// follows a bar where it fits; a label too long for its column ends in an
// ellipsis, and the tooltip shows it whole.
export const Bars: Story = {
  args: {
    label: 'Agent run',
    spans: [
      { id: 'a', label: 'Plan', start: 0, end: 300 },
      { id: 'b', label: 'Read the whole repository index', start: 300, end: 900, color: 4 },
      { id: 'c', label: 'Write', start: 900, end: 1000, tone: 'warning' },
      { id: 'd', label: 'Wait', start: 1000, end: 1000, tone: 'neutral' },
    ],
  },
  render: args => <div style={{ width: 320 }}><SpanTimeline {...args} /></div>,
  play: async ({ canvasElement }) => {
    const color = (id: string) => (part(canvasElement, id, '.sl-span-bar') as SVGElement).style.getPropertyValue('--sl-span-color')
    await expect(color('a')).toBe('var(--sl-chart-1)')
    await expect(color('b')).toBe('var(--sl-chart-4)')
    await expect(color('c')).toBe('var(--sl-warning)')
    await expect(part(canvasElement, 'c', '.sl-span-bar')).toHaveAttribute('data-tone', 'warning')
    await expect(color('d')).toBe('var(--sl-muted)')
    // A span with no length still draws, 2px wide.
    await expect(Number(part(canvasElement, 'd', '.sl-span-bar').getAttribute('width'))).toBe(2)
    await expect(part(canvasElement, 'a', '.sl-span-duration')).toHaveTextContent('300 ms')
    // No chevrons without nesting.
    await expect(canvasElement.querySelector('.sl-span-chevron')).toBeNull()
    const long = part(canvasElement, 'b', '.sl-span-label')
    await expect(long.textContent?.endsWith('…')).toBe(true)
    await expect(long.getBoundingClientRect().right).toBeLessThanOrEqual(part(canvasElement, 'a', '.sl-span-bar').getBoundingClientRect().left)
    await userEvent.hover(long)
    await expectTooltip(canvasElement, 'Read the whole repository index300 ms to 900 ms, 600 ms')
  },
}

// A read-only Gantt view: timestamps on the axis in a date format, durations
// in days, a tick each Monday, and a dashed line at "Today". With ticks the
// axis spans the work exactly.
const day = 86_400_000
const monday = Date.UTC(2026, 9, 5)
const at = (days: number) => monday + days * day
const dates = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const formatDay = (ms: number) => dates.format(ms)
const formatDays = (ms: number) => { const days = Math.round(ms / day); return days === 1 ? '1 day' : `${days} days` }
const plan: TimelineSpan[] = [
  { id: 'design', label: 'Design', start: at(0), end: at(5), color: 2, children: [
    { id: 'research', label: 'Research', start: at(0), end: at(2), color: 2 },
    { id: 'mocks', label: 'Mocks', start: at(2), end: at(5), color: 2, detail: 'Two rounds' },
  ] },
  { id: 'build', label: 'Build', start: at(5), end: at(19), color: 3, children: [
    { id: 'api', label: 'API', start: at(5), end: at(12), color: 3 },
    { id: 'client', label: 'Client', start: at(8), end: at(19), color: 3, tone: 'warning', detail: 'Behind by 2 days' },
  ] },
  { id: 'qa', label: 'QA', start: at(19), end: at(24), color: 4 },
  { id: 'launch', label: 'Launch', start: at(26), end: at(26), tone: 'success' },
]
export const Gantt: Story = {
  args: {
    label: 'Release plan', unit: undefined, spans: plan, format: formatDay, formatDuration: formatDays,
    ticks: [0, 7, 14, 21, 28].map(at), markers: [{ value: at(10), label: 'Today' }], table: true,
  },
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Release plan')
    await expect(plot).toHaveAccessibleDescription('8 spans, Oct 5 to Oct 31. Longest: Build, 14 days.')
    // Mondays inside the plan; Nov 2 falls after it.
    await expect(Array.from(canvasElement.querySelectorAll('.sl-chart-tick'), tick => tick.textContent)).toEqual(['Oct 5', 'Oct 12', 'Oct 19', 'Oct 26'])
    // The plan starts at the axis's left edge.
    const firstLine = canvasElement.querySelector('.sl-chart-gridline')
    await expect(Math.abs(Number(firstLine?.getAttribute('x1')) - Number(part(canvasElement, 'design', '.sl-span-bar').getAttribute('x')))).toBeLessThanOrEqual(1)
    // Today sits between the Oct 12 and Oct 19 gridlines, labelled under the rows.
    const lines = Array.from(canvasElement.querySelectorAll('.sl-chart-gridline'), line => Number(line.getAttribute('x1')))
    const today = Number(canvasElement.querySelector('.sl-span-marker')?.getAttribute('x1'))
    await expect(today > lines[1] && today < lines[2]).toBe(true)
    await expect(canvasElement.querySelector('.sl-span-marker-label')).toHaveTextContent('Today')
    await expect(part(canvasElement, 'design', '.sl-span-duration')).toHaveTextContent('5 days')
    plot.focus()
    await expectTooltip(canvasElement, 'DesignOct 5 to Oct 10, 5 days')
    await press('{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Mocks, Oct 7 to Oct 10, 3 days, level 2, Two rounds')
    await press('{End}')
    await expectAnnounced(canvasElement, 'Launch, Oct 31 to Oct 31, 0 days, level 1')
    const table = within(canvasElement).getByRole('table', { name: 'Release plan: data' })
    await expect(within(table).getByRole('row', { name: 'Client Behind by 2 days Oct 13 Oct 24 11 days' })).toBeVisible()
    plot.blur()
  },
}

// The data table: every span, open or folded, with its start, end and
// duration, the name indented by its level and the detail under it. Shown
// with `table`; otherwise in a visually hidden box for screen readers.
export const Table: Story = {
  args: { table: true, defaultExpanded: [] },
  play: async ({ canvasElement }) => {
    // Only Run shows in the drawing, but the table holds all six spans.
    await expect(rows(canvasElement)).toHaveLength(1)
    const table = within(canvasElement).getByRole('table', { name: 'Run trace: data' })
    await expect(table).toBeVisible()
    await expect(within(table).getAllByRole('columnheader').map(head => head.textContent)).toEqual(['Span', 'Start', 'End', 'Duration'])
    const names = within(table).getAllByRole('rowheader')
    await expect(names.map(name => name.textContent)).toEqual(['Run', 'Plan', 'Bash · npm test exit 1', 'Build', 'Run tests', 'Reply'])
    await expect(names.map(name => name.style.getPropertyValue('--sl-span-level'))).toEqual(['1', '2', '2', '3', '3', '2'])
    await expect(Number.parseFloat(getComputedStyle(names[3]).paddingInlineStart)).toBeGreaterThan(Number.parseFloat(getComputedStyle(names[0]).paddingInlineStart))
    await expect(within(table).getByRole('row', { name: 'Bash · npm test exit 1 650 ms 3900 ms 3250 ms' })).toBeVisible()
  },
}

// Without `table`, the same table sits in a visually hidden box.
export const HiddenTable: Story = {
  name: 'Hidden table',
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole('table', { name: 'Run trace: data' })
    await expect(table.parentElement).toHaveClass('sl-sr')
    await expect(within(table).getAllByRole('row')).toHaveLength(7)
  },
}

// No spans: the summary says so, and the keys do nothing.
export const Empty: Story = {
  args: { spans: [], onActiveChange: fn(), onRangeChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Run trace')
    await expect(plot).toHaveAccessibleDescription('No data.')
    await expect(rows(canvasElement)).toHaveLength(0)
    plot.focus()
    await press('{ArrowDown}+')
    await expect(args.onActiveChange).not.toHaveBeenCalled()
    await expect(args.onRangeChange).not.toHaveBeenCalled()
    await expectNoTooltip(canvasElement)
    plot.blur()
  },
}

// Under RTL the drawing stays physical: the label column stays on the left,
// time runs from left to right, and Right still steps into an open span. The
// zoom row above the plot follows the page's direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { defaultRange: [0, 4000] },
  render: args => <Slant dir="rtl"><SpanTimeline {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const ids = ['run', 'plan', 'test', 'build', 'suite']
    for (const id of ids) {
      await expect(part(canvasElement, id, '.sl-span-label').getBoundingClientRect().right)
        .toBeLessThanOrEqual(part(canvasElement, id, '.sl-span-bar').getBoundingClientRect().left)
    }
    const starts = ['plan', 'test', 'build', 'suite'].map(id => part(canvasElement, id, '.sl-span-bar').getBoundingClientRect().left)
    await expect(starts).toEqual([...starts].sort((a, b) => a - b))
    // The zoom row reads from the right: Show all sits at its left end.
    const zoom = canvasElement.querySelector<HTMLElement>('.sl-span-zoom')
    const showAll = within(canvasElement).getByRole('button', { name: 'Show all' })
    await expect(showAll.getBoundingClientRect().left - (zoom?.getBoundingClientRect().left ?? 0)).toBeLessThan(4)
    const plot = chartPlot(canvasElement, 'Run trace')
    plot.focus()
    await press('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Plan, 0 ms to 600 ms')
    await press('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Run, 0 ms to 4200 ms')
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const timelineRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <SpanTimeline {...args} ref={timelineRef} className="run-trace" data-testid="trace" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('trace')
    await expect(timelineRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'sl-span-timeline', 'run-trace')
    await expect(root).toHaveAttribute('data-kind', 'span')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Run trace'))
  },
}

export const DocsDemo = docsDemo('span-timeline')
