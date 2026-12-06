import { RelativeTime, Stack, Text } from '@tutn/slant'
import { useEffect, useState } from 'react'
import type { DocPage } from '../types'

function Demo() {
  // The moments are set when the demo mounts, so the times age as you watch:
  // the run's in seconds, and the prices turn stale ten seconds in. Not on the
  // server, which renders this page long before anyone loads it; until then
  // each time reads as a dash.
  const [loaded, setLoaded] = useState<number | null>(null)
  useEffect(() => { setLoaded(Date.now()) }, [])
  const at = (offset: number) => loaded === null ? Number.NaN : loaded + offset
  return <Stack gap={8}>
    <Text variant="hint">Run updated <RelativeTime date={at(-12_000)} /></Text>
    <Text variant="hint">Prices captured <RelativeTime date={at(-9 * 60_000 - 50_000)} staleAfter={10 * 60_000} /></Text>
    <Text>Review due <RelativeTime date={at(3 * 86_400_000 + 3_600_000)} /></Text>
    <Text>Last deploy <RelativeTime date={at(-26 * 3_600_000)} format={{ numeric: 'always' }} /> · in Hebrew, <RelativeTime date={at(-26 * 3_600_000)} locale="he" /></Text>
    <Text variant="hint">Point at a time, or Tab to it, for the full date.</Text>
  </Stack>
}

// RelativeTime: a time read relative to now, kept current, and stale after a while.
const page: DocPage = {
  Demo,
  usage: `import { RelativeTime, Text } from '@tutn/slant'

// A Date, a timestamp or an ISO string: "12 seconds ago", "in 3 days".
<Text variant="hint">Updated <RelativeTime date={run.updatedAt} /></Text>

// Stale once it is older than 10 minutes: the warning colour, and data-stale.
<RelativeTime date={captured} staleAfter={10 * 60_000} />

// Intl's own options, and a language: "1 day ago" rather than "yesterday", in Hebrew.
<RelativeTime date={due} format={{ numeric: 'always' }} locale="he" />

// No tooltip, so no tab stop either; in tests, your own clock.
<RelativeTime date={sentAt} tooltip={false} now={() => time} />`,
  components: ['RelativeTime'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLTimeElement>', description: 'The ref, className, style and other attributes go on the <time>. The tooltip is a separate element in a portal.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'reaches the time (with `tooltip`, the default), which shows the full date' },
    { keys: 'Escape', does: 'hides the full date; focus stays on the time' },
  ],
  a11y: [
    'Renders a native `<time>` whose `dateTime` is the ISO date, so the moment is machine-readable whatever the words say.',
    'The full date is a Tooltip that describes the time (`aria-describedby`), with no `title`, so there is never a second, native tooltip. The time is a tab stop only while it has the tooltip, so keyboard users reach the date too.',
    'The words change as the time ages, but the time is not a live region, so the ticking is never read out. A screen reader reads the current words when it reaches them.',
    'Stale is shown in the warning colour, which holds 4.5:1 in every theme. The words already say how old the time is; where staleness matters, say so in words beside it too.',
    'With a `locale`, the time takes a matching `lang`, so a screen reader reads its words in that language.',
  ],
  notes: <>
    <h3>Words</h3>
    <p>The text comes from <code>Intl.RelativeTimeFormat</code>, in the largest unit that fits, rounded to the nearest whole one: seconds under a minute, then minutes, hours, days, weeks, months and years. A count that rounds up to the next unit reads as one of it, so 59.6 seconds is "1 minute ago", never "60 seconds ago". The default <code>numeric: 'auto'</code> says "now", "yesterday" and "next month"; <code>format</code> is laid over it, so <code>&#123; style: 'short' &#125;</code> keeps those words and <code>&#123; numeric: 'always' &#125;</code> says "1 day ago". The language is <code>locale</code>, else the document's <code>lang</code>, else English.</p>
    <h3>Ticking</h3>
    <p>Every RelativeTime on the page shares one clock per step, so a hundred of them tick in the same frame on one timer. A time under a minute away renders every second, one under an hour every minute, and anything further every hour; the steps fall on the clock's whole seconds, minutes and hours, and they stop while the page is hidden and catch up when it shows. Near <code>staleAfter</code> it ticks every second, so it turns stale on time. <code>now</code> swaps the clock it reads, to drive it in tests or to follow a server's time.</p>
    <h3>Stale</h3>
    <p>Once the time is older than <code>staleAfter</code> milliseconds, the text turns the warning colour and the element gets <code>data-stale</code>, which your own styles can use too. A time in the future is never stale.</p>
    <h3>Server rendering</h3>
    <p>There is no clock on the server or during hydration, so a RelativeTime writes the absolute date then ("Oct 31, 2026, 9:30 AM") and switches to relative words once the page hydrates. The server writes that date in its own time zone and the browser in the reader's; the time allows for the difference, so hydration doesn't warn. Pass <code>locale</code> when you render on a server, so both write the same language.</p>
    <h3>Invalid dates</h3>
    <p>A date that <code>new Date()</code> can't read shows a dash, with no <code>dateTime</code>, no tooltip and no tab stop.</p>
  </>,
  related: ['countdown', 'tooltip', 'text', 'timeline'],
}

export default page
