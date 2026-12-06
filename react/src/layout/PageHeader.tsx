import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export type PageHeaderProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The page's name, rendered as the heading (`h1` unless `level` says otherwise). */
  title: ReactNode
  /**
   * A short line above the title in the label style: the section the page
   * belongs to, or what it is ("Workspace at a glance"). It's part of the
   * heading group, not of the heading's name.
   */
  eyebrow?: ReactNode
  /**
   * A sentence or two under the title, muted. Text renders as a paragraph in
   * the heading group; anything else (a Row of Badges, say) as a div after it.
   */
  description?: ReactNode
  /**
   * The page's actions, at the inline end of the title: Buttons, a
   * SplitButton or a Menu. They wrap under the text when the header is
   * narrower than 36rem.
   */
  actions?: ReactNode
  /** A Breadcrumb above the heading, with its `status` if the page has one. */
  breadcrumb?: ReactNode
  /**
   * The heading's level. Use 1 for the page's own header, and a lower level
   * for a header inside a page section or a pane.
   */
  level?: 1 | 2 | 3 | 4 | 5 | 6
  /** Content under the description: a Segmented view switch, a FilterBar, Badges. */
  children?: ReactNode
}

// Whether a slot was given something to render (`cond && <X />` gives false when it wasn't).
const filled = (slot: ReactNode) => slot !== undefined && slot !== null && slot !== false && slot !== ''
const isText = (node: ReactNode) => typeof node === 'string' || typeof node === 'number'

// The top of an app page: an optional breadcrumb, then the eyebrow, title and
// description in an <hgroup> beside the actions, then whatever sits under
// them. A plain div, not a <header>: at the top level a header is a banner
// landmark, and the app's own header already is one.
export const PageHeader = forwardRef<HTMLDivElement, PageHeaderProps>(function PageHeader(
  { title, eyebrow, description, actions, breadcrumb, level = 1, className, children, ...rest }, ref,
) {
  const Heading = `h${level}` as 'h1'
  // hgroup holds paragraphs and one heading only, so a description that
  // isn't text sits after it, in the same column.
  const describedInside = filled(description) && isText(description)
  return <div {...rest} ref={ref} className={cx('sl-page-header', className)} data-level={level}>
    {filled(breadcrumb) && <div className="sl-page-header-breadcrumb">{breadcrumb}</div>}
    <div className="sl-page-header-row">
      <hgroup className="sl-page-header-text">
        {filled(eyebrow) && <p className="sl-page-header-eyebrow">{eyebrow}</p>}
        <Heading className="sl-page-header-title">{title}</Heading>
        {describedInside && <p className="sl-page-header-description">{description}</p>}
      </hgroup>
      {filled(description) && !describedInside && <div className="sl-page-header-description">{description}</div>}
      {filled(actions) && <div className="sl-page-header-actions">{actions}</div>}
    </div>
    {filled(children) && <div className="sl-page-header-extra">{children}</div>}
  </div>
})
