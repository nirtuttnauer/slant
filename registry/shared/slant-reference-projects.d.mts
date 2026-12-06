import type { ReferenceStatus } from './slant-reference.mjs'

export type ProjectsReferenceEntry = {
  name: string
  status: ReferenceStatus
  slant: readonly string[]
  /** Where each project builds it: `project:path` from the project's root. */
  sources: readonly string[]
  phase?: number
  note?: string
  piece?: string
  reason?: string
}
export const projectsReferenceSource: { name: string; read: string; projects: Readonly<Record<string, string>> }
export const projectsReference: readonly ProjectsReferenceEntry[]
