import { useEffect, useState } from 'react'
import { Slant, TableOfContents, type TableOfContentsEntry } from '@tutn/slant'
import { slantDocs } from '../registry/shared/slant-docs.mjs'
import type { DocsLabels } from './types'
import type { DocPage } from './types'

// The id on a props sub-table's heading, for the contents to link to.
export const propsTableId = (name: string) => `props-${name.replace(/[^A-Za-z0-9_-]/g, '-')}`

// Where a sticky header ends when the CSS variables can't be read yet (the
// server, the first render): the header, its offset and the subheader, roughly.
const fallbackOffset = 120

// A docs page's "On this page" column (src/views/KitDocsView.tsx): the sections
// the page renders (demo, usage, props with a level-2 entry per table when
// there's more than one, keyboard, accessibility, related pages and the
// source), with the same labels as their headings. Notes have no heading, so they have no entry. It sits outside the
// themed demo frame, so docs.css maps the kit tokens it reads to the site's
// colours; shown on wide screens only.
export function DocsToc({ doc, tables, labels }: { doc: DocPage; tables: readonly { name: string }[]; labels: DocsLabels }) {
  const [offset, setOffset] = useState(fallbackOffset)
  useEffect(() => {
    const style = getComputedStyle(document.documentElement)
    const height = ['--header-height', '--header-offset', '--subheader-height']
      .reduce((sum, name) => sum + Number.parseFloat(style.getPropertyValue(name)), 0)
    if (Number.isFinite(height) && height > 0) setOffset(height)
  }, [])

  const items: TableOfContentsEntry[] = []
  if (doc.Demo ?? doc.piece?.Component) items.push({ id: 'demo', label: labels.docsDemo })
  if (doc.usage) items.push({ id: 'usage', label: labels.docsUsage })
  if (tables.length) items.push({ id: 'props', label: labels.docsProps })
  if (tables.length > 1) for (const table of tables) items.push({ id: propsTableId(table.name), label: table.name, level: 2 })
  if (doc.keyboard?.length) items.push({ id: 'keyboard', label: labels.kitKeyboard })
  if (doc.a11y?.length) items.push({ id: 'accessibility', label: labels.kitA11y })
  if (doc.related?.some(slug => slantDocs.some(entry => entry.slug === slug))) items.push({ id: 'related', label: labels.docsRelated })
  if (doc.piece?.code) items.push({ id: 'source', label: labels.docsSource })
  if (!items.length) return null
  return <Slant className="docs-toc"><TableOfContents items={items} offset={offset} /></Slant>
}
