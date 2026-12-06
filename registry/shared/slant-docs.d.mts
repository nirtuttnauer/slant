export type DocGroup = 'Start' | 'Foundations' | 'Primitives' | 'Controls' | 'Forms' | 'Overlays' | 'Navigation' | 'Layout' | 'Data' | 'People & chat' | 'Media & motion' | 'Loaders' | 'SwiftUI' | 'Releases'
export type DocEntry = { slug: string; title: string; description: string; group: DocGroup; aliases?: readonly string[] }
export { docPath, docsSlug, labSlug, slantPackage, slantRepo } from './slant-paths.mjs'
export const docGroups: readonly DocGroup[]
export const slantDocs: readonly DocEntry[]
