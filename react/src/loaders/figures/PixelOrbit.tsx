import type { CSSProperties } from 'react'

// Three rings of slanted pixels, 60° apart like an atom, circling a centre
// pixel at different speeds; the second ring turns the other way.
const rings = [
  { count: 6, radius: 96, tiltX: 70, tiltZ: 0, duration: 6, tone: 'accent' },
  { count: 6, radius: 96, tiltX: 70, tiltZ: 60, duration: 9, tone: 'muted', reverse: true },
  { count: 6, radius: 96, tiltX: 70, tiltZ: -60, duration: 13, tone: 'faint' },
]

// <Loader variant="pixel-orbit">: the figure alone; Loader draws the stage.
export function PixelOrbitFigure() {
  return <div className="sl-ld-orbit">
    <span className="sl-ld-orbit-core" />
    {rings.map((ring, r) => <div key={r} className="sl-ld-orbit-ring"
      style={{ '--tilt-x': `${ring.tiltX}deg`, '--tilt-z': `${ring.tiltZ}deg`, '--r': `${ring.radius}px` } as CSSProperties}>
      <div className={`sl-ld-orbit-spin sl-ld-tone-${ring.tone}${ring.reverse ? ' sl-ld-reverse' : ''}`} style={{ '--duration': `${ring.duration}s` } as CSSProperties}>
        {Array.from({ length: ring.count }, (_, k) => <span key={k} className="sl-ld-orbit-pixel"
          style={{ '--angle': `${(360 / ring.count) * k}deg` } as CSSProperties} />)}
      </div>
    </div>)}
  </div>
}
