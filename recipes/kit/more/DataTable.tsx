import { Badge, Table, Text, type Column } from '@tutn/slant'

type Usage = { component: string; state: 'Stable' | 'Beta' | 'Alpha'; adds: number }

const rows: Usage[] = [
  { component: 'Button', state: 'Stable', adds: 12400 },
  { component: 'Command bar', state: 'Stable', adds: 9100 },
  { component: 'Code input', state: 'Beta', adds: 4800 },
  { component: 'Timeline', state: 'Stable', adds: 3600 },
  { component: 'Calendar', state: 'Alpha', adds: 1200 },
]
const stateOrder = { Alpha: 0, Beta: 1, Stable: 2 }
const tones = { Stable: 'success', Beta: 'warning', Alpha: 'neutral' } as const
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

const columns: Column<Usage>[] = [
  { key: 'component', label: 'Component' },
  { key: 'state', label: 'State', render: row => <Badge tone={tones[row.state]}>{row.state}</Badge>,
    compare: (a, b) => stateOrder[a.state] - stateOrder[b.state] },
  { key: 'adds', label: 'Adds', numeric: true, render: row => <Text variant="mono">{compact.format(row.adds)}</Text> },
]

// A table sorted by any column; the sorted header carries aria-sort.
export default function DataTable() {
  return <Table columns={columns} rows={rows} rowKey={row => row.component} caption="Most used components, sortable"
    defaultSort={{ key: 'adds', direction: 'descending' }} />
}
