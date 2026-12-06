import { forwardRef, useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { ChevronLeftIcon, ChevronRightIcon } from '../icons'
import { clamp, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'

export type PaginationProps = Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> & {
  /** The number of pages. 0 or 1 leaves previous and next both disabled. */
  count: number
  /** The current page (1-based), when controlled. Clamped to 1…count. */
  value?: number
  /** The page shown first (1-based), when uncontrolled. */
  defaultValue?: number
  /** Called with the page (1-based) the user moves to. */
  onValueChange?: (page: number) => void
  /** How many pages to show on either side of the current one. */
  siblings?: number
  /** How many pages to always show at each end. */
  boundaries?: number
  /**
   * Each page's URL. Given, every control is a real link that works without
   * JavaScript, and a click still calls `onValueChange`; otherwise they're
   * buttons.
   */
  href?: (page: number) => string
  /** `pages`: previous, the page numbers with ellipses for gaps, and next. `compact`: previous, "Page 3 of 10", and next. */
  variant?: 'pages' | 'compact'
  /** Control height: 28 or 34px at regular density. */
  size?: 'sm' | 'md'
  /**
   * The nav's accessible name.
   * @default messages.pagination ("Pagination")
   */
  label?: string
}

type PageSlot = number | 'start-gap' | 'end-gap'
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index)

// The slots to show: every page when they fit, else the boundary pages at each
// end, the current page with its siblings, and an ellipsis for each gap. Past
// that point the number of slots never changes, so nothing jumps as the
// current page moves: a gap that would hide a single page shows the page.
function pageSlots(count: number, page: number, siblings: number, boundaries: number): PageSlot[] {
  if (count <= 2 * boundaries + 2 * siblings + 3) return range(1, count)
  const lowest = boundaries + 2, highest = count - boundaries - 1
  const start = Math.max(Math.min(page - siblings, count - boundaries - 2 * siblings - 1), lowest)
  const end = Math.min(Math.max(page + siblings, boundaries + 2 * siblings + 2), highest)
  return [
    ...range(1, boundaries),
    start > lowest ? 'start-gap' as const : boundaries + 1,
    ...range(start, end),
    end < highest ? 'end-gap' as const : count - boundaries,
    ...range(count - boundaries + 1, count),
  ]
}

// A click that should stay in this tab: a modified or middle click opens the
// link elsewhere and leaves the page alone.
const plainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

const isDisabled = (element: Element) => element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true'

// Page navigation: a named <nav> around a list of previous, the pages (or
// "Page 3 of 10" in the compact form) and next. With `href` every control is
// a link; without it, a button.
export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination({
  count, value, defaultValue = 1, onValueChange, siblings = 1, boundaries = 1, href, variant = 'pages', size = 'md', label,
  className, ...rest
}, ref) {
  const { messages } = useSlant()
  const nav = useRef<HTMLElement>(null)
  const navRef = useMergedRefs(ref, nav)
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange })
  const pages = Math.max(0, Math.floor(count))
  const page = clamp(Number.isFinite(current) ? Math.round(current) : 1, 1, Math.max(1, pages))

  // Previous or next, pressed while focused, can disable itself by reaching an
  // end; focus then moves to the current page (or the other arrow) instead of
  // dropping to the body. Focus the user has taken elsewhere stays there.
  const refocus = useRef(false)
  useIsomorphicLayoutEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    const root = nav.current, active = document.activeElement
    const lost = !active || active === document.body || (root?.contains(active) && isDisabled(active))
    if (!root || !lost) return
    const target = root.querySelector<HTMLElement>('.sl-pagination-page[aria-current="page"]')
      ?? Array.from(root.querySelectorAll<HTMLElement>('.sl-pagination-arrow')).find(arrow => !isDisabled(arrow))
    target?.focus()
  })

  const go = (target: number, event: MouseEvent<HTMLElement>, arrow = false) => {
    if (href && !plainClick(event)) return
    if (arrow && event.currentTarget === document.activeElement && (target <= 1 || target >= pages)) refocus.current = true
    setCurrent(target)
  }

  const pageControl = (n: number) => {
    const props = {
      className: 'sl-pagination-page',
      'aria-label': messages.pageNumber(n),
      'aria-current': n === page ? 'page' as const : undefined,
      onClick: (event: MouseEvent<HTMLElement>) => go(n, event),
    }
    return href ? <a {...props} href={href(n)}>{n}</a> : <button type="button" {...props}>{n}</button>
  }

  const arrow = (step: -1 | 1) => {
    const target = page + step
    const disabled = target < 1 || target > pages
    const icon: ReactNode = step < 0
      ? <ChevronLeftIcon size={15} className="sl-pagination-chevron" />
      : <ChevronRightIcon size={15} className="sl-pagination-chevron" />
    const props = {
      className: 'sl-pagination-arrow',
      'aria-label': step < 0 ? messages.previousPage : messages.nextPage,
      'data-direction': step < 0 ? 'previous' : 'next',
    }
    if (!href) return <button type="button" {...props} disabled={disabled} onClick={event => go(target, event, true)}>{icon}</button>
    // A link at the end has nowhere to go: no href, so it leaves the tab
    // order, and role="link" with aria-disabled keeps it a named link.
    if (disabled) return <a {...props} role="link" aria-disabled="true">{icon}</a>
    return <a {...props} href={href(target)} rel={step < 0 ? 'prev' : 'next'} onClick={event => go(target, event, true)}>{icon}</a>
  }

  return <nav aria-label={label ?? messages.pagination} {...rest} ref={navRef} className={cx('sl-pagination', className)}
    data-size={size} data-variant={variant}>
    <ul className="sl-pagination-list">
      <li className="sl-pagination-item">{arrow(-1)}</li>
      {variant === 'compact'
        ? <li className="sl-pagination-item sl-pagination-status"><span aria-live="polite" aria-atomic="true">{messages.pageOf(pages ? page : 0, pages)}</span></li>
        : pageSlots(pages, page, Math.max(0, Math.floor(siblings)), Math.max(0, Math.floor(boundaries))).map(slot => typeof slot === 'number'
          ? <li key={slot} className="sl-pagination-item">{pageControl(slot)}</li>
          : <li key={slot} className="sl-pagination-item sl-pagination-gap" aria-hidden="true">…</li>)}
      <li className="sl-pagination-item">{arrow(1)}</li>
    </ul>
  </nav>
})
