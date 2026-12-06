import type { CSSProperties } from 'react'

// Four slanted pixels stacked in depth. The front one flips up and over to the
// back while the rest step forward, like a shuffled deck. Each card starts a
// quarter-cycle apart; --p is its resting depth when motion is off.
const cards = [0, 3, 2, 1]

// <Loader variant="stack-flip">: the figure alone; Loader draws the stage.
export function StackFlipFigure() {
  return <div className="sl-ld-stack">
    {cards.map((position, k) => <span key={k} className="sl-ld-stack-card" style={{ '--k': k, '--p': position } as CSSProperties}>
      <span className="sl-ld-stack-face" />
    </span>)}
  </div>
}
