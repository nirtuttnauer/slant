import type { ComponentType } from 'react'
import type { LoaderProps } from '@tutn/slant'

// Source shown in a code view: the React component (imported with `?raw`)
// and, for wall pieces, its SwiftUI twin in swift/TUTNKit/Sources/TUTNKit/.
export type PieceCode = { react: string; swift?: string; swiftName?: string }

// A live component on the UI kit wall: a recipe composed from Slant's
// components, so the theme switcher restyles them all at once.
export type KitPiece = {
  id: string
  // Short mono label shown above the piece, e.g. "Status chips".
  title: string
  // Wall columns are fixed-width; `tall` pieces may grow, the rest stay compact.
  size?: 'compact' | 'tall'
  // The piece fills its card edge to edge instead of sitting in the padding.
  flush?: boolean
  Component: ComponentType
  code?: PieceCode
  // The piece's own page, when it has one (/lab/<slug>).
  href?: string
}

// A loader (or any other figure) shown in a "Fig" card. `running` is false
// when the card is off screen, paused, or reduced motion is on; the package's
// Loader pauses its CSS animations, so only JS-driven animation needs to read it.
export type FigureSpec = {
  slug: string
  title: string
  summary: string
  // Mono caption line at the foot of the card, e.g. "CSS 3D · 27 pixels · 2.4s".
  caption: string
  Component: ComponentType<LoaderProps>
  code?: PieceCode
  // The loader's own page, when it has one (/lab/<slug>).
  href?: string
}
