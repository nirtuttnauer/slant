import { useState } from 'react'
import { Badge, Pixel, Stack, Table, Text, type Column } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Row = { component: string; state: 'Stable' | 'Beta' | 'Alpha'; adds: number; summary: string }
const rows: Row[] = [
  { component: 'Button', state: 'Stable', adds: 12400, summary: 'Three variants, five tones and three sizes.' },
  { component: 'Command bar', state: 'Stable', adds: 9100, summary: 'Filters a list of commands as you type.' },
  { component: 'Code input', state: 'Beta', adds: 4800, summary: 'One box per character of a code.' },
  { component: 'Calendar', state: 'Alpha', adds: 1200, summary: 'A month grid you move through with the arrow keys.' },
]
const order = { Alpha: 0, Beta: 1, Stable: 2 }
const tones = { Stable: 'success', Beta: 'warning', Alpha: 'neutral' } as const
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const columns: Column<Row>[] = [
  { key: 'component', label: 'Component' },
  // The tone sits in the pixel and the text stays neutral, so it keeps its
  // contrast on a selected row's tinted background too (Paper included).
  { key: 'state', label: 'State', render: row => <Badge><Pixel tone={tones[row.state]} size={7} />{row.state}</Badge>, compare: (a, b) => order[a.state] - order[b.state] },
  { key: 'adds', label: 'Adds', numeric: true, render: row => <Text variant="mono">{compact.format(row.adds)}</Text> },
]

function Demo() {
  const [selection, setSelection] = useState<string[]>(['Command bar'])
  return <Stack gap={10}>
    <Table columns={columns} rows={rows} rowKey={row => row.component} caption="Most used components, sortable"
      defaultSort={{ key: 'adds', direction: 'descending' }} layout="stack" renderExpanded={row => <Text variant="hint">{row.summary}</Text>}
      selectable selection={selection} onSelectionChange={setSelection} isRowSelectable={row => row.state !== 'Alpha'} />
    <Text variant="hint">{selection.length ? `Selected: ${selection.join(', ')}` : 'Nothing selected'}. Shift-click a checkbox to select a range; alpha components can't be picked. The chevron opens a row's details, and on a narrow screen each row becomes a record.</Text>
  </Stack>
}

// Table: a sortable data table with custom cell rendering, selectable and
// expandable rows, group bands, and records on narrow screens.
const page: DocPage = {
  Demo,
  piece: pieceById('table'),
  usage: `import { Table, Badge, Text, type Column, type Sort } from '@tutn/slant'

const columns: Column<Row>[] = [
  { key: 'component', label: 'Component' },
  { key: 'state', label: 'State', render: row => <Badge>{row.state}</Badge>, compare: (a, b) => order[a.state] - order[b.state] },
  { key: 'adds', label: 'Adds', numeric: true },
]

// Uncontrolled: the table keeps its own sort, starting from defaultSort.
<Table columns={columns} rows={rows} rowKey={row => row.component}
  caption="Most used components" defaultSort={{ key: 'adds', direction: 'descending' }} />

// Controlled: you hold the sort, say to keep it in the URL.
const [sort, setSort] = useState<Sort>({ key: 'adds', direction: 'descending' })
<Table columns={columns} rows={rows} rowKey={row => row.component} sort={sort} onSortChange={setSort} />

// Selectable rows, uncontrolled: a leading checkbox column, and a plain form
// submits the checked rows' keys under "components".
<form>
  <Table columns={columns} rows={rows} rowKey={row => row.component} selectable name="components" />
</form>

// Controlled: you hold the keys, say for a bar of bulk actions above the table.
const [selection, setSelection] = useState<string[]>([])
<Table columns={columns} rows={rows} rowKey={row => row.component}
  selectable selection={selection} onSelectionChange={setSelection}
  rowLabel={row => row.component} isRowSelectable={row => row.state !== 'Alpha'} />

// Expandable rows, uncontrolled: a toggle on each row opens a detail row under it.
<Table columns={columns} rows={rows} rowKey={row => row.component}
  renderExpanded={row => <Text>{row.summary}</Text>} defaultExpanded={['Button']} />

// Controlled, and only rows with a summary can open.
const [open, setOpen] = useState<string[]>([])
<Table columns={columns} rows={rows} rowKey={row => row.component}
  renderExpanded={row => <Summary of={row} />} expanded={open} onExpandedChange={setOpen}
  isRowExpandable={row => Boolean(row.summary)} />

// Group bands: one band per state, Stable first; each band sorts by itself.
<Table columns={columns} rows={rows} rowKey={row => row.component}
  groupBy={row => row.state} groups={['Stable', 'Beta']}
  renderGroup={(state, rows) => <>{state} · {rows.length}</>} />

// Records on narrow screens: below 36rem of the table's own width, each row
// stacks its cells as label and value pairs.
<Table columns={columns} rows={rows} rowKey={row => row.component} layout="stack" selectable />`,
  components: ['Table'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the scrolling wrapper, which is also the stacked layout\'s container.' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'moves through the sort buttons, then each row\'s checkbox and details toggle, and anything focusable in an open detail row, in reading order' },
    { keys: 'Enter / Space', does: 'on a sort button, sorts by that column, or flips its direction; on a details toggle, opens or closes the row\'s details' },
    { keys: 'Space', does: 'on a checkbox, selects or clears its row; on the header\'s, every selectable row' },
    { keys: 'Shift+click', does: 'on a checkbox, selects or clears every row from the last one clicked, in the order the table shows, across bands' },
  ],
  a11y: [
    'A real `<table>` with a caption read to screen readers only. Sortable headers hold a button, and the header cell carries `aria-sort`; each change of sort is announced politely.',
    'Each row\'s checkbox is named `messages.selectRow(name)` and its details toggle `messages.rowDetails(name)`, both from `rowLabel` or the first column\'s value. A selected row has `aria-selected="true"`.',
    'The details toggle is a button with `aria-expanded`. While the row is open it points at the detail row with `aria-controls`; the detail row is only rendered while open, so a closed toggle has no `aria-controls`. The header cell over the toggles is a plain `td`, since an empty `th` would be a header that names nothing.',
    'Each band is its own row group (`tbody`) whose first row is a `th scope="rowgroup"` across every column, so the band\'s name and count head the rows under it.',
    'With `layout="stack"`, every element carries its table role explicitly (`table`, `rowgroup`, `row`, `columnheader`, `rowheader`, `cell`), because a CSS display change drops a table\'s semantics in some browsers, and the caption names the table through `aria-labelledby`. The labels inside each record are `aria-hidden`: screen readers already hear the column header for each cell. The headers that don\'t sort are visually hidden in the strip, not removed.',
  ],
  notes: <>
    <h3>Sorting</h3>
    <p>Sortable headers are buttons with <code>aria-sort</code> on the cell. The first click sorts numeric columns descending and text columns ascending; clicking again flips the direction. Each change of sort is announced through the root's live region, for example “Adds, sorted descending”; the words come from the <code>sortAscending</code> and <code>sortDescending</code> messages.</p>

    <h3>Selection</h3>
    <p>With <code>selectable</code>, each row starts with a native checkbox, so Tab reaches it and Space toggles it. It is named “Select …” (<code>messages.selectRow</code>) after <code>rowLabel</code>, or the first column's value. The header's checkbox (<code>messages.selectAllRows</code>) is checked when every selectable row is, mixed when some are, and selects or clears them all. Shift-click selects or clears every row from the last one clicked, in the order the table shows. Rows that <code>isRowSelectable</code> turns down get a disabled checkbox.</p>
    <p>The selection is a list of row keys, in the rows' given order whatever the sort, so it survives sorting; keys of rows the table isn't showing are kept. A selected row has <code>data-selected</code> and <code>aria-selected="true"</code>, and an accent-soft background, with its text at <code>--sl-text</code>. Text in a tone colour (a success or warning Badge) loses contrast on that background in Paper, so put a status's colour in a Pixel, as the demo does. A count or a bar of bulk actions is yours to draw, from <code>onSelectionChange</code>.</p>

    <h3>Expandable rows</h3>
    <p><code>renderExpanded</code> adds a leading column of toggles, after the checkboxes. A toggle opens a detail row right under its row, one cell across every column, holding what <code>renderExpanded</code> returns; it renders only while open, so a closed row costs nothing. The open rows are keys, like the selection: <code>expanded</code>, <code>defaultExpanded</code> and <code>onExpandedChange</code>, in the rows' given order, and they survive sorting. Rows that <code>isRowExpandable</code> turns down get no toggle. An open row has <code>data-expanded</code>, and its chevron turns to point down.</p>

    <h3>Group bands</h3>
    <p><code>groupBy</code> puts each row in a band, its own <code>tbody</code> under a heading row with the band's name and <code>messages.groupRows(count)</code>, or what <code>renderGroup</code> draws. The bands come in <code>groups</code> order, then any others in the order their first row appears in <code>rows</code>; a band with no rows doesn't show. Sorting sorts inside each band and leaves the bands in place. Select all and shift-click ranges run across bands, in the order the rows show. Bands don't collapse; a band you want to hide is a filter of your rows.</p>

    <h3>Narrow screens</h3>
    <p>By default the table scrolls sideways inside its wrapper on narrow screens. With <code>layout="stack"</code>, the wrapper is a size container, and once it is narrower than 36rem each row becomes a record: the checkbox and the details toggle on its top line, then each cell as its column's label beside its value. The header row becomes a wrapping strip of the sort buttons, with the select-all checkbox, so the records still sort. Wider than that, nothing changes. The query is on the table's own width, not the screen's, so a table in a narrow pane stacks too. As a size container the wrapper takes its width from its parent, as a block does: inside a shrink-to-fit parent (an inline-flex row, say) give it a width.</p>
  </>,
  related: ['filter-bar', 'pagination', 'list', 'checkbox', 'disclosure'],
}

export default page
