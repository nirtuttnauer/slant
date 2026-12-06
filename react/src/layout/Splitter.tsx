import {
  Children, createContext, forwardRef, isValidElement, useContext, useId, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { clamp, isRtl, safeId, useControllableState, useMergedRefs, useSlant } from '../internal'

export type SplitterProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /**
   * How the panes are laid out: side by side (`horizontal`, a vertical handle
   * moved with Left and Right) or stacked (`vertical`, a horizontal handle
   * moved with Up and Down). Stacked panes need a root with a height.
   */
  orientation?: 'horizontal' | 'vertical'
  /** The first pane's share of the root, 0–100, when controlled. Clamped to `min`…`max`. */
  value?: number
  /** The first pane's share when uncontrolled. A double click on the handle returns to it. */
  defaultValue?: number
  /** Called with the first pane's new share (a percentage) as the handle moves. */
  onValueChange?: (value: number) => void
  /** The smallest share the first pane can have. Home and Enter's collapse go here. */
  min?: number
  /** The largest share the first pane can have. End goes here. */
  max?: number
  /** How far one arrow key moves the handle, in percent. */
  step?: number
  /**
   * The handle's accessible name.
   * @default messages.resizePanes ("Resize panes")
   */
  label?: string
  /** Turns the value into the text screen readers read (`aria-valuetext`), e.g. `v => \`${v}% for the folders\``. */
  format?: (value: number) => string
  /** Exactly two `Splitter.Pane`s. The handle goes between them. */
  children?: ReactNode
}

export type SplitterPaneProps = HTMLAttributes<HTMLDivElement>

// The id the root hands to the first pane, so the handle's aria-controls
// points at it. Any other pane gets null, so a splitter nested inside a first
// pane doesn't pick up its parent's id.
const PaneContext = createContext<{ id: string } | null>(null)

// Hundredths of a percent: below a pixel on any real screen, and free of the
// float noise that repeated steps would add.
const tidy = (value: number) => Math.round(value * 100) / 100

// One pane: a box that clips nothing it can scroll. Its ref, className, style
// and other attributes go on the pane's div.
const SplitterPane = forwardRef<HTMLDivElement, SplitterPaneProps>(function SplitterPane({ id, className, ...rest }, ref) {
  const pane = useContext(PaneContext)
  return <div {...rest} ref={ref} id={id ?? pane?.id} className={cx('sl-splitter-pane', className)} />
})

// Two panes and the handle between them: the APG Window Splitter. The handle
// is a focusable separator whose value is the first pane's share; the arrow
// keys (swapped under RTL), Home, End and Enter move it, and so does a drag.
export const Splitter = Object.assign(forwardRef<HTMLDivElement, SplitterProps>(function Splitter({
  orientation = 'horizontal', value: valueProp, defaultValue = 50, onValueChange, min = 10, max = 90, step = 5, label, format,
  className, style, children, ...rest
}, ref) {
  const { messages } = useSlant()
  const base = useId()
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const [state, setState] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const low = clamp(Math.min(min, max), 0, 100), high = clamp(Math.max(min, max), 0, 100)
  const value = tidy(clamp(Number.isFinite(state) ? state : defaultValue, low, high))
  const horizontal = orientation !== 'vertical'

  // The share before Enter collapsed the first pane, which the next Enter
  // restores. Any other move forgets it.
  const restore = useRef<number | undefined>(undefined)
  const commit = (next: number, keepRestore = false) => {
    const resolved = tidy(clamp(next, low, high))
    if (resolved === value) return
    if (!keepRestore) restore.current = undefined
    setState(resolved)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    // Under RTL the first pane sits on the right, so Right shrinks it.
    const forward = isRtl(event.currentTarget) ? -1 : 1
    let next: number | undefined
    switch (event.key) {
      case 'ArrowLeft': if (horizontal) next = value - step * forward; break
      case 'ArrowRight': if (horizontal) next = value + step * forward; break
      case 'ArrowUp': if (!horizontal) next = value - step; break
      case 'ArrowDown': if (!horizontal) next = value + step; break
      case 'Home': next = low; break
      case 'End': next = high; break
      case 'Enter': {
        event.preventDefault()
        if (value > low) {
          const before = value
          commit(low)
          restore.current = before
        } else {
          const back = restore.current ?? defaultValue
          restore.current = undefined
          commit(back, true)
        }
        return
      }
    }
    if (next === undefined) return
    event.preventDefault()
    commit(next)
  }

  // A drag: the pointer is captured by the handle, and each move sets the
  // share from where the pointer sits in the root's box, mirrored under RTL.
  const drag = useRef<{ pointer: number; rtl: boolean } | null>(null)
  const [dragging, setDragging] = useState(false)
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const handle = event.currentTarget
    // No text selection and no native drag; focus the handle ourselves, so
    // the keys carry on from where the pointer left it.
    event.preventDefault()
    handle.focus({ preventScroll: true })
    try { handle.setPointerCapture(event.pointerId) } catch { /* a synthetic pointer has nothing to capture */ }
    drag.current = { pointer: event.pointerId, rtl: isRtl(handle) }
    setDragging(true)
  }
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointer !== event.pointerId) return
    drag.current = null
    setDragging(false)
    const handle = event.currentTarget
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointer !== event.pointerId) return
    // The button came up somewhere we never heard about: the drag is over.
    if (!(event.buttons & 1)) { endDrag(event); return }
    const box = root.current?.getBoundingClientRect()
    if (!box) return
    const share = horizontal
      ? (box.width ? (event.clientX - box.left) / box.width : 0)
      : (box.height ? (event.clientY - box.top) / box.height : 0)
    commit((horizontal && drag.current.rtl ? 1 - share : share) * 100)
  }

  const [first, ...others] = Children.toArray(children)
  const firstId = (isValidElement<{ id?: string }>(first) && first.props.id) || safeId(base, 'pane')

  return <div {...rest} ref={rootRef} className={cx('sl-splitter', className)} data-orientation={orientation}
    data-dragging={dragging ? '' : undefined} style={{ ...style, '--sl-split': `${value}%` } as CSSProperties}>
    <PaneContext.Provider value={{ id: firstId }}>{first}</PaneContext.Provider>
    {/* The handle's orientation is the line's, across the panes' axis. */}
    <div className="sl-splitter-handle" role="separator" tabIndex={0} aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-label={label ?? messages.resizePanes} aria-controls={firstId}
      aria-valuenow={value} aria-valuemin={low} aria-valuemax={high} aria-valuetext={format?.(value)}
      data-orientation={orientation} data-dragging={dragging ? '' : undefined}
      onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      onDoubleClick={() => commit(defaultValue)}>
      <span className="sl-splitter-grip" aria-hidden="true" />
    </div>
    <PaneContext.Provider value={null}>{others}</PaneContext.Provider>
  </div>
}), { Pane: SplitterPane })
