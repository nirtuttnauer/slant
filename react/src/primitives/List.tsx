import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type ListProps = HTMLAttributes<HTMLElement> & {
  /** The element to render. */
  as?: 'ul' | 'ol' | 'div'
  /** Hairlines between items. */
  divided?: boolean
}

// A plain vertical list of rows: no bullets, no padding.
export const List = forwardRef<HTMLElement, ListProps>(function List({ as: Tag = 'ul', divided = true, className, ...rest }, ref) {
  return <Tag ref={ref as never} className={cx('sl-list', className)} data-divided={divided ? undefined : 'none'} {...rest} />
})

export type ListItemProps = HTMLAttributes<HTMLElement> & {
  /** The element to render: `li` inside a ul or ol, `div` inside a div list. */
  as?: 'li' | 'div'
  /** Cross-axis alignment of the two ends. `start` also lets the content wrap when `media` or `actions` is set. */
  align?: 'start' | 'center'
  /** `sm` rows are one control tall (34px at regular density) with 13px text, for dense lists. */
  size?: 'sm' | 'md'
  /** A leading slot: an avatar, an icon or a thumbnail. It keeps its size. */
  media?: ReactNode
  /** A trailing slot: buttons or a Menu. It keeps its size, and the content truncates first. */
  actions?: ReactNode
  /**
   * Below 20rem of the row's width, puts the second end under the first,
   * start-aligned, instead of squeezing both onto one line: a label over its
   * value. Without slots the children are wrapped in a `div.sl-list-item-body`;
   * with `media` or `actions`, the content column's children stack, and its
   * text wraps rather than truncates. The item becomes a size container, so
   * it takes its width from the list, never from its content.
   */
  stack?: boolean
}

// Whether a slot was given something to render (`cond && <X />` gives false when it wasn't).
const filled = (slot: ReactNode) => slot !== undefined && slot !== null && slot !== false && slot !== ''

// A row with its content spread to both ends. With `media` or `actions`, the
// children go in a content column between the two slots instead, which takes
// the free space and truncates; without them the markup is unchanged. With
// `stack`, the item is a container query: an element can't query its own
// width, so without slots the children get a body of their own to stack in.
export const ListItem = forwardRef<HTMLElement, ListItemProps>(function ListItem(
  { as: Tag = 'li', align = 'center', size = 'md', media, actions, stack, className, children, ...rest }, ref,
) {
  const slotted = filled(media) || filled(actions)
  return <Tag ref={ref as never} className={cx('sl-list-item', className)} data-align={align} data-size={size}
    data-slotted={slotted ? '' : undefined} data-stack={stack ? '' : undefined} {...rest}>
    {slotted ? <>
      {filled(media) && <div className="sl-list-item-media">{media}</div>}
      <div className="sl-list-item-content">{children}</div>
      {filled(actions) && <div className="sl-list-item-actions">{actions}</div>}
    </> : stack ? <div className="sl-list-item-body">{children}</div> : children}
  </Tag>
})
