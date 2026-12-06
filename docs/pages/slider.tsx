import { useState } from 'react'
import { Slider, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const [speed, setSpeed] = useState(1.4)
  const [hours, setHours] = useState<readonly [number, number]>([9, 17])
  return <Stack gap={18}>
    <Slider value={speed} onValueChange={setSpeed} min={0.5} max={3} step={0.1} label="Agent speed" format={value => `${value.toFixed(1)}×`} />
    <Slider value={hours} onValueChange={setHours} min={0} max={24} minDistance={1} label="Working hours" format={value => `${value}:00`} />
    <Slider variant="inset" defaultValue={60} min={0} max={100} step={5} label="Review volume" format={value => `${value}%`} />
    <Slider defaultValue={8} min={1} max={16} label="Parallel agents" disabled />
    <Text muted>Agents run at {speed.toFixed(1)}×, between {hours[0]}:00 and {hours[1]}:00. The inset slider is uncontrolled: it keeps its own value.</Text>
  </Stack>
}

// Slider: a range input with a live value readout, a two-thumb range, or an inset track.
const page: DocPage = {
  Demo,
  piece: pieceById('choices'),
  usage: `import { Slider } from '@tutn/slant'

// Controlled: pass value and onValueChange, which gets a number.
const [speed, setSpeed] = useState(1.4)
<Slider value={speed} onValueChange={setSpeed} min={0.5} max={3} step={0.1}
  label="Agent speed" format={value => \`\${value.toFixed(1)}×\`} />

// Uncontrolled: leave value out; it starts from defaultValue (or min).
// The ref and attributes such as name reach the range input itself.
const ref = useRef<HTMLInputElement>(null)
<Slider ref={ref} name="budget" defaultValue={40} step={5} label="Monthly budget" />

// A range: a [low, high] pair gives two thumbs, and onValueChange gets a pair.
// The thumbs stop minDistance apart; a form gets both under the name.
const [hours, setHours] = useState<readonly [number, number]>([9, 17])
<Slider value={hours} onValueChange={setHours} min={0} max={24} minDistance={1}
  label="Working hours" name="hours" />

// Inset: a tall track with the name and value written inside it.
<Slider variant="inset" defaultValue={60} step={5} label="Review volume"
  format={value => \`\${value}%\`} />`,
  components: ['Slider'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (aria-*, handlers, data-*) reach the <input type="range">, a range’s lower thumb; className and style go on the wrapper. name and form go on both of a range’s thumbs.' },
  ],
  notes: <>
    <p>Each thumb is a native range input, so the arrow keys move it by <code>step</code>, Page Up and Page Down by larger steps, and Home and End to the ends; under <code>&lt;Slant dir="rtl"&gt;</code> the track and its fill run from the right. With <code>format</code>, each input’s <code>aria-valuetext</code> is the formatted value as well, so a screen reader hears “$40” rather than “40”. Pass your own <code>aria-valuetext</code> to override it.</p>
    <p>A range is a group named by <code>label</code>, holding two sliders named “<em>label</em>, minimum” and “<em>label</em>, maximum” (<code>thumbLabels</code> renames them; the defaults come from the root’s <code>messages.rangeMin</code> and <code>rangeMax</code>). Neither thumb passes the other. A form submits both values under one name, low then high, so <code>FormData.getAll(name)</code> reads the pair.</p>
    <p>The inset variant draws the name and the value inside the track, in <code>--sl-text</code> over the empty part and in <code>--sl-accent-text</code> over the fill. That text is hidden from assistive technology: the range input carries the same name and value. Inset takes a single thumb; a range always draws the default track.</p>
  </>,
}

export default page
