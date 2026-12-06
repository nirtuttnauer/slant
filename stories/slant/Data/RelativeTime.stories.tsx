import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, RelativeTime, Row, Stack, Text } from '@tutn/slant'
import { createRef } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const second = 1000, minute = 60_000, hour = 3_600_000, day = 86_400_000

// A clock the play functions move by hand. Each story resets its own before it renders.
function manualClock() {
  let time = 0
  return { now: () => time, set: (ms: number) => { time = ms }, advance: (ms: number) => { time += ms } }
}

// Shows the page again. useNow ticks every shared clock at once when the page
// becomes visible, so a story sees a minute's or an hour's tick without
// waiting it out. It waits a moment first, for the last render's change of
// clock to settle, and so the clocks read a later time than they last did.
async function tick() {
  await new Promise(resolve => setTimeout(resolve, 30))
  document.dispatchEvent(new Event('visibilitychange'))
}

const meta = {
  title: 'Slant/Data/RelativeTime',
  component: RelativeTime,
  tags: ['slant'],
  ...slantStory,
  // The playground runs on the real clock: twelve seconds before the stories load.
  args: { date: Date.now() - 12_000 },
  render: args => <Text variant="hint">Updated <RelativeTime {...args} /></Text>,
} satisfies Meta<typeof RelativeTime>
export default meta
type Story = StoryObj<typeof meta>

function timeIn(root: HTMLElement, testId?: string) {
  const time = testId ? within(root).getByTestId(testId) : root.querySelector('time')
  if (!time) throw new Error('No <time> rendered.')
  return time
}
// The element the trigger's aria-describedby ends with: the tooltip, shown or not.
function tooltipOf(trigger: HTMLElement) {
  const ids = trigger.getAttribute('aria-describedby')?.split(' ') ?? []
  const tooltip = trigger.ownerDocument.getElementById(ids[ids.length - 1] ?? '')
  if (!tooltip) throw new Error('The time’s aria-describedby does not resolve.')
  return tooltip
}
const lang = () => document.documentElement.lang || 'en'

// A <time> carrying the ISO date, reading the time relative to now, and a tab stop for its tooltip.
export const Playground: Story = {
  play: async ({ args, canvasElement }) => {
    const time = timeIn(canvasElement)
    await expect(time.tagName).toBe('TIME')
    await expect(time).toHaveClass('sl-relative-time')
    await expect(time).toHaveAttribute('datetime', new Date(args.date).toISOString())
    await expect(time.textContent).toMatch(/^\d+ seconds? ago$|^1 minute ago$/)
    await expect(time).toHaveAttribute('tabindex', '0')
    await expect(time).not.toHaveAttribute('title')
    await expect(time).not.toHaveAttribute('data-stale')
  },
}

const at = Date.UTC(2026, 9, 31, 12)
const wording: [number, string][] = [
  [0, 'now'],
  [-12 * second, '12 seconds ago'],
  [-59.4 * second, '59 seconds ago'],
  // 59.6 seconds rounds to 60, which reads as a minute.
  [-59.6 * second, '1 minute ago'],
  [-90 * second, '2 minutes ago'],
  [-3 * hour, '3 hours ago'],
  [-23.6 * hour, 'yesterday'],
  [-30 * hour, 'yesterday'],
  [3 * day, 'in 3 days'],
  [-14 * day, '2 weeks ago'],
  [-45 * day, 'last month'],
  [152.2 * day, 'in 5 months'],
  [-400 * day, 'last year'],
  [3 * 365.25 * day, 'in 3 years'],
]

// The largest unit that fits, rounded to the nearest whole one: seconds under
// a minute, then minutes, hours, days, weeks, months and years, the past and
// the future. numeric: 'auto' says "now", "yesterday" and "last month".
export const Wording: Story = {
  render: () => <Stack gap={4}>
    {wording.map(([offset]) => <Text key={offset} variant="hint">
      <RelativeTime date={at + offset} now={() => at} tooltip={false} data-testid={`offset ${offset}`} />
    </Text>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const [offset, words] of wording) {
      const time = timeIn(canvasElement, `offset ${offset}`)
      await expect(time).toHaveTextContent(words)
      await expect(time).toHaveAttribute('datetime', new Date(at + offset).toISOString())
    }
  },
}

// format lays Intl's options over the default (numeric 'auto', style 'long');
// locale writes it in another language and sets lang to match; a locale tag
// Intl can't read falls back to English.
export const Formats: Story = {
  render: () => <Stack gap={4}>
    <Text variant="hint"><RelativeTime data-testid="always" date={at - day} now={() => at} format={{ numeric: 'always' }} /></Text>
    <Text variant="hint"><RelativeTime data-testid="always now" date={at} now={() => at} format={{ numeric: 'always' }} /></Text>
    <Text variant="hint"><RelativeTime data-testid="short" date={at - 12 * second} now={() => at} format={{ style: 'short' }} /></Text>
    <Text variant="hint"><RelativeTime data-testid="short yesterday" date={at - day} now={() => at} format={{ style: 'short' }} /></Text>
    <Text variant="hint"><RelativeTime data-testid="hebrew" date={at + 3 * day} now={() => at} locale="he" /></Text>
    <Text variant="hint"><RelativeTime data-testid="unreadable" date={at - 12 * second} now={() => at} locale="not a locale!" /></Text>
  </Stack>,
  play: async ({ canvasElement }) => {
    await expect(timeIn(canvasElement, 'always')).toHaveTextContent('1 day ago')
    await expect(timeIn(canvasElement, 'always now')).toHaveTextContent('0 seconds ago')
    await expect(timeIn(canvasElement, 'short')).toHaveTextContent(new Intl.RelativeTimeFormat('en', { style: 'short' }).format(-12, 'second'))
    // The default's numeric: 'auto' stays under a style of your own.
    await expect(timeIn(canvasElement, 'short yesterday')).toHaveTextContent('yesterday')
    const hebrew = timeIn(canvasElement, 'hebrew')
    await expect(hebrew).toHaveTextContent(new Intl.RelativeTimeFormat('he', { numeric: 'auto' }).format(3, 'day'))
    await expect(hebrew).toHaveAttribute('lang', 'he')
    await expect(tooltipOf(hebrew)).toHaveAttribute('lang', 'he')
    await expect(tooltipOf(hebrew)).toHaveTextContent(new Intl.DateTimeFormat('he', { dateStyle: 'full', timeStyle: 'short' }).format(at + 3 * day))
    const unreadable = timeIn(canvasElement, 'unreadable')
    await expect(unreadable).toHaveTextContent('12 seconds ago')
    await expect(unreadable).toHaveAttribute('lang', 'en')
    // Without a locale of its own, it follows the document and sets no lang.
    await expect(timeIn(canvasElement, 'always')).not.toHaveAttribute('lang')
  },
}

// It keeps itself current on the page's shared clock: every second under a
// minute (with no help from the story), then every minute, then every hour.
const tickingClock = manualClock()
export const Ticking: Story = {
  args: { date: 0, now: tickingClock.now },
  beforeEach: () => { tickingClock.set(12 * second) },
  play: async ({ canvasElement }) => {
    const time = timeIn(canvasElement)
    await expect(time).toHaveTextContent('12 seconds ago')
    tickingClock.advance(second)
    await waitFor(() => expect(time).toHaveTextContent('13 seconds ago'), { timeout: 2500 })
    tickingClock.set(61 * second)
    await waitFor(() => expect(time).toHaveTextContent('1 minute ago'), { timeout: 2500 })
    tickingClock.set(2 * minute + 10 * second)
    await tick()
    await waitFor(() => expect(time).toHaveTextContent('2 minutes ago'))
    tickingClock.set(5 * hour)
    await tick()
    await waitFor(() => expect(time).toHaveTextContent('5 hours ago'))
    tickingClock.set(26 * hour)
    await tick()
    await waitFor(() => expect(time).toHaveTextContent('yesterday'))
    tickingClock.set(3 * day)
    await tick()
    await waitFor(() => expect(time).toHaveTextContent('3 days ago'))
  },
}

// Past staleAfter it turns the warning colour and gets data-stale. Nearing
// the threshold it ticks every second, so it turns stale on time even when
// its words change only every minute. A time in the future is never stale.
const staleClock = manualClock()
export const Stale: Story = {
  args: { date: 0, now: staleClock.now, staleAfter: 10 * minute },
  beforeEach: () => { staleClock.set(10 * minute - 2 * second) },
  render: args => <Stack gap={4}>
    <Text variant="hint">Prices captured <RelativeTime {...args} data-testid="captured" /></Text>
    <Text variant="hint">Next sync <RelativeTime {...args} date={hour} data-testid="next" /></Text>
  </Stack>,
  play: async ({ canvasElement }) => {
    const captured = timeIn(canvasElement, 'captured'), next = timeIn(canvasElement, 'next')
    await expect(captured).toHaveTextContent('10 minutes ago')
    await expect(captured).not.toHaveAttribute('data-stale')
    const fresh = getComputedStyle(captured).color
    await expect(fresh).toBe(getComputedStyle(next).color)
    staleClock.advance(3 * second)
    await waitFor(() => expect(captured).toHaveAttribute('data-stale', ''), { timeout: 2500 })
    await expect(getComputedStyle(captured).color).not.toBe(fresh)
    await expect(next).toHaveTextContent('in 50 minutes')
    await expect(next).not.toHaveAttribute('data-stale')
  },
}

// The full date shows in a Tooltip, never a title: after a rest of the
// pointer, and on keyboard focus, since the time is a tab stop. It describes
// the time. Escape hides it and leaves focus on the time.
const updated = at - 150 * minute
export const FullDate: Story = {
  name: 'Full date',
  args: { date: updated, now: () => at },
  render: args => <Row style={{ paddingBlockStart: 48 }}>
    <Button>Before</Button>
    <Text>Updated <RelativeTime {...args} /></Text>
    <Button>After</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), time = timeIn(canvasElement), tooltip = tooltipOf(time)
    const full = new Intl.DateTimeFormat(lang(), { dateStyle: 'full', timeStyle: 'short' }).format(updated)
    await expect(time).toHaveTextContent('3 hours ago')
    await expect(tooltip).toHaveAttribute('role', 'tooltip')
    await expect(tooltip).toHaveTextContent(full)
    await expect(time).toHaveAccessibleDescription(full)
    await expect(time).not.toHaveAttribute('title')
    await expect(tooltip).toHaveAttribute('hidden')

    await userEvent.hover(time)
    await waitFor(() => expect(tooltip).not.toHaveAttribute('hidden'))
    await userEvent.unhover(time)
    await waitFor(() => expect(tooltip).toHaveAttribute('hidden'))

    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(time).toHaveFocus()
    await waitFor(() => expect(tooltip).not.toHaveAttribute('hidden'))
    await press('{Escape}')
    await waitFor(() => expect(tooltip).toHaveAttribute('hidden'))
    await expect(time).toHaveFocus()
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// tooltip={false}: no tooltip, no description, and no tab stop.
export const WithoutTooltip: Story = {
  name: 'Without tooltip',
  args: { date: at - 12 * second, now: () => at, tooltip: false },
  render: args => <Row><Button>Before</Button><Text>Sent <RelativeTime {...args} /></Text><Button>After</Button></Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement), time = timeIn(canvasElement)
    await expect(time).toHaveTextContent('12 seconds ago')
    await expect(time).not.toHaveAttribute('tabindex')
    await expect(time).not.toHaveAttribute('aria-describedby')
    await expect(canvasElement.ownerDocument.querySelector('[role="tooltip"]')).toBeNull()
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
  },
}

// A date nothing can read shows a dash, with no dateTime, tooltip or tab stop.
export const Invalid: Story = {
  args: { date: 'not a date', now: () => at },
  play: async ({ canvasElement }) => {
    const time = timeIn(canvasElement)
    await expect(time).toHaveTextContent('—')
    await expect(time).not.toHaveAttribute('datetime')
    await expect(time).not.toHaveAttribute('tabindex')
    await expect(time).not.toHaveAttribute('aria-describedby')
    await expect(time).not.toHaveAttribute('data-stale')
  },
}

// With no clock on the server and during hydration, it writes the absolute
// date; once hydrated it reads relative to now, with no mismatch. (The
// tooltip's portal needs a document, which this in-browser server render has
// and a real server doesn't, so the tooltip is off here.)
export const ServerRender: Story = {
  name: 'Server render',
  render: () => <div data-testid="host" />,
  play: async ({ canvasElement }) => {
    const date = Date.UTC(2026, 9, 31, 9, 30)
    const element = <RelativeTime date={date} now={() => date + 12 * second} tooltip={false} />
    const host = within(canvasElement).getByTestId('host')
    host.innerHTML = renderToString(element)
    const time = timeIn(host)
    await expect(time).toHaveTextContent(new Intl.DateTimeFormat(lang(), { dateStyle: 'medium', timeStyle: 'short' }).format(date))
    await expect(time).toHaveAttribute('datetime', new Date(date).toISOString())

    const errors: unknown[] = []
    const consoleError = spyOn(console, 'error')
    const root = hydrateRoot(host, element, { onRecoverableError: error => { errors.push(error) } })
    try {
      await waitFor(() => expect(timeIn(host)).toHaveTextContent('12 seconds ago'))
      await expect(timeIn(host)).toBe(time)
      await expect(errors).toEqual([])
      await expect(consoleError).not.toHaveBeenCalled()
    } finally {
      consoleError.mockRestore()
      root.unmount()
    }
  },
}

// The ref reaches the <time>, and className, style and other attributes land on it.
const timeRef = createRef<HTMLTimeElement>()
export const Ref: Story = {
  args: { date: at - 12 * second, now: () => at },
  render: args => <RelativeTime {...args} ref={timeRef} className="run-updated" style={{ fontWeight: 600 }} data-testid="time" />,
  play: async ({ canvasElement }) => {
    const time = timeIn(canvasElement, 'time')
    await expect(timeRef.current).toBe(time)
    await expect(time).toHaveClass('sl-relative-time', 'run-updated')
    await expect(time).toHaveStyle({ fontWeight: '600' })
  },
}

export const DocsDemo = docsDemo('relative-time')
