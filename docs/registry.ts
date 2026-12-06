import { kitCategory, kitPagePath, kitPieces, type KitEntry } from '../registry/shared/kit.mjs'
import { docPath } from '../registry/shared/slant-paths.mjs'
import { wallPieces } from '../recipes/kit'
import type { KitPiece } from '../types'

// Every registry entry joined to the live piece it describes. The registry
// (shared/kit.mjs) is the public face; the components stay in src/lab.
export type KitItem = { entry: KitEntry; piece?: KitPiece; href: string }

export const kitItems: KitItem[] = kitPieces.map(entry => ({
  entry,
  piece: wallPieces.find(piece => piece.id === entry.id),
  href: kitPagePath(entry),
}))
if (import.meta.env.DEV) {
  for (const item of kitItems) if (!item.piece) console.warn(`Kit entry "${item.entry.slug}" has no component; run npm run check:kit.`)
}

export const itemFor = (slug: string) => kitItems.find(item => item.entry.slug === slug)
export const hrefFor = (id: string) => kitItems.find(item => item.entry.id === id)?.href
export const categoryName = (entry: KitEntry) => kitCategory(entry).name
// The Slant docs page for the component a piece is built from.
export const docsHrefFor = (entry: KitEntry) => entry.docs ? `/${docPath(entry.docs)}` : undefined

// The previous and next pieces in registry order, wrapping around.
export function neighbours(slug: string) {
  const index = kitItems.findIndex(item => item.entry.slug === slug)
  if (index < 0) return {}
  return { previous: kitItems[(index - 1 + kitItems.length) % kitItems.length], next: kitItems[(index + 1) % kitItems.length] }
}
