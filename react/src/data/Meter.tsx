import { forwardRef, useId, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent, safeId, useSlant } from '../internal'
import type { Tone } from '../theme'

/** A mark on the track: a budget's 80%, a quota. Once the value reaches it, the fill takes its tone. */
export type MeterThreshold = {
  /** Where it sits, on the same scale as `value` (0 to `max`). */
  value: number
  /** Its name, read in the meter's description: "Warning". By default its value. */
  label?: string
  /**
   * The fill's tone once the value reaches it.
   * @default 'warning'
   */
  tone?: Tone
}

export type MeterProps = HTMLAttributes<HTMLDivElement> & {
  /** The measured value. Outside 0 to `max` it is clamped, for the fill and for `aria-valuenow`. */
  value: number
  /** The full scale. */
  max?: number
  /** The accessible name, e.g. "Storage". */
  label: string
  /** `bar` is a thin continuous track; `pixels` lights a row of slanted segments. */
  variant?: 'bar' | 'pixels'
  /** Number of pixels in the `pixels` variant. */
  segments?: number
  /** The fill's colour, until the value reaches a threshold. */
  tone?: Tone
  /** Marks across the track, each at its value. Once the value reaches one, the fill takes the tone of the highest reached. They are read in the meter's description. */
  thresholds?: readonly MeterThreshold[]
  /** Draws the fill hatched, for a value that is a forecast or a guess, and reads it as estimated ("62%, estimated"). */
  estimated?: boolean
  /** The value as read (`aria-valuetext`), e.g. "62 of 100 GB". By default none, so the number is read; with `estimated`, the percent. */
  valueText?: string
}

type Mark = MeterThreshold & { at: number }

// A read-only level: a 4px bar or a row of slanted pixels lit up to the value,
// with optional threshold marks that switch the fill's tone once reached.
export const Meter = forwardRef<HTMLDivElement, MeterProps>(function Meter({
  value, max = 100, label, variant = 'bar', segments = 20, tone = 'accent', thresholds, estimated = false, valueText,
  className, style, 'aria-describedby': describedBy, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const percent = clampPercent(value, 0, max)
  const now = max > 0 && Number.isFinite(value) ? clamp(value, 0, max) : 0
  const lit = Math.round((percent / 100) * segments)

  // The thresholds in order along the track, each at its share of max.
  const marks: Mark[] = (thresholds ?? []).filter(mark => Number.isFinite(mark.value))
    .map(mark => ({ ...mark, at: clampPercent(mark.value, 0, max) }))
    .sort((a, b) => a.value - b.value)
  const reached = Number.isFinite(value) ? marks.filter(mark => value >= mark.value).pop() : undefined
  const fillTone = reached ? reached.tone ?? 'warning' : tone
  const thresholdsId = marks.length ? `${id}-thresholds` : undefined

  // In pixels, the cell that starts at a threshold has its leading edge
  // marked; a threshold at the very end marks the last cell's trailing edge.
  const edges = new Map<number, { start?: boolean; end?: boolean }>()
  if (variant === 'pixels') for (const mark of marks) {
    const boundary = Math.round((mark.at / 100) * segments)
    const cell = Math.min(boundary, segments - 1)
    edges.set(cell, { ...edges.get(cell), [boundary >= segments ? 'end' : 'start']: true })
  }

  const said = valueText ?? messages.chartShare(Math.round(percent))
  return <div ref={ref} className={cx('sl-meter', className)} data-variant={variant} data-tone={fillTone}
    data-estimated={estimated ? '' : undefined} data-thresholds={marks.length ? '' : undefined}
    role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={now}
    aria-valuetext={estimated ? messages.estimatedValue(said) : valueText}
    aria-describedby={[describedBy, thresholdsId].filter(Boolean).join(' ') || undefined}
    style={variant === 'pixels' ? { gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))`, ...style } : style} {...rest}>
    {variant === 'pixels'
      ? Array.from({ length: segments }, (_, index) => <span key={index} className="sl-meter-cell" data-lit={index < lit ? '' : undefined}
        data-threshold-start={edges.get(index)?.start ? '' : undefined} data-threshold-end={edges.get(index)?.end ? '' : undefined} />)
      : <>
        <span className="sl-meter-fill" style={{ width: `${percent}%` }} />
        {marks.map((mark, index) => <span key={index} className="sl-meter-threshold" data-reached={value >= mark.value ? '' : undefined}
          style={{ '--sl-meter-at': `${mark.at}%` } as CSSProperties} />)}
      </>}
    {thresholdsId && <span id={thresholdsId} className="sl-sr">
      {messages.meterThresholds(marks.map(mark => mark.label ?? messages.chartShare(Math.round(mark.at))))}
    </span>}
  </div>
})
