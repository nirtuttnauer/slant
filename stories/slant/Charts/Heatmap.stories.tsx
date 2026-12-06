import type { Meta, StoryObj } from '@storybook/react-vite'
import { Heatmap, Slant, type HeatmapDatum, type ThemeId } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { chartPlot, expectAnnounced } from '../../support/charts'
import { docsDemo, slantStory } from '../../support/slant'

const dayMs = 86_400_000
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// Seventeen days, Wednesday 30 September to Friday 16 October 2026: three week
// columns. Weeks start on Monday by default, so two padding cells sit above
// the first day (Mon 28, Tue 29) and two below the last (Sat 17, Sun 18).
const counts = [3, 0, 5, 2, 0, 8, 2, 4, 0, 6, 3, 3, 7, 0, 2, 9, 4]
const commits: HeatmapDatum[] = counts.map((value, index) => ({ date: iso(Date.UTC(2026, 8, 30) + index * dayMs), value }))

// Twenty-six weeks of made-up activity, Monday 4 May to Sunday 1 November
// 2026: quieter at weekends, with a fixed wobble in place of randomness.
const season: HeatmapDatum[] = Array.from({ length: 182 }, (_, index) => {
  const day = Date.UTC(2026, 4, 4) + index * dayMs
  const weekend = new Date(day).getUTCDay() % 6 === 0
  return { date: iso(day), value: Math.max(0, (weekend ? -4 : 1) + ((index * 7919 + 13) % 11)) }
})

const cell = (canvasElement: HTMLElement, date: string) => {
  const found = canvasElement.querySelector<HTMLElement>(`.sl-heatmap-cell[data-date="${date}"]`)
  if (!found) throw new Error(`No cell for ${date}.`)
  return found
}
const readout = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-heatmap-readout')
// The readout under the grid ends up reading `text`: the value, then the day; or the total.
const expectReadout = (canvasElement: HTMLElement, text: string) => waitFor(() => expect(readout(canvasElement)).toHaveTextContent(text))
const shownDates = (canvasElement: HTMLElement) =>
  Array.from(canvasElement.querySelectorAll('.sl-heatmap-cell[data-shown]'), shown => shown.getAttribute('data-date'))
const texts = (elements: Iterable<Element>) => Array.from(elements, element => element.textContent).filter(Boolean)

// Oklab lightness of a computed colour, read back through a 1px canvas so any
// syntax the browser serialises (rgb(), oklab(), color()) comes out as sRGB.
function lightness(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas.')
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), channel => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
}

const meta = {
  title: 'Slant/Charts/Heatmap',
  component: Heatmap,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Commits', unit: 'commits', data: commits },
} satisfies Meta<typeof Heatmap>
export default meta
type Story = StoryObj<typeof meta>

// Half a year: a column per week, Monday at the top, month names over the
// column holding each month's first day (November's would crowd October's
// last column, so it is dropped), weekday names on every other row. The
// labels, readout and key are visual only; the summary and table carry the data.
export const Playground: Story = {
  args: { label: 'Commits, May to October', data: season },
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Commits, May to October')
    await expect(plot).toHaveAttribute('aria-roledescription', 'chart')
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell')).toHaveLength(182)
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell[data-pad]')).toHaveLength(0)
    await expect(texts(canvasElement.querySelectorAll('.sl-heatmap-month'))).toEqual(['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'])
    await expect(texts(canvasElement.querySelectorAll('.sl-heatmap-weekday'))).toEqual(['Mon', 'Wed', 'Fri', 'Sun'])
    // Each month label sits over the column of its first day: 1 June is a Monday, in the fifth week.
    const june = canvasElement.querySelectorAll('.sl-heatmap-month')[1].getBoundingClientRect()
    await expect(june.left).toBeCloseTo(cell(canvasElement, '2026-06-01').getBoundingClientRect().left, -0.5)
    await expect(canvasElement.querySelector('.sl-heatmap-layout')).toHaveAttribute('aria-hidden', 'true')
    await expect(canvasElement.querySelector('.sl-heatmap-foot')).toHaveAttribute('aria-hidden', 'true')
    await expect(texts(canvasElement.querySelectorAll('.sl-heatmap-key-label'))).toEqual(['Less', 'More'])
    await expect(canvasElement.querySelectorAll('.sl-heatmap-swatch')).toHaveLength(5)
    const total = season.reduce((sum, entry) => sum + entry.value, 0)
    await expectReadout(canvasElement, `Total ${total} commits`)
    // The table is there for screen readers, one row per day, but not on screen.
    const table = within(canvasElement).getByRole('table', { name: 'Commits, May to October: data' })
    await expect(table.parentElement).toHaveClass('sl-sr')
    await expect(within(table).getAllByRole('row')).toHaveLength(183)
  },
}

// The plot is one tab stop, named by the label and described by the summary.
// Up and Down move a day within the week, Left and Right a week, Home and End
// to the first and last day. Nothing wraps, the padding cells around the range
// are skipped, and a key that can't move leaves the cursor and says nothing.
// The readout follows the cursor; Escape hides it, back to the total.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Commits')
    await expect(plot).toHaveAttribute('tabindex', '0')
    await expect(plot).toHaveAccessibleDescription('17 points, September 30, 2026 to October 16, 2026. Highest 9 commits at October 15, 2026, lowest 0 commits at October 1, 2026.')
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell')).toHaveLength(21)
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell[data-pad]')).toHaveLength(4)
    await expectReadout(canvasElement, 'Total 58 commits')
    await expect(shownDates(canvasElement)).toEqual([])

    // The cursor starts on the last day.
    await userEvent.tab()
    await expect(plot).toHaveFocus()
    await expectReadout(canvasElement, '4 commitsFriday, October 16, 2026')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-16'])
    // Below it and to its right are only padding and the edge: the cursor stays.
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    await expectReadout(canvasElement, 'Friday, October 16, 2026')
    await expect(args.onActiveChange).not.toHaveBeenCalled()

    await userEvent.keyboard('{ArrowUp}')
    await expectAnnounced(canvasElement, 'Thursday, October 15, 2026, 9 commits')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('2026-10-15')
    await expectReadout(canvasElement, '9 commitsThursday, October 15, 2026')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Thursday, October 8, 2026, 0 commits')
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Thursday, October 1, 2026, 0 commits')
    await userEvent.keyboard('{ArrowUp}')
    await expectAnnounced(canvasElement, 'Wednesday, September 30, 2026, 3 commits')
    // Above the first day are padding cells, and left of it nothing: it stays.
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}')
    await expectReadout(canvasElement, '3 commitsWednesday, September 30, 2026')
    await expect(args.onActiveChange).toHaveBeenCalledTimes(4)

    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Wednesday, October 7, 2026, 4 commits')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Monday, October 5, 2026, 8 commits')
    // Left of Monday 5 October is Monday 28 September, a padding cell: skipped, so it stays.
    // Up from the top of a column doesn't wrap to the week before.
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-05'])
    // Down from the bottom of a column doesn't wrap to the week after.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Sunday, October 11, 2026, 3 commits')
    await userEvent.keyboard('{ArrowDown}')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-11'])
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('2026-10-11')

    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Friday, October 16, 2026, 4 commits')
    await userEvent.keyboard('{Home}')
    await expectAnnounced(canvasElement, 'Wednesday, September 30, 2026, 3 commits')
    await expect(plot).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    await expectReadout(canvasElement, 'Total 58 commits')
    await expect(shownDates(canvasElement)).toEqual([])
    await userEvent.keyboard('{ArrowRight}')
    await expectReadout(canvasElement, '4 commitsWednesday, October 7, 2026')
    plot.blur()
    await expectReadout(canvasElement, 'Total 58 commits')
  },
}

// Hovering a day shows it in the readout and rings it, without moving the
// keyboard cursor or speaking; leaving the plot goes back to the total.
export const Hover: Story = {
  args: { onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const day = cell(canvasElement, '2026-10-05')
    await userEvent.hover(day)
    await expectReadout(canvasElement, '8 commitsMonday, October 5, 2026')
    await waitFor(() => expect(day).toHaveAttribute('data-shown'))
    await userEvent.hover(cell(canvasElement, '2026-10-15'))
    await expectReadout(canvasElement, '9 commitsThursday, October 15, 2026')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-15'])
    await userEvent.unhover(cell(canvasElement, '2026-10-15'))
    await expectReadout(canvasElement, 'Total 58 commits')
    await expect(shownDates(canvasElement)).toEqual([])
    await expect(args.onActiveChange).not.toHaveBeenCalled()
  },
}

// Three steps above empty, topping out at 6: a value of 6 or more is the top
// step. `start` and `end` stretch the range past the data, so those days
// count as 0 and no padding is left. `defaultActive` picks the first day the
// cursor shows, and the table is on screen.
export const Levels: Story = {
  args: { levels: 3, max: 6, start: '2026-09-28', end: '2026-10-18', defaultActive: '2026-10-02', table: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell[data-pad]')).toHaveLength(0)
    await expect(canvasElement.querySelectorAll('.sl-heatmap-cell[data-level]')).toHaveLength(21)
    const levels = (dates: string[]) => dates.map(date => cell(canvasElement, date).getAttribute('data-level'))
    // 0 (and the days without data), 2, 3, 4, 5, 9.
    await expect(levels(['2026-09-28', '2026-10-01', '2026-10-03', '2026-09-30', '2026-10-07', '2026-10-02', '2026-10-15', '2026-10-18']))
      .toEqual(['0', '0', '1', '2', '2', '3', '3', '0'])
    await expect(Array.from(canvasElement.querySelectorAll('.sl-heatmap-swatch'), swatch => swatch.getAttribute('data-level'))).toEqual(['0', '1', '2', '3'])
    // Each step mixes in more accent: the empty surface first, the accent itself last.
    const swatches = Array.from(canvasElement.querySelectorAll('.sl-heatmap-swatch'), swatch => getComputedStyle(swatch).backgroundColor)
    const root = getComputedStyle(canvasElement.querySelector('.sl-heatmap') as Element)
    await expect(lightness(swatches[0])).toBeCloseTo(lightness(root.getPropertyValue('--sl-surface-2').trim()), 2)
    await expect(lightness(swatches[3])).toBeCloseTo(lightness(root.getPropertyValue('--sl-accent').trim()), 2)
    await expect(getComputedStyle(cell(canvasElement, '2026-10-15')).backgroundColor).toBe(swatches[3])

    const plot = chartPlot(canvasElement, 'Commits')
    await expect(plot).toHaveAccessibleDescription('21 points, September 28, 2026 to October 18, 2026. Highest 9 commits at October 15, 2026, lowest 0 commits at September 28, 2026.')
    const table = within(canvasElement).getByRole('table', { name: 'Commits: data' })
    await expect(within(table).getAllByRole('columnheader').map(head => head.textContent)).toEqual(['Date', 'commits'])
    await expect(within(table).getByRole('row', { name: 'October 15, 2026 9 commits' })).toBeVisible()
    await expect(within(table).getByRole('row', { name: 'September 28, 2026 0 commits' })).toBeVisible()

    plot.focus()
    await expectReadout(canvasElement, '5 commitsFriday, October 2, 2026')
    // With the range stretched to Monday 28 September, Up now reaches it.
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Monday, September 28, 2026, 0 commits')
    await userEvent.keyboard('{End}')
    await expectAnnounced(canvasElement, 'Sunday, October 18, 2026, 0 commits')
    plot.blur()
  },
}

// The ramp in all four themes at once, six steps deep: its lightness moves
// one way from empty to full, up from the dark surface in Sage, Moon and
// Ember, and down from the light one in Paper.
const themes: { theme: ThemeId; rising: boolean }[] = [
  { theme: 'sage', rising: true }, { theme: 'moon', rising: true }, { theme: 'ember', rising: true }, { theme: 'paper', rising: false },
]
export const Ramp: Story = {
  name: 'Ramp in every theme',
  args: { levels: 6 },
  render: args => <div style={{ display: 'grid', gap: 12 }}>
    {themes.map(({ theme }) => <Slant key={theme} theme={theme} data-testid={theme} style={{ background: 'var(--sl-bg)', padding: 12, borderRadius: 8 }}>
      <Heatmap {...args} label={`Commits, ${theme}`} />
    </Slant>)}
  </div>,
  play: async ({ canvasElement }) => {
    for (const { theme, rising } of themes) {
      const root = within(canvasElement).getByTestId(theme)
      const steps = Array.from(root.querySelectorAll('.sl-heatmap-swatch'), swatch => lightness(getComputedStyle(swatch).backgroundColor))
      await expect(steps).toHaveLength(7)
      const ordered = steps.slice(1).every((step, index) => (rising ? step > steps[index] : step < steps[index]))
      await expect({ theme, steps, ordered }).toEqual({ theme, steps, ordered: true })
      // The cells wear the same colours as the key.
      const swatches = Array.from(root.querySelectorAll('.sl-heatmap-swatch'), swatch => getComputedStyle(swatch).backgroundColor)
      for (const day of root.querySelectorAll('.sl-heatmap-cell[data-level]')) {
        await expect(getComputedStyle(day).backgroundColor).toBe(swatches[Number(day.getAttribute('data-level'))])
      }
    }
  },
}

// Weeks that start on Sunday: Sunday heads each column and the weekday names
// follow. Sunday 4 October now opens a new week, so Down from Saturday 3
// October stays, and Right moves to the next Saturday.
export const WeekStart: Story = {
  name: 'Week starting Sunday',
  args: { weekStartsOn: 0 },
  play: async ({ canvasElement }) => {
    await expect(texts(canvasElement.querySelectorAll('.sl-heatmap-weekday'))).toEqual(['Sun', 'Tue', 'Thu', 'Sat'])
    // Sun 27, Mon 28 and Tue 29 September pad the first week; Sat 17 October the last.
    const cells = Array.from(canvasElement.querySelectorAll('.sl-heatmap-cell'))
    await expect(cells.map(day => day.hasAttribute('data-pad'))).toEqual([true, true, true, ...counts.map(() => false), true])
    const top = (date: string) => cell(canvasElement, date).getBoundingClientRect().top
    await expect(top('2026-10-04')).toBeCloseTo(top('2026-10-11'), 0)
    await expect(top('2026-10-04')).toBeLessThan(top('2026-10-05'))
    await expect(top('2026-10-03')).toBeGreaterThan(top('2026-10-04'))

    const plot = chartPlot(canvasElement, 'Commits')
    plot.focus()
    await userEvent.keyboard('{Home}{ArrowDown}{ArrowDown}{ArrowDown}')
    await expectAnnounced(canvasElement, 'Saturday, October 3, 2026, 2 commits')
    await userEvent.keyboard('{ArrowDown}')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-03'])
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Saturday, October 10, 2026, 3 commits')
    // Below it is the next week's Sunday, and right of it Saturday 17 October, a padding cell: it stays.
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-10'])
    // Sunday 11 October heads the last column, so Up from it stays too.
    await userEvent.keyboard('{End}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}')
    await expectAnnounced(canvasElement, 'Sunday, October 11, 2026, 3 commits')
    await userEvent.keyboard('{ArrowUp}')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-11'])
    plot.blur()
  },
}

// A year in a narrow box: the plot scrolls sideways and keeps the cursor's
// week in view, starting at the last day.
export const Scrolling: Story = {
  name: 'Scrolls to the cursor',
  args: { label: 'Commits, May to October', data: season },
  render: args => <div style={{ inlineSize: 220 }}><Heatmap {...args} /></div>,
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Commits, May to October')
    await expect(plot.scrollWidth).toBeGreaterThan(plot.clientWidth)
    const inView = (date: string) => {
      const box = plot.getBoundingClientRect(), at = cell(canvasElement, date).getBoundingClientRect()
      return at.left >= box.left && at.right <= box.right
    }
    await waitFor(() => expect(inView('2026-11-01')).toBe(true))
    await expect(inView('2026-05-04')).toBe(false)
    plot.focus()
    await userEvent.keyboard('{Home}')
    await waitFor(() => expect(inView('2026-05-04')).toBe(true))
    await userEvent.keyboard('{End}')
    await waitFor(() => expect(inView('2026-11-01')).toBe(true))
    plot.blur()
  },
}

// A controlled chart: `active` holds the cursor, and a key press asks for
// the next day through onActiveChange. This parent never agrees, so it stays.
export const Controlled: Story = {
  args: { active: '2026-10-05', onActiveChange: fn() },
  play: async ({ args, canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Commits')
    plot.focus()
    await expectReadout(canvasElement, '8 commitsMonday, October 5, 2026')
    await userEvent.keyboard('{ArrowDown}')
    await expect(args.onActiveChange).toHaveBeenLastCalledWith('2026-10-06')
    await expect(shownDates(canvasElement)).toEqual(['2026-10-05'])
    plot.blur()
  },
}

// Under RTL the grid stays physical: the weeks still run from left to right,
// the weekday names stay on the left, and Right still moves to the next week.
// The readout and the key under it follow the reading direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Heatmap {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const plot = chartPlot(canvasElement, 'Commits')
    await expect(getComputedStyle(plot).direction).toBe('ltr')
    const left = (date: string) => cell(canvasElement, date).getBoundingClientRect().left
    await expect(left('2026-09-30')).toBeLessThan(left('2026-10-07'))
    await expect(left('2026-10-07')).toBeLessThan(left('2026-10-14'))
    const weekdays = (canvasElement.querySelector('.sl-heatmap-weekdays') as Element).getBoundingClientRect()
    await expect(weekdays.right).toBeLessThanOrEqual((canvasElement.querySelector('.sl-heatmap-grid') as Element).getBoundingClientRect().left)
    const key = (canvasElement.querySelector('.sl-heatmap-key') as Element).getBoundingClientRect()
    await expect((readout(canvasElement) as Element).getBoundingClientRect().left).toBeGreaterThan(key.left)
    plot.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expectAnnounced(canvasElement, 'Friday, October 9, 2026, 6 commits')
    await userEvent.keyboard('{ArrowRight}')
    await expectAnnounced(canvasElement, 'Friday, October 16, 2026, 4 commits')
    plot.blur()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const chartRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Heatmap {...args} ref={chartRef} className="commit-grid" data-testid="commits" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('commits')
    await expect(chartRef.current).toBe(root)
    await expect(root).toHaveClass('sl-chart', 'sl-heatmap', 'commit-grid')
    await expect(root).toContainElement(chartPlot(canvasElement, 'Commits'))
  },
}

export const DocsDemo = docsDemo('heatmap')
