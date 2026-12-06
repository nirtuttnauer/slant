import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Countdown, type CountdownProps, Row, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A clock the play functions move by hand, so no test waits out real seconds.
// Each story resets its own before it renders. Starting 990ms in, a target on
// a whole second leaves a remainder of 10ms, so the countdown re-reads the
// clock every 10ms while the story holds it still, and each advance shows
// within a frame or two.
function manualClock() {
  let time = 0
  return { now: () => time, set: (ms: number) => { time = ms }, advance: (ms: number) => { time += ms } }
}

const meta = {
  title: 'Slant/Feedback/Countdown',
  component: Countdown,
  tags: ['slant'],
  ...slantStory,
  // The playground runs on the real clock: an hour, two minutes and three
  // seconds from when the stories load.
  args: { to: Date.now() + 3_723_000, label: 'Build starts in' },
} satisfies Meta<typeof Countdown>
export default meta
type Story = StoryObj<typeof meta>

const timer = (canvasElement: HTMLElement, name = 'Build starts in') => within(canvasElement).getByRole('timer', { name })
const groups = (root: Element) => Array.from(root.querySelectorAll('.sl-countdown-group'), group => group.textContent)
const said = (root: Element) => root.querySelector('.sl-countdown > .sl-sr')?.textContent
const polite = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
// Long enough for the announcer's 50ms beat; used only to show nothing happened.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))

// A timer named by its label; the digits are hidden, and a hidden line says the time in words.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const root = timer(canvasElement)
    await expect(root).not.toHaveAttribute('aria-live')
    await expect(root.querySelector('.sl-countdown-digits')).toHaveAttribute('aria-hidden', 'true')
    await expect(groups(root)).toHaveLength(3)
    await expect(said(root)).toMatch(/^1 hour, 2 minutes(, \d+ seconds?)? left$/)
  },
}

// Each second shows as the clock passes it; the words follow; the ticking is never announced.
const tickingClock = manualClock()
export const Ticking: Story = {
  args: { to: 65_000, now: tickingClock.now },
  beforeEach: () => { tickingClock.set(990) },
  play: async ({ canvasElement }) => {
    const root = timer(canvasElement)
    await expect(groups(root)).toEqual(['01', '05'])
    await expect(said(root)).toBe('1 minute, 5 seconds left')
    tickingClock.advance(1_000)
    await waitFor(() => expect(groups(root)).toEqual(['01', '04']))
    await expect(said(root)).toBe('1 minute, 4 seconds left')
    tickingClock.advance(4_000)
    await waitFor(() => expect(said(root)).toBe('1 minute left'))
    await expect(groups(root)).toEqual(['01', '00'])
    tickingClock.advance(1_000)
    await waitFor(() => expect(groups(root)).toEqual(['00', '59']))
    await expect(root).not.toHaveAttribute('data-done')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
  },
}

function Extendable({ onComplete, now }: Pick<CountdownProps, 'onComplete' | 'now'>) {
  const [to, setTo] = useState(3_000)
  return <Row>
    <Countdown to={to} now={now} label="Session locks in" onComplete={onComplete} />
    <Button size="sm" onClick={() => setTo(at => at + 5_000)}>Add 5 seconds</Button>
  </Row>
}

// At zero it stops, sets data-done, says "Time is up" once and calls
// onComplete once. A later `to` starts it again, and it completes again.
const completeClock = manualClock()
export const Complete: Story = {
  args: { onComplete: fn(), now: completeClock.now },
  beforeEach: () => { completeClock.set(990) },
  render: args => <Extendable onComplete={args.onComplete} now={args.now} />,
  play: async ({ args, canvasElement }) => {
    const root = timer(canvasElement, 'Session locks in')
    await expect(groups(root)).toEqual(['00', '03'])
    completeClock.advance(2_000)
    await waitFor(() => expect(groups(root)).toEqual(['00', '01']))
    await expect(args.onComplete).not.toHaveBeenCalled()
    completeClock.advance(1_000)
    await waitFor(() => expect(root).toHaveAttribute('data-done'))
    await expect(groups(root)).toEqual(['00', '00'])
    await expect(said(root)).toBe('Time is up')
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Time is up'))
    await expect(args.onComplete).toHaveBeenCalledTimes(1)
    completeClock.advance(5_000)
    await settle()
    await expect(args.onComplete).toHaveBeenCalledTimes(1)

    // Put the clock back to just after the old target, then move the target
    // five seconds on: 4.01s left, which shows as 00:05.
    completeClock.set(3_990)
    const region = polite(canvasElement)
    if (region) region.textContent = ''
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add 5 seconds' }))
    await waitFor(() => expect(groups(root)).toEqual(['00', '05']))
    await expect(root).not.toHaveAttribute('data-done')
    completeClock.advance(5_000)
    await waitFor(() => expect(root).toHaveAttribute('data-done'))
    await waitFor(() => expect(polite(canvasElement)).toHaveTextContent('Time is up'))
    await expect(args.onComplete).toHaveBeenCalledTimes(2)
  },
}

// A target already past: zero and data-done from the first frame, onComplete
// once, and no announcement, since nothing just happened.
export const AlreadyPast: Story = {
  name: 'Already past',
  args: { to: '2026-01-01T00:00:00Z', now: () => Date.UTC(2026, 0, 2), onComplete: fn() },
  play: async ({ args, canvasElement }) => {
    const root = timer(canvasElement)
    await expect(root).toHaveAttribute('data-done')
    await expect(groups(root)).toEqual(['00', '00'])
    await expect(said(root)).toBe('Time is up')
    await waitFor(() => expect(args.onComplete).toHaveBeenCalledTimes(1))
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await expect(args.onComplete).toHaveBeenCalledTimes(1)
  },
}

// announce={false}: it still completes, quietly.
const quietClock = manualClock()
export const Quiet: Story = {
  args: { to: 2_000, now: quietClock.now, announce: false, onComplete: fn() },
  beforeEach: () => { quietClock.set(990) },
  play: async ({ args, canvasElement }) => {
    const root = timer(canvasElement)
    await expect(groups(root)).toEqual(['00', '02'])
    quietClock.advance(2_000)
    await waitFor(() => expect(root).toHaveAttribute('data-done'))
    await expect(args.onComplete).toHaveBeenCalledTimes(1)
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
  },
}

const dayAndMore = 93_784_000 // 1 day, 2 hours, 3 minutes, 4 seconds
const minutes = 184_000 // 3 minutes, 4 seconds
const units = ['auto', 'dhms', 'hms', 'ms'] as const

// auto shows days and hours only when there are some; the fixed sets always
// show their groups, the largest carrying the rest. The words are the same.
export const Units: Story = {
  render: args => <Stack gap={10}>
    {[dayAndMore, minutes].map(left => <Row key={left}>
      {units.map(unit => <Countdown key={unit} {...args} size="sm" to={left} now={() => 0} units={unit} label={`${unit} ${left}`} />)}
    </Row>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const expected: Record<string, (string | null)[]> = {
      [`auto ${dayAndMore}`]: ['01', '02', '03', '04'],
      [`dhms ${dayAndMore}`]: ['01', '02', '03', '04'],
      [`hms ${dayAndMore}`]: ['26', '03', '04'],
      [`ms ${dayAndMore}`]: ['1563', '04'],
      [`auto ${minutes}`]: ['03', '04'],
      [`dhms ${minutes}`]: ['00', '00', '03', '04'],
      [`hms ${minutes}`]: ['00', '03', '04'],
      [`ms ${minutes}`]: ['03', '04'],
    }
    for (const [name, digits] of Object.entries(expected)) {
      await expect(groups(timer(canvasElement, name))).toEqual(digits)
    }
    await expect(said(timer(canvasElement, `ms ${dayAndMore}`))).toBe('1 day, 2 hours, 3 minutes, 4 seconds left')
    await expect(said(timer(canvasElement, `dhms ${minutes}`))).toBe('3 minutes, 4 seconds left')
    // The separators: one colon of two slanted pixels between each pair of groups.
    const dhms = timer(canvasElement, `dhms ${minutes}`)
    await expect(dhms.querySelectorAll('.sl-countdown-separator')).toHaveLength(3)
    await expect(dhms.querySelectorAll('.sl-countdown-pixel')).toHaveLength(6)
  },
}

function Pausable({ now }: Pick<CountdownProps, 'now'>) {
  const [paused, setPaused] = useState(true)
  return <Row>
    <Countdown to={65_000} now={now} label="Build starts in" paused={paused} />
    <Button size="sm" onClick={() => setPaused(value => !value)}>{paused ? 'Resume' : 'Pause'}</Button>
  </Row>
}

// Paused holds the display; `to` is a fixed moment, so resuming catches up with the clock.
const pausedClock = manualClock()
export const Paused: Story = {
  args: { now: pausedClock.now },
  beforeEach: () => { pausedClock.set(990) },
  render: args => <Pausable now={args.now} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = timer(canvasElement)
    await expect(root).toHaveAttribute('data-paused')
    await expect(groups(root)).toEqual(['01', '05'])
    pausedClock.advance(3_000)
    await settle()
    await expect(groups(root)).toEqual(['01', '05'])
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(groups(root)).toEqual(['01', '02']))
    await expect(root).not.toHaveAttribute('data-paused')
    pausedClock.advance(1_000)
    await waitFor(() => expect(groups(root)).toEqual(['01', '01']))
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(root).toHaveAttribute('data-paused'))
    pausedClock.advance(1_000)
    await settle()
    await expect(groups(root)).toEqual(['01', '01'])
  },
}

// The server's frame is a placeholder with nothing in words, so hydration
// agrees whatever the two clocks say; the time appears once it mounts.
export const ServerRender: Story = {
  name: 'Server render',
  render: () => <div data-testid="host" />,
  play: async ({ canvasElement }) => {
    const element = <Countdown to={65_000} now={() => 0} label="Build starts in" />
    const host = within(canvasElement).getByTestId('host')
    // In a browser useIsomorphicLayoutEffect picks the layout effect, which
    // the server renderer warns about; on a real server it is useEffect.
    const serverWarning = spyOn(console, 'error').mockImplementation(() => {})
    host.innerHTML = renderToString(element)
    serverWarning.mockRestore()
    await expect(groups(host)).toEqual(['--', '--'])
    await expect(host.querySelector('.sl-countdown > .sl-sr')).toBeEmptyDOMElement()
    await expect(host.querySelector('[data-done]')).toBeNull()

    const errors: unknown[] = []
    const consoleError = spyOn(console, 'error')
    const root = hydrateRoot(host, element, { onRecoverableError: error => { errors.push(error) } })
    try {
      await waitFor(() => expect(groups(host)).toEqual(['01', '05']))
      await expect(said(host)).toBe('1 minute, 5 seconds left')
      await expect(errors).toEqual([])
      await expect(consoleError).not.toHaveBeenCalled()
    } finally {
      consoleError.mockRestore()
      root.unmount()
    }
  },
}

// The timer sits at the inline start (the right, under RTL), but its digits
// keep their left-to-right order, as times do in RTL scripts.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { to: 3_723_000, now: () => 0, units: 'hms' },
  render: args => <Slant dir="rtl" data-testid="rtl"><Countdown {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const root = timer(canvasElement)
    await expect(groups(root)).toEqual(['01', '02', '03'])
    const lefts = Array.from(root.querySelectorAll('.sl-countdown-group'), group => group.getBoundingClientRect().left)
    await expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
    const box = within(canvasElement).getByTestId('rtl').getBoundingClientRect()
    await expect(root.getBoundingClientRect().right).toBeCloseTo(box.right, 0)
  },
}

// sm sits beside text, md matches a StatCard's value, lg leads a panel.
export const Sizes: Story = {
  args: { to: 65_000, now: () => 0 },
  render: args => <Stack gap={10}>
    {(['sm', 'md', 'lg'] as const).map(size => <div key={size}><Countdown {...args} size={size} label={`${size} countdown`} /></div>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const sizes = (['sm', 'md', 'lg'] as const).map(size => Number.parseFloat(getComputedStyle(timer(canvasElement, `${size} countdown`)).fontSize))
    await expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
    await expect(new Set(sizes).size).toBe(3)
  },
}

// The ref reaches the timer, and className and other attributes land on it.
const countdownRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  args: { to: 65_000, now: () => 0 },
  render: args => <Countdown {...args} ref={countdownRef} className="build-countdown" data-testid="countdown" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('countdown')
    await expect(countdownRef.current).toBe(root)
    await expect(root).toHaveClass('sl-countdown', 'build-countdown')
    await expect(root).toBe(timer(canvasElement))
  },
}

// Given only `from`, it counts up as an elapsed-time clock. Each second shows
// once it has passed (990ms in still reads 00:00), the words say the time
// elapsed, and it never completes or announces. The stories that count up
// render without the meta's `to`, which would win.
const upClock = manualClock()
export const CountingUp: Story = {
  name: 'Counting up',
  args: { onComplete: fn(), now: upClock.now },
  beforeEach: () => { upClock.set(990) },
  render: args => <Countdown from={0} label="Build running for" now={args.now} onComplete={args.onComplete} />,
  play: async ({ args, canvasElement }) => {
    const root = timer(canvasElement, 'Build running for')
    await expect(groups(root)).toEqual(['00', '00'])
    await expect(said(root)).toBe('0 seconds')
    await expect(root).not.toHaveAttribute('data-done')
    upClock.advance(1_000)
    await waitFor(() => expect(groups(root)).toEqual(['00', '01']))
    await expect(said(root)).toBe('1 second')
    upClock.advance(64_000)
    await waitFor(() => expect(groups(root)).toEqual(['01', '05']))
    await expect(said(root)).toBe('1 minute, 5 seconds')
    upClock.advance(3_600_000)
    await waitFor(() => expect(groups(root)).toEqual(['01', '01', '05']))
    await expect(said(root)).toBe('1 hour, 1 minute, 5 seconds')
    await expect(root).not.toHaveAttribute('data-done')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await expect(args.onComplete).not.toHaveBeenCalled()
  },
}

// Before its `from` it holds at zero, and starts counting at that moment.
const laterClock = manualClock()
export const StartsLater: Story = {
  name: 'Starts later',
  args: { now: laterClock.now },
  beforeEach: () => { laterClock.set(-2_010) },
  render: args => <Countdown from={0} label="Call connected for" now={args.now} />,
  play: async ({ canvasElement }) => {
    const root = timer(canvasElement, 'Call connected for')
    await expect(groups(root)).toEqual(['00', '00'])
    laterClock.advance(2_000)
    await settle()
    await expect(groups(root)).toEqual(['00', '00'])
    await expect(said(root)).toBe('0 seconds')
    laterClock.advance(1_010)
    await waitFor(() => expect(groups(root)).toEqual(['00', '01']))
  },
}

function Stopwatch({ now = Date.now }: Pick<CountdownProps, 'now'>) {
  const [from, setFrom] = useState(0)
  const [pausedAt, setPausedAt] = useState<number | null>(null)
  const toggle = () => {
    if (pausedAt === null) {
      setPausedAt(now())
      return
    }
    setFrom(at => at + now() - pausedAt)
    setPausedAt(null)
  }
  return <Row>
    <Countdown from={from} now={now} label="Practice time" paused={pausedAt !== null} />
    <Button size="sm" onClick={toggle}>{pausedAt === null ? 'Pause' : 'Resume'}</Button>
  </Row>
}

// Paused holds the display. `from` is a fixed moment, so a stopwatch moves it
// on by the time spent paused when it resumes, and carries on from the time it held.
const stopwatchClock = manualClock()
export const CountingUpPaused: Story = {
  name: 'Counting up, paused',
  args: { now: stopwatchClock.now },
  beforeEach: () => { stopwatchClock.set(5_990) },
  render: args => <Stopwatch now={args.now} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = timer(canvasElement, 'Practice time')
    await expect(groups(root)).toEqual(['00', '05'])
    await expect(root).not.toHaveAttribute('data-paused')
    await realClick(canvas.getByRole('button', { name: 'Pause' }))
    await waitFor(() => expect(root).toHaveAttribute('data-paused'))
    stopwatchClock.advance(30_000)
    await settle()
    await expect(groups(root)).toEqual(['00', '05'])
    await realClick(canvas.getByRole('button', { name: 'Resume' }))
    await waitFor(() => expect(root).not.toHaveAttribute('data-paused'))
    await expect(groups(root)).toEqual(['00', '05'])
    stopwatchClock.advance(1_000)
    await waitFor(() => expect(groups(root)).toEqual(['00', '06']))
    await expect(said(root)).toBe('6 seconds')
  },
}

// Counting up, the groups follow the same units as counting down, and the
// words say the time elapsed.
export const CountingUpUnits: Story = {
  name: 'Counting up, units',
  render: () => <Stack gap={10}>
    {[dayAndMore, minutes].map(elapsed => <Row key={elapsed}>
      {units.map(unit => <Countdown key={unit} size="sm" from={0} now={() => elapsed} units={unit} label={`${unit} ${elapsed}`} />)}
    </Row>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const expected: Record<string, (string | null)[]> = {
      [`auto ${dayAndMore}`]: ['01', '02', '03', '04'],
      [`dhms ${dayAndMore}`]: ['01', '02', '03', '04'],
      [`hms ${dayAndMore}`]: ['26', '03', '04'],
      [`ms ${dayAndMore}`]: ['1563', '04'],
      [`auto ${minutes}`]: ['03', '04'],
      [`dhms ${minutes}`]: ['00', '00', '03', '04'],
      [`hms ${minutes}`]: ['00', '03', '04'],
      [`ms ${minutes}`]: ['03', '04'],
    }
    for (const [name, digits] of Object.entries(expected)) {
      const root = timer(canvasElement, name)
      await expect(groups(root)).toEqual(digits)
      await expect(root).not.toHaveAttribute('data-done')
    }
    await expect(said(timer(canvasElement, `ms ${dayAndMore}`))).toBe('1 day, 2 hours, 3 minutes, 4 seconds')
    await expect(said(timer(canvasElement, `dhms ${minutes}`))).toBe('3 minutes, 4 seconds')
  },
}

// With neither `to` nor `from`, or a `from` nothing can read, it shows the
// placeholder and says nothing; given both, `to` wins and it counts down.
export const Moments: Story = {
  render: () => <Stack gap={10}>
    <Countdown label="Neither" now={() => 0} />
    <Countdown label="Unreadable from" from="not a date" now={() => 0} />
    <Countdown label="Both" to={65_000} from={0} now={() => 0} />
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const name of ['Neither', 'Unreadable from']) {
      const root = timer(canvasElement, name)
      await expect(groups(root)).toEqual(['--', '--'])
      await expect(said(root)).toBe('')
      await expect(root).not.toHaveAttribute('data-done')
    }
    await expect(groups(timer(canvasElement, 'Both'))).toEqual(['01', '05'])
    await expect(said(timer(canvasElement, 'Both'))).toBe('1 minute, 5 seconds left')
  },
}

export const DocsDemo = docsDemo('countdown')
