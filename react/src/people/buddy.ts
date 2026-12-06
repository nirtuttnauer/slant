// Pixel buddies: one small character per seed, drawn as the slanted pixel (a
// rounded square leaning back 9°) with a face, an accent and an accessory. The
// same seed always gives the same buddy, and nothing leaves the browser to make
// it. Ported from Hearth's Mekomi avatars
// (packages/client/ui-brand-mekomi/src/client/avatar.ts), with the saved
// customization type from packages/identity/avatar/src/types.ts.

/** The id of a colour in `buddyPalette`. Saved customizations store the id, so the palette can grow without breaking them. */
export type BuddyColorId = 'pink' | 'sage' | 'teal' | 'green' | 'orange' | 'blue' | 'yellow' | 'lilac' | 'raspberry' | 'night'

/** The face drawn on the body. `glance` is also the pose of a buddy at work. */
export type BuddyFace = 'idle' | 'happy' | 'sleepy' | 'glance' | 'wink' | 'dots' | 'pixel' | 'surprised'

/** A decoration under the face; `none` draws nothing. */
export type BuddyAccent = 'none' | 'blush' | 'shine' | 'freckles' | 'shade'

/** Something the buddy wears; `none` draws nothing. */
export type BuddyAccessory = 'none' | 'glasses' | 'headphones' | 'cap' | 'beanie'

/** One palette colour: the body fill and the ink its face is drawn in. */
export type BuddyColor = { readonly id: BuddyColorId; readonly fill: string; readonly ink: string }

/**
 * A buddy someone chose, as saved: a palette colour (by id) or a custom fill,
 * a face, an accent and an accessory. `version` lets the shape change later.
 */
export type AvatarCustomization = {
  readonly version: 1
  readonly color: { readonly kind: 'palette'; readonly id: BuddyColorId } | { readonly kind: 'custom'; readonly fill: string }
  readonly face: BuddyFace
  readonly accent: BuddyAccent
  readonly accessory: BuddyAccessory
}

/** Everything needed to draw one buddy. */
export type BuddySpec = {
  readonly fill: string
  readonly ink: string
  readonly face: BuddyFace
  readonly accent: BuddyAccent
  readonly accessory: BuddyAccessory
}

/**
 * The identity palette: TUTN-family body colours, in the order the seed hash
 * indexes them. These are fixed brand colours, not theme tokens, so a buddy
 * looks the same in every theme; each ink keeps at least 3:1 contrast against
 * its fill (the non-text contrast minimum).
 */
export const buddyPalette: readonly BuddyColor[] = Object.freeze([
  { id: 'pink', fill: '#F197AC', ink: '#11151B' },      // Mekomi pink
  { id: 'sage', fill: '#ABBBA1', ink: '#11151B' },      // TUTN sage
  { id: 'teal', fill: '#5CC8B0', ink: '#11151B' },      // Aftur teal
  { id: 'green', fill: '#6CC070', ink: '#11151B' },     // Moss green
  { id: 'orange', fill: '#F07A45', ink: '#11151B' },    // ModelAnvil orange
  { id: 'blue', fill: '#7AAEF2', ink: '#11151B' },      // Skyline blue
  { id: 'yellow', fill: '#F2C14E', ink: '#11151B' },    // Resprout yellow
  { id: 'lilac', fill: '#B9A2F2', ink: '#11151B' },     // lilac
  { id: 'raspberry', fill: '#C43058', ink: '#FFF1F4' }, // raspberry
  { id: 'night', fill: '#3B3D48', ink: '#F197AC' },     // night
].map(color => Object.freeze(color as BuddyColor)))

/** The faces, in the order the seed hash indexes them. */
export const buddyFaces: readonly BuddyFace[] = Object.freeze(['idle', 'happy', 'sleepy', 'glance', 'wink', 'dots', 'pixel', 'surprised'])

/** The accents, in the order the seed hash indexes them. */
export const buddyAccents: readonly BuddyAccent[] = Object.freeze(['none', 'blush', 'shine', 'freckles', 'shade'])

/** The accessories. A seeded buddy wears none; only a customization adds one. */
export const buddyAccessories: readonly BuddyAccessory[] = Object.freeze(['none', 'glasses', 'headphones', 'cap', 'beanie'])

// The two inks a custom fill can take: the darker one on light fills, the lighter on dark.
const darkInk = '#11151B', lightInk = '#FFF1F4'
const hexColor = /^#[0-9a-f]{6}$/i

// 32-bit FNV-1a hash of the seed.
function hashSeed(seed: string) {
  let hash = 0x811c9dc5
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

// The relative luminance of a #RRGGBB colour (WCAG 2).
export function luminance(hex: string) {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return channel(1) * 0.2126 + channel(3) * 0.7152 + channel(5) * 0.0722
}

// The contrast ratio between two #RRGGBB colours, 1 to 21.
export function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

/**
 * The seeded buddy for a seed, as a customization: the starting point an
 * editor shows before anyone changes it. Colour, face and accent read
 * separate bit ranges of the hash, so growing one table does not reshuffle the
 * others.
 */
export function seededBuddy(seed: string): AvatarCustomization {
  const hash = hashSeed(seed)
  return {
    version: 1,
    color: { kind: 'palette', id: buddyPalette[hash % buddyPalette.length].id },
    face: buddyFaces[(hash >>> 8) % buddyFaces.length],
    accent: buddyAccents[(hash >>> 16) % buddyAccents.length],
    accessory: 'none',
  }
}

/**
 * What to draw: the seeded buddy, or the customization when one is given. A
 * custom fill that is not #RRGGBB, or a palette id that no longer exists,
 * falls back to the seeded colour. A custom fill takes whichever ink reads
 * better on it, which is always at least 3:1.
 */
export function buddySpec(seed: string, avatar?: AvatarCustomization): BuddySpec {
  const seeded = seededBuddy(seed)
  const chosen = avatar ?? seeded
  const byId = (id: BuddyColorId) => buddyPalette.find(color => color.id === id)
  const fallback = byId((seeded.color as { id: BuddyColorId }).id) as BuddyColor
  let fill = fallback.fill, ink = fallback.ink
  if (chosen.color.kind === 'custom' && hexColor.test(chosen.color.fill)) {
    fill = chosen.color.fill.toUpperCase()
    ink = contrast(fill, darkInk) >= contrast(fill, lightInk) ? darkInk : lightInk
  } else if (chosen.color.kind === 'palette') {
    const color = byId(chosen.color.id)
    if (color) ({ fill, ink } = color)
  }
  return { fill, ink, face: chosen.face, accent: chosen.accent, accessory: chosen.accessory }
}
