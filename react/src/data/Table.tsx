import { Fragment, forwardRef, useEffect, useId, useRef, type ChangeEvent, type ForwardedRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefAttributes } from 'react'
import { cx } from '../cx'
import { ArrowDownIcon, ArrowUpIcon, ArrowUpDownIcon, ChevronRightIcon } from '../icons'
import { safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives'

export type Column<Row> = {
  /** The row field this column shows, and the sort key it reports. */
  key: keyof Row & string
  /** The header's visible text; its text content also names the column in the sort announcement. */
  label: ReactNode
  /** Aligns the column to the end, and sorts it descending first. */
  numeric?: boolean
  /** Whether the header sorts the table. Columns sort unless this is false. */
  sortable?: boolean
  /** Renders the cell; without it the cell shows `row[key]`. */
  render?: (row: Row) => ReactNode
  /** Replaces the default order (numbers numerically, anything else as text by locale). */
  compare?: (a: Row, b: Row) => number
}

export type Sort = {
  /** The sorted column's `key`. */
  key: string
  /** Which way it is sorted. */
  direction: 'ascending' | 'descending'
}

export type TableProps<Row> = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * The columns, in order: `{ key, label, numeric?, sortable?, render?, compare? }`.
   * Numbers sort numerically and anything else as text by locale, unless `compare` is given.
   */
  columns: Column<Row>[]
  /** The data, one row each. Sorting copies it and never mutates it. */
  rows: Row[]
  /** A stable, unique key for each row. */
  rowKey: (row: Row) => string
  /** A caption read to screen readers only. */
  caption?: string
  /** The sort, controlled. Omit it and the table sorts itself, starting from `defaultSort`. */
  sort?: Sort
  /** The starting sort when uncontrolled; unsorted when omitted. */
  defaultSort?: Sort
  /** Called with the sort a header click asks for: a new column, or the same one flipped. */
  onSortChange?: (sort: Sort) => void
  /** Adds a leading column of checkboxes, with a "select all" checkbox in its header. */
  selectable?: boolean
  /**
   * The selected rows' keys (`rowKey` values), controlled. They come in the rows' given
   * order, whatever the sort; keys of rows not in `rows` (another page, say) are kept, first.
   */
  selection?: string[]
  /** The starting selection when uncontrolled. */
  defaultSelection?: string[]
  /** Called with every selection a checkbox asks for, in the same order as `selection`. */
  onSelectionChange?: (keys: string[]) => void
  /**
   * Names a row for its checkbox, read as `messages.selectRow(name)`, and for its
   * details toggle, read as `messages.rowDetails(name)`.
   * @default the first column's value, as text
   */
  rowLabel?: (row: Row) => string
  /** Gives every row checkbox this `name` and its row's key as `value`, so a plain form submits the selection. */
  name?: string
  /**
   * Whether a row can be selected; one that can't gets a disabled checkbox.
   * @default every row can
   */
  isRowSelectable?: (row: Row) => boolean
  /**
   * `stack` turns each row into a labelled record once the wrapper is narrower than
   * 36rem: the cells stack as label and value pairs, the checkbox and the details
   * toggle sit at the record's top, and the header becomes a strip of sort buttons.
   * Wider, it is the same table. Either way the table keeps its roles.
   * @default 'table'
   */
  layout?: 'table' | 'stack'
  /**
   * Makes rows expandable: a leading toggle opens a detail row under the row, one
   * cell across every column, holding what this returns for it.
   */
  renderExpanded?: (row: Row) => ReactNode
  /**
   * The open rows' keys, controlled. They come in the rows' given order, whatever the
   * sort; keys of rows not in `rows` are kept, first.
   */
  expanded?: string[]
  /** The rows open at first when uncontrolled. */
  defaultExpanded?: string[]
  /** Called with every set of open rows a toggle asks for, in the same order as `expanded`. */
  onExpandedChange?: (keys: string[]) => void
  /**
   * Whether a row can open; one that can't gets no toggle, and its key in `expanded` shows nothing.
   * @default every row can, with `renderExpanded`
   */
  isRowExpandable?: (row: Row) => boolean
  /**
   * Bands the rows: each row goes in the band this names, its own row group under a
   * heading row. Sorting sorts within each band, and the bands keep their order.
   */
  groupBy?: (row: Row) => string
  /**
   * The bands' order. Bands it doesn't list follow, in the order their first row
   * appears in `rows`. A band with no rows doesn't show.
   */
  groups?: readonly string[]
  /**
   * The band heading's content.
   * @default the band's name and its row count, `messages.groupRows(count)`
   */
  renderGroup?: (group: string, rows: Row[]) => ReactNode
}

function compareCells(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''))
}

function cellOf<Row>(row: Row, column: Column<Row>): ReactNode {
  if (column.render) return column.render(row)
  const value: unknown = row[column.key]
  return value as ReactNode
}

const sameKeys = (a: string[], b: string[]) => a.length === b.length && a.every((key, index) => key === b[index])

// The keys in `next`, rebuilt in the rows' given order after any keys of rows
// the table doesn't show, which keep their place from `previous`.
function inGivenOrder(previous: string[], next: Set<string>, keys: string[]) {
  const shown = new Set(keys)
  return [...previous.filter(key => !shown.has(key) && next.has(key)), ...keys.filter(key => next.has(key))]
}

// The bands, in `groups` order and then in the order each first appears in the
// given rows, each holding its rows in the shown (sorted) order. Empty bands go.
function bandsOf<Row>(rows: Row[], ordered: Row[], groupBy: (row: Row) => string, groups: readonly string[] | undefined) {
  const names: string[] = []
  const seen = new Set<string>()
  const add = (name: string) => { if (!seen.has(name)) { seen.add(name); names.push(name) } }
  for (const name of groups ?? []) add(name)
  for (const row of rows) add(groupBy(row))
  const members = new Map(names.map(name => [name, [] as Row[]]))
  for (const row of ordered) members.get(groupBy(row))?.push(row)
  return names.map(name => ({ name, rows: members.get(name) ?? [] })).filter(band => band.rows.length > 0)
}

// A sortable table in a scrolling wrapper. Clicking a header sorts by it
// (numeric columns start descending); clicking it again flips the order. Each
// change of sort is announced through the root's live region, e.g. "Hours,
// sorted descending". With `selectable`, a leading column of checkboxes selects
// rows by key, so a selection outlives any sort. `renderExpanded` adds a
// details toggle to each row, `groupBy` bands the rows under heading rows, and
// `layout="stack"` turns rows into labelled records in a narrow wrapper. The
// ref goes to the wrapper.
export const Table = forwardRef(function Table<Row>(
  {
    columns, rows, rowKey, caption, sort, defaultSort, onSortChange,
    selectable = false, selection, defaultSelection = [], onSelectionChange, rowLabel, name, isRowSelectable,
    layout = 'table', renderExpanded, expanded, defaultExpanded = [], onExpandedChange, isRowExpandable,
    groupBy, groups, renderGroup,
    className, ...rest
  }: TableProps<Row>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { messages, announce } = useSlant()
  const own = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(own, ref)
  const base = useId()
  const [current, setCurrent] = useControllableState<Sort | undefined>({
    value: sort, defaultValue: defaultSort, onChange: next => { if (next) onSortChange?.(next) },
  })
  const sortedBy = current ? columns.find(column => column.key === current.key && column.sortable !== false) : undefined
  const ordered = sortedBy && current ? [...rows].sort((a, b) => {
    const delta = sortedBy.compare ? sortedBy.compare(a, b) : compareCells(a[sortedBy.key], b[sortedBy.key])
    return current.direction === 'ascending' ? delta : -delta
  }) : rows
  // Bands sort within themselves, so the rows show band by band.
  const bands = groupBy ? bandsOf(rows, ordered, groupBy, groups) : undefined
  const shown = bands ? bands.flatMap(band => band.rows) : ordered

  // Announce a sort that differs from the last one seen, whether a header
  // click or the controlling parent changed it. The column is named by its
  // header's text, so a ReactNode label reads as it shows.
  const seen = useRef(current)
  useEffect(() => {
    const previous = seen.current
    seen.current = current
    if (!current || (previous?.key === current.key && previous.direction === current.direction)) return
    const header = own.current?.querySelector(`.sl-table-header[aria-sort="${current.direction}"]`)
    const heading = header?.textContent?.trim()
    if (heading) announce(`${heading}, ${current.direction === 'ascending' ? messages.sortAscending : messages.sortDescending}`)
  }, [current, announce, messages])

  const toggle = (column: Column<Row>) => setCurrent(current?.key === column.key
    ? { key: column.key, direction: current.direction === 'descending' ? 'ascending' : 'descending' }
    : { key: column.key, direction: column.numeric ? 'descending' : 'ascending' })

  // Selection is a list of row keys. Every change rebuilds it in the rows'
  // given order, after any keys this table doesn't show, so sorting never
  // reorders it; a change that selects nothing new reports nothing.
  const [selected, setSelected] = useControllableState<string[]>({
    value: selection, defaultValue: defaultSelection, onChange: onSelectionChange,
  })
  const chosen = new Set(selected)
  const canSelect = (row: Row) => isRowSelectable?.(row) ?? true
  const update = (rowsToSet: Row[], on: boolean) => setSelected(previous => {
    const next = new Set(previous)
    for (const row of rowsToSet) {
      if (!canSelect(row)) continue
      if (on) next.add(rowKey(row))
      else next.delete(rowKey(row))
    }
    const result = inGivenOrder(previous, next, rows.map(rowKey))
    return sameKeys(result, previous) ? previous : result
  })

  // "Select all" is checked when every selectable row is selected, mixed when
  // only some are, and toggles them all (rows that can't be selected keep
  // their state). `indeterminate` is a DOM property only, set after each render.
  const selectableRows = selectable ? rows.filter(canSelect) : []
  const count = selectableRows.filter(row => chosen.has(rowKey(row))).length
  const all = selectableRows.length > 0 && count === selectableRows.length
  const allBox = useRef<HTMLInputElement>(null)
  useIsomorphicLayoutEffect(() => {
    if (allBox.current) allBox.current.indeterminate = count > 0 && !all
  })

  // Shift+click selects (or clears) from the last clicked row to this one, in
  // the order the rows show, across bands. React's change event on a checkbox
  // wraps the click.
  const anchor = useRef<string | undefined>(undefined)
  const check = (row: Row, event: ChangeEvent<HTMLInputElement>) => {
    const key = rowKey(row)
    const on = !chosen.has(key)
    const keys = shown.map(rowKey)
    const from = (event.nativeEvent as MouseEvent).shiftKey && anchor.current !== undefined ? keys.indexOf(anchor.current) : -1
    const to = keys.indexOf(key)
    anchor.current = key
    update(from < 0 ? [row] : shown.slice(Math.min(from, to), Math.max(from, to) + 1), on)
  }
  const nameOf = (row: Row) => rowLabel ? rowLabel(row) : columns[0] ? String(row[columns[0].key] ?? '') : ''

  // Open rows, as keys in the rows' given order like the selection. A toggle
  // flips one row; a row that can't open never shows its details.
  const expandable = renderExpanded !== undefined
  const [openKeys, setOpenKeys] = useControllableState<string[]>({
    value: expanded, defaultValue: defaultExpanded, onChange: onExpandedChange,
  })
  const open = new Set(openKeys)
  const canExpand = (row: Row) => expandable && (isRowExpandable?.(row) ?? true)
  const flip = (key: string) => setOpenKeys(previous => {
    const next = new Set(previous)
    if (!next.delete(key)) next.add(key)
    return inGivenOrder(previous, next, rows.map(rowKey))
  })

  // A display change can drop a table's semantics in some browsers, so the
  // stacked layout spells out every role, and names the table by its caption.
  const stack = layout === 'stack'
  const role = (value: string) => stack ? value : undefined
  const captionId = safeId(base, 'caption')
  const span = columns.length + (selectable ? 1 : 0) + (expandable ? 1 : 0)

  const renderRow = (row: Row) => {
    const key = rowKey(row)
    const isSelected = selectable && chosen.has(key)
    const opens = canExpand(row)
    const isOpen = opens && open.has(key)
    const detailId = safeId(base, 'details', key)
    return <Fragment key={key}>
      <tr className="sl-table-row" role={role('row')} data-selected={isSelected ? '' : undefined} aria-selected={isSelected ? true : undefined}
        data-expanded={isOpen ? '' : undefined}>
        {selectable && <td className="sl-table-cell sl-table-select" role={role('cell')}>
          <input type="checkbox" className="sl-table-check" aria-label={messages.selectRow(nameOf(row))}
            name={name} value={key} checked={isSelected} disabled={!canSelect(row)} onChange={event => check(row, event)} />
        </td>}
        {expandable && <td className="sl-table-cell sl-table-expand-cell" role={role('cell')}>
          {opens && <button type="button" className="sl-table-expand" aria-expanded={isOpen} aria-controls={isOpen ? detailId : undefined}
            aria-label={messages.rowDetails(nameOf(row))} onClick={() => flip(key)}>
            <ChevronRightIcon className="sl-table-expand-icon" size={14} />
          </button>}
        </td>}
        {columns.map(column => <td key={column.key} className="sl-table-cell" role={role('cell')} data-numeric={column.numeric ? '' : undefined}>
          {stack
            ? <><span className="sl-table-cell-label" aria-hidden="true">{column.label}</span><div className="sl-table-cell-value">{cellOf(row, column)}</div></>
            : cellOf(row, column)}
        </td>)}
      </tr>
      {isOpen && <tr id={detailId} className="sl-table-detail" role={role('row')}>
        <td className="sl-table-detail-cell" role={role('cell')} colSpan={span}>{renderExpanded?.(row)}</td>
      </tr>}
    </Fragment>
  }

  return <div ref={merged} className={cx('sl-table', className)} data-layout={stack ? 'stack' : undefined} data-selectable={selectable ? '' : undefined}
    data-expandable={expandable ? '' : undefined} data-grouped={bands ? '' : undefined} {...rest}>
    <table className="sl-table-inner" role={role('table')} aria-labelledby={stack && caption ? captionId : undefined}>
      {caption && <VisuallyHidden as="caption" id={stack ? captionId : undefined}>{caption}</VisuallyHidden>}
      <thead className="sl-table-head" role={role('rowgroup')}><tr className="sl-table-head-row" role={role('row')}>
        {selectable && <th className="sl-table-header sl-table-select" scope="col" role={role('columnheader')}>
          <input ref={allBox} type="checkbox" className="sl-table-check" aria-label={messages.selectAllRows}
            checked={all} disabled={selectableRows.length === 0} onChange={() => update(selectableRows, !all)} />
        </th>}
        {/* Over the toggles: a plain cell, as a header with nothing to say isn't one. */}
        {expandable && <td className="sl-table-header sl-table-expand-cell" role={role('cell')} />}
        {columns.map(column => {
          const sortable = column.sortable !== false
          const direction = sortable && current?.key === column.key ? current.direction : undefined
          const Icon = direction === 'ascending' ? ArrowUpIcon : direction === 'descending' ? ArrowDownIcon : ArrowUpDownIcon
          return <th key={column.key} className="sl-table-header" scope="col" role={role('columnheader')}
            aria-sort={sortable ? direction ?? 'none' : undefined} data-numeric={column.numeric ? '' : undefined}>
            {sortable
              ? <button type="button" className="sl-table-sort" onClick={() => toggle(column)}>{column.label}<Icon className="sl-table-sort-icon" size={12} /></button>
              : <span className="sl-table-sort">{column.label}</span>}
          </th>
        })}
      </tr></thead>
      {bands
        ? bands.map(band => <tbody key={band.name} className="sl-table-body sl-table-group" role={role('rowgroup')}>
          <tr className="sl-table-group-row" role={role('row')}>
            <th className="sl-table-group-header" scope="rowgroup" colSpan={span} role={role('rowheader')}>
              {renderGroup
                ? renderGroup(band.name, band.rows)
                : <><span className="sl-table-group-name">{band.name}</span> <span className="sl-table-group-count">{messages.groupRows(band.rows.length)}</span></>}
            </th>
          </tr>
          {band.rows.map(renderRow)}
        </tbody>)
        : <tbody className="sl-table-body" role={role('rowgroup')}>{ordered.map(renderRow)}</tbody>}
    </table>
  </div>
}) as <Row>(props: TableProps<Row> & RefAttributes<HTMLDivElement>) => ReactElement | null
