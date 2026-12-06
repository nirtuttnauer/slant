import type { ComponentType, ReactNode } from 'react'
import type { KitPiece } from '../types'

// One row of a component's props table.
export type PropRow = { name: string; type: string; required?: boolean; default?: string; description: string }

// A Slant docs page. The page list (slug, title, group) lives in
// shared/slant-docs.mjs; this is what the page shows.
export type DocPage = {
  // A wall piece whose live demo and full React/SwiftUI source the page reuses.
  piece?: KitPiece
  // A focused demo for the page, used instead of the wall piece's.
  Demo?: ComponentType
  // The usage snippet shown under "Usage", and the file label on its bar (the package name by default).
  usage?: string
  usageFile?: string
  // Exports whose props tables are generated from their TypeScript
  // (src/lab/docs/props.generated.json, `npm run build:props`), one table each.
  components?: string[]
  // Props rows typed by hand: the whole table, or with `components`, rows added
  // after the generated ones (…rest, say). An empty list shows the "no props"
  // note, and neither field hides the section.
  props?: PropRow[]
  // Prose under the props table.
  notes?: ReactNode
  // The keys the component answers to, as a table under "Keyboard". Leave it
  // out for components with nothing to press.
  keyboard?: KeyRow[]
  // Accessibility notes, a list under "Accessibility". `code` in backticks.
  a11y?: string[]
  // Docs slugs of related pages (shared/slant-docs.mjs), shown as links under "Related".
  related?: string[]
}

// One key or chord and what it does.
export type KeyRow = { keys: string; does: string }

// The labels the docs pages and the sidebar/toc read from the site's labels.
// Kept here so the kit's docs can run standalone; the site passes its labels,
// which structurally satisfy this type.
export type DocsLabels = {
  docsComponents: string
  docsContents: string
  docsDemo: string
  docsGetStarted: string
  docsOverview: string
  docsProps: string
  docsRelated: string
  docsSource: string
  docsUsage: string
  kitA11y: string
  kitKeyboard: string
  kitNew: string
  find?: string
  length?: number
  map?: (...args: any[]) => any
}
