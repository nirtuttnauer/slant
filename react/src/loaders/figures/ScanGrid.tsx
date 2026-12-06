import type { CSSProperties } from 'react'

const size = 8

// <Loader variant="scan-grid">: an 8 × 8 grid on a tilted plane. A bar
// sweeps across it row by row, and each row lifts and lights as the bar
// passes, then settles. With motion off, the bar rests on row 3 with its
// neighbours half lit (--rest).
export function ScanGridFigure() {
  return <div className="sl-ld-scan">
    {Array.from({ length: size * size }, (_, index) => {
      const x = index % size, y = Math.floor(index / size)
      return <span key={index} className="sl-ld-scan-cell"
        style={{ '--x': x, '--y': y, '--rest': Math.max(0, 1 - Math.abs(y - 3) * 0.5) } as CSSProperties}>
        <i className="sl-ld-scan-pixel" />
      </span>
    })}
    <span className="sl-ld-scan-bar" />
  </div>
}
