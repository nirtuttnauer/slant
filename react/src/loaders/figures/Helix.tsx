import type { CSSProperties } from 'react'

const levels = 18

// <Loader variant="helix">: a double helix. Each level is a rung with one
// pixel per strand, turned a little further than the level above. The whole
// column spins.
export function HelixFigure() {
  return <div className="sl-ld-helix">
    {Array.from({ length: levels }, (_, i) => <div key={i} className="sl-ld-helix-level" style={{ '--i': i } as CSSProperties}>
      <span className="sl-ld-helix-rung" />
      <span className="sl-ld-helix-pixel sl-ld-strand-a" />
      <span className="sl-ld-helix-pixel sl-ld-strand-b" />
    </div>)}
  </div>
}
