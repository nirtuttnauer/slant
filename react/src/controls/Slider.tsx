import { forwardRef, useId, type CSSProperties, type ForwardedRef, type InputHTMLAttributes, type ReactElement, type RefAttributes } from 'react'
import { cx } from '../cx'
import { clampPercent, useControllableState, useSlant } from '../internal'

/** A slider's value: one number, or a `[low, high]` pair for a range with two thumbs. */
export type SliderValue = number | readonly [number, number]

export type SliderProps<V extends SliderValue = number> = Omit<InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'size' | 'min' | 'max' | 'step' | 'id' | 'disabled'> & {
  /**
   * The current value: a number, or a `[low, high]` pair for a range with two
   * thumbs. Pass it to control the slider; leave it out to let the slider keep its own.
   */
  value?: V
  /**
   * The value an uncontrolled slider starts at. A pair makes it a range.
   * @default min
   */
  defaultValue?: V
  /** Called with the new value, in the shape it was given (a number or a pair), while a thumb moves. */
  onValueChange?: (value: V) => void
  /** The lowest value. */
  min?: number
  /** The highest value. */
  max?: number
  /** The increment the thumbs and the arrow keys move by. */
  step?: number
  /**
   * The accessible name. The default variant shows it in the head row (a range
   * names its group with it); the inset variant writes it inside the track.
   */
  label: string
  /** Formats the readout, and each thumb's default `aria-valuetext`; the raw value otherwise. */
  format?: (value: number) => string
  /**
   * The range input's id (a range's lower thumb), so an external label can
   * reach it; generated when omitted. A range's upper thumb takes `<id>-upper`.
   */
  id?: string
  /** Dims the slider and ignores input. */
  disabled?: boolean
  /**
   * A range's smallest gap between its two thumbs: neither can pass the other,
   * and they stop this far apart.
   * @default 0
   */
  minDistance?: number
  /**
   * A range's thumb names, lower then upper.
   * @default messages.rangeMin(label) and messages.rangeMax(label)
   */
  thumbLabels?: readonly [string, string]
  /**
   * `default` is a thin track under a head row with the name and the value.
   * `inset` is a tall track with the name and the value written inside it, over
   * the fill. A range always draws the default track.
   * @default 'default'
   */
  variant?: 'default' | 'inset'
}

// Rounds away float noise from the thumbs' arithmetic (0.1 + 0.2).
const tidy = (value: number) => Math.round(value * 1e10) / 1e10

// A range input with its label and value in a head row; the track fills to the
// value. Given a [low, high] pair it is a range: two thumbs on one track, the
// fill between them. The ref and every other attribute reach the
// <input type="range"> (a range's lower thumb); className and style go on the wrapper.
export const Slider = forwardRef(function Slider<V extends SliderValue = number>({
  value: valueProp, defaultValue, onValueChange, min = 0, max = 100, step = 1, label, format, id: givenId, disabled,
  minDistance = 0, thumbLabels, variant = 'default', name, form, className, style, 'aria-valuetext': valueText, ...rest
}: SliderProps<V>, ref: ForwardedRef<HTMLInputElement>) {
  const { messages } = useSlant()
  const generatedId = useId()
  const id = givenId ?? generatedId
  const [value, setValue] = useControllableState<SliderValue>({
    value: valueProp, defaultValue: defaultValue ?? min, onChange: onValueChange as ((value: SliderValue) => void) | undefined,
  })
  const show = (number: number) => format ? format(number) : String(number)
  const root = { className: cx('sl-slider', className), style, 'data-disabled': disabled ? '' : undefined }
  const shared = { className: 'sl-slider-input', type: 'range', min, max, step, name, form, disabled }

  if (typeof value !== 'number') {
    const [low, high] = value
    const upperId = `${id}-upper`, labelId = `${id}-label`
    const from = clampPercent(low, min, max), to = clampPercent(high, min, max)
    // Each thumb stops at the other, `minDistance` away. A move the clamp
    // undoes changes nothing, and React puts the input back.
    // Round each limit inward to a native step, so the browser and state agree.
    const increment = Number.isFinite(step) && step > 0 ? step : 1
    const lowLimit = tidy(min + Math.floor(tidy((high - minDistance - min) / increment)) * increment)
    const highLimit = tidy(min + Math.ceil(tidy((low + minDistance - min) / increment)) * increment)
    const moveLow = (next: number) => { const clamped = tidy(Math.max(min, Math.min(next, lowLimit))); if (clamped !== low) setValue([clamped, high]) }
    const moveHigh = (next: number) => { const clamped = tidy(Math.min(max, Math.max(next, highLimit))); if (clamped !== high) setValue([low, clamped]) }
    return <div {...root} role="group" aria-labelledby={labelId} data-range="">
      <div className="sl-slider-head">
        <span className="sl-slider-label" id={labelId}>{label}</span>
        <output className="sl-slider-value" htmlFor={`${id} ${upperId}`}>{show(low)} – {show(high)}</output>
      </div>
      <div className="sl-slider-range" style={{ '--from': `${from}%`, '--to': `${to}%` } as CSSProperties}>
        {/* Past the middle the lower thumb sits on top, so two thumbs at the
            end of the track can still be pulled apart. */}
        <input aria-label={thumbLabels?.[0] ?? messages.rangeMin(label)} {...rest} {...shared} ref={ref} id={id} value={low}
          aria-valuetext={valueText ?? (format ? show(low) : undefined)} data-raised={from > 50 ? '' : undefined}
          onChange={event => moveLow(Number(event.target.value))} />
        <input aria-label={thumbLabels?.[1] ?? messages.rangeMax(label)} {...shared} id={upperId} value={high}
          aria-valuetext={format ? show(high) : undefined}
          onChange={event => moveHigh(Number(event.target.value))} />
      </div>
    </div>
  }

  const shown = show(value)
  const percent = clampPercent(value, min, max)
  const inset = variant === 'inset'
  // Inset has no head row, so the label names the input directly.
  const input = <input aria-label={inset ? label : undefined} {...rest} {...shared} ref={ref} id={id} value={value}
    aria-valuetext={valueText ?? (format ? shown : undefined)}
    onChange={event => setValue(Number(event.target.value))} style={{ '--fill': `${percent}%` } as CSSProperties} />

  if (inset) {
    // The name and value are drawn twice: in --sl-text over the empty track,
    // and in --sl-accent-text inside the fill, which clips its copy to itself.
    // The copy inside is as wide as the track (--sl-slider-span scales the
    // fill's width back up), so the two line up. The see-through range input
    // on top takes the pointer and the keys, and carries the name and value.
    const text = (hidden?: true) => <span className="sl-slider-text" aria-hidden={hidden}>
      <span className="sl-slider-name">{label}</span><span className="sl-slider-readout">{shown}</span>
    </span>
    return <div {...root} data-variant="inset">
      <div className="sl-slider-inset" style={{ '--fill': `${percent}%`, '--sl-slider-span': percent > 0 ? 100 / percent : 1 } as CSSProperties}>
        {text(true)}
        <span className="sl-slider-fill" aria-hidden="true">{text()}</span>
        {input}
      </div>
    </div>
  }

  return <div {...root}>
    <div className="sl-slider-head">
      <label className="sl-slider-label" htmlFor={id}>{label}</label>
      <output className="sl-slider-value" htmlFor={id}>{shown}</output>
    </div>
    {input}
  </div>
}) as <V extends SliderValue = number>(props: SliderProps<V> & RefAttributes<HTMLInputElement>) => ReactElement | null
