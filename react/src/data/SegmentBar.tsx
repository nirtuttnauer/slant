import { forwardRef, useId, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { seriesColor } from '../charts/core/series'
import { cx } from '../cx'
import { safeId, useSlant } from '../internal'
import type { Tone } from '../theme'

export type SegmentBarSegment = {
  /** A stable key. */
  id: string
  /** The segment's name, in the legend. */
  label: string
  /** Its size; segments share the bar in proportion. Zero and negative values take no room. */
  value: number
  /** The categorical colour slot, 1–5. By default a segment takes the slot of its position. */
  color?: 1 | 2 | 3 | 4 | 5
  /** A semantic colour that wins over `color`: `danger` for failures, `warning` for retries. */
  tone?: Tone
}

export type SegmentBarProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The segments, in order from the inline start. */
  segments: readonly SegmentBarSegment[]
  /** The bar's accessible name and visible caption: "Tokens by kind". */
  label: string
  /** Read after each value and the total, e.g. "tokens". */
  unit?: string
  /**
   * Formats each value and the total.
   * @default value => String(value)
   */
  format?: (value: number) => string
  /** The whole the segments are part of, when it is more than their sum (a budget, a quota): the rest of the bar stays empty and the legend lists what remains. */
  total?: number
  /**
   * Lists each segment with its value and share under the bar.
   * @default true
   */
  legend?: boolean
  /**
   * The bar's thickness.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
}

// The rest of a `total` in the hover state: a key no segment id can take.
const remainder = Symbol('remaining')
type Key = string | typeof remainder

// One bar split into toned segments, in proportion, from the inline start: a
// run's tokens by kind, a budget's spend. The bar is drawn for the eye only;
// the legend (or, without it, a hidden list) holds every value and share, so
// nothing rests on colour or hover. Hovering a segment or its legend row
// lights both. It is HTML, so under dir="rtl" it fills from the right.
export const SegmentBar = forwardRef<HTMLDivElement, SegmentBarProps>(function SegmentBar(
  { segments, label, unit, format = value => String(value), total, legend = true, size = 'md', className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const [active, setActive] = useState<Key | null>(null)

  // Negative and non-finite values are left out; zero ones are listed but take no room.
  const parts = segments.flatMap((segment, index) => Number.isFinite(segment.value) && segment.value >= 0
    ? [{ ...segment, colour: seriesColor({ id: segment.id, label: segment.label, values: [], color: segment.color }, index) }]
    : [])
  const sum = parts.reduce((all, part) => all + part.value, 0)
  const whole = total !== undefined && Number.isFinite(total) && total > 0 ? total : undefined
  const remaining = whole === undefined ? null : Math.max(0, whole - sum)
  // Over its total, the bar holds the sum, and nothing remains.
  const scale = Math.max(sum, whole ?? 0)
  const shareOf = (value: number) => (scale > 0 ? (value / scale) * 100 : 0)
  const say = (value: number) => (unit ? `${format(value)} ${unit}` : format(value))

  // Pointer handlers that light a segment and its legend row together.
  const hover = (key: Key) => ({ onPointerEnter: () => setActive(key), onPointerLeave: () => setActive(current => (current === key ? null : current)) })
  const lit = (key: Key) => (active === key ? '' : undefined)

  // A legend row (or a line of the hidden list): the key, the name, the value and the share.
  const row = (key: Key, name: string, value: number, swatch: ReactNode) => <li key={key === remainder ? 'remaining' : `segment-${key}`}
    className="sl-segment-item" data-active={lit(key)} data-remaining={key === remainder ? '' : undefined} {...(legend ? hover(key) : null)}>
    {legend && swatch}
    <span className="sl-segment-label">{name}</span>{' '}
    <span className="sl-segment-value">{say(value)}</span>{' '}
    <span className="sl-segment-share">{messages.chartShare(Math.round(shareOf(value)))}</span>
  </li>
  const rows = parts.map(part => row(part.id, part.label, part.value,
    <span className="sl-segment-key" aria-hidden="true" data-tone={part.tone} style={{ '--sl-segment-color': part.colour } as CSSProperties} />))
  if (remaining !== null) rows.push(row(remainder, messages.segmentRemaining, remaining, <span className="sl-segment-key" aria-hidden="true" data-remaining="" />))

  return <div ref={ref} className={cx('sl-segment-bar', className)} role="group" aria-labelledby={`${id}-label`} data-size={size}
    data-showing={active === null ? undefined : ''} {...rest}>
    <div className="sl-segment-head">
      <span id={`${id}-label`} className="sl-segment-caption">{label}</span>
      <span className="sl-segment-total">
        {whole === undefined
          ? <><span className="sl-segment-total-label">{messages.segmentTotal}</span>{' '}<span className="sl-segment-total-value">{say(sum)}</span></>
          : <span className="sl-segment-total-value">{messages.segmentOf(format(sum), say(whole))}</span>}
      </span>
    </div>
    <div className="sl-segment-track" aria-hidden="true">
      {parts.map(part => part.value > 0 && <span key={part.id} className="sl-segment" data-tone={part.tone} data-active={lit(part.id)}
        style={{ flexBasis: `${shareOf(part.value)}%`, '--sl-segment-color': part.colour } as CSSProperties} {...hover(part.id)} />)}
      {/* The empty track: what remains of the total, or the whole bar while nothing has a value. */}
      {(remaining === null ? sum === 0 : remaining > 0) && <span className="sl-segment-rest" data-active={lit(remainder)}
        {...(remaining === null ? null : hover(remainder))} />}
    </div>
    <ul className={legend ? 'sl-segment-legend' : 'sl-sr'}>{rows}</ul>
  </div>
})
