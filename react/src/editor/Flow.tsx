import {
  forwardRef, useEffect, useId, useRef, useState,
  type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { GridIcon, MinusIcon, PlusIcon } from '../icons'
import { clamp, safeId, useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import type { Tone } from '../theme'

export type FlowPosition = {
  /** Canvas units to the right of the origin (px at zoom 1). */
  x: number
  /** Canvas units below the origin (px at zoom 1). */
  y: number
}

export type FlowViewport = {
  /** How far the canvas origin sits from the canvas element's left edge, in px. */
  x: number
  /** How far the canvas origin sits from the canvas element's top edge, in px. */
  y: number
  /** The scale: 1 draws one canvas unit as one px. */
  zoom: number
}

export type FlowNode = {
  /** Unique within the flow; edges name their ends by it. */
  id: string
  /** Where the node's top-left corner sits, in canvas units. */
  position: FlowPosition
  /** The node's visible title; its accessible name too, unless `text` is given. */
  label: ReactNode
  /** The node's name for screen readers and announcements, when `label` isn't plain text. */
  text?: string
  /** A muted line under the label, read as the node's description. */
  description?: ReactNode
  /** A decorative icon before the label. */
  icon?: ReactNode
  /** Marks the node with a slanted pixel in this tone beside the label. */
  tone?: Tone
  /**
   * Whether the pointer and the arrow keys can move the node.
   * @default true
   */
  draggable?: boolean
}

export type FlowEdge = {
  /** Unique within the flow. */
  id: string
  /** The id of the node the edge leaves. */
  from: string
  /** The id of the node the edge reaches. */
  to: string
  /** A short note drawn as a pill at the curve's middle, and read in the text outline. */
  label?: string
  /**
   * Draws an arrowhead at `to`. An undirected edge reads as a link both ways.
   * @default true
   */
  directed?: boolean
  /** Draws the edge as a dashed line, for an optional or weak link. */
  dashed?: boolean
  /** Dashes that travel from `from` to `to`, for a link that is busy now. They stand still under reduced motion. */
  animated?: boolean
  /** Colours the line, its arrowhead and its label's outline. */
  tone?: Tone
}

export type FlowProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> & {
  /** The nodes, when controlled: pair it with `onNodesChange`, which reports every move. */
  nodes?: readonly FlowNode[]
  /**
   * The nodes the flow starts with, when uncontrolled.
   * @default []
   */
  defaultNodes?: readonly FlowNode[]
  /** Called with the whole list whenever a node moves, by a drag or the arrow keys. */
  onNodesChange?: (nodes: FlowNode[]) => void
  /** The links between nodes. Edges that name a missing node are left out. */
  edges?: readonly FlowEdge[]
  /** The selected node's id, or null for none, when controlled. */
  selected?: string | null
  /** The node selected first, when uncontrolled. */
  defaultSelected?: string | null
  /** Called with a node's id when it is clicked or pressed, and with null when the selection clears. */
  onSelectedChange?: (id: string | null) => void
  /** The pan and zoom, when controlled. */
  viewport?: FlowViewport
  /**
   * The pan and zoom the flow starts with, when uncontrolled.
   * @default every node fitted into view, once they are measured
   */
  defaultViewport?: FlowViewport
  /** Called with the new pan and zoom whenever the view moves. */
  onViewportChange?: (viewport: FlowViewport) => void
  /** The canvas's accessible name; it also names the text outline. */
  label: string
  /** The smallest zoom the controls, keys and wheel reach. */
  minZoom?: number
  /** The largest zoom the controls, keys and wheel reach. */
  maxZoom?: number
  /** Canvas units an arrow key moves the focused node; Shift moves five times as far. */
  step?: number
  /** Keeps every node in place; selection, pan and zoom still work. */
  readOnly?: boolean
  /** Shows the zoom cluster (zoom out, the level, zoom in, fit to view) in the inline-end bottom corner. */
  controls?: boolean
  /**
   * `framed` draws a hairline border with the panel radius and a default height;
   * `plain` has neither and fills its container, for a Workbench region.
   */
  variant?: 'framed' | 'plain'
}

type Size = { width: number; height: number }
type Point = { x: number; y: number }
type Gesture = {
  pointerId: number
  kind: 'pan' | 'node'
  node?: string
  onNode: boolean
  start: Point
  origin: Point
  zoom: number
  moved: boolean
}

// What a node or the canvas is taken to measure before the browser says:
// the server's HTML and the first client render lay out with these.
const nodeEstimate: Size = { width: 160, height: 48 }
const viewEstimate: Size = { width: 640, height: 360 }
const fitPadding = 32
const revealMargin = 24
const zoomFactor = 1.2
const panStep = 40
const clickSlop = 3
const announceDelay = 500
const gridGap = 20
const arrowLength = 8
const arrowHalf = 4
// Side-by-side edges stop at the port's outer edge rather than under it.
const portGap = 4

const arrowKeys = new Map<string, Point>([
  ['ArrowLeft', { x: -1, y: 0 }], ['ArrowRight', { x: 1, y: 0 }],
  ['ArrowUp', { x: 0, y: -1 }], ['ArrowDown', { x: 0, y: 1 }],
])

const round = (value: number) => Math.round(value * 100) / 100

// A node's name in words: `text`, else a plain-text label, else its id.
const nameOf = (node: FlowNode) => node.text
  ?? (typeof node.label === 'string' || typeof node.label === 'number' ? String(node.label) : node.id)

// The view that shows every node, centred with some air, at no more than
// 100% (a small graph isn't blown up) and inside the zoom limits.
function fitView(nodes: readonly FlowNode[], sizes: Record<string, Size>, view: Size, minZoom: number, maxZoom: number): FlowViewport {
  if (!nodes.length) return { x: 0, y: 0, zoom: clamp(1, minZoom, maxZoom) }
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const node of nodes) {
    const size = sizes[node.id] ?? nodeEstimate
    left = Math.min(left, node.position.x)
    top = Math.min(top, node.position.y)
    right = Math.max(right, node.position.x + size.width)
    bottom = Math.max(bottom, node.position.y + size.height)
  }
  const width = Math.max(right - left, 1), height = Math.max(bottom - top, 1)
  const zoom = clamp(Math.min(1, (view.width - 2 * fitPadding) / width, (view.height - 2 * fitPadding) / height), minZoom, maxZoom)
  return { x: Math.round((view.width - width * zoom) / 2 - left * zoom), y: Math.round((view.height - height * zoom) / 2 - top * zoom), zoom }
}

// One edge as a cubic Bézier: out of the side of `from` that faces `to`
// (left or right when the nodes sit side by side, top or bottom when they're
// stacked) and into the opposite side of `to`, the control points pulled
// along that direction. A directed edge stops short for its arrowhead, a
// small triangle drawn from the end tangent. Canvas units, physical.
function route(from: FlowNode, to: FlowNode, fromSize: Size, toSize: Size, directed: boolean) {
  const ax = from.position.x + fromSize.width / 2, ay = from.position.y + fromSize.height / 2
  const bx = to.position.x + toSize.width / 2, by = to.position.y + toSize.height / 2
  const dx = bx - ax, dy = by - ay
  const across = Math.abs(dx) - (fromSize.width + toSize.width) / 2
  const down = Math.abs(dy) - (fromSize.height + toSize.height) / 2
  const sideways = across >= down
  const sign = (sideways ? dx : dy) < 0 ? -1 : 1
  const dir = sideways ? { x: sign, y: 0 } : { x: 0, y: sign }
  const start = sideways ? { x: ax + sign * fromSize.width / 2, y: ay } : { x: ax, y: ay + sign * fromSize.height / 2 }
  const tip = sideways ? { x: bx - sign * (toSize.width / 2 + portGap), y: by } : { x: bx, y: by - sign * toSize.height / 2 }
  const end = directed ? { x: tip.x - dir.x * arrowLength, y: tip.y - dir.y * arrowLength } : tip
  const pull = Math.max(24, Math.abs(sideways ? end.x - start.x : end.y - start.y) / 2)
  const c1 = { x: start.x + dir.x * pull, y: start.y + dir.y * pull }
  const c2 = { x: end.x - dir.x * pull, y: end.y - dir.y * pull }
  const path = `M${round(start.x)} ${round(start.y)}C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(end.x)} ${round(end.y)}`
  const arrow = directed
    ? `M${round(tip.x)} ${round(tip.y)}L${round(end.x - dir.y * arrowHalf)} ${round(end.y + dir.x * arrowHalf)}L${round(end.x + dir.y * arrowHalf)} ${round(end.y - dir.x * arrowHalf)}Z`
    : undefined
  // The curve's point at t = ½, where its label sits.
  const middle = { x: (start.x + 3 * c1.x + 3 * c2.x + end.x) / 8, y: (start.y + 3 * c1.y + 3 * c2.y + end.y) / 8 }
  return { path, arrow, middle }
}

// A canvas of nodes joined by edges. Drag the background (or wheel) to pan,
// Ctrl or Cmd with the wheel (or a pinch) to zoom, drag a node to move it.
// The canvas and every node are tab stops: arrow keys move the focused node,
// or pan the canvas; + and - zoom, 0 resets, Shift+1 fits. A visually hidden
// outline after the drawing tells screen readers what links to what.
//
// The drawing is physical, not logical: the world is placed with
// translate(x, y) scale(zoom) from its top-left corner, nodes by left and top,
// and none of it mirrors under dir="rtl" (canvas x grows rightwards in every
// direction), so the arrow keys move and pan physically too. Text inside the
// nodes and the controls' corner still follow the direction.
export const Flow = forwardRef<HTMLDivElement, FlowProps>(function Flow({
  nodes: nodesProp, defaultNodes, onNodesChange, edges = [], selected: selectedProp, defaultSelected = null, onSelectedChange,
  viewport: viewportProp, defaultViewport, onViewportChange, label, minZoom = 0.25, maxZoom = 2, step = 10,
  readOnly = false, controls = true, variant = 'framed',
  className, onKeyDown, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const base = safeId(useId())
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)

  const [nodes, setNodes] = useControllableState<readonly FlowNode[]>({
    value: nodesProp, defaultValue: defaultNodes ?? [], onChange: onNodesChange as ((nodes: readonly FlowNode[]) => void) | undefined,
  })
  const [selected, setSelected] = useControllableState<string | null>({ value: selectedProp, defaultValue: defaultSelected, onChange: onSelectedChange })
  // With no viewport given either way, the flow fits itself: on the server
  // (and in the first client render) to an estimated canvas, then for real
  // once the canvas and its nodes are measured.
  const pendingFit = useRef(viewportProp === undefined && defaultViewport === undefined)
  const [viewport, setViewport] = useControllableState<FlowViewport>({
    value: viewportProp,
    defaultValue: () => defaultViewport ?? (pendingFit.current ? fitView(nodes, {}, viewEstimate, minZoom, maxZoom) : { x: 0, y: 0, zoom: 1 }),
    onChange: onViewportChange,
  })
  const [sizes, setSizes] = useState<Record<string, Size>>({})
  const [moving, setMoving] = useState<{ kind: 'pan' | 'node'; node?: string } | null>(null)

  const gesture = useRef<Gesture | null>(null)
  // A press focuses the node itself: only keyboard focus pans it into view.
  const pointerFocus = useRef(false)
  // A drag that ends on a node must not also select it.
  const suppressClick = useRef(false)
  const announceTimer = useRef<number | undefined>(undefined)
  const latest = useRef({ nodes, sizes })
  latest.current = { nodes, sizes }

  const sizeOf = (id: string) => sizes[id] ?? nodeEstimate
  const viewSize = (): Size => ({ width: root.current?.clientWidth ?? 0, height: root.current?.clientHeight ?? 0 })
  const movable = (node: FlowNode) => !readOnly && node.draggable !== false

  // Zoom to scale(current), keeping `at` (px in the canvas, its centre by
  // default) over the same canvas point.
  const zoomAround = (scale: (zoom: number) => number, at?: Point) => {
    const view = viewSize()
    const point = at ?? { x: view.width / 2, y: view.height / 2 }
    setViewport(current => {
      const zoom = clamp(scale(current.zoom), minZoom, maxZoom)
      if (zoom === current.zoom) return current
      const ratio = zoom / current.zoom
      return { x: point.x - (point.x - current.x) * ratio, y: point.y - (point.y - current.y) * ratio, zoom }
    })
  }
  const zoomIn = () => zoomAround(zoom => zoom * zoomFactor)
  const zoomOut = () => zoomAround(zoom => zoom / zoomFactor)
  const fit = (measured = latest.current.sizes) => {
    const view = viewSize()
    if (!view.width || !view.height) return false
    const next = fitView(latest.current.nodes, measured, view, minZoom, maxZoom)
    setViewport(current => current.x === next.x && current.y === next.y && current.zoom === next.zoom ? current : next)
    return true
  }
  const pan = (dx: number, dy: number) => setViewport(current => ({ ...current, x: current.x + dx, y: current.y + dy }))

  // Pans just enough to bring a node (at `position`, or where it is) inside
  // the canvas with a margin; a node wider than the view keeps its start.
  const reveal = (id: string, position?: FlowPosition) => {
    const node = latest.current.nodes.find(item => item.id === id)
    const view = viewSize()
    if (!node || !view.width || !view.height) return
    const at = position ?? node.position
    const size = sizeOf(id)
    setViewport(current => {
      const shift = (start: number, length: number, room: number) => {
        if (start < revealMargin) return revealMargin - start
        if (start + length > room - revealMargin) return Math.max(room - revealMargin - (start + length), revealMargin - start)
        return 0
      }
      const dx = shift(current.x + at.x * current.zoom, size.width * current.zoom, view.width)
      const dy = shift(current.y + at.y * current.zoom, size.height * current.zoom, view.height)
      return dx || dy ? { ...current, x: current.x + dx, y: current.y + dy } : current
    })
  }

  const place = (id: string, position: FlowPosition) => setNodes(list => {
    const node = list.find(item => item.id === id)
    if (!node || (node.position.x === position.x && node.position.y === position.y)) return list
    return list.map(item => item.id === id ? { ...item, position } : item)
  })

  // An arrow key's move, then one polite announcement after the last key of
  // a burst, of wherever the node ended up (a controlled parent may refuse).
  const nudge = (node: FlowNode, dx: number, dy: number) => {
    const position = { x: node.position.x + dx, y: node.position.y + dy }
    place(node.id, position)
    reveal(node.id, position)
    window.clearTimeout(announceTimer.current)
    announceTimer.current = window.setTimeout(() => {
      const moved = latest.current.nodes.find(item => item.id === node.id)
      if (moved) announce(messages.nodeMoved(nameOf(moved), Math.round(moved.position.x), Math.round(moved.position.y)), 'polite')
    }, announceDelay)
  }
  useEffect(() => () => window.clearTimeout(announceTimer.current), [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement
    const nodeElement = target.classList.contains('sl-flow-node') && target.closest('.sl-flow') === root.current ? target : null
    const node = nodeElement ? nodes.find(item => item.id === nodeElement.dataset.nodeId) : undefined
    const arrow = arrowKeys.get(event.key)
    if (event.key === '+' || event.key === '=') zoomIn()
    else if (event.key === '-') zoomOut()
    else if (event.key === '0' && !event.shiftKey) zoomAround(() => 1)
    else if (event.code === 'Digit1' && event.shiftKey) fit()
    else if (event.key === 'Escape' && selected !== null) setSelected(null)
    else if (arrow && node && movable(node)) {
      const distance = step * (event.shiftKey ? 5 : 1)
      nudge(node, arrow.x * distance, arrow.y * distance)
    } else if (arrow && (node || target === root.current)) {
      // Panning looks that way: ArrowRight brings in what lies to the right.
      const distance = panStep * (event.shiftKey ? 4 : 1)
      pan(-arrow.x * distance, -arrow.y * distance)
    } else return
    event.preventDefault()
  }

  // A press becomes a drag once it travels clickSlop px: on a movable node it
  // moves the node (in canvas units, so delta / zoom), anywhere else it pans.
  // A shorter press is a click: the node's own click selects it, and a click
  // on the background clears the selection. Capture starts with the drag, so
  // a plain click still lands on the node it pressed.
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    if (gesture.current && gesture.current.pointerId !== event.pointerId) return
    const target = event.target as Element
    if (target.closest('.sl-flow-controls')) return
    const nodeElement = target.closest<HTMLElement>('.sl-flow-node')
    const node = nodeElement ? nodes.find(item => item.id === nodeElement.dataset.nodeId) : undefined
    const dragsNode = node !== undefined && movable(node)
    pointerFocus.current = true
    suppressClick.current = false
    gesture.current = {
      pointerId: event.pointerId, kind: dragsNode ? 'node' : 'pan', node: node?.id, onNode: node !== undefined,
      start: { x: event.clientX, y: event.clientY },
      origin: dragsNode ? node.position : { x: viewport.x, y: viewport.y },
      zoom: viewport.zoom, moved: false,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    const dx = event.clientX - current.start.x, dy = event.clientY - current.start.y
    if (!current.moved) {
      if (Math.hypot(dx, dy) < clickSlop) return
      current.moved = true
      try { root.current?.setPointerCapture(event.pointerId) } catch { /* a synthetic pointer has nothing to capture */ }
      setMoving({ kind: current.kind, node: current.kind === 'node' ? current.node : undefined })
    }
    if (current.kind === 'pan') setViewport(view => ({ ...view, x: current.origin.x + dx, y: current.origin.y + dy }))
    else if (current.node !== undefined) {
      place(current.node, { x: Math.round(current.origin.x + dx / current.zoom), y: Math.round(current.origin.y + dy / current.zoom) })
    }
  }

  const endGesture = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    gesture.current = null
    pointerFocus.current = false
    if (current.moved) {
      setMoving(null)
      try { root.current?.releasePointerCapture(event.pointerId) } catch { /* not captured */ }
      if (current.onNode) {
        suppressClick.current = true
        window.setTimeout(() => { suppressClick.current = false })
      }
    } else if (!cancelled && !current.onNode) setSelected(null)
  }

  // The wheel pans (Shift turns a vertical wheel sideways); with Ctrl or Cmd,
  // which a trackpad pinch also sends, it zooms around the pointer. React's
  // wheel listener is passive, so this one is native, to preventDefault.
  const wheel = useRef<(event: WheelEvent) => void>(() => {})
  wheel.current = event => {
    const element = root.current
    if (!element) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1
    let dx = event.deltaX * unit, dy = event.deltaY * unit
    if (!dx && !dy) return
    event.preventDefault()
    if (event.ctrlKey || event.metaKey) {
      const rect = element.getBoundingClientRect()
      zoomAround(zoom => zoom * 2 ** (-dy * 0.002), { x: event.clientX - rect.left - element.clientLeft, y: event.clientY - rect.top - element.clientTop })
      return
    }
    if (event.shiftKey && !dx) [dx, dy] = [dy, 0]
    pan(-dx, -dy)
  }
  useEffect(() => {
    const element = root.current
    if (!element) return
    const listener = (event: WheelEvent) => wheel.current(event)
    element.addEventListener('wheel', listener, { passive: false })
    return () => element.removeEventListener('wheel', listener)
  }, [])

  // Node sizes, for the edges and fitting: offsetWidth/offsetHeight are layout
  // sizes, so the world's scale doesn't skew them. A hidden node (0 × 0) keeps
  // the estimate until it shows.
  const measure = () => {
    const element = root.current
    if (!element) return latest.current.sizes
    const next: Record<string, Size> = {}
    let changed = false
    for (const item of element.querySelectorAll<HTMLElement>(':scope > .sl-flow-world > .sl-flow-nodes > .sl-flow-node')) {
      const id = item.dataset.nodeId
      if (id === undefined || !item.offsetWidth || !item.offsetHeight) continue
      const size = { width: item.offsetWidth, height: item.offsetHeight }
      const before = latest.current.sizes[id]
      if (!before || before.width !== size.width || before.height !== size.height) changed = true
      next[id] = size
    }
    if (!changed && Object.keys(next).length === Object.keys(latest.current.sizes).length) return latest.current.sizes
    latest.current.sizes = next
    setSizes(next)
    return next
  }
  const settle = () => {
    const measured = measure()
    if (pendingFit.current && fit(measured)) pendingFit.current = false
  }
  const onResize = useRef(settle)
  onResize.current = settle
  const observer = useRef<ResizeObserver | null>(null)
  const observed = useRef(new Set<Element>())
  // After every render: measure, fit once if asked to, and watch the canvas
  // and each node, which can resize without a render (a font landing).
  useIsomorphicLayoutEffect(() => {
    const element = root.current
    if (!element) return
    settle()
    if (typeof ResizeObserver === 'undefined') return
    observer.current ??= new ResizeObserver(() => onResize.current())
    const watch = observer.current
    const targets = new Set<Element>([element, ...element.querySelectorAll(':scope > .sl-flow-world > .sl-flow-nodes > .sl-flow-node')])
    for (const target of observed.current) if (!targets.has(target)) watch.unobserve(target)
    for (const target of targets) if (!observed.current.has(target)) watch.observe(target)
    observed.current = targets
  })
  useEffect(() => () => {
    observer.current?.disconnect()
    observer.current = null
    observed.current = new Set()
  }, [])

  const byId = new Map(nodes.map(node => [node.id, node]))
  const links = edges.filter(edge => byId.has(edge.from) && byId.has(edge.to))
  const routes = links.filter(edge => edge.from !== edge.to).map(edge => {
    const from = byId.get(edge.from) as FlowNode, to = byId.get(edge.to) as FlowNode
    return { edge, ...route(from, to, sizeOf(from.id), sizeOf(to.id), edge.directed !== false) }
  })

  // The outline: per node, what it links to and what links to it, with edge
  // labels. An undirected edge links both ways.
  const outline = nodes.map(node => {
    const to: string[] = [], from: string[] = []
    for (const edge of links) {
      const note = edge.label ? ` (${edge.label})` : ''
      if (edge.from === node.id) to.push(nameOf(byId.get(edge.to) as FlowNode) + note)
      if (edge.to === node.id) (edge.directed === false ? to : from).push(nameOf(byId.get(edge.from) as FlowNode) + note)
    }
    const parts = [to.length ? messages.flowLinksTo(to.join(', ')) : '', from.length ? messages.flowLinkedFrom(from.join(', ')) : ''].filter(Boolean)
    return { node, text: parts.length ? parts.join('; ') : messages.flowNoLinks }
  })

  const ids = (id: string) => ({ description: safeId(base, 'description', id), links: safeId(base, 'links', id) })
  const hintId = `${base}-hint`
  const gridId = `${base}-grid`
  const atMin = viewport.zoom <= minZoom
  const atMax = viewport.zoom >= maxZoom
  // The dot grid moves and scales with the view; below 50% every other dot
  // drops out so it doesn't turn to noise.
  const grid = gridGap * viewport.zoom * (viewport.zoom < 0.5 ? 2 : 1)
  const dot = clamp(2 * viewport.zoom, 1.5, 3)

  return <div {...rest} ref={rootRef} className={cx('sl-flow', className)} data-variant={variant}
    data-readonly={readOnly ? '' : undefined} data-panning={moving?.kind === 'pan' ? '' : undefined}
    tabIndex={0} role="group" aria-roledescription={messages.canvas} aria-label={label} aria-describedby={hintId}
    onKeyDown={handleKeyDown} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}
    onPointerUp={event => { onPointerUp?.(event); endGesture(event, false) }}
    onPointerCancel={event => { onPointerCancel?.(event); endGesture(event, true) }}>
    <svg className="sl-flow-background" aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={gridId} patternUnits="userSpaceOnUse" x={round(viewport.x)} y={round(viewport.y)} width={round(grid)} height={round(grid)}>
          <rect className="sl-flow-grid-dot" x={round(grid / 2 - dot / 2)} y={round(grid / 2 - dot / 2)} width={dot} height={dot} rx={dot / 4} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${gridId})`} />
    </svg>
    {/* The world: physical, like an SVG (see above), so it never mirrors. */}
    <div className="sl-flow-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}>
      <svg className="sl-flow-edges" aria-hidden="true" width="1" height="1">
        {routes.map(({ edge, path, arrow }) => <g key={edge.id} className="sl-flow-edge" data-tone={edge.tone}
          data-dashed={edge.dashed ? '' : undefined} data-animated={edge.animated ? '' : undefined}>
          <path className="sl-flow-edge-path" d={path} />
          {arrow && <path className="sl-flow-edge-arrow" d={arrow} />}
        </g>)}
      </svg>
      <div className="sl-flow-labels" aria-hidden="true">
        {routes.filter(({ edge }) => edge.label).map(({ edge, middle }) => <span key={edge.id} className="sl-flow-edge-label"
          data-tone={edge.tone} style={{ left: round(middle.x), top: round(middle.y) }}>{edge.label}</span>)}
      </div>
      <div className="sl-flow-nodes">
        {nodes.map(node => {
          const id = ids(node.id)
          const canMove = movable(node)
          return <button key={node.id} type="button" className="sl-flow-node" data-node-id={node.id} data-tone={node.tone}
            data-movable={canMove ? '' : undefined} data-dragging={moving?.node === node.id ? '' : undefined}
            aria-pressed={selected === node.id} aria-roledescription={messages.node}
            aria-describedby={node.description !== undefined ? `${id.description} ${id.links}` : id.links}
            style={{ left: node.position.x, top: node.position.y }}
            onClick={event => {
              if (suppressClick.current && event.detail !== 0) return
              setSelected(node.id)
            }}
            onFocus={() => { if (!pointerFocus.current) reveal(node.id) }}>
            <span className="sl-flow-port" data-side="left" aria-hidden="true" />
            <span className="sl-flow-node-head">
              {node.tone && <span className="sl-flow-node-pixel" aria-hidden="true" />}
              {node.icon && <span className="sl-flow-node-icon" aria-hidden="true">{node.icon}</span>}
              {node.text === undefined
                ? <span className="sl-flow-node-label">{node.label}</span>
                : <span className="sl-flow-node-label"><span aria-hidden="true">{node.label}</span><span className="sl-sr">{node.text}</span></span>}
            </span>
            {/* Out of the name, which is the label alone; the description reads it. */}
            {node.description !== undefined && <span className="sl-flow-node-description" id={id.description} aria-hidden="true">{node.description}</span>}
            <span className="sl-flow-port" data-side="right" aria-hidden="true" />
          </button>
        })}
      </div>
    </div>
    {controls && <div className="sl-flow-controls">
      <button type="button" className="sl-flow-control" aria-label={messages.zoomOut} title={messages.zoomOut}
        aria-disabled={atMin ? true : undefined} onClick={() => { if (!atMin) zoomOut() }}>
        <MinusIcon size={14} />
      </button>
      <span className="sl-flow-zoom">{messages.zoomLevel(Math.round(viewport.zoom * 100))}</span>
      <button type="button" className="sl-flow-control" aria-label={messages.zoomIn} title={messages.zoomIn}
        aria-disabled={atMax ? true : undefined} onClick={() => { if (!atMax) zoomIn() }}>
        <PlusIcon size={14} />
      </button>
      <button type="button" className="sl-flow-control" aria-label={messages.fitView} title={messages.fitView}
        aria-keyshortcuts="Shift+1" onClick={() => fit()}>
        <GridIcon size={14} />
      </button>
    </div>}
    <span id={hintId} className="sl-sr">{messages.flowHint}</span>
    <ul className="sl-sr" aria-label={`${label}, ${messages.flowSummary(nodes.length, links.length)}`}>
      {outline.map(({ node, text }) => <li key={node.id}>
        {nameOf(node)}: <span id={ids(node.id).links}>{text}</span>
      </li>)}
    </ul>
  </div>
})
