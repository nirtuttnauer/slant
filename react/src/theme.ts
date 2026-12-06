// Shared vocabulary for every component: the four themes and the modifier
// words used across props (tone, size), plus what a <Slant> root sets for its
// subtree (direction, density). The conventions docs page says how each is used.

export type ThemeId = 'sage' | 'moon' | 'ember' | 'paper'
// Semantic colour: what the thing means.
export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
// Steps on the control-height scale (--sl-control-sm/md/lg). Components that
// come in fewer sizes narrow it.
export type Size = 'sm' | 'md' | 'lg'
export type Direction = 'ltr' | 'rtl'
// Control heights for a subtree: compact (26/32/38px), regular (28/34/40px),
// or comfortable (32/40/46px).
export type Density = 'compact' | 'regular' | 'comfortable'

export type Theme = {
  id: ThemeId
  name: string
  // Representative colours, e.g. for theme swatches. The real values live in styles/tokens.css.
  accent: string
  bg: string
  dark: boolean
}

// Generated from shared/kit-tokens.json by scripts/build_kit_tokens.mjs; edit the JSON, not this list.
// @themes:start
export const themes: readonly Theme[] = [
  { id: 'sage', name: 'Sage', accent: '#abbba1', bg: '#11151b', dark: true },
  { id: 'moon', name: 'Moon', accent: '#9db4ff', bg: '#0e1220', dark: true },
  { id: 'ember', name: 'Ember', accent: '#f1b38a', bg: '#1a1310', dark: true },
  { id: 'paper', name: 'Paper', accent: '#4f6443', bg: '#f4f4ef', dark: false },
]
// @themes:end
