import {
  Children, cloneElement, createContext, forwardRef, Fragment, isValidElement, useContext, useRef, useState,
  type CSSProperties, type HTMLAttributes, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { Splitter } from '../layout/Splitter'

export type WorkbenchProps = HTMLAttributes<HTMLDivElement> & {
  /** The frame's accessible name. Without one the root is a plain box, and only its regions are named. */
  label?: string
  /** Which side of the canvas the inspector sits on: the inline end (right in left-to-right text) or the start. */
  inspectorSide?: 'start' | 'end'
  /** The inspector column's width: pixels when a number, any CSS length when a string. With `resizable`, where it starts. */
  inspectorWidth?: number | string
  /**
   * Lets the reader resize the regions: a Splitter handle between the canvas
   * and the inspector, and another above the tracks, each a focusable
   * separator moved with the arrow keys or a drag. They start where the fixed
   * layout put the regions. Below 640px of width the frame still stacks, with
   * no handles. The parts must be the frame's own children (fragments are
   * fine): a part inside another component keeps the fixed layout.
   */
  resizable?: boolean
  /** `framed` draws a hairline border and the large radius on the surface; `plain` fills its container edge to edge. */
  variant?: 'framed' | 'plain'
}

export type WorkbenchRegionProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * The region's accessible name.
   * @default "Canvas", "Inspector" or "Tracks" (from the root's messages)
   */
  label?: string
}

export type WorkbenchToolbarProps = HTMLAttributes<HTMLDivElement> & {
  /** Lays the toolbar over the top or the bottom edge of the canvas. */
  placement?: 'top' | 'bottom'
}

const WorkbenchContext = createContext(false)
function useInWorkbench(part: string) {
  if (!useContext(WorkbenchContext)) throw new Error(`<Workbench.${part}> must be rendered inside <Workbench>.`)
}

// The toolbar's slot: laid over the canvas, centred on its top (or bottom)
// edge. It comes first in the DOM, so Tab reaches the tools before the canvas.
// The slot itself lets the pointer through to the canvas; its content doesn't.
const WorkbenchToolbar = forwardRef<HTMLDivElement, WorkbenchToolbarProps>(function WorkbenchToolbar({ placement = 'top', className, ...rest }, ref) {
  useInWorkbench('Toolbar')
  return <div ref={ref} className={cx('sl-workbench-toolbar', className)} data-placement={placement} {...rest} />
})

// One of the three regions, each a named group that the root's grid places.
function region(part: 'Canvas' | 'Inspector' | 'Tracks', area: string) {
  const Region = forwardRef<HTMLDivElement, WorkbenchRegionProps>(function WorkbenchRegion({ label, className, ...rest }, ref) {
    useInWorkbench(part)
    const { messages } = useSlant()
    const fallback = part === 'Canvas' ? messages.canvasRegion : part === 'Inspector' ? messages.inspectorRegion : messages.tracksRegion
    return <div ref={ref} role="group" aria-label={label ?? fallback} className={cx(`sl-workbench-${area}`, className)} {...rest} />
  })
  Region.displayName = `Workbench.${part}`
  return Region
}
const WorkbenchCanvas = region('Canvas', 'canvas')
const WorkbenchInspector = region('Inspector', 'inspector')
const WorkbenchTracks = region('Tracks', 'tracks')

// The width at which the frame stops stacking (the CSS container query's).
const wide = 640

// Where the handles start: the shares the fixed layout gave the regions, so
// switching to the resizable layout doesn't move anything. `height` fixes the
// frame's height, which the stacked Splitter needs.
type Split = { canvas: number; top: number; height: number }

// The children with fragments opened, keyed by where they came from, so the
// children of two fragments never share a key.
function flatten(nodes: ReactNode, prefix = ''): ReactNode[] {
  return Children.toArray(nodes).flatMap(child => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child]
    if (child.type === Fragment) return flatten(child.props.children, `${prefix}${child.key}/`)
    return [prefix ? cloneElement(child, { key: `${prefix}${child.key}` }) : child]
  })
}

// The frame of an editor: a canvas with a toolbar laid over it, an inspector
// beside it and tracks under it, separated by hairlines. Compose the regions
// as children; Workbench only lays them out, so any canvas, toolbar, inspector
// or timeline fits. Below about 640px of width it stacks them in one column.
// With `resizable`, a wide frame lays its regions out in two Splitters instead;
// the server and a narrow frame keep the fixed grid.
export const Workbench = Object.assign(forwardRef<HTMLDivElement, WorkbenchProps>(function Workbench(
  { label, inspectorSide = 'end', inspectorWidth = 280, resizable = false, variant = 'framed', className, style, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const width = typeof inspectorWidth === 'number' ? `${inspectorWidth}px` : inspectorWidth
  const root = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const [split, setSplit] = useState<Split | null>(null)

  // Measured, never rendered on the server: the first client render matches
  // the server's grid, and a wide frame switches to the Splitters after it.
  useIsomorphicLayoutEffect(() => {
    const element = root.current
    if (!resizable || !element || typeof ResizeObserver === 'undefined') {
      setSplit(null)
      return
    }
    const check = () => setSplit(current => {
      if (element.clientWidth < wide) return null
      if (current) return current
      const box = grid.current
      if (!box?.offsetWidth || !box.offsetHeight) return null
      const part = (name: string) => box.querySelector<HTMLElement>(`:scope > .sl-workbench-${name}`)
      const inspector = part('inspector')?.offsetWidth ?? 0
      const tracks = part('tracks')?.offsetHeight ?? 0
      const share = (size: number, of: number) => Math.round((size / of) * 1000) / 10
      return { canvas: share(box.offsetWidth - inspector, box.offsetWidth), top: share(box.offsetHeight - tracks, box.offsetHeight), height: box.offsetHeight }
    })
    check()
    const observer = new ResizeObserver(check)
    observer.observe(element)
    return () => observer.disconnect()
  }, [resizable])

  // The parts by type, when the frame splits; anything else follows the frame.
  const parts: Record<'toolbar' | 'canvas' | 'inspector' | 'tracks', ReactNode[]> = { toolbar: [], canvas: [], inspector: [], tracks: [] }
  const others: ReactNode[] = []
  if (split) {
    for (const child of flatten(children)) {
      const type = isValidElement(child) ? child.type : undefined
      if (type === WorkbenchToolbar) parts.toolbar.push(child)
      else if (type === WorkbenchCanvas) parts.canvas.push(child)
      else if (type === WorkbenchInspector) parts.inspector.push(child)
      else if (type === WorkbenchTracks) parts.tracks.push(child)
      else others.push(child)
    }
  }
  // Without a canvas of its own to place, the frame keeps the grid rather than lose what it was given.
  const splitting = split !== null && parts.canvas.length > 0

  let layout: ReactNode = <div ref={grid} className="sl-workbench-grid">{children}</div>
  if (splitting) {
    // The toolbar and the canvas share one cell, as in the grid.
    const stage = <div className="sl-workbench-stage">{parts.toolbar}{parts.canvas}</div>
    const start = inspectorSide === 'start'
    let top: ReactNode = stage
    if (parts.inspector.length) {
      const inspector = <Splitter.Pane className="sl-workbench-pane">{parts.inspector}</Splitter.Pane>
      const canvas = <Splitter.Pane className="sl-workbench-pane">{stage}</Splitter.Pane>
      // The Splitter's value is its first pane's share: the canvas's, or the
      // inspector's when the inspector comes first.
      top = <Splitter className="sl-workbench-split" label={messages.resizeInspector}
        defaultValue={start ? 100 - split.canvas : split.canvas} min={start ? 15 : 35} max={start ? 65 : 85}>
        {start ? inspector : canvas}
        {start ? canvas : inspector}
      </Splitter>
    }
    layout = parts.tracks.length
      ? <Splitter className="sl-workbench-split" orientation="vertical" label={messages.resizeTracks}
        defaultValue={split.top} min={30} max={90} style={{ blockSize: split.height }}>
        <Splitter.Pane className="sl-workbench-pane">{top}</Splitter.Pane>
        <Splitter.Pane className="sl-workbench-pane">{parts.tracks}</Splitter.Pane>
      </Splitter>
      : <div className="sl-workbench-split" style={{ blockSize: split.height }}>{top}</div>
    layout = <>{layout}{others}</>
  }

  return <WorkbenchContext.Provider value={true}>
    <div ref={rootRef} role={label ? 'group' : undefined} aria-label={label} className={cx('sl-workbench', className)}
      data-variant={variant} data-inspector-side={inspectorSide} data-layout={splitting ? 'split' : undefined}
      style={{ '--sl-workbench-inspector': width, ...style } as CSSProperties} {...rest}>
      {layout}
    </div>
  </WorkbenchContext.Provider>
}), {
  Toolbar: WorkbenchToolbar,
  Canvas: WorkbenchCanvas,
  Inspector: WorkbenchInspector,
  Tracks: WorkbenchTracks,
})
