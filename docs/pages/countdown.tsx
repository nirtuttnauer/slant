import { Button, Countdown, Row, Stack, Text } from '@tutn/slant'
import { useState } from 'react'
import type { DocPage } from '../types'

const inSeconds = (seconds: number) => Date.now() + seconds * 1000

// A build clock counting up. `from` is a fixed moment, so pausing holds the
// display and resuming moves `from` on by the time spent paused.
function BuildClock() {
  const [from, setFrom] = useState(() => inSeconds(-(4 * 60 + 12)))
  const [pausedAt, setPausedAt] = useState<number | null>(null)
  const toggle = () => {
    if (pausedAt === null) {
      setPausedAt(Date.now())
      return
    }
    setFrom(at => at + Date.now() - pausedAt)
    setPausedAt(null)
  }
  return <Row>
    <Countdown from={from} label="Build running for" size="sm" paused={pausedAt !== null} />
    <Button size="sm" onClick={toggle}>{pausedAt === null ? 'Pause' : 'Resume'}</Button>
  </Row>
}

function Demo() {
  // The targets differ between the server render and the browser, which is
  // fine: before it mounts a Countdown shows only its placeholder.
  const [opens] = useState(() => inSeconds((2 * 60 + 14) * 60 + 9))
  const [lock, setLock] = useState(() => inSeconds(10))
  const [locked, setLocked] = useState(false)
  const restart = () => { setLocked(false); setLock(inSeconds(10)) }
  return <Stack gap={14}>
    <Stack gap={6}>
      <Text variant="label">Maintenance window opens in</Text>
      <Countdown to={opens} label="Maintenance window opens in" size="lg" />
    </Stack>
    <Row>
      <Countdown to={lock} label="Session locks in" size="sm" onComplete={() => setLocked(true)} />
      <Button size="sm" onClick={restart}>Restart</Button>
    </Row>
    <Text variant="hint">{locked ? 'The session locked at zero, and screen readers heard “Time is up”. Restart sets a new moment.' : 'The session locks when this reaches zero.'}</Text>
    <BuildClock />
  </Stack>
}

// Countdown: a timer counting down to a moment.
const page: DocPage = {
  Demo,
  usage: `import { Countdown } from '@tutn/slant'

// A Date, a timestamp or an ISO string; the groups follow the time left.
<Countdown to="2026-12-31T23:59:59Z" label="Offer ends in" />

// Fixed groups, a callback at zero, and no announcement.
<Countdown to={deadline} label="Session locks in" units="hms" size="sm"
  onComplete={lock} announce={false} />

// Hold the display while a panel is hidden.
<Countdown to={deadline} label="Build starts in" paused={!visible} />

// Count up from a moment instead: an elapsed-time clock.
<Countdown from={build.startedAt} label="Build running for" />

// A stopwatch: pause holds the display, and resuming moves from on
// by the time spent paused.
<Countdown from={from} label="Practice time" paused={pausedAt !== null} />
const resume = () => { setFrom(at => at + Date.now() - pausedAt); setPausedAt(null) }

// In tests, drive it with your own clock.
let time = 0
<Countdown to={65_000} label="Build starts in" now={() => time} />`,
  components: ['Countdown'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the timer element.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>A countdown is read, not operated, so it adds no focus stop, counting either way. Put the controls that act on it (restart, extend, pause) beside it.</p>
    <h3>Accessibility</h3>
    <p>The root is a <code>timer</code> named by <code>label</code>. The digits are hidden from screen readers; a hidden line says the time left in words ("2 hours, 14 minutes, 9 seconds left"), and "Time is up" at zero. A timer is not live, so the ticking is never read out; at zero the countdown says <code>messages.timeUp</code> once through the root's polite live region, unless <code>announce</code> is off or it mounted already at zero. If the countdown is a time limit on something the reader is doing, give them a way to extend it, by passing a later <code>to</code> (WCAG 2.2.1).</p>
    <p>Counting up, the hidden line says the time elapsed (<code>messages.timeElapsed</code>: "4 minutes, 12 seconds"), so name the timer for what it measures: "Build running for", "Practice time".</p>
    <h3>Counting up</h3>
    <p>Given <code>from</code> and no <code>to</code>, the timer counts up from that moment, with the same <code>units</code> and sizes. Each second shows once it has passed, so it reads 00:00 for the first second; before <code>from</code> it holds at zero. It never reaches an end, so it never sets <code>data-done</code>, calls <code>onComplete</code> or announces anything. When both are given, <code>to</code> wins; with neither, it shows the placeholder.</p>
    <p><code>paused</code> holds the display either way. <code>to</code> and <code>from</code> are fixed moments, so resuming catches up with the clock; to pause the duration itself, as a stopwatch does, move <code>from</code> on by the time spent paused when you resume, as the demo does.</p>
    <h3>Server rendering</h3>
    <p>The time depends on the clock, which differs between the server and the browser, so a countdown renders a placeholder (<code>--:--</code>) until it mounts and reads the clock in a layout effect: the first painted frame already shows the time, and hydration never mismatches. It then ticks just after each second boundary with a timeout, rather than on an interval that drifts, and a countdown stops at zero. <code>onComplete</code> runs once at zero, also on mount when <code>to</code> has passed.</p>
    <h3>Direction</h3>
    <p>The timer sits at the inline start like any inline content, but the digits keep their left-to-right order under <code>dir="rtl"</code>, as times do in Arabic and Hebrew text.</p>
  </>,
  related: ['relative-time', 'progress', 'stat-card'],
}

export default page
