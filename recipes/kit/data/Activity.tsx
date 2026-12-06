import { useState } from 'react'
import { Badge, DayGrid, RangeMeter, RollingNumber, Row, Segmented, Stack, Stat, StatCard, Text } from '@tutn/slant'

type Period = 'week' | 'month' | 'quarter'
type Day = { date: string; sessions: number; minutes: number }

const periods = [{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'quarter', label: 'Quarter' }] as const
// Each period ends today; focus hours aim for thirty a week.
const spans: Record<Period, { days: number; target: number; label: string }> = {
  week: { days: 7, target: 30, label: 'Last 7 days' },
  month: { days: 30, target: 130, label: 'Last 30 days' },
  quarter: { days: 91, target: 390, label: 'Last 13 weeks' },
}
const healthy = { low: 25, high: 40 }

// mulberry32, a tiny seeded generator: the same seed draws the same days on
// the server, in the browser and in the SwiftUI twin.
function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// 26 weeks of agent sessions up to a fixed Friday, so the longest period has
// one before it to compare with. Weekends are quieter, and a few days are off.
const dayMs = 86_400_000
const days = 182
const end = Date.UTC(2026, 9, 30)
const random = seeded(0x51a7)
const history: Day[] = Array.from({ length: days }, (_, index) => {
  const date = end - (days - 1 - index) * dayMs
  const weekend = new Date(date).getUTCDay() % 6 === 0
  const quiet = random(), load = random(), pace = random()
  const busy = (weekend ? 2.5 : 6.5) * (0.5 + load) + (index / days) * 3
  return {
    date: new Date(date).toISOString().slice(0, 10),
    sessions: quiet < (weekend ? 0.4 : 0.06) ? 0 : Math.max(1, Math.round(busy)),
    minutes: Math.round(20 + pace * 24),
  }
})
// The grid draws the last sixteen weeks, Monday 13 July to Friday 30 October.
const grid = history.slice(-110).map(day => ({ date: day.date, value: day.sessions }))
const byDate = new Map(history.map(day => [day.date, day]))

function sum(list: Day[]) {
  const sessions = list.reduce((total, day) => total + day.sessions, 0)
  const minutes = list.reduce((total, day) => total + day.sessions * day.minutes, 0)
  return { sessions, hours: Math.round(minutes / 6) / 10, average: sessions ? Math.round(minutes / sessions) : 0 }
}
const change = (now: number, before: number) => before ? Math.round(((now - before) / before) * 100) : 0
function totalsFor({ days: span }: { days: number }) {
  const now = sum(history.slice(-span)), before = sum(history.slice(-2 * span, -span))
  return { ...now, delta: change(now.sessions, before.sessions), hoursDelta: change(now.hours, before.hours) }
}
const totals = { week: totalsFor(spans.week), month: totalsFor(spans.month), quarter: totalsFor(spans.quarter) }

const sessions = (count: number) => `${count.toLocaleString('en')} session${count === 1 ? '' : 's'}`
const signed = (percent: number) => `${percent > 0 ? '+' : percent < 0 ? '−' : ''}${Math.abs(percent)}%`
const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

// Sixteen weeks of sessions as slanted pixels. The period switch rolls every
// number to its new value; choosing a day shows it in the headline, and
// choosing a period (even the current one) goes back to the period's total.
export default function Activity() {
  const [period, setPeriod] = useState<Period>('week')
  const [day, setDay] = useState<string | null>(null)
  const now = totals[period], span = spans[period]
  const picked = day ? byDate.get(day) : undefined
  const count = picked ? picked.sessions : now.sessions
  const inRange = now.average >= healthy.low && now.average <= healthy.high
  const verdict = inRange ? 'Healthy' : now.average > healthy.high ? 'Long' : 'Short'

  return <Stack gap={14}>
    <Row>
      <Segmented size="sm" label="Period" options={periods} value={period}
        onValueChange={next => { setPeriod(next); setDay(null) }} onClick={() => setDay(null)} />
    </Row>
    <Stat aria-live="polite"
      label={picked ? dayName.format(Date.parse(picked.date)) : span.label}
      value={<RollingNumber value={count} locale="en" />}
      unit={count === 1 ? 'session' : 'sessions'}
      badge={picked ? undefined : <Badge mono tone={now.delta >= 0 ? 'success' : 'danger'}>{signed(now.delta)}</Badge>}
      description={picked ? `${picked.minutes} min average session` : `Against the ${span.days} days before`} />
    <DayGrid data={grid} label="Agent sessions per day" format={sessions} value={day} onValueChange={setDay} />
    <StatCard label="Focus hours" delta={now.hoursDelta}
      value={<><RollingNumber value={now.hours} locale="en" format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} /><span className="rc-activity-unit">h</span></>}
      progress={{ value: now.hours, target: span.target, format: hours => `${hours} h` }} />
    <Stack gap={8} className="rc-activity-pace">
      <Row justify="between">
        <Text variant="hint">Average session</Text>
        <Badge tone={inRange ? 'success' : 'warning'}>{verdict}</Badge>
      </Row>
      <RangeMeter label="Average session length" value={now.average} min={0} max={60}
        format={minutes => `${minutes} min`} tone={inRange ? 'accent' : 'warning'} />
      <Text variant="hint">Healthy range: {healthy.low}–{healthy.high} min</Text>
    </Stack>
  </Stack>
}
