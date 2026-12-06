export type KitKey = { keys: string; does: string }
export type KitCategory = { id: 'controls' | 'data' | 'components' | 'workspace' | 'loaders'; name: string; directory: string; swiftDirectory: string }
export type KitEntry = {
  slug: string; id: string; category: KitCategory['id']; docs: string; title: string; swiftName: string; since: string
  description: string; usage: string[]; keyboard: KitKey[]; a11y: string[]; usedIn?: string[]
  // Retired slugs under /lab that 308 to this piece.
  aliases?: string[]
}
export const kitName: string
export const kitTagline: string
export const kitIntro: string
export const kitVersion: string
export const kitLicense: string
export const kitOrigin: string
export const kitRepo: string
export const kitWebSource: string
export const kitSwiftSource: string
export const kitCategories: KitCategory[]
export const kitPieces: KitEntry[]
export type LabGallery = { id: 'components'; slug: string; title: string; description: string }
export const labGalleries: LabGallery[]
export function kitPagePath(piece: Pick<KitEntry, 'slug'>): string
export function kitCategory(piece: Pick<KitEntry, 'category'>): KitCategory
export function swiftFile(piece: Pick<KitEntry, 'category' | 'swiftName'>): string
