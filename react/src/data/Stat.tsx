import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { Text } from '../primitives'

export type StatProps = HTMLAttributes<HTMLElement> & {
  /** What the figure measures, written above it in the hint style. */
  label: ReactNode
  /** The figure, set large in monospace. A RollingNumber here rolls from one value to the next. */
  value: ReactNode
  /** Written smaller just after the figure: "h", "ms", "%". */
  unit?: ReactNode
  /** Sits after the figure, on its baseline: usually a Badge, such as a delta. */
  badge?: ReactNode
  /** A short line under the figure that says what it covers. */
  description?: ReactNode
  /**
   * `lg` is the headline size; `md` matches a StatCard's figure.
   * @default 'lg'
   */
  size?: 'md' | 'lg'
  /**
   * The root element; use `li` inside a List.
   * @default 'div'
   */
  as?: 'div' | 'li'
}

// Present unless left out: 0 is a figure worth writing, false and '' are not.
const given = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''

// One figure, large: its label above, a unit and a badge after it, a line of
// description under it. Only the number: no trend line or target (StatCard
// draws those). Static, so it renders the same on the server; give it
// aria-live="polite" when the figure changes as someone works nearby.
export const Stat = forwardRef<HTMLElement, StatProps>(function Stat(
  { label, value, unit, badge, description, size = 'lg', as: Tag = 'div', className, ...rest }, ref,
) {
  return <Tag ref={ref as never} className={cx('sl-figure', className)} data-size={size} {...rest}>
    <Text variant="hint" className="sl-figure-label">{label}</Text>
    <div className="sl-figure-row">
      <span className="sl-figure-value">{value}</span>
      {given(unit) && <span className="sl-figure-unit">{unit}</span>}
      {given(badge) && <span className="sl-figure-badge">{badge}</span>}
    </div>
    {given(description) && <Text variant="hint" className="sl-figure-description">{description}</Text>}
  </Tag>
})
