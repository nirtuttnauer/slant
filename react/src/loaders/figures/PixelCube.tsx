import type { CSSProperties } from 'react'

// Six faces, each a 3 × 3 grid of rounded pixels, folded into a turning cube.
const faces = [
  'translateZ(var(--half))',
  'rotateY(180deg) translateZ(var(--half))',
  'rotateY(90deg) translateZ(var(--half))',
  'rotateY(-90deg) translateZ(var(--half))',
  'rotateX(90deg) translateZ(var(--half))',
  'rotateX(-90deg) translateZ(var(--half))',
]

// <Loader variant="pixel-cube">: the figure alone; Loader draws the stage.
export function PixelCubeFigure() {
  return <div className="sl-ld-cube">
    {faces.map((face, f) => <div key={f} className="sl-ld-cube-face" style={{ '--face': face } as CSSProperties}>
      {Array.from({ length: 9 }, (_, p) => <span key={p} className="sl-ld-cube-pixel" style={{ '--i': f * 9 + p, '--p': p } as CSSProperties} />)}
    </div>)}
  </div>
}
