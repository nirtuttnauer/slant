import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { useSlant } from '../internal'
import { ScrollArea } from '../layout/ScrollArea'
import { Pixel } from '../primitives/Pixel'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'

export type FunnelDatum = {
  /** The step's name, in journey order. */
  label: string
  /** The count at this step. Negative or non-finite values read as zero. */
  value: number
}

export type FunnelProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The journey's steps, in order. Counts may increase as well as decrease. */
  data: readonly FunnelDatum[]
  /** The ordered list's accessible name. */
  label: string
  /** Formats each count; percentages are calculated from the underlying numbers. */
  format?: (value: number) => string
  /**
   * Highlights the largest percentage drop from the preceding step.
   * @default 'accent'
   */
  tone?: Tone
}

const countOf = (value: number) => Number.isFinite(value) && value > 0 ? value : 0

// Counts are visible text in an ordered list. The bars add a comparison,
// never another keyboard stop or a second copy of the data to announce.
export const Funnel = forwardRef<HTMLDivElement, FunnelProps>(function Funnel(
  { data, label, format = String, tone = 'accent', className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const values = data.map(step => countOf(step.value))
  const largest = values.reduce((max, value) => Math.max(max, value), 0)
  const changes = values.map((value, index) => {
    const previous = values[index - 1]
    if (!previous) return null
    const percent = ((value - previous) / previous) * 100
    return Number.isFinite(percent) ? percent : null
  })
  // A tie highlights the first drop; an increase is never a drop.
  let dropAt = -1
  changes.forEach((change, index) => {
    if (change !== null && change < 0 && (dropAt === -1 || change < (changes[dropAt] ?? 0))) dropAt = index
  })

  return <div ref={ref} className={cx('sl-funnel', className)} data-tone={tone} {...rest}>
    {data.length === 0
      ? <p className="sl-funnel-empty">{messages.chartEmpty}</p>
      : <ScrollArea orientation="horizontal" fade={false} className="sl-funnel-scroll">
        <ol className="sl-funnel-steps" role="list" aria-label={label}
          style={{ '--sl-funnel-columns': data.length } as CSSProperties}>
          {data.map((step, index) => {
            const change = changes[index]
            const rounded = change === null ? null : Number(Math.abs(change) < .1 ? change.toPrecision(2) : change.toFixed(1))
            const highlighted = index === dropAt
            return <li key={index} className="sl-funnel-step" data-drop={highlighted ? '' : undefined}>
              <span className="sl-funnel-label">{step.label}</span>
              <span className="sl-funnel-value">{format(values[index])}</span>
              <span className="sl-funnel-change">
                {index > 0 && <>
                  <span aria-hidden="true">{rounded === null ? '—' : `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded)}%`}</span>
                  <VisuallyHidden>{rounded === null ? messages.chartNoValue : messages.funnelChange(rounded, data[index - 1].label)}</VisuallyHidden>
                </>}
              </span>
              <span className="sl-funnel-track" aria-hidden="true">
                <span className="sl-funnel-fill" style={{ '--sl-funnel-fill': largest ? values[index] / largest : 0 } as CSSProperties} />
              </span>
              {highlighted && <span className="sl-funnel-drop"><Pixel tone="current" size={6} />{messages.funnelLargestDrop}</span>}
            </li>
          })}
        </ol>
      </ScrollArea>}
  </div>
})
