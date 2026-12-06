import { PieChart, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const usage = [
  { label: 'Opus', value: 4820 },
  { label: 'Sonnet', value: 3150 },
  { label: 'Haiku', value: 1270 },
  { label: 'Embeddings', value: 640 },
]
const tokens = (value: number) => value.toLocaleString('en')

function Demo() {
  return <Stack gap={14}>
    <PieChart data={usage} label="Tokens by model, this week" unit="K tokens" format={tokens} />
    <Text variant="hint">Hover a slice, or focus the chart and use the arrow keys, for its value and share.</Text>
  </Stack>
}

// Pie chart: a donut of shares, with a centre readout and a keyboard walk.
const page: DocPage = {
  Demo,
  usage: `import { PieChart } from '@tutn/slant'

const data = [{ label: 'Opus', value: 4820 }, { label: 'Sonnet', value: 3150 }, /* … */]

<PieChart data={data} label="Tokens by model, this week" unit="K tokens"
  format={value => value.toLocaleString('en')} />

// A bigger ring, with your own centre while no slice is shown.
<PieChart data={data} label="Tokens by model" size={200} thickness={32}
  center={<Text variant="mono">4 models</Text>} />

// The cursor keeps its own state; pass active and onActiveChange to control it.
<PieChart data={data} label="Tokens by model" active={slice} onActiveChange={setSlice} />`,
  components: ['PieChart'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root.' },
  ],
  notes: <>
    <p>The slices run clockwise from 12 o'clock in data order, separated by a 2px gap, and take the chart colours 1 to 5 in turn (or the slot an entry names with <code>color</code>). Colour never repeats: past five entries the first four keep their slices and the rest fold into one "Other", drawn in the muted colour. Sort the data first if the largest should lead. With two or more slices a legend names each one with its share, so identity never rests on colour alone.</p>
    <p>The centre shows the total and the unit. While a slice is shown, by hovering it, its legend entry, or with the keyboard, that slice lifts, the rest fade, and the centre reads its value, name and share instead. <code>center</code> replaces the total with your own content. The centre is visual only.</p>
    <p>The chart is one tab stop, named by <code>label</code> and described by a summary: the total, then each slice's name, value and share. Left and Right step through the slices without wrapping, Home and End jump to the first and the last, and each step is announced, for example "Sonnet, 3,150 K tokens, 32%". Escape hides the readout until the next step. A data table, with every entry including those folded into "Other", is always there for screen readers; <code>table</code> shows it.</p>
    <p>The drawing is physical: SVG never mirrors, so under <code>dir="rtl"</code> the slices still run clockwise from the top and Right still steps clockwise. The legend beside the donut follows the reading direction.</p>
  </>,
}

export default page
