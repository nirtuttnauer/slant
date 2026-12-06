import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent } from '../internal'
import type { Tone } from '../theme'

export type ProgressProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * How far along, from 0 to `max`. A value outside that range is clamped to it.
   * Omit it while the amount is unknown: the bar is indeterminate, and a block of
   * slanted pixels sweeps from the inline start to the end.
   */
  value?: number
  /** The value that fills the bar. Ignored while indeterminate. */
  max?: number
  /** The progressbar's accessible name, e.g. "Upload". */
  label: string
  /** The fill colour. */
  tone?: Tone
}

// The indeterminate block: four slanted pixels, faint at the tail, solid at the head.
const cells = [0, 1, 2, 3]

// A progress bar: determinate with a value, indeterminate without one.
export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { value, max = 100, label, tone = 'accent', className, ...rest }, ref,
) {
  // Indeterminate: no value attributes at all, so assistive technology reports
  // the bar as busy rather than as 0%. The sweep is CSS (controls.css).
  if (value === undefined) {
    return <div ref={ref} className={cx('sl-progress', className)} data-tone={tone} data-indeterminate="" role="progressbar"
      aria-label={label} {...rest}>
      <span className="sl-progress-fill">{cells.map(cell => <span key={cell} className="sl-progress-cell" />)}</span>
    </div>
  }
  const now = Number.isFinite(value) ? clamp(value, 0, Math.max(0, max)) : 0
  return <div ref={ref} className={cx('sl-progress', className)} data-tone={tone} role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={max} aria-valuenow={now} {...rest}>
    <span className="sl-progress-fill" style={{ width: `${clampPercent(value, 0, max)}%` }} />
  </div>
})
