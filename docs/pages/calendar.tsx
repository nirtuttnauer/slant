import { useState } from 'react'
import { Calendar, Pixel, Row, Stack, Text, type DateRange } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const dayMs = 86_400_000
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })

function Demo() {
  const today = new Date(new Date().setHours(0, 0, 0, 0))
  const [range, setRange] = useState<DateRange>({ from: new Date(today.getTime() + 2 * dayMs), to: new Date(today.getTime() + 6 * dayMs) })
  const [single, setSingle] = useState<DateRange>({ from: today })
  const summary = range.to ? `${shortDate.format(range.from)} – ${shortDate.format(range.to)} · ${Math.round((range.to.getTime() - range.from.getTime()) / dayMs) + 1} days`
    : `${shortDate.format(range.from)} · pick an end date`
  return <div className="docs-grid">
    <Stack>
      <Text variant="hint">A range:</Text>
      <Calendar range value={range} onValueChange={setRange} label="Trip dates" />
      <Row><Pixel /><Text muted aria-live="polite">{summary}</Text></Row>
    </Stack>
    <Stack>
      <Text variant="hint">A single date, week starting Sunday:</Text>
      <Calendar value={single} onValueChange={setSingle} weekStartsOn={0} label="Due date" />
      <Row><Pixel /><Text muted aria-live="polite">Due {shortDate.format(single.from)}</Text></Row>
    </Stack>
  </div>
}

// Calendar: a month calendar for picking a date or a range.
const page: DocPage = {
  Demo,
  piece: pieceById('calendar'),
  usage: `import { Calendar, type DateRange } from '@tutn/slant'

const [range, setRange] = useState<DateRange>({ from: start, to: end })

// Controlled. Click or press Enter to pick a start, then an end; arrows move by day and week, Page Up and Down by month.
<Calendar range value={range} onValueChange={setRange} label="Trip dates" />

// Uncontrolled: the calendar keeps its own selection, and \`name\` submits it
// with the form as an ISO date ("2026-10-14", or "2026-10-14/2026-10-17" for a range).
<Calendar defaultValue={{ from: due }} name="due" weekStartsOn={0} label="Due date" />

// The month shown is controllable too: onMonthChange gets the first of the month.
<Calendar month={month} onMonthChange={setMonth} value={range} onValueChange={setRange} range />`,
  components: ['Calendar'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style and other attributes go on the root; the ref too.' },
  ],
  notes: <>
    <p>Under right-to-left text the week runs from the right, the Left and Right arrows swap, and the month chevrons mirror. The month buttons are named by <code>messages.previousMonth</code> and <code>messages.nextMonth</code>, so a <code>&lt;Slant messages&gt;</code> root renames them; month and weekday names follow <code>locale</code>.</p>
    <p><code>min</code> and <code>max</code> limit the days that can be picked, and <code>isDateDisabled</code> rules out any others (weekends, booked days). Those days are dimmed and <code>aria-disabled</code>: a click or Enter on one doesn't pick it. The arrow and Page keys stop at the limits but still reach the disabled days in between, and the month buttons become <code>aria-disabled</code> on the months the limits fall in, keeping their focus. Without a selection, the first focus is today, or the nearest day that can be picked when today can't. For a typed date with this calendar in a popup, see <a href="/lab/slant/docs/date-picker">Date picker</a>.</p>
  </>,
}

export default page
