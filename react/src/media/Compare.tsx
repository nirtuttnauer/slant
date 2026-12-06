import {
  forwardRef, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { clamp, isRtl, useControllableState, useMergedRefs, useSlant } from '../internal'

export type CompareProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> & {
  /** The before side: an image, or any element that fills the frame. */
  before: ReactNode
  /** The after side, drawn under the before side and revealed past the seam. */
  after: ReactNode
  /**
   * The before side's caption, also read in the seam's value text.
   * @default messages.before
   */
  beforeLabel?: string
  /**
   * The after side's caption, also read in the seam's value text.
   * @default messages.after
   */
  afterLabel?: string
  /** How much of the frame shows the before side, 0–100, from the inline start (or the top when vertical). Pass it with onValueChange to control the seam. */
  value?: number
  /** Where the seam starts, when uncontrolled. */
  defaultValue?: number
  /** Called with the new position as the seam is dragged or moved with the keys. */
  onValueChange?: (value: number) => void
  /**
   * The seam's accessible name.
   * @default messages.compare
   */
  label?: string
  /** How far one arrow key moves the seam, in percent. Page Up and Page Down move ten steps. */
  step?: number
  /** Horizontal puts before at the inline start and moves the seam across; vertical puts before on top. */
  orientation?: 'horizontal' | 'vertical'
  /** Shows the before and after captions in the corners. */
  captions?: boolean
  /** The frame's aspect ratio, as CSS `aspect-ratio` ("16 / 9"). Leave it out and the after side sets the height. */
  aspectRatio?: string
  /** Freezes the seam: it leaves the tab order and ignores the pointer. */
  disabled?: boolean
}

// Tenths of a percent: smooth under a pointer, and free of the float noise
// that repeated steps would add.
const tidy = (value: number) => Math.round(value * 10) / 10

// One picture over another, with a seam between them. The after side fills
// the frame; the before side lies over it, clipped at the seam (mirrored under
// RTL, so before keeps the inline start). The seam's grip is a slider: the
// arrow keys move it the way they point, Page Up and Page Down ten steps, Home
// and End to either edge. A press anywhere on the frame moves the seam there
// and drags it; a press on the grip drags it from where it is. The position is
// a CSS variable set inline, so the server's first frame is the same.
export const Compare = forwardRef<HTMLDivElement, CompareProps>(function Compare({
  before, after, beforeLabel, afterLabel, value: valueProp, defaultValue = 50, onValueChange, label, step = 1,
  orientation = 'horizontal', captions = true, aspectRatio, disabled = false,
  className, style, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, onMouseDown, ...rest
}, ref) {
  const { messages } = useSlant()
  const frame = useRef<HTMLDivElement>(null)
  const frameRef = useMergedRefs(ref, frame)
  const grip = useRef<HTMLDivElement>(null)
  const [state, setState] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const value = tidy(clamp(Number.isFinite(state) ? state : Number.isFinite(defaultValue) ? defaultValue : 50, 0, 100))
  const horizontal = orientation !== 'vertical'
  const commit = (next: number) => setState(tidy(clamp(next, 0, 100)))

  const beforeName = beforeLabel ?? messages.before
  const afterName = afterLabel ?? messages.after
  const shownBefore = value, shownAfter = tidy(100 - value)
  const valueText = beforeLabel === undefined && afterLabel === undefined
    ? messages.compareValue(shownBefore, shownAfter)
    : messages.compareValueNamed(shownBefore, shownAfter, beforeName, afterName)

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    // Left and Right move the seam the way they point: under RTL before sits on
    // the right, so Left grows it. Up and Down point along a vertical seam;
    // across a horizontal one Up grows before, as on a native slider.
    const rightward = horizontal && isRtl(event.currentTarget) ? -1 : 1
    const down = horizontal ? -1 : 1
    const page = step * 10
    let next: number | undefined
    switch (event.key) {
      case 'ArrowLeft': if (horizontal) next = value - step * rightward; break
      case 'ArrowRight': if (horizontal) next = value + step * rightward; break
      case 'ArrowUp': next = value - step * down; break
      case 'ArrowDown': next = value + step * down; break
      case 'PageUp': next = value - page * down; break
      case 'PageDown': next = value + page * down; break
      case 'Home': next = 0; break
      case 'End': next = 100; break
    }
    if (next === undefined) return
    event.preventDefault()
    commit(next)
  }

  // Where the pointer sits along the frame, as the before side's share (0–100).
  const shareAt = (event: PointerEvent<HTMLDivElement>, rtl: boolean) => {
    const box = frame.current?.getBoundingClientRect()
    if (!box) return undefined
    if (!horizontal) return (box.height ? (event.clientY - box.top) / box.height : 0) * 100
    const share = box.width ? (event.clientX - box.left) / box.width : 0
    return (rtl ? 1 - share : share) * 100
  }

  // A drag: the frame captures the pointer, and each move sets the seam from
  // where the pointer sits, less the offset a press on the grip started with.
  const drag = useRef<{ pointer: number; rtl: boolean; offset: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointer !== event.pointerId) return
    drag.current = null
    setDragging(false)
    const element = event.currentTarget
    if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
  }
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0 || drag.current) return
    const rtl = horizontal && isRtl(event.currentTarget)
    const at = shareAt(event, rtl)
    if (at === undefined) return
    // No text selection and no native image drag; the keys carry on from the grip.
    event.preventDefault()
    grip.current?.focus({ preventScroll: true })
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* a synthetic pointer has nothing to capture */ }
    const onGrip = grip.current?.contains(event.target as Node) ?? false
    drag.current = { pointer: event.pointerId, rtl, offset: onGrip ? at - value : 0 }
    setDragging(true)
    if (!onGrip) commit(at)
  }
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    // The button came up somewhere we never heard about: the drag is over.
    if (disabled || !(event.buttons & 1)) { endDrag(event); return }
    const at = shareAt(event, current.rtl)
    if (at !== undefined) commit(at - current.offset)
  }

  return <div {...rest} ref={frameRef} className={cx('sl-compare', className)} data-orientation={orientation}
    data-disabled={disabled ? '' : undefined} data-dragging={dragging ? '' : undefined}
    style={{ aspectRatio, ...style, '--sl-compare-value': `${value}%` } as CSSProperties}
    onPointerDown={event => { onPointerDown?.(event); if (!event.defaultPrevented) startDrag(event) }}
    onPointerMove={event => { onPointerMove?.(event); moveDrag(event) }}
    onPointerUp={event => { onPointerUp?.(event); endDrag(event) }}
    onPointerCancel={event => { onPointerCancel?.(event); endDrag(event) }}
    onLostPointerCapture={event => { onLostPointerCapture?.(event); endDrag(event) }}
    onMouseDown={event => { onMouseDown?.(event); if (!disabled && event.button === 0) event.preventDefault() }}>
    {/* Each caption lives in its own side, so the seam covers it as it covers the side. */}
    <div className="sl-compare-layer" data-side="before">
      {before}
      {captions && <span className="sl-compare-caption" data-side="before" aria-hidden="true">{beforeName}</span>}
    </div>
    <div className="sl-compare-layer" data-side="after">
      {after}
      {captions && <span className="sl-compare-caption" data-side="after" aria-hidden="true">{afterName}</span>}
    </div>
    <div className="sl-compare-seam">
      <div ref={grip} className="sl-compare-grip" role="slider" tabIndex={disabled ? -1 : 0} aria-disabled={disabled || undefined}
        aria-label={label ?? messages.compare} aria-orientation={orientation}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={valueText}
        onKeyDown={onKeyDown} />
    </div>
  </div>
})
