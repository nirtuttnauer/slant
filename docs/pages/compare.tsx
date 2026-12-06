import { pieceById } from '../pieces'
import type { DocPage } from '../types'

// Compare: one picture over another, with a seam to drag or move with the keys.
// The demo is the "Before / after" piece: a pixel hillside as a draft and as its render.
const page: DocPage = {
  piece: pieceById('before-after'),
  usage: `import { Compare } from '@tutn/slant'

// Uncontrolled: the seam starts at defaultValue (50 when left out). Each side
// fills the frame; size your images to it.
<Compare aspectRatio="3 / 2"
  before={<img src="/draft.png" alt="The draft, in flat greys" className="shot" />}
  after={<img src="/render.png" alt="The render, in colour" className="shot" />} />
// .shot { display: block; width: 100%; height: 100%; object-fit: cover; }

// Controlled, with captions of your own: they name the corner chips and the
// seam's value text ("60% Draft, 40% Render").
const [seam, setSeam] = useState(60)
<Compare value={seam} onValueChange={setSeam} beforeLabel="Draft" afterLabel="Render"
  label="Draft and render" aspectRatio="16 / 9" before={draft} after={render} />

// Stacked: before on top, the seam moved with Up and Down. No captions, and a
// bigger step for the arrows (Page Up and Page Down move ten of them).
<Compare orientation="vertical" captions={false} step={5} before={draft} after={render} />

// Frozen: the seam stays put and leaves the tab order.
<Compare disabled defaultValue={30} before={draft} after={render} />`,
  components: ['Compare'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the frame\'s root div, which sets --sl-compare-value (the seam\'s position, in percent) and aspect-ratio in its style. Your own pointer and mouse handlers run first; one that calls preventDefault on pointerdown keeps the seam from moving.' },
  ],
  keyboard: [
    { keys: '← / →', does: 'moves the seam a step the way the arrow points, under right-to-left too (horizontal)' },
    { keys: '↑ / ↓', does: 'grows or shrinks the before side a step (horizontal), or moves the seam up or down (vertical)' },
    { keys: 'Page Up / Page Down', does: 'moves ten steps, the way ↑ and ↓ do' },
    { keys: 'Home / End', does: 'shows all of the after side, or all of the before side' },
  ],
  a11y: [
    'The seam\'s grip is a focusable `slider` (`aria-valuemin` 0, `aria-valuemax` 100, `aria-orientation`), named by `label` ("Before and after" by default). Its `aria-valuetext` says how much of each side shows: "60% before, 40% after", or with your captions "60% Draft, 40% Render".',
    'Both sides stay in the accessibility tree, before then after, so give each image its own `alt`. The corner captions are hidden from assistive technology, since the value text names both sides.',
    'A press anywhere on the frame moves the seam there and puts focus on the grip, so the keys carry on from where the pointer left it. A press on the grip drags it from where it is.',
    'Disabled, the grip leaves the tab order with `aria-disabled`, and neither the keys nor the pointer move it.',
  ],
  related: ['slider', 'splitter', 'tilt-card'],
  notes: <>
    <p>The after side fills the frame and, without <code>aspectRatio</code>, sets its height; the before side lies over it, clipped at the seam with <code>clip-path</code>. Horizontally the before side keeps the inline start, so under <code>&lt;Slant dir="rtl"&gt;</code> it sits on the right and the seam measures from there; the pictures themselves never mirror. Each caption lives in its own side, so the seam covers it as it covers the side. Both sides are clipped to the frame's radius, but the frame clips nothing else, so the grip and its focus ring can overhang an edge.</p>
    <p>The position is a CSS variable set inline, so the server's first frame matches the browser's, and nothing animates: the seam follows the pointer and the keys directly. On a touch screen a vertical swipe still scrolls the page (<code>touch-action: pan-y</code>, <code>pan-x</code> when vertical), and a sideways one moves the seam.</p>
  </>,
}

export default page
