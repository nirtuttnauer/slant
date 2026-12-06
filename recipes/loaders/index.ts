import type { LoaderVariant } from '@tutn/slant'
import type { FigureSpec, PieceCode } from '../../types'
import { loaderFigure } from './variants'
import helixReact from '../../react/src/loaders/figures/Helix.tsx?raw'
import pixelCubeReact from '../../react/src/loaders/figures/PixelCube.tsx?raw'
import pixelOrbitReact from '../../react/src/loaders/figures/PixelOrbit.tsx?raw'
import pixelRingReact from '../../react/src/loaders/figures/PixelRing.tsx?raw'
import scanGridReact from '../../react/src/loaders/figures/ScanGrid.tsx?raw'
import squashBounceReact from '../../react/src/loaders/figures/SquashBounce.tsx?raw'
import stackDropReact from '../../react/src/loaders/figures/StackDrop.tsx?raw'
import stackFlipReact from '../../react/src/loaders/figures/StackFlip.tsx?raw'
import waveGridReact from '../../react/src/loaders/figures/WaveGrid.tsx?raw'
import helixSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/HelixLoader.swift?raw'
import pixelCubeSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/PixelCubeLoader.swift?raw'
import pixelOrbitSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/PixelOrbitLoader.swift?raw'
import pixelRingSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/PixelRingLoader.swift?raw'
import scanGridSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/ScanGridLoader.swift?raw'
import squashBounceSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/SquashBounceLoader.swift?raw'
import stackDropSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/StackDropLoader.swift?raw'
import stackFlipSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/StackFlipLoader.swift?raw'
import waveGridSwift from '../../swift/TUTNKit/Sources/TUTNKit/Loaders/WaveGridLoader.swift?raw'

// The nine <Loader variant> figures as "Fig" cards, in variant order, each
// with the package module that draws it and its SwiftUI twin in TUTNKit
// (drawn with Canvas and TimelineView; SlantLoader(variant:) picks one). The
// Lab wall shows them as one piece (src/lab/kit/loaders); this list serves
// the docs, the SwiftUI page and the stories.
const figure = (variant: LoaderVariant, code: PieceCode): FigureSpec => ({ ...loaderFigure(variant), code })

export const loaders: FigureSpec[] = [
  figure('pixel-cube', { react: pixelCubeReact, swift: pixelCubeSwift, swiftName: 'PixelCubeLoader' }),
  figure('wave-grid', { react: waveGridReact, swift: waveGridSwift, swiftName: 'WaveGridLoader' }),
  figure('pixel-orbit', { react: pixelOrbitReact, swift: pixelOrbitSwift, swiftName: 'PixelOrbitLoader' }),
  figure('helix', { react: helixReact, swift: helixSwift, swiftName: 'HelixLoader' }),
  figure('stack-flip', { react: stackFlipReact, swift: stackFlipSwift, swiftName: 'StackFlipLoader' }),
  figure('pixel-ring', { react: pixelRingReact, swift: pixelRingSwift, swiftName: 'PixelRingLoader' }),
  figure('stack-drop', { react: stackDropReact, swift: stackDropSwift, swiftName: 'StackDropLoader' }),
  figure('scan-grid', { react: scanGridReact, swift: scanGridSwift, swiftName: 'ScanGridLoader' }),
  figure('squash-bounce', { react: squashBounceReact, swift: squashBounceSwift, swiftName: 'SquashBounceLoader' }),
]
