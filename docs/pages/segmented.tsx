import { useState } from 'react'
import { Segmented, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const views = [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }, { value: 'timeline', label: 'Timeline' }] as const
const ranges = [{ value: '7d', label: '7d' }, { value: '30d', label: '30d' }, { value: '90d', label: '90d' }, { value: '1y', label: '1y', disabled: true }] as const

function Demo() {
  const [view, setView] = useState<typeof views[number]['value']>('board')
  return <Stack gap={14}>
    <Segmented options={views} value={view} onValueChange={setView} label="Board view" />
    <Stack gap={6}>
      <Text variant="hint">Compact, for toolbars, and uncontrolled, with one option disabled:</Text>
      <div><Segmented size="sm" options={ranges} defaultValue="7d" label="Range" /></div>
    </Stack>
    <Text muted>Showing the {view} view. Arrow keys move between options and skip disabled ones; Tab reaches only the chosen one.</Text>
  </Stack>
}

// Segmented: a radiogroup of options with roving focus, in two sizes.
const page: DocPage = {
  Demo,
  piece: pieceById('choices'),
  usage: `import { Segmented } from '@tutn/slant'

const views = [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }] as const

// Controlled: pass value and onValueChange.
const [view, setView] = useState<'list' | 'board'>('board')
<Segmented options={views} value={view} onValueChange={setView} label="Board view" />

// Uncontrolled: leave value out; it starts from defaultValue (or the first option).
// The compact mono variant hugs its options instead of filling the row.
const ranges = [{ value: '7d', label: '7d' }, { value: '1y', label: '1y', disabled: true }] as const
<Segmented size="sm" options={ranges} defaultValue="7d" label="Range" />

// In a form: a name adds a hidden input holding the chosen value.
<Segmented options={views} defaultValue="list" label="Board view" name="view" />`,
  components: ['Segmented'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'Other attributes and the ref reach the radiogroup element.' },
  ],
  notes: <p>Under <code>&lt;Slant dir="rtl"&gt;</code> the Left and Right arrows swap, so Right steps back through the options; Up and Down work the same in either direction.</p>,
}

export default page
