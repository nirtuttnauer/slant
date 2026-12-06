import { useState } from 'react'
import { DayGrid, Pixel, Row, Segmented, Stack, Text, type DayGridDatum } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const dayMs = 86_400_000
const weeks = 20
// A fixed last day and a seeded generator, so the server and the browser draw the same grid.
const last = Date.UTC(2026, 9, 30)
function seeded(seed: number) {
  let state = seed
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 2 ** 32 }
}
const random = seeded(11)
// Sessions per day: most weekdays busy, weekends lighter, some days off.
const sessions: DayGridDatum[] = Array.from({ length: weeks * 7 }, (_, index) => {
  const day = last - (weeks * 7 - 1 - index) * dayMs
  const weekend = [0, 6].includes(new Date(day).getUTCDay())
  const roll = random()
  const value = roll < (weekend ? 0.6 : 0.16) ? 0 : Math.round((weekend ? 1 : 3) + random() * (weekend ? 4 : 9))
  return { date: new Date(day).toISOString().slice(0, 10), value }
})
const byDate = new Map(sessions.map(datum => [datum.date, datum.value]))
const plural = (value: number) => `${value} session${value === 1 ? '' : 's'}`
const longDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const starts = [{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }] as const

function Demo() {
  const [day, setDay] = useState<string | null>('2026-10-27')
  const [weekStart, setWeekStart] = useState<'0' | '1'>('1')
  return <Stack gap={16}>
    <Row justify="between">
      <Text variant="hint">Agent sessions, 20 weeks</Text>
      <Segmented options={starts} value={weekStart} onValueChange={setWeekStart} label="Week starts on" size="sm" />
    </Row>
    <DayGrid data={sessions} label="Agent sessions per day" format={plural} weekStart={Number(weekStart) as 0 | 1}
      value={day} onValueChange={setDay} />
    <Row>
      <Pixel />
      <Text muted aria-live="polite">{day ? `${longDate.format(Date.parse(day))}: ${plural(byDate.get(day) ?? 0)}` : 'Select a day to see its sessions.'}</Text>
    </Row>
  </Stack>
}

// Day grid: days as slanted-pixel dots sized by value, with a keyboard walk and a text summary.
const page: DocPage = {
  Demo,
  piece: pieceById('activity'),
  usage: `import { DayGrid, type DayGridDatum } from '@tutn/slant'

const data: DayGridDatum[] = [{ date: '2026-10-05', value: 4 }, { date: '2026-10-06', value: 1 }, /* … */]

// Uncontrolled: the grid keeps its own selected day. The range runs from the
// data's first date to its last unless start and end say otherwise.
<DayGrid data={data} label="Sessions per day" />

// Controlled, with a formatted value, a fixed range and a Sunday-first week.
const [day, setDay] = useState<string | null>(null)
<DayGrid data={data} label="Focus hours per day" value={day} onValueChange={setDay}
  start="2026-07-01" end="2026-10-31" weekStart={0} format={hours => \`\${hours} h\`} tone="success" />

// Your own summary under the grid, or false to keep the default for screen readers only.
<DayGrid data={data} label="Deploys per day" summary={<>Busiest day: <strong>Mon 12 Oct</strong></>} />
<DayGrid data={data} label="Deploys per day" summary={false} />`,
  components: ['DayGrid'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, which holds the grid and its summary.' },
  ],
  notes: <>
    <h3>Reading it</h3>
    <p>Each column is a week and each row a weekday, starting from <code>weekStart</code>. A day's dot is a slanted pixel whose side grows with the square root of <code>value / max</code>, so its area follows the value; a quiet day keeps a small, faint dot. Days before <code>start</code> and after <code>end</code> are empty cells. Dates are read and drawn in UTC, so a <code>YYYY-MM-DD</code> never shifts a day in another time zone, and the server and the browser agree.</p>
    <h3>Keyboard</h3>
    <p>The grid is one tab stop: the selected day, or else the last day. Up and Down move a day, Left and Right a week (they swap under right-to-left text, where the weeks run from the right), Home and End go to the ends of that week, Page Up and Page Down four weeks, and Ctrl+Home and Ctrl+End the first and last day. Movement stops at the ends of the range. Enter, Space or a click selects the day and calls <code>onValueChange</code> with its date.</p>
    <h3>Accessibility</h3>
    <p>The grid is named by <code>label</code> and described by the summary under it, <code>messages.dayGridSummary</code> by default (for example "612 in total, on 98 of 140 days."); <code>summary</code> replaces it, and <code>false</code> keeps it for screen readers only. Every row is headed by its weekday, every day is named with its date and value ("Mon, 5 Oct 2026: 4", dates by <code>locale</code> and values by <code>format</code>), and the selected day has <code>aria-selected</code>. The month labels and the hover tooltip are visual only, since the names already carry them.</p>
    <h3>Motion</h3>
    <p>Nothing animates on its own, so there is nothing to pause off screen. Dots ease to a new size when the data changes and grow a little under the pointer; under reduced motion they change at once. A range wider than its container scrolls and opens on its latest weeks. See also <a href="/lab/slant/docs/calendar">Calendar</a> for picking dates and <a href="/lab/slant/docs/bar-chart">Bar chart</a> for values over time.</p>
  </>,
}

export default page
