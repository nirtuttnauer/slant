import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type CardProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** A small mono label at the start of the header row. */
  title?: ReactNode
  /** The rest of the header row, after the title: actions, a badge, a menu. */
  header?: ReactNode
  /** A row under the body, laid out at the end: actions, a summary. */
  footer?: ReactNode
  /** Pads the body. Turn it off to let the content run to the edges; the header and footer keep theirs. */
  padding?: boolean
  /** Lift off the page: none, or the theme's small, medium or large shadow. */
  elevation?: 0 | 1 | 2 | 3
  /** The element to render. */
  as?: 'div' | 'section' | 'article' | 'li'
}

// A raised surface with a hairline border and the theme's corner radius: an
// optional header row (the title, then the header), the body, and an optional
// footer, with hairlines between them.
export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  { title, header, footer, padding = true, elevation = 0, as: Tag = 'div', className, children, ...rest }, ref,
) {
  const hasHeader = isShown(title) || isShown(header)
  return <Tag ref={ref as never} className={cx('sl-card', className)} data-padding={padding ? undefined : 'none'} data-elevation={elevation || undefined}
    data-regions={isShown(header) || isShown(footer) ? '' : undefined} {...rest}>
    {hasHeader && <div className="sl-card-header">
      {isShown(title) && <div className="sl-card-title">{title}</div>}
      {header}
    </div>}
    {isShown(children) && <div className="sl-card-body">{children}</div>}
    {isShown(footer) && <div className="sl-card-footer">{footer}</div>}
  </Tag>
})

const isShown = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''
