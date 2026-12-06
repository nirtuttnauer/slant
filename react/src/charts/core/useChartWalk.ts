import { useCallback, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useAnnouncer, useControllableState } from '../../internal'

// A point on a chart: a position (category, slice or cell) and, on a chart
// with several series, which series at that position.
export type ChartPoint = { index: number; series: number }

export type ChartWalkOptions = {
  // How many positions there are: categories, slices or cells.
  count: number
  // Series per position. Above one, Down and Up move to the next and the
  // previous series at the same position (the legend's order).
  seriesCount?: number
  // Lays the positions out in columns of this many rows, filled top to bottom
  // (Heatmap's weeks): Up and Down move within a column, Left and Right by a whole column.
  rows?: number
  // The position the walk starts from, and its controlled form.
  active?: number
  defaultActive?: number
  onActiveChange?: (index: number) => void
  // Positions the walk steps over (Heatmap's padding cells).
  skip?: (index: number) => boolean
  // What the announcer says for a point the keyboard moves to.
  describe: (point: ChartPoint) => string
  // The arrow keys that walk the positions: Left and Right (the default), or
  // Up and Down, for a chart whose positions run down the plot (horizontal
  // bars). The other pair walks the series.
  positionKeys?: 'horizontal' | 'vertical'
  // Takes a key before the walk does, as pressed (`event.key`): return the
  // point it moves to, null to stay put (the key still counts as handled, so
  // it doesn't scroll the page), or undefined to leave it to the walk.
  // ScatterChart's Up and Down jump to the nearest point in the next series this way.
  step?: (key: string, point: ChartPoint) => ChartPoint | null | undefined
}

// Up and Down walk the positions, Left and Right the series: the keys swap
// into the horizontal layout's, so Down is the next position and Right the next series.
const verticalKeys: Record<string, string> = { ArrowDown: 'ArrowRight', ArrowUp: 'ArrowLeft', ArrowRight: 'ArrowDown', ArrowLeft: 'ArrowUp' }

const clampIndex = (index: number, count: number) => Math.min(Math.max(index, 0), Math.max(count - 1, 0))

// Keyboard walking for a chart. The plot is one tab stop: the arrow keys move
// a cursor through the data and every move is spoken through the root's
// announcer, so the plot's focus never jumps between marks. Hovering shows a
// point without moving the cursor or speaking.
//
// The keys are physical. SVG never mirrors, so under dir="rtl" the first
// category still sits on the left and Right still moves to the next one.
// Nothing wraps: past either end, the cursor stays.
export function useChartWalk({ count, seriesCount = 1, rows, active, defaultActive = 0, onActiveChange, skip, describe, positionKeys = 'horizontal', step }: ChartWalkOptions) {
  const announce = useAnnouncer()
  const [index, setIndex] = useControllableState({ value: active, defaultValue: defaultActive, onChange: onActiveChange })
  const [series, setSeries] = useState(0)
  const [hovered, setHovered] = useState<ChartPoint | null>(null)
  const [focused, setFocused] = useState(false)
  // Escape hides the tooltip until the next move.
  const [hidden, setHidden] = useState(false)
  const describeRef = useRef(describe)
  describeRef.current = describe

  const point: ChartPoint = { index: clampIndex(index, count), series: Math.min(series, Math.max(seriesCount - 1, 0)) }

  // A keyboard move takes over from a pointer resting on the plot, so the
  // tooltip shows where the keys went; the pointer shows its mark again once it moves.
  const moveTo = useCallback((next: ChartPoint) => {
    setIndex(next.index)
    setSeries(next.series)
    setHovered(null)
    setHidden(false)
    announce(describeRef.current(next))
  }, [announce, setIndex])

  // The nearest position from `start` in steps of `step` that isn't skipped, or null.
  const seek = (start: number, step: number) => {
    for (let next = start + step; next >= 0 && next < count; next += step) if (!skip?.(next)) return next
    return null
  }
  // The same, but only within the current column (rows layout).
  const seekInColumn = (start: number, step: number) => {
    const column = Math.floor(start / (rows ?? 1))
    const next = seek(start, step)
    return next !== null && Math.floor(next / (rows ?? 1)) === column ? next : null
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !count) return
    const { index: at, series: on } = point
    let next: ChartPoint | null | undefined = step?.(event.key, point)
    const key = positionKeys === 'vertical' && !rows ? verticalKeys[event.key] ?? event.key : event.key
    if (next === undefined) switch (key) {
      case 'ArrowRight': { const to = seek(at, rows ?? 1); next = to === null ? null : { index: to, series: on }; break }
      case 'ArrowLeft': { const to = seek(at, -(rows ?? 1)); next = to === null ? null : { index: to, series: on }; break }
      case 'ArrowDown':
      case 'ArrowUp': {
        const step = key === 'ArrowDown' ? 1 : -1
        if (rows) { const to = seekInColumn(at, step); next = to === null ? null : { index: to, series: on } }
        else if (seriesCount > 1) { const to = on + step; next = to >= 0 && to < seriesCount ? { index: at, series: to } : null }
        break
      }
      case 'Home': { const to = skip?.(0) ? seek(0, 1) : 0; next = to === null ? null : { index: to, series: on }; break }
      case 'End': { const to = skip?.(count - 1) ? seek(count - 1, -1) : count - 1; next = to === null ? null : { index: to, series: on }; break }
      case 'Escape': if (!hidden) { event.preventDefault(); setHidden(true) } return
    }
    if (next === undefined) return
    // A handled key never scrolls the page, even at an end where the cursor stays.
    event.preventDefault()
    if (next && (next.index !== at || next.series !== on)) moveTo(next)
  }

  const plotProps = {
    tabIndex: 0,
    onKeyDown,
    onFocus: () => { setFocused(true); setHidden(false) },
    onBlur: (event: FocusEvent<HTMLElement>) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false) },
  }

  // What the tooltip shows: the hovered point, else the cursor while the plot has focus.
  const shown = hidden ? null : hovered ?? (focused && count ? point : null)
  // Charts call this on pointermove, not pointerover: a chart that renders
  // under a resting pointer shows nothing until the pointer moves. It only
  // updates when the point changes, so a move within a mark doesn't re-render.
  const hover = useCallback((next: ChartPoint | null) => setHovered(current =>
    current && next && current.index === next.index && current.series === next.series ? current : next), [])

  return { point, shown, focused, hover, plotProps }
}
