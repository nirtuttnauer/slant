import type { DocPage } from './types'

// One module per docs page, named by its slug. The slugs come from
// shared/slant-docs.mjs; server/slant-docs.test.mjs checks the two lists match.
const modules = import.meta.glob<DocPage>('./pages/*.tsx', { eager: true, import: 'default' })

export const docPages: Record<string, DocPage> = Object.fromEntries(
  Object.entries(modules).map(([path, page]) => [path.slice('./pages/'.length, -'.tsx'.length), page]),
)
