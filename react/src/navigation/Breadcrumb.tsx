import { forwardRef, useRef, useState, type HTMLAttributes, type LiHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { Slot, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'

export type BreadcrumbEntry = {
  /** The crumb's key, and what `onSelect` receives when its button is pressed. */
  id: string
  /** The crumb's visible text. */
  label: ReactNode
  /** Makes the crumb a link to this URL. Without one, it's a button that calls `onSelect`. */
  href?: string
  /**
   * The label as plain text, for a label that isn't a string: the crumb's
   * tooltip, so a truncated crumb can still be read in full. A string label
   * is its own text.
   */
  textValue?: string
}

export type BreadcrumbProps = Omit<HTMLAttributes<HTMLElement>, 'onSelect'> & {
  /**
   * The path, from the root to the current page, for uniform crumbs. The last
   * entry is the current one: plain text with `aria-current="page"`. Leave it
   * out and compose `Breadcrumb.Item`s as children instead.
   */
  items?: readonly BreadcrumbEntry[]
  /** Called with an entry's id when its button is pressed (an entry without `href`). */
  onSelect?: (id: string) => void
  /**
   * The nav's accessible name.
   * @default messages.breadcrumb ("Breadcrumb")
   */
  label?: string
  /**
   * With `items`, the most crumbs to show. A longer path keeps the first and
   * the last `maxItems - 1`, with a "…" button between them that reveals the
   * rest. At least 2.
   */
  maxItems?: number
  /**
   * A segment after the last crumb that says how the page stands: "Saved",
   * "Saving…", a Badge. It's a polite live region (`role="status"`), so a
   * change is announced; it renders whenever the prop isn't undefined, so
   * keep it defined (an empty string) while there's nothing to say, and the
   * region exists before its first message. Muted, behind the same drawn
   * slash as a crumb, and never truncated.
   */
  status?: ReactNode
  /** `Breadcrumb.Item`s, for the compound form. */
  children?: ReactNode
}

export type BreadcrumbItemProps = LiHTMLAttributes<HTMLLIElement> & {
  /** Makes the crumb a link to this URL. */
  href?: string
  /** Marks the current page (`aria-current="page"`). Without `href`, the crumb is plain text. */
  current?: boolean
  /**
   * Renders the single child (a router's Link, a button) as the crumb, with
   * the crumb's class and `aria-current` merged onto it.
   */
  asChild?: boolean
}

// One crumb: an <li> holding a link, the caller's own element (asChild), or
// plain text. The separator before it is drawn by CSS, so it's never read
// or focused.
const BreadcrumbItem = forwardRef<HTMLLIElement, BreadcrumbItemProps>(function BreadcrumbItem(
  { href, current, asChild, className, children, ...rest }, ref,
) {
  const page = current ? 'page' as const : undefined
  const crumb = asChild
    ? <Slot className="sl-breadcrumb-link" aria-current={page}>{children}</Slot>
    : href !== undefined
      ? <a className="sl-breadcrumb-link" href={href} aria-current={page}>{children}</a>
      : <span className={current ? 'sl-breadcrumb-current' : 'sl-breadcrumb-text'} aria-current={page}>{children}</span>
  return <li {...rest} ref={ref} className={cx('sl-breadcrumb-item', className)} data-current={current ? '' : undefined}>{crumb}</li>
})

const textOf = (entry: BreadcrumbEntry) => entry.textValue ?? (typeof entry.label === 'string' ? entry.label : undefined)

// The path to the current page (APG breadcrumb): a named <nav> around an
// ordered list. Pass `items` for uniform crumbs, links or buttons, with an
// optional collapsed middle; or compose Breadcrumb.Item for rich ones.
export const Breadcrumb = Object.assign(forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { items, onSelect, label, maxItems, status, className, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const nav = useRef<HTMLElement>(null)
  const navRef = useMergedRefs(ref, nav)
  // The path the "…" button opened. Any other path collapses again, and
  // forgets it, so coming back to that path later starts collapsed too.
  const [openedFor, setOpenedFor] = useState<string>()
  const revealing = useRef(false)

  const path = items?.map(item => item.id).join('\u0000')
  if (openedFor !== undefined && openedFor !== path) setOpenedFor(undefined)
  const limit = maxItems === undefined ? Number.POSITIVE_INFINITY : Math.max(2, Math.floor(maxItems))
  const collapsed = items !== undefined && items.length > limit && openedFor !== path
  const hidden = collapsed ? items.length - limit : 0

  // After the reveal, focus lands on the first crumb that was hidden.
  useIsomorphicLayoutEffect(() => {
    if (!revealing.current) return
    revealing.current = false
    nav.current?.querySelectorAll('.sl-breadcrumb-item')[1]?.querySelector<HTMLElement>('.sl-breadcrumb-link')?.focus()
  })

  const crumb = (item: BreadcrumbEntry, last: boolean) => {
    if (last) return <BreadcrumbItem key={item.id} current>{item.label}</BreadcrumbItem>
    const title = textOf(item)
    return <BreadcrumbItem key={item.id} asChild>
      {item.href !== undefined
        ? <a href={item.href} title={title}>{item.label}</a>
        : <button type="button" title={title} onClick={() => onSelect?.(item.id)}>{item.label}</button>}
    </BreadcrumbItem>
  }

  let content = children
  if (items) {
    const lastIndex = items.length - 1
    content = collapsed ? <>
      {crumb(items[0], false)}
      <li className="sl-breadcrumb-item">
        <button type="button" className="sl-breadcrumb-more" aria-label={messages.showMoreCrumbs(hidden)}
          onClick={() => { revealing.current = true; setOpenedFor(path) }}>
          <span aria-hidden="true">…</span>
        </button>
      </li>
      {items.slice(1 + hidden).map((item, index) => crumb(item, 1 + hidden + index === lastIndex))}
    </> : items.map((item, index) => crumb(item, index === lastIndex))
  }

  // The status sits after the list, not in it: it isn't a step on the path.
  return <nav aria-label={label ?? messages.breadcrumb} {...rest} ref={navRef} className={cx('sl-breadcrumb', className)}>
    <ol className="sl-breadcrumb-list">{content}</ol>
    {status !== undefined && <span className="sl-breadcrumb-status" role="status">{status}</span>}
  </nav>
}), {
  Item: BreadcrumbItem,
})
