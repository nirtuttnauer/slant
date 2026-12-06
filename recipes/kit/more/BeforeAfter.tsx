import { useState } from 'react'
import { Button, Compare, Row, Stack, Text, UndoIcon, VisuallyHidden } from '@tutn/slant'

type Kind = 'cloud' | 'sun' | 'far' | 'near' | 'crown' | 'trunk' | 'flower'
type Cell = { x: number; y: number; kind: Kind }

// One landscape, 24 slanted pixels across and 14 down. The SwiftUI twin
// builds its scene from the same numbers.
const columns = 24
const rows = 14
// Each column's far and near hill tops, in rows from the top; the near hill runs to the bottom.
const far = [8, 7, 7, 6, 6, 6, 7, 7, 8, 8, 8, 7, 7, 6, 5, 5, 5, 6, 6, 7, 7, 8, 8, 8]
const near = [10, 10, 10, 10, 9, 9, 9, 10, 10, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 10, 10, 10, 11]
const sun = { x: 18, y: 3 }
const clouds = [[3, 2], [4, 2], [5, 2], [6, 2], [4, 1], [5, 1], [10, 4], [11, 4], [12, 4], [11, 3]]
// Trees stand on the near hill: a trunk and a crown of four.
const trees = [2, 6, 20]
const flowers = [[4, 12], [9, 13], [13, 12], [16, 13], [22, 12]]

// Every lit pixel, later layers over earlier ones: the hills, the sun (a
// diamond of 13), the clouds, the trees, the flowers. The sky is the ground.
const scene: Cell[] = (() => {
  const cells = new Map<string, Cell>()
  const put = (x: number, y: number, kind: Kind) => cells.set(`${x},${y}`, { x, y, kind })
  for (let x = 0; x < columns; x++) {
    for (let y = far[x]; y < near[x]; y++) put(x, y, 'far')
    for (let y = near[x]; y < rows; y++) put(x, y, 'near')
  }
  for (let y = sun.y - 2; y <= sun.y + 2; y++) {
    for (let x = sun.x - 2; x <= sun.x + 2; x++) if (Math.abs(x - sun.x) + Math.abs(y - sun.y) <= 2) put(x, y, 'sun')
  }
  for (const [x, y] of clouds) put(x, y, 'cloud')
  for (const x of trees) {
    const top = near[x]
    put(x, top - 1, 'trunk')
    for (const [dx, dy] of [[-1, 2], [0, 2], [1, 2], [0, 3]]) put(x + dx, top - dy, 'crown')
  }
  for (const [x, y] of flowers) put(x, y, 'flower')
  return [...cells.values()]
})()

// The scene in one look: the draft in pencil greys, or the render in the
// theme's chart colours. Only the stylesheet tells them apart.
function Scene({ look }: { look: 'draft' | 'render' }) {
  return <svg className="rc-ba-scene" data-look={look} viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="xMidYMid slice"
    role="img" aria-label={look === 'draft' ? 'The draft: a hillside with trees under the sun, in flat greys' : 'The render: the same hillside in colour'}>
    <rect className="rc-ba-sky" width={columns} height={rows} />
    {scene.map(cell => <rect key={`${cell.x},${cell.y}`} className="rc-ba-px" data-kind={cell.kind}
      x={cell.x + 0.08} y={cell.y + 0.08} width={0.84} height={0.84} rx={0.2} />)}
  </svg>
}

const middle = 50

// A draft and its render, one over the other. Drag the seam, press anywhere
// on the picture, or focus the grip and use the arrow keys, Page Up and Page
// Down, Home and End. Reset puts the seam back in the middle.
export default function BeforeAfter() {
  const [value, setValue] = useState(middle)
  const [status, setStatus] = useState('')
  const shown = Math.round(value)
  const move = (next: number) => { setValue(next); setStatus('') }
  const reset = () => {
    if (value === middle) return
    setValue(middle)
    setStatus('Seam back in the middle.')
  }

  return <Stack gap={12}>
    <Compare className="rc-ba" value={value} onValueChange={move} label="Draft and render" beforeLabel="Draft" afterLabel="Render"
      aspectRatio={`${columns} / ${rows}`} before={<Scene look="draft" />} after={<Scene look="render" />} />
    <Row justify="between" gap={8} wrap={false}>
      <Text variant="mono" muted>Draft {shown}% · Render {100 - shown}%</Text>
      <Button size="sm" variant="ghost" aria-disabled={value === middle} onClick={reset}><UndoIcon />Reset</Button>
    </Row>
    <VisuallyHidden aria-live="polite">{status}</VisuallyHidden>
  </Stack>
}
