import { useState } from 'react'
import { Button, ImageViewer, Row, Stack, Text, type ImageViewerImage } from '@tutn/slant'
import type { DocPage } from '../types'

// Landscapes in slanted pixels, drawn here as SVG data URIs, so the demo needs
// no network. Each pixel is a square on a 50-unit grid, leaning 9° like the
// TUTN mark, with a hairline of sky between neighbours. The colours are the
// pictures' own, the same in every theme.
const unit = 50
const lean = Math.round(Math.tan(Math.PI / 20) * (unit - 6) / 2 * 10) / 10
const pixel = ([column, row]: Cell) => `M${column * unit + 3 - lean} ${row * unit + 3}h${unit - 6}l${2 * lean} ${unit - 6}h${6 - unit}z`

type Cell = [number, number]
type Ridge = { color: string; base: number; amp: number; freq: number; phase?: number; pines?: boolean }
type Scene = { width: number; height: number; sky: [string, string]; sun?: { x: number; y: number; r: number; color: string }; stars?: Cell[]; ridges: Ridge[]; extra?: { color: string; cells: Cell[] }[] }

function draw({ width, height, sky, sun, stars = [], ridges, extra = [] }: Scene) {
  const columns = Math.ceil(width / unit), rows = Math.ceil(height / unit)
  const layers: { color: string; cells: Cell[] }[] = []
  if (sun) {
    const cells: Cell[] = []
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) if ((column + 0.5 - sun.x) ** 2 + (row + 0.5 - sun.y) ** 2 <= sun.r ** 2) cells.push([column, row])
    }
    layers.push({ color: sun.color, cells })
  }
  if (stars.length) layers.push({ color: '#e8edf7', cells: stars })
  for (const { color, base, amp, freq, phase = 0, pines } of ridges) {
    const cells: Cell[] = []
    for (let column = 0; column < columns; column++) {
      const height = Math.max(1, Math.round(base + amp * Math.sin(column * freq + phase)) + (pines ? [0, 1, 3, 1][column % 4] : 0))
      for (let up = 0; up < height; up++) cells.push([column, rows - 1 - up])
    }
    layers.push({ color, cells })
  }
  layers.push(...extra)
  const paths = layers.map(({ color, cells }) => `<path fill="${color}" d="${cells.map(pixel).join('')}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#sky)"/>${paths}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// The lighthouse: a striped tower on a cliff above the sea, its lamp lit.
const tower: Cell[] = [], stripes: Cell[] = []
for (let up = 0; up < 7; up++) for (const column of [4, 5]) (up % 2 ? stripes : tower).push([column, 12 - up])
const landscapes: ImageViewerImage[] = [
  {
    src: draw({ width: 1200, height: 800, sky: ['#f6b98f', '#f8e6c8'], sun: { x: 15.5, y: 10.5, r: 2.6, color: '#fff3d6' }, ridges: [
      { color: '#c98a8a', base: 5, amp: 2, freq: 0.35 },
      { color: '#6b4a5e', base: 3, amp: 1.5, freq: 0.5, phase: 1 },
    ] }),
    alt: 'Dawn: a pale sun rising between two rows of slanted-pixel hills, rose in the distance and plum in front',
    caption: 'Dawn', width: 1200, height: 800,
  },
  {
    src: draw({ width: 1200, height: 800, sky: ['#9fd3e6', '#e4f2f2'], sun: { x: 19.5, y: 3.5, r: 2, color: '#fff8dc' }, ridges: [
      { color: '#e2b573', base: 4, amp: 1.5, freq: 0.25 },
      { color: '#c98b4a', base: 2, amp: 1.5, freq: 0.3, phase: 2 },
    ] }),
    alt: 'Noon in the desert: a white sun high over two rows of orange dunes in slanted pixels',
    caption: 'Noon', width: 1200, height: 800,
  },
  {
    src: draw({ width: 1200, height: 800, sky: ['#c9d1cc', '#eef1ee'], ridges: [
      { color: '#a9b9ae', base: 5, amp: 1, freq: 0.4, pines: true },
      { color: '#4f6443', base: 2, amp: 1, freq: 0.6, phase: 2, pines: true },
    ] }),
    alt: 'A misty morning: two rows of pine-like slanted-pixel peaks, pale green in the fog and dark green in front',
    caption: 'Fog', width: 1200, height: 800,
  },
  {
    src: draw({ width: 1200, height: 800, sky: ['#0e1a33', '#22365f'], sun: { x: 5.5, y: 4, r: 1.8, color: '#e8edf7' },
      stars: [[2, 1], [10, 2], [14, 1], [18, 3], [21, 1], [12, 5], [16, 6], [22, 5]], ridges: [
        { color: '#2f4370', base: 4, amp: 2, freq: 0.3, phase: 3 },
        { color: '#121b30', base: 2, amp: 1, freq: 0.45 },
      ] }),
    alt: 'Night: a white moon and scattered stars over dark blue hills of slanted pixels',
    caption: 'Night', width: 1200, height: 800,
  },
]
const lighthouse: ImageViewerImage = {
  src: draw({ width: 800, height: 1000, sky: ['#3b2a4d', '#f0957a'], stars: [[1, 1], [8, 2], [13, 1], [11, 4]], ridges: [
    { color: '#2b3a55', base: 3, amp: 0, freq: 0 },
  ], extra: [
    { color: '#241b26', cells: Array.from({ length: 8 }, (_, column) => Array.from({ length: 4 }, (_, up): Cell => [column, 16 - up])).flat() },
    { color: '#f4f4ef', cells: tower },
    { color: '#c2412d', cells: stripes },
    { color: '#ffd36b', cells: [[4, 5], [5, 5]] },
  ] }),
  alt: 'Dusk: a striped lighthouse of slanted pixels on a dark cliff above the sea, its lamp lit against a violet and coral sky',
  caption: 'Lighthouse', width: 800, height: 1000,
}

// A gallery that opens the viewer, and a viewer opened from a button of the page's own.
function Demo() {
  const [open, setOpen] = useState(false)
  return <Stack gap={14}>
    <ImageViewer label="Pixel landscapes" images={landscapes} style={{ maxWidth: 520 }} />
    <Row>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>View the lighthouse</Button>
      <ImageViewer label="Lighthouse" images={[lighthouse]} gallery={false} open={open} onOpenChange={setOpen} />
    </Row>
    <Text variant="hint">Open an image, then step with the arrow keys, zoom with + and − or a double-click, and drag to pan.</Text>
  </Stack>
}

// Image viewer: a lightbox on Dialog that opens from a thumbnail, zooms and steps.
const page: DocPage = {
  Demo,
  usage: `import { ImageViewer, type ImageViewerImage } from '@tutn/slant'

const shots: ImageViewerImage[] = [
  { src: '/shots/tasks.png', thumbnail: '/shots/tasks-small.png', alt: 'The task list in Moon', caption: 'Moon', width: 2400, height: 1600 },
  { src: '/shots/board.png', alt: 'The board view in Paper', caption: 'Paper' },
]

// A gallery of thumbnails; each opens the viewer at its image. It keeps its
// own open state and index.
<ImageViewer label="Release shots" images={shots} />

// Opened from your own trigger: hide the gallery and control it.
const [open, setOpen] = useState(false)
const [index, setIndex] = useState(0)
<Button aria-haspopup="dialog" onClick={() => setOpen(true)}>View shots</Button>
<ImageViewer images={shots} gallery={false} open={open} onOpenChange={setOpen}
  index={index} onIndexChange={setIndex} />

// Size the thumbnails with a custom property.
<ImageViewer images={shots} style={{ '--sl-image-viewer-thumb-size': '140px' } as CSSProperties} />`,
  components: ['ImageViewer'],
  props: [
    { name: 'ImageViewerImage', type: '{ src: string; alt: string; caption?: ReactNode; thumbnail?: string; width?: number; height?: number }', description: 'One image. alt names its thumbnail and is the viewer image’s alt text; caption shows under it in the viewer and names its figure; thumbnail is a smaller file for the gallery (src otherwise); width and height, its size in pixels, let the viewer lay it out before it loads.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root div, which holds the gallery and the viewer’s <dialog>.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>In the gallery, Tab reaches each thumbnail; Enter or Space opens the viewer at its image.</li>
      <li>In the viewer, ArrowLeft and ArrowRight step to the previous and next image while it fits the screen (swapped in right-to-left text); zoomed, the four arrows pan instead. PageUp and PageDown always step, and Home and End go to the first and last image. The ends don’t wrap.</li>
      <li><kbd>+</kbd> (or <kbd>=</kbd>) zooms in and <kbd>-</kbd> zooms out through fit, 1.5×, 2×, 3× and on to <code>maxZoom</code> (4×); <kbd>0</kbd> fits the image to the screen again. Stepping to another image starts it at fit.</li>
      <li>Escape closes the viewer. Tab moves through the toolbar and the image, and stays inside.</li>
    </ul>
    <h3>Pointer</h3>
    <p>A double-click toggles between fit and 2× at the pointer. Ctrl+wheel (⌘+wheel on a Mac), and a trackpad pinch, which arrives as one, zoom at the pointer, and the page’s own zoom stays out of it. While zoomed, dragging pans the image (the cursor shows a hand), as does a plain wheel or a two-finger scroll; the pan stops at the picture’s edges.</p>
    <h3>Accessibility</h3>
    <p>The gallery is a list named by <code>label</code> (the root’s <code>messages.images</code>, "Images", by default). Each thumbnail is a button named by its image’s <code>alt</code>, with <code>aria-haspopup="dialog"</code>. The viewer is a <a href="/lab/slant/docs/dialog">Dialog</a> named by the same <code>label</code>: modal, with the page inert behind it. On opening, focus goes to the image’s figure, which the caption names and the keys act on; on closing it returns to the thumbnail that opened it, or to the page’s own trigger. The position (“2 of 5”) sits in a polite live region that also reads the new image’s alt text, so stepping is announced. The toolbar’s buttons (previous, next, zoom out, zoom in, fit, close) are named from the root’s messages and stay focusable when they can’t act, marked <code>aria-disabled</code>, so stepping to the last image never drops focus. A single image has no stepping buttons and no position.</p>
    <h3>Behaviour</h3>
    <p>The image grows out of its thumbnail to its place in the viewer, and shrinks back into the thumbnail of the image on screen when the viewer closes, if that thumbnail is in view; otherwise it fades. Under reduced motion it only fades. Only the image moves, through Web Animations, never the dialog, so a menu or tooltip opened inside still lands in place. The image is drawn whole (<code>object-fit: contain</code>) and never enlarged past its own size at fit. The images either side of the current one load while it is shown, so stepping finds them ready. With <code>gallery={'{false}'}</code> nothing renders but the viewer: open it through <code>open</code> and <code>index</code>. Uncontrolled, it keeps its own state from <code>defaultOpen</code> and <code>defaultIndex</code>.</p>
  </>,
}

export default page
