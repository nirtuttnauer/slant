import { forwardRef, useId, type HTMLAttributes, type ReactNode, type SVGAttributes } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent, safeId, useSlant } from '../internal'
import { Badge, Text } from '../primitives'

export type SparklineProps = Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height'> & {
  /** The values, oldest first; the line spans their range. */
  series: number[]
  /** The rendered width in pixels; the line stretches to fill it. */
  width?: number
  /** The rendered height in pixels. */
  height?: number
  /** Announced to screen readers as an image; without it the line is decorative. */
  label?: string
}

// Scales a series into an SVG polyline inside a 100 × 28 box.
function points(series: number[]) {
  const min = Math.min(...series), max = Math.max(...series), span = max - min || 1
  const last = series.length - 1 || 1
  return series.map((value, index) => `${(index / last) * 100},${26 - ((value - min) / span) * 24}`).join(' ')
}

// A small trend line that draws itself in; a new series replays the draw.
// The ref goes to the svg.
export const Sparkline = forwardRef<SVGSVGElement, SparklineProps>(function Sparkline(
  { series, width = 96, height = 32, label, className, style, ...rest }, ref,
) {
  // An image named by `label`, or hidden when decorative (written out rather
  // than spread from a11yLabel, so the linter can see the svg's name).
  return <svg ref={ref} className={cx('sl-spark', className)} viewBox="0 0 100 28" preserveAspectRatio="none"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    style={{ width, height, ...style }} {...rest}>
    <polyline key={series.join(',')} className="sl-spark-line" points={points(series)} pathLength={1} />
  </svg>
})

export type StatCardProps = HTMLAttributes<HTMLElement> & {
  /** What the number measures. */
  label: ReactNode
  /** The headline figure, set in monospace. */
  value: ReactNode
  /** Change since the previous period, in percent, shown as a success or danger badge. Positive is good unless `lowerIsBetter`. */
  delta?: number
  /**
   * Treats a negative delta as good, e.g. for a response time.
   * @default false
   */
  lowerIsBetter?: boolean
  /** Values for the decorative sparkline beside the figure. */
  series?: number[]
  /** Formats the delta badge. The default writes a signed percent: +12.4%, −18%. */
  format?: (delta: number) => string
  /**
   * Progress toward a target, drawn as a slim bar under the figure: a meter
   * named by the card's label, full (in the success colour) once `value`
   * reaches `target`. The caption under it defaults to "66% of 40" (the
   * percent rounded, the target written by `format`, which defaults to
   * `toLocaleString()`); pass `caption` to replace it, or `false` for none.
   */
  progress?: { value: number; target: number; caption?: ReactNode; format?: (n: number) => string }
  /** The root element; use `li` inside a List. */
  as?: 'li' | 'div'
}

const formatDelta = (delta: number) => `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)}%`
const formatTarget = (n: number) => n.toLocaleString()

// A metric with its label, delta badge, and a sparkline of the recent series;
// with `progress`, a bar toward a target under the figure.
export const StatCard = forwardRef<HTMLElement, StatCardProps>(function StatCard(
  { label, value, delta, lowerIsBetter, series, format = formatDelta, progress, as: Tag = 'div', className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const id = safeId(useId(), 'stat')
  const good = lowerIsBetter ? (delta ?? 0) < 0 : (delta ?? 0) > 0
  return <Tag ref={ref as never} className={cx('sl-stat', className)} {...rest}>
    <div className="sl-stat-body">
      <Text variant="hint" id={progress ? `${id}-label` : undefined}>{label}</Text>
      <p className="sl-stat-value">{value}</p>
      {delta !== undefined && <Badge mono tone={good ? 'success' : 'danger'}>{format(delta)}</Badge>}
      {progress && <StatTarget {...progress} id={id} ofTarget={messages.ofTarget} />}
    </div>
    {series && <Sparkline series={series} />}
  </Tag>
})

type StatTargetProps = NonNullable<StatCardProps['progress']> & { id: string; ofTarget: (percent: number, target: string) => string }

// The bar toward a target: a meter named by the card's label (`${id}-label`)
// and described by its caption. The bar and aria-valuenow stop at the target;
// the caption's percent does not, so 50 of 40 reads "125% of 40".
function StatTarget({ value, target, caption, format = formatTarget, id, ofTarget }: StatTargetProps) {
  const done = Number.isFinite(value) ? value : 0
  const goal = Number.isFinite(target) && target > 0 ? target : 0
  const percent = goal ? Math.max(0, Math.round((done / goal) * 100)) : 0
  const met = goal > 0 && done >= goal
  const text = caption === undefined || caption === null ? ofTarget(percent, format(target)) : caption
  const captionId = text === false ? undefined : `${id}-caption`
  return <div className="sl-stat-target" data-met={met ? '' : undefined}>
    <div className="sl-stat-target-bar" role="meter" aria-labelledby={`${id}-label`} aria-describedby={captionId}
      aria-valuemin={0} aria-valuemax={goal} aria-valuenow={goal ? clamp(done, 0, goal) : 0}>
      <span className="sl-stat-target-fill" style={{ inlineSize: `${clampPercent(done, 0, goal)}%` }} />
    </div>
    {captionId && <p className="sl-stat-target-caption" id={captionId}>{text}</p>}
  </div>
}
