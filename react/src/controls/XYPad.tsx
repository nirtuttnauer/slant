import { forwardRef, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent, isRtl, useControllableState, useSlant } from '../internal'

export type XYPadValue = {
  /** The value on the horizontal axis. */
  x: number
  /** The value on the vertical axis. */
  y: number
}

export type XYPadAxis = {
  /**
   * The lowest value.
   * @default 0
   */
  min?: number
  /**
   * The highest value.
   * @default 100
   */
  max?: number
  /**
   * The increment the arrow keys move by; every value snaps to it.
   * @default 1
   */
  step?: number
  /**
   * The axis's accessible name, also shown in the readout.
   * @default messages.xAxis or messages.yAxis ("X", "Y")
   */
  label?: string
  /** Formats the value in the readout and in the axis's `aria-valuetext`; the plain number otherwise. */
  format?: (value: number) => string
}

export type XYPadProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** Both values. Pass it to control the pad; leave it out to let the pad keep its own. */
  value?: XYPadValue
  /**
   * Where an uncontrolled pad starts.
   * @default the centre of each axis, snapped to its step
   */
  defaultValue?: XYPadValue
  /** Called with both values, as numbers, whenever a drag or a key moves the thumb. */
  onValueChange?: (value: XYPadValue) => void
  /** The horizontal axis: its range, step, name and format. It runs from the inline start, so it mirrors under RTL. */
  x?: XYPadAxis
  /** The vertical axis: its range, step, name and format. The top of the pad is its `max`. */
  y?: XYPadAxis
  /** The pad's accessible name, on the group that holds both axes. */
  label: string
  /**
   * The step Shift+arrow and Page Up/Page Down take.
   * @default 10 × each axis's step
   */
  largeStep?: number
  /** Dims the pad and ignores input. A disabled pad is not submitted with its form. */
  disabled?: boolean
  /** Submits both values with a form, as `${name}-x` and `${name}-y`. */
  name?: string
  /** The id of the form the values belong to, when the pad sits outside it. */
  form?: string
  /** The pad's side: 140, 200 or 260px. It shrinks to fit a narrower container. */
  size?: 'sm' | 'md' | 'lg'
}

type AxisKey = 'x' | 'y'
type Axis = { min: number; max: number; step: number; label: string; format?: (value: number) => string }

const resolveAxis = (axis: XYPadAxis | undefined, label: string): Axis => {
  const min = axis?.min ?? 0
  return {
    min,
    max: Math.max(min, axis?.max ?? 100),
    step: axis?.step !== undefined && axis.step > 0 ? axis.step : 1,
    label: axis?.label ?? label,
    format: axis?.format,
  }
}

// The decimals a number is written with ("0.25" has 2, "1e-7" has 7), so a
// snapped value comes out as 0.3 rather than 0.30000000000000004.
const decimals = (value: number) => {
  const [, fraction = '', exponent = '0'] = /^-?\d*(?:\.(\d+))?(?:e([+-]\d+))?$/i.exec(String(value)) ?? []
  return Math.max(0, fraction.length - Number(exponent))
}

// Clamps a value to the axis and snaps it to the nearest step from `min`; a
// `max` off the step grid gives the last step under it, as a range input does.
const snap = (value: number, { min, max, step }: Axis) => {
  if (!Number.isFinite(value)) return min
  const places = Math.min(100, Math.max(decimals(step), decimals(min)))
  const snapped = Number((min + Math.round((clamp(value, min, max) - min) / step) * step).toFixed(places))
  return snapped > max ? Number((snapped - step).toFixed(places)) : snapped
}

const valueText = (axis: Axis, value: number) => axis.format ? axis.format(value) : String(value)

// Two numbers set with one drag across a square field, after react-aria's
// ColorArea: a group holding two visually hidden range inputs, one per axis,
// so each axis has its own name and value text. Only the axis used last is in
// the tab order. The arrows move the thumb (Left and Right swap under RTL,
// where the pad mirrors), Shift takes bigger steps, Page Up and Page Down move
// y by the large step, Home and End send x to its ends.
export const XYPad = forwardRef<HTMLDivElement, XYPadProps>(function XYPad({
  value: valueProp, defaultValue, onValueChange, x, y, label, largeStep, disabled = false, name, form, size = 'md', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const xAxis = resolveAxis(x, messages.xAxis)
  const yAxis = resolveAxis(y, messages.yAxis)
  const [value, setValue] = useControllableState<XYPadValue>({
    value: valueProp,
    defaultValue: () => defaultValue ?? { x: snap((xAxis.min + xAxis.max) / 2, xAxis), y: snap((yAxis.min + yAxis.max) / 2, yAxis) },
    onChange: onValueChange,
  })
  // The axis in the tab order: the one used last, X at first.
  const [active, setActive] = useState<AxisKey>('x')
  const [dragging, setDragging] = useState(false)
  const drag = useRef<number | null>(null)
  const xInput = useRef<HTMLInputElement>(null)
  const yInput = useRef<HTMLInputElement>(null)

  // Hands useControllableState the same object when nothing moved, so a key at
  // the end of an axis or a drag within one step reports nothing.
  const commit = (next: XYPadValue) => setValue(previous => previous.x === next.x && previous.y === next.y ? previous : next)
  const move = (axis: AxisKey, to: (previous: number) => number) => setValue(previous => {
    const next = axis === 'x' ? snap(to(previous.x), xAxis) : snap(to(previous.y), yAxis)
    if (next === previous[axis]) return previous
    return axis === 'x' ? { x: next, y: previous.y } : { x: previous.x, y: next }
  })

  // The keys are ours on either input: preventDefault keeps the native range
  // from moving too, and focus follows the axis that changed.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const { key, shiftKey } = event
    const bigX = largeStep ?? xAxis.step * 10
    const bigY = largeStep ?? yAxis.step * 10
    let axis: AxisKey
    let to: (previous: number) => number
    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const by = shiftKey ? bigX : xAxis.step
        const forward = (key === 'ArrowRight') !== isRtl(event.currentTarget)
        axis = 'x'
        to = previous => previous + (forward ? by : -by)
        break
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        const by = shiftKey ? bigY : yAxis.step
        axis = 'y'
        to = previous => previous + (key === 'ArrowUp' ? by : -by)
        break
      }
      case 'PageUp':
      case 'PageDown':
        axis = 'y'
        to = previous => previous + (key === 'PageUp' ? bigY : -bigY)
        break
      case 'Home':
        axis = 'x'
        to = () => xAxis.min
        break
      case 'End':
        axis = 'x'
        to = () => xAxis.max
        break
      default:
        return
    }
    event.preventDefault()
    move(axis, to)
    setActive(axis)
    const target = axis === 'x' ? xInput.current : yInput.current
    if (target && target !== event.currentTarget) target.focus()
  }

  // The point under the pointer, as values. clientX and the rect are physical,
  // so x is read from the right under RTL, where the pad mirrors; y counts up
  // from the bottom edge, so the top of the pad is y's max.
  const fromPoint = (field: HTMLElement, clientX: number, clientY: number) => {
    const rect = field.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const across = clamp((clientX - rect.left) / rect.width, 0, 1)
    const up = clamp((rect.bottom - clientY) / rect.height, 0, 1)
    const along = isRtl(field) ? 1 - across : across
    commit({
      x: snap(xAxis.min + along * (xAxis.max - xAxis.min), xAxis),
      y: snap(yAxis.min + up * (yAxis.max - yAxis.min), yAxis),
    })
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return
    // Keeps the press from selecting text or moving focus; the X input takes it.
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // A pointer the browser no longer tracks: the drag still follows moves over the pad.
    }
    drag.current = event.pointerId
    setDragging(true)
    setActive('x')
    xInput.current?.focus({ preventScroll: true })
    fromPoint(event.currentTarget, event.clientX, event.clientY)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current !== event.pointerId) return
    // A mouse released outside an uncaptured drag: the drag is over.
    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
      endDrag(event)
      return
    }
    fromPoint(event.currentTarget, event.clientX, event.clientY)
  }

  const shown = { x: valueText(xAxis, value.x), y: valueText(yAxis, value.y) }
  const position = {
    '--sl-xy-pad-x': `${clampPercent(value.x, xAxis.min, xAxis.max)}%`,
    '--sl-xy-pad-y': `${clampPercent(value.y, yAxis.min, yAxis.max)}%`,
  } as CSSProperties

  const input = (axis: AxisKey) => {
    const scale = axis === 'x' ? xAxis : yAxis
    return <input ref={axis === 'x' ? xInput : yInput} className="sl-xy-pad-input" type="range" data-axis={axis}
      min={scale.min} max={scale.max} step={scale.step} value={value[axis]} disabled={disabled}
      name={name === undefined ? undefined : `${name}-${axis}`} form={form} tabIndex={active === axis ? 0 : -1}
      aria-label={scale.label} aria-valuetext={shown[axis]} aria-roledescription={messages.xyPad}
      aria-orientation={axis === 'x' ? 'horizontal' : 'vertical'}
      onKeyDown={onKeyDown} onFocus={() => setActive(axis)}
      // Assistive technology can set a range input's value directly.
      onChange={event => {
        const next = Number(event.target.value)
        move(axis, () => next)
      }} />
  }

  return <div ref={ref} className={cx('sl-xy-pad', className)} role="group" aria-label={label}
    aria-disabled={disabled || undefined} data-size={size} data-disabled={disabled ? '' : undefined} {...rest}>
    <div className="sl-xy-pad-field" style={position} data-dragging={dragging ? '' : undefined}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
      {input('x')}
      {input('y')}
      <span className="sl-xy-pad-line" data-axis="x" aria-hidden="true" />
      <span className="sl-xy-pad-line" data-axis="y" aria-hidden="true" />
      <span className="sl-xy-pad-thumb" aria-hidden="true" />
    </div>
    {/* The inputs carry both values for assistive technology; this is their visible twin. */}
    <div className="sl-xy-pad-readout" aria-hidden="true">
      <span className="sl-xy-pad-readout-label">{xAxis.label}</span>{' '}
      <span className="sl-xy-pad-readout-value">{shown.x}</span>{' '}
      <span className="sl-xy-pad-readout-separator">·</span>{' '}
      <span className="sl-xy-pad-readout-label">{yAxis.label}</span>{' '}
      <span className="sl-xy-pad-readout-value">{shown.y}</span>
    </div>
  </div>
})
