import { useState } from 'react'
import { Segmented, Slider, Stack } from '@tutn/slant'

const views = ['List', 'Board', 'Timeline'] as const
type View = typeof views[number]
const options = views.map(view => ({ value: view, label: view }))

// A segmented control (a radio group with arrow-key support) and a slider.
export default function Choices() {
  const [view, setView] = useState<View>('Board')
  const [speed, setSpeed] = useState(1.4)
  return <Stack>
    <Segmented options={options} value={view} onValueChange={setView} label="Board view" />
    <Slider label="Agent speed" min={0.5} max={3} step={0.1} value={speed} onValueChange={setSpeed} format={value => `${value.toFixed(1)}×`} />
  </Stack>
}
