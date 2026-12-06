import { forwardRef, type ReactNode } from 'react'
import { Disclosure, type DisclosureProps } from '../controls/Disclosure'
import { cx } from '../cx'
import { ExternalLinkIcon } from '../icons'
import { useSlant } from '../internal'
import { VisuallyHidden } from '../primitives/VisuallyHidden'

export type SourceItem = {
  /** Where the source lives. */
  href: string
  /** Its title, the link's text. */
  title: ReactNode
  /**
   * The site it is on, shown muted beside the title.
   * @default the host of `href`
   */
  site?: string
  /** A line quoted or summarised from it. */
  description?: ReactNode
}

export type SourcesProps = Omit<DisclosureProps, 'title'> & {
  /** The sources, in the order the answer cites them: `{ href, title, site?, description? }`. The list is numbered, so a citation "[2]" matches the second. */
  items: readonly SourceItem[]
  /**
   * Replaces the folded title.
   * @default messages.sourcesCount(items.length) ("3 sources")
   */
  title?: ReactNode
  /** Opens each link in a new tab (`target="_blank"`, `rel="noreferrer"`). */
  external?: boolean
}

// The host of an absolute URL ("developer.mozilla.org"); nothing for a
// relative or malformed one, or one without a host such as mailto:. There is
// no base URL on purpose: resolving against the page would differ between the
// server and the browser.
function hostOf(href: string) {
  try {
    return new URL(href).host || undefined
  } catch {
    return undefined
  }
}

// A site's first letter, for the chips in the folded title.
const initial = (site: string) => (Array.from(site.replace(/^www\./i, ''))[0] ?? '').toUpperCase()

// How many site chips the folded title shows at most.
const chipLimit = 3

// The citations behind an answer: a Disclosure, folded by default, titled with
// the count, over a numbered list of links, each with its site and an optional
// line from it. The folded title also shows the first few sites' initials,
// for the eye only. The ref, className, style and other attributes go on the
// root div, toggleProps on the toggle button; children follow the list.
export const Sources = forwardRef<HTMLDivElement, SourcesProps>(function Sources(
  { items, title, external, toggleProps, className, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const sites = items.map(item => item.site || hostOf(item.href))
  const chips = [...new Set(sites.filter((site): site is string => Boolean(site)))].slice(0, chipLimit)
  return <Disclosure {...rest} ref={ref} className={cx('sl-sources', className)}
    toggleProps={{ ...toggleProps, className: cx('sl-sources-toggle', toggleProps?.className) }}
    title={<>
      {chips.length > 0 && <span className="sl-sources-chips" aria-hidden>
        {chips.map(site => <span key={site} className="sl-sources-chip">{initial(site)}</span>)}
      </span>}
      <span className="sl-sources-title">{title ?? messages.sourcesCount(items.length)}</span>
    </>}>
    <ol className="sl-sources-list">
      {items.map((item, index) => <li key={index} className="sl-sources-item">
        <a className="sl-sources-link" href={item.href} {...(external ? { target: '_blank', rel: 'noreferrer' } : null)}>
          {item.title}
          {external && <><VisuallyHidden> {messages.sourcesNewTab}</VisuallyHidden><ExternalLinkIcon className="sl-sources-external" size={12} /></>}
        </a>
        {sites[index] && <span className="sl-sources-site">{sites[index]}</span>}
        {item.description != null && <div className="sl-sources-description">{item.description}</div>}
      </li>)}
    </ol>
    {children}
  </Disclosure>
})
