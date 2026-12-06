import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type TimelineItem = {
  /** A stable key for the entry. */
  id: string
  /** The headline. Muted until the entry is done. */
  title: ReactNode
  /** A detail line under the title. */
  meta?: ReactNode
  /** When it happened: at the end of the row, or under the text when horizontal. */
  time?: ReactNode
  /** Fills the node: the step is complete. */
  done?: boolean
  /** Plays the pop animation on the node, for an item that just completed. */
  fresh?: boolean
  /** Announces changes to this entry (`aria-live="polite"`). */
  live?: boolean
}

export type TimelineProps = HTMLAttributes<HTMLOListElement> & {
  /** The entries in order, top to bottom, or from the inline start when horizontal: `{ id, title, meta?, time?, done?, fresh?, live? }`. */
  items: TimelineItem[]
  /**
   * Vertical stacks the entries with the connector running down. Horizontal lays
   * them in equal columns, node on top, the connector along the inline axis (so it
   * mirrors under RTL) and the text under it. Rendered as `data-orientation`.
   */
  orientation?: 'vertical' | 'horizontal'
}

// A history of steps: done items fill their node, waiting ones are muted.
export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  { items, orientation = 'vertical', className, ...rest }, ref,
) {
  return <ol ref={ref} className={cx('sl-timeline', className)} data-orientation={orientation} {...rest}>
    {items.map(item => <li key={item.id} className="sl-timeline-item" data-done={item.done ? '' : undefined}
      data-fresh={item.fresh ? '' : undefined} aria-live={item.live ? 'polite' : undefined}>
      <span className="sl-timeline-node" aria-hidden="true" />
      <div className="sl-timeline-body">
        <strong className="sl-timeline-title">{item.title}</strong>
        {item.meta !== undefined && <span className="sl-timeline-meta">{item.meta}</span>}
      </div>
      {item.time !== undefined && <time className="sl-timeline-time">{item.time}</time>}
    </li>)}
  </ol>
})
