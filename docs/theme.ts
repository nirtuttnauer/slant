import { themes, type ThemeId } from '@tutn/slant'

// The kit's themes come from the Slant package; this adds the URL plumbing
// the Lab, the piece pages and the docs share.
export const kitThemes = themes
export type KitTheme = ThemeId
export const defaultKitTheme: KitTheme = 'sage'
export const isKitTheme = (value: unknown): value is KitTheme => themes.some(theme => theme.id === value)

// The theme travels in the URL (?theme=moon) so a page can be shared as seen.
export function parseTheme(search: string): KitTheme | undefined {
  const value = new URLSearchParams(search).get('theme')
  return isKitTheme(value) ? value : undefined
}
export function withTheme(search: string, theme: KitTheme): string {
  const params = new URLSearchParams(search)
  if (theme === defaultKitTheme) params.delete('theme')
  else params.set('theme', theme)
  const query = params.toString()
  return query ? `?${query}` : ''
}
