import { useState } from 'react'
import { Button, PixelField, Row, Segmented, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const shapes = [{ value: 'pixel', label: 'Pixel' }, { value: 'line', label: 'Line' }, { value: 'cross', label: 'Cross' }] as const
const variants = [{ value: 'plane', label: 'Plane' }, { value: 'flat', label: 'Flat' }] as const
type Shape = typeof shapes[number]['value']
type Variant = typeof variants[number]['value']

// One field, its shape and variant switched, with a pause. The plane is the
// home page's 12 × 12; the flat field is a wider strip, so it stays short.
function Demo() {
  const [shape, setShape] = useState<Shape>('pixel')
  const [variant, setVariant] = useState<Variant>('plane')
  const [running, setRunning] = useState(true)
  const plane = variant === 'plane'
  return <Stack gap={14}>
    <PixelField shape={shape} variant={variant} running={running} columns={plane ? 12 : 24} rows={plane ? 12 : 8}
      style={{ width: '100%', maxWidth: plane ? 440 : undefined, marginInline: 'auto', cursor: 'crosshair' }} />
    <Row justify="between">
      <Row>
        <Segmented options={shapes} value={shape} onValueChange={setShape} label="Shape" size="sm" />
        <Segmented options={variants} value={variant} onValueChange={setVariant} label="Variant" size="sm" />
      </Row>
      <Button size="sm" aria-pressed={!running} onClick={() => setRunning(value => !value)}>{running ? 'Pause' : 'Play'}</Button>
    </Row>
    <Text variant="hint">Move the pointer over the field, then press it. With reduced motion on, it rests in a still frame instead.</Text>
  </Stack>
}

// PixelField: the home page's hero art as a component.
const page: DocPage = {
  Demo,
  usage: `import { PixelField } from '@tutn/slant'

// TUTN's home page hero: 12 × 12 slanted pixels on a tilted plane. The field
// fills its container's width; give it a height to frame it.
<PixelField style={{ height: 420 }} />

// A flat strip of crosses that ignores presses.
<PixelField variant="flat" shape="cross" columns={24} rows={6} ripple={false} />

// A wider light, and held still while a dialog is open.
<PixelField reach={0.35} running={!dialogOpen} />

// Named for screen readers; without a label it is decorative (aria-hidden).
<PixelField label="A field of slanted pixels that light up under the pointer" />

/* In your own colours: the field reads only tokens, so set them on the Slant
   root around it. Rules outside a layer beat Slant's, so no !important. */
.hero-field { --sl-accent: var(--brand); --sl-text: var(--ink); --sl-bg: var(--page); }
/* How far a lit pixel rises off the plane (44px by default). */
.hero-field { --sl-pixel-field-depth: 32px; }`,
  components: ['PixelField'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root div.' },
  ],
  notes: <>
    <p>A slow wave runs through the field along its diagonals. Cells near the pointer lift and take the accent, the nearest the most, within <code>reach</code> (a fraction of the field's width); a press sends a ripple out from where it lands, and on a touch screen a tap does the same. Resting cells are the text colour mixed faintly into the background, so the field sits quietly on any of the four themes, Paper included.</p>
    <h3>Motion</h3>
    <p>The field animates only while it is on screen, the tab is visible and <code>running</code> is true; the root then carries <code>data-running</code>. Otherwise the wave pauses where it is and the light eases out. The pointer is measured once and measured again after a scroll or resize, and the light is repainted at most once a frame. Under <code>prefers-reduced-motion</code> there is no wave, no light and no ripple: the field rests in a composed frame, one soft band of partly lit pixels across its middle diagonal.</p>
    <h3>Accessibility</h3>
    <p>The field is decoration: it is <code>aria-hidden</code>, takes no focus and has no keyboard behaviour, and nothing in it carries information. Given a <code>label</code> it becomes <code>role="img"</code> with that name, for a page where the picture itself matters.</p>
    <h3>Sizing</h3>
    <p>The field fills its container's width and each cell is square, so the flat variant is as tall as its rows. The plane variant draws inside that same box, tilted, at 70% of the width; set a height on the root to frame it, and <code>.sl-pixel-field-plane</code>'s width to scale the plane. For loading states, see the <a href="/lab/slant/docs/loaders">loaders</a>.</p>
  </>,
}

export default page
