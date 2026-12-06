import { useId, useState } from 'react'
import { Badge, Pixel, Row, Stack, Switch, Text, TiltCard } from '@tutn/slant'
import type { DocPage } from '../types'

// Four pixels fading off, as in the TUTN mark.
const trail = [{ id: 'a', opacity: 1 }, { id: 'b', opacity: 0.7 }, { id: 'c', opacity: 0.45 }, { id: 'd', opacity: 0.25 }]

function Demo() {
  const [tilt, setTilt] = useState(true)
  const switchLabel = useId()
  return <Stack gap={18}>
    <Row justify="between">
      <Text muted>Move a mouse or trackpad over the cards.</Text>
      <Row gap={10}>
        <Text as="span" variant="hint" id={switchLabel}>Tilt</Text>
        <Switch size="sm" checked={tilt} onCheckedChange={setTilt} aria-labelledby={switchLabel} />
      </Row>
    </Row>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, padding: '4px 0 8px' }}>
      <TiltCard disabled={!tilt}>
        <Stack gap={14}>
          <TiltCard.Layer depth={32}>
            <Row gap={7} aria-hidden="true">{trail.map(pixel => <Pixel key={pixel.id} size={12} style={{ opacity: pixel.opacity }} />)}</Row>
          </TiltCard.Layer>
          <TiltCard.Layer depth={14}>
            <Text variant="title">Slant 0.5</Text>
          </TiltCard.Layer>
          <Text muted>Pixel and motion: pieces that pause off screen and rest under reduced motion.</Text>
          <TiltCard.Layer depth={22}>
            <Badge tone="accent" pixel>New</Badge>
          </TiltCard.Layer>
        </Stack>
      </TiltCard>
      <TiltCard disabled={!tilt} max={4} scale={1} glare={false}>
        <Stack gap={14}>
          <Text variant="label" muted>Quieter</Text>
          <TiltCard.Layer depth={10}>
            <Text variant="title">A smaller lean</Text>
          </TiltCard.Layer>
          <Text muted>At most 4 degrees, no growth and no light: a hint of depth for a busier page.</Text>
        </Stack>
      </TiltCard>
    </div>
    <Text variant="hint">On a touch screen, under reduced motion or with Tilt off, both are plain flat cards, and keyboard focus never moves them.</Text>
  </Stack>
}

// Tilt card: a card that leans toward the pointer, with layers that lift by depth.
const page: DocPage = {
  Demo,
  usage: `import { TiltCard } from '@tutn/slant'

<TiltCard>
  <TiltCard.Layer depth={32}><Logo /></TiltCard.Layer>
  <TiltCard.Layer depth={12}><h3>Slant 0.5</h3></TiltCard.Layer>
  <p>Content without a layer stays on the surface.</p>
</TiltCard>

// A smaller lean, no growth, no light.
<TiltCard max={4} scale={1} glare={false}>…</TiltCard>

// Flat and still, for a card in a dense grid or while it is being edited.
<TiltCard disabled>…</TiltCard>`,
  components: ['TiltCard'],
  props: [
    { name: 'TiltCard.Layer depth', type: 'number', default: '20', description: 'How far the layer lifts off the card while it leans, in pixels. About 6 to 36 reads well; text is best at 12 or under.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on each part\'s own div: the card, and each TiltCard.Layer.' },
  ],
  notes: <>
    <p>The card is a raised surface (the theme's surface, a hairline border, the large radius and the medium shadow) with your content inside. While a mouse or trackpad pointer is over it, the side under the pointer lifts toward the viewer, up to <code>max</code> degrees at the edges, the card grows by <code>scale</code>, a soft light follows the pointer, and each <code>TiltCard.Layer</code> rises <code>depth</code> pixels off the surface, shifting a little against the lean. When the pointer leaves it eases back flat; at rest everything sits flat, so text stays crisp.</p>
    <p>The pointer sets four custom properties on the card, once a frame at most: <code>--sl-tilt-x</code> and <code>--sl-tilt-y</code> (the turn about each axis, in degrees) and <code>--sl-glare-x</code> and <code>--sl-glare-y</code> (the light's position, in percent), and the card carries <code>data-active</code> while it leans. Your own styles can read them too. Put layers inside the card directly or inside other layers: an element between them without <code>transform-style: preserve-3d</code> flattens the depth (the shift against the lean still shows). The card doesn't clip its content, because clipping would flatten it too, so leave layers room to move.</p>
    <h3>Accessibility and motion</h3>
    <p>The effect is decoration, so nothing depends on it. On a touch screen or a pen without hover (<code>(hover: hover) and (pointer: fine)</code> false), under <code>prefers-reduced-motion</code>, and with <code>disabled</code>, the pointer does nothing: no properties, no <code>data-active</code>, a flat card. Keyboard focus inside never moves it, and the card adds no role or tab stop of its own; the content keeps its own semantics. It runs only while hovered, so there is nothing to pause off screen. For a still surface, see <a href="/lab/slant/docs/layout">Card</a>.</p>
  </>,
}

export default page
