import type { CSSProperties } from 'react'

const count = 12

// <Loader variant="pixel-ring">: twelve slanted pixels on a tilted ring. A
// bright head sweeps around it and leaves a fading trail; each pixel lifts off
// the ring as the head passes. With motion off, --rest holds one frame of the trail.
export function PixelRingFigure() {
  return <div className="sl-ld-ring">
    {Array.from({ length: count }, (_, i) => <span key={i} className="sl-ld-ring-slot"
      style={{ '--a': `${(360 / count) * i}deg`, '--i': i, '--rest': (1 - i / count).toFixed(2) } as CSSProperties}>
      <i className="sl-ld-ring-pixel" />
    </span>)}
  </div>
}
