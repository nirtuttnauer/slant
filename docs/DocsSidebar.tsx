import { List } from 'lucide-react'
import { Sidebar, Slant } from '@tutn/slant'
import { kitVersion } from '../registry/shared/kit.mjs'
import { slantComponents } from '../registry/shared/slant-components.mjs'
import { docPath, docsSlug, slantDocs } from '../registry/shared/slant-docs.mjs'
import type { DocsLabels } from './types'

// One link in the sidebar. `slug` is the docs page ('' for the index); `fresh`
// marks a component that shipped in the current release.
export type SidebarLink = { slug: string; title: string; href: string; fresh?: boolean }
export type SidebarSection = { id: 'start' | 'components'; title: string; links: SidebarLink[] }

// The guides come in this order, any others after them, then these two last.
const guidesFirst = ['getting-started', 'theming', 'tokens', 'icons', 'layout', 'conventions']
const guidesLast = ['swiftui', 'changelog']
const rank = (slug: string) => guidesFirst.includes(slug) ? guidesFirst.indexOf(slug)
  : guidesLast.includes(slug) ? guidesFirst.length + 1 + guidesLast.indexOf(slug) : guidesFirst.length
const href = (slug: string) => slug ? `/${docPath(slug)}` : `/${docsSlug}`

// The sidebar's two sections, built from the docs list and the component
// registry. "Get started" is the index, then every guide: a Start or
// Foundations page, or a page no component points at. "Components" is every
// component that isn't deprecated and whose page isn't a guide, A to Z.
export function docsSidebar(labels: DocsLabels): SidebarSection[] {
  const componentPages = new Set(slantComponents.map(item => item.docs))
  const guides = slantDocs.filter(entry => entry.group === 'Start' || entry.group === 'Foundations' || !componentPages.has(entry.slug))
    .sort((a, b) => rank(a.slug) - rank(b.slug))
  const start = new Set(guides.map(entry => entry.slug))
  const components = slantComponents.filter(item => item.status !== 'deprecated' && !start.has(item.docs))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  return [
    { id: 'start', title: labels.docsGetStarted, links: [
      { slug: '', title: labels.docsOverview, href: href('') },
      ...guides.map(entry => ({ slug: entry.slug, title: entry.title, href: href(entry.slug) })),
    ] },
    { id: 'components', title: labels.docsComponents, links: components.map(item => ({ slug: item.docs, title: item.name, href: href(item.docs), fresh: item.since === kitVersion })) },
  ]
}

// The docs' left column, a Slant Sidebar: "Get started" and "Components", with
// the current page marked and scrolled into view inside the column. It sticks
// under the header and scrolls on its own. At 900px and below the column
// hides, and a "Contents" button opens the same links in the Sidebar's drawer
// from the start edge, focused on the current page; the drawer's links mount
// on its first opening, so the page's HTML carries them once. The Slant root
// is the drawer's (and the tokens'), mapped to the site's colours in docs.css.
export function DocsSidebar({ current, labels }: { current: string; labels: DocsLabels }) {
  return <Slant className="docs-sidebar">
    <Sidebar label={labels.docsContents} collapse="md"
      trigger={<button type="button" className="docs-toggle"><List size={15} aria-hidden="true" />{labels.docsContents}</button>}>
      {docsSidebar(labels).map(section => <Sidebar.Section key={section.id} label={section.title}>
        {section.links.map(link => <Sidebar.Item key={link.href + link.title} href={link.href} current={link.slug === current} textValue={link.title}>
          {link.title}
          {link.fresh && <><span className="docs-new" aria-hidden="true" /><span className="sl-sr">{labels.kitNew}</span></>}
        </Sidebar.Item>)}
      </Sidebar.Section>)}
    </Sidebar>
  </Slant>
}
