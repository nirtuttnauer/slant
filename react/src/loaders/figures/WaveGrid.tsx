import type { CSSProperties } from 'react'

const size = 7
const centre = (size - 1) / 2

// <Loader variant="wave-grid">: a 7 × 7 field of pixels on an isometric
// plane. Each pixel rises and falls on a radial wave; its distance from the
// centre sets the phase. Without motion, --rest holds a single frame of the wave.
export function WaveGridFigure() {
  const cells = Array.from({ length: size * size }, (_, index) => {
    const x = index % size, y = Math.floor(index / size)
    const distance = Math.hypot(x - centre, y - centre)
    return { x, y, distance: Math.round(distance * 100) / 100, rest: Math.round((Math.cos(distance * 1.1) + 1) * 11) }
  })
  return <div className="sl-ld-wave">
    {cells.map(({ x, y, distance, rest }) => <span key={`${x}-${y}`} className="sl-ld-wave-cell"
      style={{ '--x': x, '--y': y, '--d': distance, '--rest': `${rest}px` } as CSSProperties}>
      <span className="sl-ld-wave-tile" />
    </span>)}
  </div>
}
