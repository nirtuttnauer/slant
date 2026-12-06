import { useState } from 'react'
import { BarPicker, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// A week of deploys: short visible labels, and a name per column that carries the figure.
const week = [
  { day: 'mon', short: 'Mon', name: 'Monday', deploys: 9 },
  { day: 'tue', short: 'Tue', name: 'Tuesday', deploys: 14 },
  { day: 'wed', short: 'Wed', name: 'Wednesday', deploys: 11 },
  { day: 'thu', short: 'Thu', name: 'Thursday', deploys: 17 },
  { day: 'fri', short: 'Fri', name: 'Friday', deploys: 12 },
  { day: 'sat', short: 'Sat', name: 'Saturday', deploys: 3 },
  { day: 'sun', short: 'Sun', name: 'Sunday', deploys: 1 },
] as const
type Day = typeof week[number]['day']
const busiest = Math.max(...week.map(entry => entry.deploys))
const total = week.reduce((sum, entry) => sum + entry.deploys, 0)
const days = week.map(entry => ({
  value: entry.day, label: entry.short, level: entry.deploys / busiest, 'aria-label': `${entry.name}, ${entry.deploys} deploys`,
}))

// Builds by hour, compact: no data for the lunch hour, so it can't be picked.
const hours = [
  { value: '09', label: '09', level: 0.4 },
  { value: '10', label: '10', level: 0.85 },
  { value: '11', label: '11', level: 1 },
  { value: '12', label: '12', level: 0, disabled: true },
  { value: '13', label: '13', level: 0.55 },
  { value: '14', label: '14', level: 0.7 },
  { value: '15', label: '15', level: 0.3 },
] as const

function Demo() {
  const [day, setDay] = useState<Day>('thu')
  const chosen = week.find(entry => entry.day === day) ?? week[0]
  return <Stack gap={18}>
    <Stack gap={12}>
      <Row justify="between" align="end">
        <Stack gap={2}>
          <Text variant="label">{chosen.name}</Text>
          <Text variant="title"><span style={{ fontFamily: 'var(--sl-font-mono)', fontSize: 'var(--sl-font-size-2xl)' }}>{chosen.deploys}</span> deploys</Text>
        </Stack>
        <Text variant="hint">{total} this week</Text>
      </Row>
      <BarPicker options={days} value={day} onValueChange={setDay} label="Deploys by day" />
    </Stack>
    <Stack gap={6}>
      <Text variant="hint">Compact and uncontrolled, in the success tone with six lights, and one hour without data:</Text>
      <div><BarPicker size="sm" options={hours} defaultValue="11" lights={6} tone="success" label="Builds by hour" /></div>
    </Stack>
  </Stack>
}

// Bar picker: columns of lights, one of them picked.
const page: DocPage = {
  Demo,
  usage: `import { BarPicker } from '@tutn/slant'

// Each column's level is its share of the busiest, from 0 to 1.
const days = [
  { value: 'mon', label: 'Mon', level: 9 / 17, 'aria-label': 'Monday, 9 deploys' },
  { value: 'thu', label: 'Thu', level: 1, 'aria-label': 'Thursday, 17 deploys' },
  { value: 'sun', label: 'Sun', level: 1 / 17, 'aria-label': 'Sunday, 1 deploy' },
] as const

// Controlled: pass value and onValueChange, and show the chosen figure beside it.
const [day, setDay] = useState<'mon' | 'thu' | 'sun'>('thu')
<BarPicker options={days} value={day} onValueChange={setDay} label="Deploys by day" />

// Uncontrolled: leave value out; it starts from defaultValue (or the first enabled column).
<BarPicker size="sm" options={hours} defaultValue="11" lights={6} tone="success" label="Builds by hour" />

// In a form: a name adds a hidden input holding the chosen value.
<BarPicker options={days} defaultValue="mon" label="Deploys by day" name="day" />`,
  components: ['BarPicker'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the radiogroup element.' },
  ],
  notes: <>
    <p>A bar picker suits a handful of values with one in focus: the days of a week, the hours of a shift. For many values, several series or a precise reading, use a <a href="/lab/slant/docs/bar-chart">bar chart</a>; for one level on its own, a <a href="/lab/slant/docs/meter">meter</a>.</p>
    <h3>Keyboard</h3>
    <p>It behaves like <a href="/lab/slant/docs/segmented">Segmented</a>. Tab reaches only the chosen column (or the first enabled one). The arrow keys move to the next or previous column and choose it, wrapping at the ends, and Home and End jump to the first and last; disabled columns are passed over. Under <code>&lt;Slant dir="rtl"&gt;</code> the columns run from the right and Left and Right swap.</p>
    <h3>Accessibility</h3>
    <p>The row is a <code>radiogroup</code> named by <code>label</code>, and each column a <code>radio</code>. The lights are drawn only, hidden from assistive technology, so a column's level is not read out: give each option an <code>aria-label</code> that carries the figure ("Thursday, 17 deploys"); without one, the radio is named by its visible label. A level is clamped to 0–1 and rounded to the nearest light, and any level above 0 lights at least one, so a quiet column never looks empty.</p>
    <h3>Motion</h3>
    <p>There is no running animation, so nothing to pause off screen. A change of choice or level pours the light up the column in short transitions on the motion tokens; under reduced motion it happens at once.</p>
  </>,
}

export default page
