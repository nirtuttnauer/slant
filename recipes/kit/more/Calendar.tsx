import { useState } from 'react'
import { Calendar, Pixel, Row, Stack, Text, type DateRange } from '@tutn/slant'

const dayMs = 86_400_000
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const daysFromNow = (offset: number) => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset) }

// A month date picker. Click or press Enter to pick a start, then an end;
// arrows move by day or week, Page Up and Page Down by month.
export default function DateRangePicker() {
  const [range, setRange] = useState<DateRange>(() => ({ from: daysFromNow(2), to: daysFromNow(6) }))
  const summary = range.to === undefined ? `${shortDate.format(range.from)} · pick an end date`
    : `${shortDate.format(range.from)} – ${shortDate.format(range.to)} · ${Math.round((range.to.getTime() - range.from.getTime()) / dayMs) + 1} days`

  return <Stack gap={10}>
    <Calendar range value={range} onValueChange={setRange} />
    <Row className="rc-calendar-foot"><Pixel /><Text muted>{summary}</Text></Row>
  </Stack>
}
