export type ReferenceStatus = 'have' | 'extend' | 'add' | 'recipe' | 'later' | 'skip'
export type ReferenceEntry = {
  name: string
  group: string
  status: ReferenceStatus
  slant: readonly string[]
  phase?: number
  note?: string
  piece?: string
  reason?: string
}
export const referenceSource: { name: string; url: string; read: string; total: number }
export const referenceStatuses: readonly ReferenceStatus[]
export const shippedPhases: readonly number[]
export const referenceGroups: readonly string[]
export const slantReference: readonly ReferenceEntry[]
