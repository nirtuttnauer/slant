import { useState } from 'react'
import { Button, RollingNumber, Row, Segmented, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// A week of a small shop, fixed so the server and the browser draw the same
// numbers. Saturday dips under 10,000, so a column closes, and Sunday opens it again.
const week = [
  { day: 'Monday', revenue: 18240.5, visitors: 4812, conversion: 0.0342 },
  { day: 'Tuesday', revenue: 21975.25, visitors: 5390, conversion: 0.0368 },
  { day: 'Wednesday', revenue: 19860, visitors: 5127, conversion: 0.0351 },
  { day: 'Thursday', revenue: 24410.75, visitors: 6045, conversion: 0.0397 },
  { day: 'Friday', revenue: 30185.4, visitors: 7322, conversion: 0.0412 },
  { day: 'Saturday', revenue: 9994.6, visitors: 2981, conversion: 0.0287 },
  { day: 'Sunday', revenue: 12630.1, visitors: 3460, conversion: 0.0305 },
]

const locales = [{ value: 'en-US', label: 'en-US' }, { value: 'de-DE', label: 'de-DE' }, { value: 'ar-EG', label: 'ar-EG' }] as const
type Locale = typeof locales[number]['value']

const currency = { style: 'currency', currency: 'USD' } as const
const percent = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const
const headline = { font: '600 32px/1.15 var(--sl-font-mono)', letterSpacing: '-.02em' }
const figure = { font: '500 var(--sl-font-size-xl)/1.2 var(--sl-font-mono)' }

function Demo() {
  const [index, setIndex] = useState(4)
  const [locale, setLocale] = useState<Locale>('en-US')
  const today = week[index]
  return <Stack gap={18}>
    <Row justify="between">
      <Text variant="label" muted>{today.day}</Text>
      <Segmented size="sm" options={locales} value={locale} onValueChange={setLocale} label="Locale" />
    </Row>
    <Stack gap={4}>
      <Text variant="hint">Revenue</Text>
      <RollingNumber value={today.revenue} format={currency} locale={locale} style={headline} />
    </Stack>
    <Row gap={40}>
      <Stack gap={4}>
        <Text variant="hint">Visitors</Text>
        <RollingNumber value={today.visitors} locale={locale} style={figure} />
      </Stack>
      <Stack gap={4}>
        <Text variant="hint">Conversion</Text>
        <RollingNumber value={today.conversion} format={percent} locale={locale} style={figure} />
      </Stack>
    </Row>
    <Row>
      <Button onClick={() => setIndex(day => Math.max(0, day - 1))} disabled={index === 0}>Previous day</Button>
      <Button variant="primary" onClick={() => setIndex(day => Math.min(week.length - 1, day + 1))} disabled={index === week.length - 1}>Next day</Button>
    </Row>
    <Text variant="hint">Forward, the digits roll up; back, they roll down, wrapping past 9 and 0 as an odometer does. Each locale writes the number its own way, in its own digits.</Text>
  </Stack>
}

// Rolling number: digits that roll to their new value.
const page: DocPage = {
  Demo,
  usage: `import { RollingNumber } from '@tutn/slant'

// It shows the value you pass; a new value rolls each changed digit.
<RollingNumber value={visitors} />

// Anything Intl.NumberFormat writes: a currency, a percent, compact notation.
<RollingNumber value={revenue} format={{ style: 'currency', currency: 'EUR' }} locale="de-DE" />
<RollingNumber value={0.412} format={{ style: 'percent', maximumFractionDigits: 1 }} />
<RollingNumber value={1_284_000} format={{ notation: 'compact' }} />

// A slower roll, and an announcement when it changes (it is silent by default).
<RollingNumber value={score} duration={600} aria-live="polite" />

// As the figure of a stat.
<Stat label="Sessions" value={<RollingNumber value={sessions} />} />`,
  components: ['RollingNumber'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLSpanElement>', description: 'className, style (the font, say), aria-live, other attributes and the ref go on the root span.' },
  ],
  notes: <>
    <p>A rolling number is read-only: it shows the <code>value</code> you pass and keeps no state. Each digit is a column one line tall over a strip of the ten digits; a change moves every column whose digit changed, up when the number rises and down when it falls, wrapping past 9 and 0 the way an odometer does. Columns that appear (99 to 100) open and slide in, and columns that vanish close up and slide out, so the text around the number glides rather than jumps. Separators, the sign, the currency and the percent sign are plain text beside the columns.</p>
    <p>It takes the surrounding font and size, with tabular digits so the columns keep one width; set the font on it or on its parent (mono suits a figure). The number is written by <code>Intl.NumberFormat</code> with <code>format</code> and <code>locale</code>, in that locale's own digits and direction. Without a <code>locale</code> it uses the runtime's, which can differ between the server and the browser, so pass one on a page rendered on a server.</p>
    <h3>Accessibility</h3>
    <p>Screen readers get one thing: the formatted final value, in a visually hidden span. The rolling columns are <code>aria-hidden</code>. It is not a live region, so a change is silent; add <code>aria-live="polite"</code> where the change itself is news (a score, a total). There is nothing to focus or press.</p>
    <h3>Motion</h3>
    <p>A roll lasts <code>duration</code> milliseconds, the <code>--sl-duration-slow</code> token by default, on the <code>--sl-ease-out</code> curve. A new value during a roll picks up from where the columns are. Under <code>prefers-reduced-motion</code>, off screen and in a hidden tab, the new value appears at once. For a figure with a label, see <a href="/lab/slant/docs/stat">Stat</a> and <a href="/lab/slant/docs/stat-card">StatCard</a>.</p>
  </>,
}

export default page
