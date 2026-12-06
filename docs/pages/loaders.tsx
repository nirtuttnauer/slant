import { Loader, loaderVariants } from '@tutn/slant'
import LoaderShowcase from '../../recipes/kit/loaders/LoaderShowcase'
import { loaderCopy } from '../../recipes/loaders/variants'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 160px), 1fr))', gap: 10, marginTop: 6 }

// The wall's Loader piece (a variant switch and pause), then all nine
// variants at a smaller size, each with its name and variant, paused and
// resumed with it.
function Demo() {
  return <LoaderShowcase>{running => <div style={grid}>
    {loaderVariants.map(variant => <div key={variant} id={variant} className="docs-loader">
      <div className="docs-loader-stage"><Loader variant={variant} running={running} /></div>
      <p><span style={{ color: 'var(--sl-text)' }}>{loaderCopy[variant].title}</span><br />{variant}</p>
    </div>)}
  </div>}</LoaderShowcase>
}

// Loaders: one component, Loader, drawing nine CSS 3D figures by variant.
const page: DocPage = {
  Demo,
  piece: pieceById('loader'),
  usage: `import { Loader, loaderVariants } from '@tutn/slant'

// A loader fills its parent, so give the parent a size.
<div style={{ height: 260 }}>
  <Loader variant="pixel-cube" />
</div>

// loaderVariants lists the nine, from 'pixel-cube' to 'squash-bounce'.
{loaderVariants.map(variant => <Loader key={variant} variant={variant} />)}

// running={false} freezes every animation at its current frame. The ref is
// the stage div, e.g. for an IntersectionObserver that pauses it off screen.
<Loader ref={stage} variant="scan-grid" running={visible && !paused} />

// A label makes it an image for screen readers; without one it is decorative.
<Loader variant="helix" label="Loading your workspace" />

// Without a variant it is a bare stage for a figure of your own.
<Loader><MyFigure /></Loader>`,
  components: ['Loader'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes reach the stage div, which the figure is drawn inside; children render after the figure.' },
  ],
  a11y: [
    'Decorative by default: the stage is `aria-hidden`, so say what is loading in text nearby.',
    'With `label` the stage is `role="img"` with that name. Give a label only when the loader is the one sign that something is happening.',
    'It is not a live region and announces nothing when it appears or stops; put the status text in one if it should be heard.',
    'Pass `running={false}` while the loader is off screen or the tab is hidden: every animation pauses at its frame (the stage carries `data-paused`).',
    'Inside a `<Slant>` root, `prefers-reduced-motion` stops every animation, and each figure rests in a composed still frame whatever `running` says.',
  ],
  related: ['progress', 'typing-dots', 'swiftui'],
  notes: <>
    <p>The figures are pure CSS 3D built from rounded, slanted pixels: no canvas, no WebGL, no images. They take their colours from the theme, so they change with it, and cost almost nothing while paused.</p>
    <p>The nine figures' own exports (<code>PixelCube</code>, <code>WaveGrid</code>, <code>PixelOrbit</code>, <code>Helix</code>, <code>StackFlip</code>, <code>PixelRing</code>, <code>StackDrop</code>, <code>ScanGrid</code> and <code>SquashBounce</code>) still work and render <code>&lt;Loader variant&gt;</code>, but they are deprecated and will go in a later release. Replace <code>&lt;Helix /&gt;</code> with <code>&lt;Loader variant="helix" /&gt;</code>.</p>
    <p>In SwiftUI, <code>SlantLoader(variant: .helix)</code> draws the same figures with Canvas and TimelineView; <code>SlantLoaderVariant</code> has the same nine cases.</p>
  </>,
}

export default page
