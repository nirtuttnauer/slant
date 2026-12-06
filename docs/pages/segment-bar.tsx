import { SegmentBar, Segmented, Stack, Text } from '@tutn/slant'
import { useState } from 'react'
import type { DocPage } from '../types'

const runs = {
  review: [
    { id: 'input', label: 'Input', value: 1240 },
    { id: 'cached', label: 'Cached', value: 3120 },
    { id: 'output', label: 'Output', value: 410 },
  ],
  refactor: [
    { id: 'input', label: 'Input', value: 2860 },
    { id: 'cached', label: 'Cached', value: 1940 },
    { id: 'output', label: 'Output', value: 1720 },
  ],
}
const choices = [{ value: 'review', label: 'Review run' }, { value: 'refactor', label: 'Refactor run' }] as const
const amount = (value: number) => value.toLocaleString('en')

// A run's tokens by kind, and a month's budget against its total with a
// failed charge in the danger tone. Switching runs moves the segments.
function Demo() {
  const [run, setRun] = useState<keyof typeof runs>('review')
  return <Stack gap={18}>
    <Segmented options={choices} value={run} onValueChange={setRun} label="Run" size="sm" />
    <SegmentBar label="Tokens this run" unit="tokens" format={amount} segments={runs[run]} />
    <SegmentBar label="Budget this month" unit="USD" total={500} format={amount} size="lg" segments={[
      { id: 'agents', label: 'Agents', value: 214 },
      { id: 'evals', label: 'Evals', value: 96 },
      { id: 'failed', label: 'Failed runs', value: 18, tone: 'danger' },
    ]} />
    <Text variant="hint">Hover a segment or its legend row to light both. Every value and share is in the legend, so nothing rests on colour or hover.</Text>
  </Stack>
}

// Segment bar: one bar split into toned segments, with a legend of values and shares and a total.
const page: DocPage = {
  Demo,
  usage: `import { SegmentBar } from '@tutn/slant'

// Parts of a whole: each segment's share of the bar is its share of the sum.
<SegmentBar label="Tokens this run" unit="tokens" segments={[
  { id: 'input', label: 'Input', value: 1240 },
  { id: 'cached', label: 'Cached', value: 3120 },
  { id: 'output', label: 'Output', value: 410 },
]} />

// Against a larger whole: the rest of the bar stays empty, the header reads
// "310 of 500 USD", and the legend lists what remains.
<SegmentBar label="Budget" unit="USD" total={500} format={value => value.toLocaleString('en')}
  segments={[{ id: 'spent', label: 'Spent', value: 310, tone: 'warning' }]} />

// Thin, with the values in a hidden list instead of the legend.
<SegmentBar label="Disk" unit="GB" size="sm" legend={false} segments={disk} />`,
  components: ['SegmentBar'],
  props: [
    { name: 'SegmentBarSegment', type: '{ id: string; label: string; value: number; color?: 1 | 2 | 3 | 4 | 5; tone?: Tone }', description: 'One entry of segments. tone wins over color; by default a segment takes the colour slot of its position.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root <div>, the group.' },
  ],
  a11y: [
    'The root is a group named by its visible caption (`aria-labelledby`), so the label is shown and read the same.',
    'The bar itself is hidden from screen readers. The legend is a list that holds every segment’s name, value with `unit`, and share (`messages.chartShare`, a whole percent), so nothing rests on colour or on hover; with `legend={false}` the same list is there, visually hidden.',
    'The header reads the total as `messages.segmentTotal` and the sum (“Total 4770 tokens”), or with `total`, as `messages.segmentOf` (“310 of 500 USD”); the legend then adds `messages.segmentRemaining` with what is left.',
    'Segments take `--sl-chart-1` to `--sl-chart-5` by position, or their `color` slot; `tone` gives a semantic colour instead. The legend’s keys are slanted pixels in the same colour, and its text stays in the text colours on every theme.',
  ],
  notes: <>
    <p>The segments share the bar in proportion to their values, in order from the inline start, separated by a 2px gap of the surface behind, with the track’s ends rounded. A zero value is listed in the legend at 0% but takes no room; a negative or non-finite one is left out of the bar, the total and the legend.</p>
    <p>With <code>total</code> above the sum, the shares are of the total and what remains is the empty track. A sum above <code>total</code> fills the bar (the shares are then of the sum), the header still reads “600 of 500 USD”, and nothing remains.</p>
    <p>Hovering a segment or its legend row lights both and fades the others. It is visual only: the legend already says every value. The bar is HTML, not a physical chart, so under <code>dir="rtl"</code> it fills from the right and the legend follows. <code>size</code> sets the bar’s thickness: 6, 10 or 16px.</p>
  </>,
  related: ['meter', 'pie-chart', 'bar-chart', 'goal-progress', 'progress'],
}

export default page
