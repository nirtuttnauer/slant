import { wallPieces } from '../recipes/kit'
import type { KitPiece } from '../types'

// A wall piece by its registry id, for docs pages that reuse its demo and source.
export function pieceById(id: string): KitPiece {
  const piece = wallPieces.find(item => item.id === id)
  if (!piece) throw new Error(`No kit piece "${id}".`)
  return piece
}
