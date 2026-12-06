import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type EmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** What is missing, in a few words: "No checkpoints yet". */
  title: ReactNode
  /** The description under the title, in muted text: why the view is empty, or what fills it. Plain text or inline content; it renders in a div, so a `<Text>` paragraph is fine too. */
  children?: ReactNode
  /**
   * The mark above the title. It is decorative and hidden from screen readers,
   * so the title has to say everything.
   * @default a small cluster of slanted pixels, one of them a hollow slot
   */
  icon?: ReactNode
  /** The next steps, usually one or two `<Button size="sm">`s, laid out in a centred row under the description. */
  actions?: ReactNode
  /** md for a page, a card or a whole panel; sm for a list, a table body or a narrow column. */
  size?: 'sm' | 'md'
  /** The title's element, to fit the page's heading outline; `p` when the empty state sits inside something that already has a heading. */
  titleAs?: 'h2' | 'h3' | 'h4' | 'p'
}

// What a view shows when there is nothing in it yet: a quiet mark, a title, a
// muted description and the next steps, all centred. Logical: the mark and
// the row of actions mirror under RTL.
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { title, children, icon, actions, size = 'md', titleAs: Title = 'h3', className, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-empty-state', className)} data-size={size} {...rest}>
    <div className="sl-empty-state-icon" aria-hidden="true">{icon ?? <EmptyMark />}</div>
    <Title className="sl-empty-state-title">{title}</Title>
    {isShown(children) && <div className="sl-empty-state-description">{children}</div>}
    {isShown(actions) && <div className="sl-empty-state-actions">{actions}</div>}
  </div>
})

// The default mark: a row of two pixels and an empty slot, with the lit pixel
// that belongs in it waiting above.
function EmptyMark() {
  return <span className="sl-empty-state-mark">
    <span className="sl-empty-state-pixel" data-lit="" />
    <span className="sl-empty-state-pixel" />
    <span className="sl-empty-state-pixel" />
    <span className="sl-empty-state-pixel" data-hollow="" />
  </span>
}

const isShown = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''
