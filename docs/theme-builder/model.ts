import type { CSSProperties } from 'react'
import source from '../../registry/shared/kit-tokens.json'
import { colorNames, contrastReport, cssBlock, resolveTokens, swiftTheme, type ColorName, type ContrastEntry, type ResolvedTheme } from '../../registry/shared/kit-tokens.lib.mjs'

// The theme builder's model: a theme the way shared/kit-tokens.json writes
// one, the built-in themes to start from, the URL hash that shares a theme,
// and the three exports. The maths is the build's own (shared/kit-tokens.lib.mjs).

export type Scheme = 'dark' | 'light'
export type Radii = { small: number; medium: number; large: number }
export type BuilderTheme = { id: string; name: string; scheme: Scheme; color: Record<ColorName, string>; radius: Radii }

type SourceTheme = { name: string; scheme: string; color: Record<string, string>; radius: { small: number; medium: number; large?: number } }
const pickColours = (color: Record<string, string>) => Object.fromEntries(colorNames.map(name => [name, color[name].toLowerCase()])) as Record<ColorName, string>

// The built-in themes, read from shared/kit-tokens.json.
export const presets: (BuilderTheme & { preset: string })[] = Object.entries(source.themes as Record<string, SourceTheme>).map(([id, theme]) => ({
  preset: id, id, name: theme.name, scheme: theme.scheme === 'light' ? 'light' : 'dark', color: pickColours(theme.color),
  radius: { small: theme.radius.small, medium: theme.radius.medium, large: theme.radius.large ?? theme.radius.medium },
}))

// A new theme starts as a copy of the first built-in one, under its own id.
export const initialTheme: BuilderTheme = { ...presets[0], id: 'custom', name: 'Custom' }

// What each colour paints, in a few words.
export const colourRoles: Record<ColorName, string> = {
  bg: 'Page, inputs', surface: 'Cards, menus', 'surface-2': 'Raised fills, tracks', line: 'Hairlines', 'line-strong': 'Control borders',
  text: 'Text', muted: 'Hints, labels', accent: 'Primary, selection', 'accent-text': 'Text on fills',
  success: 'Done states', warning: 'Attention', danger: 'Errors',
}
export const radiusFields: { key: keyof Radii; label: string; max: number }[] = [
  { key: 'small', label: 'Small radius', max: 24 },
  { key: 'medium', label: 'Radius', max: 32 },
  { key: 'large', label: 'Large radius', max: 40 },
]

// "#abc", "abc", "#aabbcc" or "aabbcc" → "#aabbcc"; anything else → null.
export function normalHex(value: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  const digits = match[1].length === 3 ? match[1].split('').map(digit => digit + digit).join('') : match[1]
  return `#${digits.toLowerCase()}`
}
// The id is the data-theme value, a JSON key and a Swift name; the name ends
// up in quoted TypeScript and Swift strings. Both stay simple.
export const validId = (value: string) => /^[a-z][a-z0-9]{0,31}$/.test(value)
export const validName = (value: string) => /^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/.test(value)
export const builtInName = (id: string) => presets.find(theme => theme.preset === id)?.name

// The source the build reads, with this one theme in it: the same scale,
// shadows and contrast map as the built-in themes.
export function resolve(theme: BuilderTheme): { resolved: ResolvedTheme; report: ContrastEntry[] } {
  const own = { ...source, themes: { [theme.id]: { name: theme.name, scheme: theme.scheme, color: theme.color, radius: theme.radius } } }
  const [resolved] = resolveTokens(own)
  return { resolved, report: contrastReport(own, [resolved]) }
}

// The three exports.
export const cssExport = (theme: BuilderTheme, resolved: ResolvedTheme) =>
  `/* ${theme.name}: a Slant theme. Put data-theme="${theme.id}" on a Slant root. */\n${cssBlock(`.slant[data-theme="${theme.id}"]`, resolved)}\n`
export const jsonExport = (theme: BuilderTheme) => {
  const entry = JSON.stringify({ name: theme.name, scheme: theme.scheme, color: theme.color, radius: theme.radius }, null, 2)
  // Indented to sit inside "themes" in shared/kit-tokens.json.
  return `    "${theme.id}": ${entry.replace(/\n/g, '\n    ')}\n`
}
export const swiftExport = (resolved: ResolvedTheme) => `extension TUTNTheme {\n${swiftTheme(resolved)}\n}\n`

// The preview root's inline style: the very declarations the CSS export
// writes, so what you see is what you copy.
export function previewStyle(resolved: ResolvedTheme): CSSProperties {
  const lines = cssBlock('x', resolved).split('\n').slice(1, -1)
  return Object.fromEntries(lines.map(line => {
    const declaration = line.trim().replace(/;$/, '')
    const colon = declaration.indexOf(':')
    const property = declaration.slice(0, colon)
    return [property === 'color-scheme' ? 'colorScheme' : property, declaration.slice(colon + 1).trim()]
  })) as CSSProperties
}

// "accent-text/warning" → "accent-text on warning".
export const pairLabel = (pair: string) => pair.replace('/', ' on ')

// The URL hash: #id=…&name=…&scheme=…&colors=hex-hex-…&radius=s-m-l. A hash
// without colors (a section link such as #usage) is not a theme.
export function toHash(theme: BuilderTheme): string {
  return new URLSearchParams({
    id: theme.id, name: theme.name, scheme: theme.scheme,
    colors: colorNames.map(name => theme.color[name].slice(1)).join('-'),
    radius: [theme.radius.small, theme.radius.medium, theme.radius.large].join('-'),
  }).toString()
}
export function fromHash(hash: string): BuilderTheme | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const colours = params.get('colors')?.split('-').map(normalHex)
  if (!colours || colours.length !== colorNames.length || colours.some(colour => !colour)) return null
  const id = params.get('id') ?? ''
  const name = params.get('name') ?? ''
  const radii = (params.get('radius') ?? '').split('-').map(Number)
  const radius = radiusFields.every((field, index) => Number.isInteger(radii[index]) && radii[index] >= 0 && radii[index] <= field.max)
    ? { small: radii[0], medium: radii[1], large: radii[2] } : initialTheme.radius
  return {
    id: validId(id) ? id : initialTheme.id,
    name: validName(name) ? name : initialTheme.name,
    scheme: params.get('scheme') === 'light' ? 'light' : 'dark',
    color: Object.fromEntries(colorNames.map((name, index) => [name, colours[index]])) as Record<ColorName, string>,
    radius,
  }
}
