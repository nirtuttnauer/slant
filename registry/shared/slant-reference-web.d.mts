import type { ReferenceStatus } from './slant-reference.mjs'

export type WebReferenceEntry = {
  name: string
  status: ReferenceStatus
  slant: readonly string[]
  phase?: number
  note?: string
  piece?: string
  reason?: string
}
export const webReferenceSource: { name: string; url: string; read: string; total: number }
export const webReference: readonly WebReferenceEntry[]
