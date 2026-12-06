import {
  forwardRef, useEffect, useId, useMemo, useRef, useState,
  type CSSProperties, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent,
} from 'react'
import { cx } from '../cx'
import { clamp, safeId, useAnnouncer, useControllableState, useSlant } from '../internal'
// Straight from its file, not the primitives index, so the two groups' index
// modules never import each other.
import { Button } from '../primitives/Button'
import type { Tone } from '../theme'
import { ChartPlot, ChartSummary, ChartSvg, ChartTooltip, linearScale, sayValue, useChartWidth } from './core'

export type TimelineSpan = {
  /** A stable key, unique in the whole tree. */
  id: string
  /** The span's name: "Plan", "Bash · npm test". Read first in the tooltip and announcements. */
  label: string
  /** Where it starts on the time axis: milliseconds from the start of a trace, or a timestamp. */
  start: number
  /** Where it ends, in the same unit; at least `start`. A span still running ends at the latest time you know. */
  end: number
  /** A muted second line in the tooltip and the table: the model, the exit code. */
  detail?: string
  /** The categorical colour slot, 1–5 (`--sl-chart-1` … `--sl-chart-5`). By default every span takes slot 1. */
  color?: 1 | 2 | 3 | 4 | 5
  /** A semantic colour that wins over `color`: `danger` for a failed span, `warning` for a slow one. */
  tone?: Tone
  /** The spans inside this one, which it can fold away. */
  children?: readonly TimelineSpan[]
}

export type SpanTimelineProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The top-level spans; each may hold children. */
  spans: readonly TimelineSpan[]
  /** The chart's accessible name. */
  label: string
  /** Read after each time in announcements and the table, e.g. "ms". */
  unit?: string
  /**
   * Formats a time on the axis, in the tooltip, the table and announcements. Durations use it too, unless `formatDuration` is given.
   * @default value => String(value)
   */
  format?: (value: number) => string
  /**
   * Formats a duration (a span's end minus its start) in the tooltip, the table, announcements and the label after each bar.
   * Give it when `format` reads a timestamp, such as a date, which a duration is not.
   * @default format
   */
  formatDuration?: (value: number) => string
  /**
   * Times to draw the axis ticks and gridlines at, in place of round values: each Monday of a Gantt view. With them the
   * axis spans the spans and markers exactly, instead of rounding out to the next round value. Those outside the window shown are left out.
   */
  ticks?: readonly number[]
  /** The ids of the spans whose children show, for a controlled tree. */
  expanded?: readonly string[]
  /**
   * The ids of the spans whose children show at first, when uncontrolled.
   * @default every span with children
   */
  defaultExpanded?: readonly string[]
  /** Called with the new list of expanded ids when a span opens or folds. */
  onExpandedChange?: (expanded: string[]) => void
  /** The time window shown, `[start, end]`, for a controlled zoom; `null` shows everything. */
  range?: readonly [number, number] | null
  /** The window shown at first, when uncontrolled. */
  defaultRange?: readonly [number, number] | null
  /** Called with the new window when a drag, a key or Show all zooms; `null` when it shows everything again. */
  onRangeChange?: (range: [number, number] | null) => void
  /** The id of the span the keyboard cursor sits on, for a controlled chart. */
  active?: string
  /** The span the keyboard cursor starts on. By default the first. */
  defaultActive?: string
  /** Called with a span's id when the keyboard, or a click on its bar or label, moves the cursor to it. */
  onActiveChange?: (id: string) => void
  /** Called with a span's id when it is clicked, or Enter is pressed on it. */
  onSpanSelect?: (id: string) => void
  /** Vertical lines across the plot at these times, each with a short label: "now", "deadline". */
  markers?: readonly { value: number; label: string }[]
  /**
   * The height of one row in pixels.
   * @default 24
   */
  rowHeight?: number
  /**
   * Shows the data table under the chart. It is always there for screen readers.
   * @default false
   */
  table?: boolean
}

// One span in the flattened tree, depth first: its level (1 at the top), its
// parent's id, and how many children it has.
type Row = { span: TimelineSpan; level: number; parent: string | null; children: number; start: number; end: number }

function flatten(spans: readonly TimelineSpan[]) {
  const rows: Row[] = []
  const visit = (list: readonly TimelineSpan[], level: number, parent: string | null) => {
    for (const span of list) {
      const end = Number.isFinite(span.end) ? Math.max(span.start, span.end) : span.start
      rows.push({ span, level, parent, children: span.children?.length ?? 0, start: span.start, end })
      if (span.children?.length) visit(span.children, level + 1, span.id)
    }
  }
  visit(spans, 1, null)
  return rows
}

// The drawing's measures, in pixels. The labels are 11px mono, so each
// character is 0.6em wide and a label is cut to its room exactly.
const axisBand = 20, markerBand = 16, gap = 8, endPad = 8
const labelPad = 6, indent = 12, chevronWidth = 14, labelChar = 6.6, tickChar = 6
// A drag counts once the pointer has moved this far, and a zoom stops at a thousandth of everything.
const dragThreshold = 3, deepest = 1000

// The bar's colour: the tone's, or its categorical slot.
const colorOf = (span: TimelineSpan) => span.tone
  ? span.tone === 'neutral' ? 'var(--sl-muted)' : `var(--sl-${span.tone})`
  : `var(--sl-chart-${span.color ?? 1})`

// A label cut to `room` pixels, with an ellipsis when it doesn't fit.
function fit(text: string, room: number) {
  const chars = Array.from(text)
  const most = Math.floor(room / labelChar)
  if (chars.length <= most) return text
  return most <= 1 ? '…' : `${chars.slice(0, most - 1).join('')}…`
}

// A time picked by the pointer, rounded to three significant figures of the window, so a dragged range reads cleanly.
function tidy(value: number, span: number) {
  if (!(span > 0)) return value
  const step = 10 ** (Math.floor(Math.log10(span)) - 2)
  return Number((Math.round(value / step) * step).toPrecision(12))
}

// Nested spans as offset bars on a time axis: a trace's waterfall, or a
// read-only Gantt view, on the chart core. The plot is one tab stop: Up and
// Down move between the rows shown, Right and Left open and fold a span (or
// step to its first child and its parent), Home and End jump to the ends,
// Enter selects, and + and - zoom around the cursor's span; each step is
// announced. Dragging across the bars zooms into that range.
//
// The drawing is physical, like every chart: under dir="rtl" the label column
// stays on the left, time runs from left to right, and Right still opens.
export const SpanTimeline = forwardRef<HTMLDivElement, SpanTimelineProps>(function SpanTimeline({
  spans, label, unit, format = value => String(value), formatDuration, ticks, expanded, defaultExpanded, onExpandedChange,
  range, defaultRange = null, onRangeChange, active, defaultActive, onActiveChange, onSpanSelect, markers, rowHeight = 24, table = false,
  className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const id = safeId(useId())
  const [plotRef, width] = useChartWidth<HTMLDivElement>()
  const rows = useMemo(() => flatten(spans), [spans])
  const byId = useMemo(() => new Map(rows.map(row => [row.span.id, row])), [rows])
  const nested = rows.some(row => row.children > 0)
  const duration = formatDuration ?? format
  const sayTime = (value: number) => sayValue(value, format, unit, messages)
  const sayDuration = (value: number) => sayValue(value, duration, unit, messages)

  const [openIds, setOpenIds] = useControllableState<readonly string[]>({
    value: expanded,
    defaultValue: () => defaultExpanded ?? rows.filter(row => row.children > 0).map(row => row.span.id),
    onChange: next => onExpandedChange?.([...next]),
  })
  const [windowRange, setWindowRange] = useControllableState<readonly [number, number] | null>({
    value: range, defaultValue: defaultRange, onChange: next => onRangeChange?.(next ? [next[0], next[1]] : null),
  })
  const [activeId, setActiveId] = useControllableState<string | undefined>({
    value: active, defaultValue: defaultActive, onChange: next => { if (next !== undefined) onActiveChange?.(next) },
  })
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  // Escape hides the tooltip until the next move.
  const [hidden, setHidden] = useState(false)
  // The band a drag draws, in pixels, while the pointer is down.
  const [brush, setBrush] = useState<readonly [number, number] | null>(null)

  // The rows shown: every span whose ancestors are all open.
  const open = new Set(openIds)
  const isOpen = (row: Row) => row.children > 0 && open.has(row.span.id)
  const visible = rows.filter(row => {
    for (let parent = row.parent; parent !== null; parent = byId.get(parent)?.parent ?? null) if (!open.has(parent)) return false
    return true
  })
  const rowIndex = new Map(visible.map((row, index) => [row.span.id, index]))
  const count = visible.length
  // The cursor sits on its span, or on the nearest ancestor shown while a fold hides it; the first row by default.
  const rowOf = (target: string | undefined) => {
    for (let at = target; at !== undefined;) {
      const index = rowIndex.get(at)
      if (index !== undefined) return index
      at = byId.get(at)?.parent ?? undefined
    }
    return 0
  }
  const cursor = rowOf(activeId)

  // Everything: from the first start to the last end, markers included, so a "now" past the work still shows.
  let low = Number.POSITIVE_INFINITY, high = Number.NEGATIVE_INFINITY
  for (const row of rows) if (Number.isFinite(row.start)) { low = Math.min(low, row.start); high = Math.max(high, row.end) }
  const spanLow = low, spanHigh = high
  for (const marker of markers ?? []) if (Number.isFinite(marker.value)) { low = Math.min(low, marker.value); high = Math.max(high, marker.value) }
  // With no spans there is nothing to zoom into; the axis still draws, from 0 to 1.
  const zoomable = rows.length > 0 && high > low
  if (!Number.isFinite(low)) { low = 0; high = 1 }

  // The label column at the left, sized to the longest label (at any depth, so
  // opening a span never moves the bars) and capped at 40% of the plot.
  const levelX = (level: number) => labelPad + (level - 1) * indent
  const textX = (level: number) => levelX(level) + (nested ? chevronWidth : 0)
  const wanted = rows.reduce((most, row) => Math.max(most, textX(row.level) + Array.from(row.span.label).length * labelChar + gap), 0)
  const labelWidth = Math.round(clamp(wanted, 72, Math.max(72, width * 0.4)))
  const x0 = labelWidth + gap, x1 = Math.max(x0 + 1, width - endPad)

  // The time axis: the window while zoomed; else everything, rounded out to
  // round ticks, or exactly when the ticks are given (a Gantt view's days).
  const tickCount = Math.max(2, Math.round((x1 - x0) / 96))
  const scale = windowRange || (ticks && zoomable)
    ? linearScale([], [x0, x1], tickCount, { domain: windowRange ?? [low, high] })
    : linearScale([low, high], [x0, x1], tickCount, { zero: false })
  const [d0, d1] = scale.domain
  const timeAt = (x: number) => d0 + ((x - x0) / (x1 - x0)) * (d1 - d0)
  const inWindow = (value: number) => value >= Math.min(d0, d1) - 1e-9 && value <= Math.max(d0, d1) + 1e-9
  const given = ticks?.filter(inWindow)
  const tickValues = given && given.length >= 2 ? given : scale.ticks
  const tickLabels = tickValues.map(tick => format(tick))
  const longestTick = Math.max(1, ...tickLabels.map(text => text.length))
  const everyTick = Math.max(1, Math.ceil(tickValues.length / Math.max(2, Math.floor((x1 - x0) / (longestTick * tickChar + 16)))))

  const shownMarkers = (markers ?? []).filter(marker => Number.isFinite(marker.value) && inWindow(marker.value))
  const rowsBottom = axisBand + Math.max(1, count) * rowHeight
  const svgHeight = rowsBottom + (shownMarkers.length ? markerBand : 0) + 2
  const barHeight = Math.max(4, Math.round(rowHeight / 2))
  const rowTop = (index: number) => axisBand + index * rowHeight
  const barTop = (index: number) => rowTop(index) + (rowHeight - barHeight) / 2
  // A bar's ends inside the window, at least 2px apart; null when it lies outside.
  const barOf = (row: Row) => {
    const from = scale(row.start), to = scale(row.end)
    if (!Number.isFinite(from) || to < x0 || from > x1) return null
    let left = Math.max(from, x0), right = Math.min(to, x1)
    if (right - left < 2) { right = Math.min(left + 2, x1); left = right - 2 }
    return { left, right }
  }
  // A text's anchor at x: centred, or held to the plot's edge it would cross.
  const anchorAt = (x: number, text: string) => {
    const half = (text.length * tickChar) / 2
    return x - half < x0 ? 'start' : x + half > width ? 'end' : 'middle'
  }

  // What the announcer says for a span, and its range as the tooltip shows it.
  const rangeOf = (row: Row) => messages.spanRange(sayTime(row.start), sayTime(row.end), sayDuration(row.end - row.start))
  const describe = (row: Row, opened = isOpen(row)) =>
    [row.span.label, rangeOf(row), messages.spanTree(row.level, row.children, opened), row.span.detail].filter(Boolean).join(', ')

  // A keyboard move takes over from a pointer resting on the plot, so the tooltip shows where the keys went.
  const scrollPending = useRef(false)
  const moveTo = (index: number) => {
    const row = visible[index]
    if (!row) return
    setActiveId(row.span.id)
    setHoveredId(null)
    setHidden(false)
    scrollPending.current = true
    announce(describe(row))
  }
  // Folding a span the cursor sits inside moves the cursor up to it, so opening it again doesn't jump back down.
  const within = (target: string, ancestor: string) => {
    for (let at = byId.get(target)?.parent ?? null; at !== null; at = byId.get(at)?.parent ?? null) if (at === ancestor) return true
    return false
  }
  const setOpen = (row: Row, next: boolean) => setOpenIds(current => next
    ? current.includes(row.span.id) ? current : [...current, row.span.id]
    : current.filter(entry => entry !== row.span.id))
  // A chevron's click.
  const toggle = (row: Row) => {
    const next = !isOpen(row)
    setOpen(row, next)
    if (!next && activeId !== undefined && within(activeId, row.span.id)) setActiveId(row.span.id)
  }
  // Right and Left act on the row the cursor shows, which may stand in for a folded descendant: the cursor settles there.
  const toggleAt = (row: Row, next: boolean) => {
    if (activeId !== undefined && activeId !== row.span.id) setActiveId(row.span.id)
    setOpen(row, next)
    setHoveredId(null)
    setHidden(false)
    announce(`${row.span.label}, ${messages.spanTree(row.level, row.children, next)}`)
  }

  // A long trace outgrows the screen: keep the cursor's row in view as the keys move it.
  useEffect(() => {
    if (!scrollPending.current) return
    scrollPending.current = false
    plotRef.current?.querySelector(`[data-row="${cursor}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [cursor, plotRef])

  // Zooming: every change of the window is announced, from a key, a drag or Show all.
  const zoomTo = (next: readonly [number, number] | null) => {
    setWindowRange(next ? [next[0], next[1]] : null)
    announce(messages.spanZoomed(sayTime(next ? next[0] : low), sayTime(next ? next[1] : high)))
  }
  const current: readonly [number, number] = windowRange ?? [low, high]
  const fitWindow = (centre: number, size: number) => {
    const start = clamp(centre - size / 2, low, high - size)
    return [start, start + size] as const
  }
  const zoomIn = () => {
    const size = (current[1] - current[0]) / 2
    if (!zoomable || size < (high - low) / deepest) return
    const row = visible[cursor]
    zoomTo(fitWindow(row ? (row.start + row.end) / 2 : (current[0] + current[1]) / 2, size))
  }
  const zoomOut = () => {
    if (!windowRange) return
    const size = (current[1] - current[0]) * 2
    zoomTo(size >= high - low ? null : fitWindow((current[0] + current[1]) / 2, size))
  }
  const showAll = () => { if (windowRange) zoomTo(null) }
  const pan = (step: number) => {
    if (!windowRange) return
    const size = current[1] - current[0]
    const start = clamp(current[0] + (step * size) / 10, low, high - size)
    if (start !== current[0]) zoomTo([start, start + size])
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const { key } = event
    if (key === 'Escape') { if (!hidden) { event.preventDefault(); setHidden(true) } return }
    let act: (() => void) | undefined
    if (key === '+' || key === '=') act = zoomIn
    else if (key === '-') act = zoomOut
    else if (key === '0') act = showAll
    else if (event.shiftKey) { if (key === 'ArrowLeft' || key === 'ArrowRight') act = () => pan(key === 'ArrowRight' ? 1 : -1) }
    else if (count) {
      const row = visible[cursor]
      switch (key) {
        case 'ArrowDown': act = () => { if (cursor < count - 1) moveTo(cursor + 1) }; break
        case 'ArrowUp': act = () => { if (cursor > 0) moveTo(cursor - 1) }; break
        case 'Home': act = () => { if (cursor > 0) moveTo(0) }; break
        case 'End': act = () => { if (cursor < count - 1) moveTo(count - 1) }; break
        // Right opens a folded span, or steps into an open one; Left folds an open span, or steps out to its parent.
        case 'ArrowRight': act = () => {
          if (!row.children) return
          if (isOpen(row)) moveTo(cursor + 1)
          else toggleAt(row, true)
        }; break
        case 'ArrowLeft': act = () => {
          if (isOpen(row)) toggleAt(row, false)
          else if (row.parent !== null) moveTo(rowIndex.get(row.parent) ?? cursor)
        }; break
        case 'Enter': act = () => onSpanSelect?.(row.span.id); break
      }
    }
    if (!act) return
    // A handled key never scrolls the page, even at an end where the cursor stays.
    event.preventDefault()
    act()
  }

  // The pointer. Hovering a row shows its tooltip and says nothing; a click on
  // a bar or a label selects it and moves the cursor there; a click on a
  // chevron opens or folds. Pressing in the bar area and dragging draws a band
  // and zooms to it on release; a double-click shows everything.
  const drag = useRef<{ pointer: number; from: number; clientX: number; moved: boolean } | null>(null)
  const dragged = useRef(false)
  const localX = (event: { clientX: number; currentTarget: Element }) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (event.clientX - box.left) * (box.width ? width / box.width : 1)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragged.current = false
    if (event.button !== 0 || !zoomable) return
    const x = localX(event)
    if (x >= x0 && x <= x1) drag.current = { pointer: event.pointerId, from: x, clientX: event.clientX, moved: false }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target instanceof Element ? event.target.closest('[data-span-row]') : null
    setHoveredId(target?.getAttribute('data-span-row') ?? null)
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    if (!state.moved) {
      if (Math.abs(event.clientX - state.clientX) < dragThreshold) return
      state.moved = true
      // Keep the drag when the pointer leaves the plot. A pointer the browser doesn't know (a test's) can't be captured.
      try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* not a live pointer */ }
    }
    setBrush([state.from, clamp(localX(event), x0, x1)])
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    drag.current = null
    setBrush(null)
    if (!state.moved) return
    // The click that ends a drag selects nothing.
    dragged.current = true
    const to = clamp(localX(event), x0, x1)
    if (Math.abs(to - state.from) < dragThreshold) return
    const size = d1 - d0
    const start = clamp(tidy(timeAt(Math.min(state.from, to)), size), low, high)
    const end = clamp(tidy(timeAt(Math.max(state.from, to)), size), low, high)
    if (end > start) zoomTo([start, end])
  }
  const onPointerCancel = () => { drag.current = null; setBrush(null) }
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (dragged.current) { dragged.current = false; return }
    if (!(event.target instanceof Element)) return
    const chevron = event.target.closest('[data-span-toggle]')?.getAttribute('data-span-toggle')
    const toggled = chevron == null ? undefined : byId.get(chevron)
    if (toggled) { toggle(toggled); return }
    const select = event.target.closest('[data-span-select]')?.getAttribute('data-span-select')
    if (select == null || !byId.has(select)) return
    setActiveId(select)
    setHidden(false)
    onSpanSelect?.(select)
  }
  const onDoubleClick = (event: MouseEvent<HTMLDivElement>) => { if (localX(event) >= x0) showAll() }

  // What the tooltip shows: the hovered row, else the cursor while the plot has focus; nothing while a band is drawn.
  const hoveredRow = hoveredId === null ? -1 : rowIndex.get(hoveredId) ?? -1
  const shownRow = hidden || brush ? -1 : hoveredRow >= 0 ? hoveredRow : focused && count ? cursor : -1
  const shown = shownRow >= 0 ? visible[shownRow] : null
  let tooltip = null
  if (shown) {
    const bar = barOf(shown)
    const middle = bar ? (bar.left + bar.right) / 2 : clamp((scale(shown.start) + scale(shown.end)) / 2, x0, x1)
    tooltip = <ChartTooltip x={middle} y={barTop(shownRow) - 3} width={width} title={shown.span.label}
      rows={[{ key: 'range', value: rangeOf(shown), label: shown.span.detail }]} />
  }

  // The plot's description: how many spans, from when to when, and the longest (the first, on a tie).
  const longest = rows.reduce<Row | null>((most, row) => !most || row.end - row.start > most.end - most.start ? row : most, null)
  const summary = longest
    ? `${messages.spanSummary(rows.length, sayTime(spanLow), sayTime(spanHigh))} ${messages.spanLongest(longest.span.label, sayDuration(longest.end - longest.start))}`
    : messages.chartEmpty

  // ChartTable can't nest, so the table is written here in its classes: one
  // row per span, open or folded, the name indented by its level.
  const dataTable = <table className="sl-chart-table sl-span-table">
    <caption className="sl-chart-table-caption">{messages.chartTable(label)}</caption>
    <thead>
      <tr>
        {[messages.spanName, messages.spanStart, messages.spanEnd, messages.spanDuration].map(head =>
          <th key={head} className="sl-chart-table-head" scope="col">{head}</th>)}
      </tr>
    </thead>
    <tbody>
      {rows.map(row => <tr key={row.span.id}>
        <th className="sl-chart-table-head sl-span-table-name" scope="row" style={{ '--sl-span-level': row.level } as CSSProperties}>
          {row.span.label}
          {row.span.detail && <> <span className="sl-span-table-detail">{row.span.detail}</span></>}
        </th>
        <td className="sl-chart-table-cell">{sayTime(row.start)}</td>
        <td className="sl-chart-table-cell">{sayTime(row.end)}</td>
        <td className="sl-chart-table-cell">{sayDuration(row.end - row.start)}</td>
      </tr>)}
    </tbody>
  </table>

  return <div ref={ref} className={cx('sl-chart', 'sl-span-timeline', className)} data-kind="span"
    data-showing={shown ? '' : undefined} data-zoomed={windowRange ? '' : undefined} {...rest}>
    {windowRange && <div className="sl-span-zoom">
      <span className="sl-span-zoom-range">{messages.spanZoomed(sayTime(windowRange[0]), sayTime(windowRange[1]))}</span>
      <Button variant="ghost" size="sm" onClick={() => { zoomTo(null); plotRef.current?.focus() }}>{messages.spanShowAll}</Button>
    </div>}
    <div className="sl-chart-frame">
      <ChartPlot ref={plotRef} className="sl-span-plot" label={label} summaryId={`${id}-summary`} tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => { setFocused(true); setHidden(false) }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false) }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
        onPointerLeave={() => setHoveredId(null)} onClick={onClick} onDoubleClick={onDoubleClick}>
        <ChartSvg width={width} height={svgHeight}>
          <g className="sl-chart-grid">
            {tickValues.map((tick, index) => {
              const x = Math.round(scale(tick)) + 0.5
              const text = tickLabels[index]
              return <g key={tick}>
                <line className="sl-chart-gridline" x1={x} x2={x} y1={axisBand} y2={rowsBottom} />
                {index % everyTick === 0 && <text className="sl-chart-tick" x={x} y={axisBand - 7} textAnchor={anchorAt(x, text)}>{text}</text>}
              </g>
            })}
          </g>
          {visible.map((row, index) => {
            const top = rowTop(index), middle = top + rowHeight / 2
            const bar = barOf(row)
            const opened = isOpen(row)
            const cx0 = levelX(row.level) + 5
            const spoken = sayDuration(row.end - row.start)
            const fits = bar !== null && bar.right + 4 + spoken.length * tickChar <= x1
            const isCursor = focused && index === cursor
            return <g key={row.span.id} className="sl-span-row" data-row={index} data-span-row={row.span.id}
              data-shown={index === shownRow ? '' : undefined} data-cursor={isCursor ? '' : undefined}>
              <rect className="sl-span-row-fill" x={0} y={top} width={width} height={rowHeight} />
              {row.children > 0 && <g className="sl-span-toggle" data-span-toggle={row.span.id}>
                <rect className="sl-span-hit" x={levelX(row.level) - 4} y={top} width={chevronWidth + 2} height={rowHeight} />
                <path className="sl-span-chevron" data-expanded={opened ? '' : undefined} d={opened
                  ? `M${cx0 - 4} ${middle - 2}L${cx0} ${middle + 2}L${cx0 + 4} ${middle - 2}`
                  : `M${cx0 - 2} ${middle - 4}L${cx0 + 2} ${middle}L${cx0 - 2} ${middle + 4}`} />
              </g>}
              <g className="sl-span-label-cell" data-span-select={row.span.id}>
                <rect className="sl-span-hit" x={textX(row.level) - 2} y={top} width={Math.max(0, x0 - textX(row.level) + 2)} height={rowHeight} />
                <text className="sl-span-label" x={textX(row.level)} y={middle} dy="0.32em">{fit(row.span.label, labelWidth - textX(row.level) - 4)}</text>
              </g>
              {bar && <g className="sl-span-mark" data-span-select={row.span.id}>
                <rect className="sl-span-hit" x={bar.left - 3} y={top} width={bar.right - bar.left + 6} height={rowHeight} />
                <rect className="sl-span-bar" x={bar.left} y={barTop(index)} width={bar.right - bar.left} height={barHeight} rx={2}
                  data-tone={row.span.tone} data-cursor={isCursor ? '' : undefined} style={{ '--sl-span-color': colorOf(row.span) } as CSSProperties} />
              </g>}
              {bar && fits && <text className="sl-span-duration" x={bar.right + 4} y={middle} dy="0.32em">{spoken}</text>}
            </g>
          })}
          {shownMarkers.map(marker => {
            const x = Math.round(scale(marker.value)) + 0.5
            return <g key={`${marker.value}-${marker.label}`} className="sl-span-marker-group">
              <line className="sl-span-marker" x1={x} x2={x} y1={axisBand} y2={rowsBottom + 3} />
              <text className="sl-span-marker-label" x={x} y={rowsBottom + 13} textAnchor={anchorAt(x, marker.label)}>{marker.label}</text>
            </g>
          })}
          {brush && <rect className="sl-span-brush" x={Math.min(brush[0], brush[1])} y={axisBand}
            width={Math.abs(brush[1] - brush[0])} height={rowsBottom - axisBand} />}
        </ChartSvg>
      </ChartPlot>
      {tooltip}
    </div>
    <ChartSummary id={`${id}-summary`}>{summary}</ChartSummary>
    {table ? dataTable : <div className="sl-sr">{dataTable}</div>}
  </div>
})
