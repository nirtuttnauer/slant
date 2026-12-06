import type { KitPiece } from '../../types'
import { controlPieces } from './controls'
import { dataPieces } from './data'
import { loaderPieces } from './loaders'
import { morePieces } from './more'
import { workspacePieces } from './workspace'

// Every recipe on the Slant wall, in wall order. The registry, the Lab's
// gallery and the docs read this one list, so a new category reaches them all.
export const wallPieces: KitPiece[] = [...controlPieces, ...morePieces, ...dataPieces, ...workspacePieces, ...loaderPieces]
