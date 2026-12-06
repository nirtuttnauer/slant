import type { CSSProperties } from 'react'

// Columns the four pixels land in, in drop order.
const columns = [1, 3, 0, 2]

// <Loader variant="stack-drop">: slanted pixels drop one by one into a
// shallow well, like a falling-block game. When the row is full it flashes
// and clears, and the next round starts. Each pixel has its own keyframes
// (sl-ld-drop-0 … 3) on a shared 3.2s clock; with motion off the full row
// rests in the well.
export function StackDropFigure() {
  return <div className="sl-ld-well">
    <span className="sl-ld-well-wall sl-ld-left" />
    <span className="sl-ld-well-wall sl-ld-right" />
    <span className="sl-ld-well-floor" />
    {columns.map((column, k) => <span key={k} className="sl-ld-drop" style={{ '--c': column, '--k': k } as CSSProperties}>
      <i className="sl-ld-drop-pixel" />
    </span>)}
  </div>
}
