import type { KitPiece } from '../../../types'
import LoaderShowcase from './LoaderShowcase'
import loaderReact from '../../../react/src/loaders/Loader.tsx?raw'
import loaderSwift from '../../../swift/TUTNKit/Sources/TUTNKit/Loaders/SlantLoader.swift?raw'
import './recipes.css'

// The loaders on the wall: one piece with a variant switch. Its code is the
// component itself, Loader.tsx, beside its SwiftUI twin SlantLoader.swift.
export const loaderPieces: KitPiece[] = [
  { id: 'loader', title: 'Loader', Component: LoaderShowcase, code: { react: loaderReact, swift: loaderSwift, swiftName: 'SlantLoader' } },
]
