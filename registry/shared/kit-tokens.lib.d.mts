export type ColorName = 'bg' | 'surface' | 'surface-2' | 'line' | 'line-strong' | 'text' | 'muted' | 'accent' | 'accent-text' | 'success' | 'warning' | 'danger'
export type SoftTone = 'accent' | 'success' | 'warning' | 'danger'
export type ShadowStep = 'sm' | 'md' | 'lg'

// A theme as shared/kit-tokens.json writes it.
export type ThemeInput = { name: string; scheme: string; color: Record<string, string>; radius: { small: number; medium: number; large?: number } }
// The parts of shared/kit-tokens.json the helpers read. Keys starting with `_` are notes.
export type TokenSource = {
  themes: Record<string, ThemeInput>
  scale?: Record<string, unknown>
  shadow?: Record<string, unknown>
  contrast?: Record<string, unknown>
}
export type ResolvedTheme = {
  id: string
  name: string
  scheme: string
  color: Record<ColorName, string>
  derived: Record<`${SoftTone}-soft` | 'line-field', string>
  radius: { small: number; medium: number; large: number }
  shadow?: { color: string; opacity: Record<ShadowStep, number> }
}
export type ContrastEntry = { theme: string; pair: string; ratio: number; minimum: number; ok: boolean }

export const colorNames: readonly ColorName[]
export const softTones: readonly SoftTone[]
export const swiftNames: Record<ColorName, string>
export function hexToRgb(hex: string): [number, number, number]
export function blend(a: string, amount: number, b: string): string
export function resolveTokens(source: TokenSource): ResolvedTheme[]
export function cssBlock(selector: string, theme: Pick<ResolvedTheme, 'scheme' | 'color' | 'radius' | 'shadow'>): string
export function renderCss(themes: ResolvedTheme[], scale?: Record<string, unknown>): string
export function renderThemes(themes: ResolvedTheme[]): string
export function swiftTheme(theme: Pick<ResolvedTheme, 'id' | 'color' | 'radius' | 'shadow'>): string
export function renderSwift(themes: ResolvedTheme[]): string
export function replaceBetween(text: string, start: string, end: string, body: string): string
export function between(text: string, start: string, end: string): string
export function contrast(a: string, b: string): number
export function contrastReport(source: Pick<TokenSource, 'contrast'>, themes: ResolvedTheme[]): ContrastEntry[]
