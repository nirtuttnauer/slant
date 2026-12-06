import { useId, useState } from 'react'
import { Badge, Planet, Row, Stack, Switch, Text, type PlanetMarker } from '@tutn/slant'
import type { DocPage } from '../types'

// Edge regions; the tone is each region's status.
const regions: PlanetMarker[] = [
  { id: 'fra', label: 'Frankfurt', lat: 50.11, lon: 8.68 },
  { id: 'jnb', label: 'Johannesburg', lat: -26.2, lon: 28.05 },
  { id: 'tlv', label: 'Tel Aviv', lat: 32.09, lon: 34.78 },
  { id: 'iad', label: 'Virginia', lat: 38.95, lon: -77.45, tone: 'warning' },
  { id: 'sfo', label: 'San Francisco', lat: 37.77, lon: -122.42 },
  { id: 'gru', label: 'São Paulo', lat: -23.55, lon: -46.63 },
  { id: 'bom', label: 'Mumbai', lat: 19.08, lon: 72.88 },
  { id: 'sin', label: 'Singapore', lat: 1.35, lon: 103.82 },
  { id: 'nrt', label: 'Tokyo', lat: 35.68, lon: 139.69 },
  { id: 'syd', label: 'Sydney', lat: -33.87, lon: 151.21, tone: 'neutral' },
]
const status = { accent: 'Healthy', warning: 'Degraded', neutral: 'Planned', success: 'Healthy', danger: 'Down' } as const
const degrees = (value: number, positive: string, negative: string) => `${Math.abs(value).toFixed(2)}° ${value < 0 ? negative : positive}`

function Demo() {
  const [region, setRegion] = useState<string | null>('fra')
  const [spin, setSpin] = useState(true)
  const spinLabel = useId()
  const selected = regions.find(item => item.id === region)
  const tone = selected?.tone ?? 'accent'
  return <Row gap={28} align="center" justify="center">
    <Planet markers={regions} value={region} onValueChange={setRegion} spin={spin} size={300} label="Edge regions" />
    <Stack gap={12} style={{ minWidth: 190 }}>
      <Text variant="label">Region</Text>
      {selected ? <Stack gap={6}>
        <Row gap={8}><Text variant="title" as="span">{selected.label}</Text><Badge tone={tone}>{status[tone]}</Badge></Row>
        <Text variant="mono" muted>{degrees(selected.lat, 'N', 'S')}, {degrees(selected.lon, 'E', 'W')}</Text>
      </Stack> : <Text muted>None selected</Text>}
      <Row gap={10}>
        <Switch checked={spin} onCheckedChange={setSpin} size="sm" aria-labelledby={spinLabel} />
        <Text as="span" id={spinLabel} muted>Spin</Text>
      </Row>
      <Text variant="hint" style={{ maxWidth: 220 }}>Drag the globe, or focus it and use the arrow keys. Tab reaches the regions facing you; Enter selects one.</Text>
    </Stack>
  </Row>
}

// Planet: the world in slanted-pixel dots, with markers you can reach.
const page: DocPage = {
  Demo,
  usage: `import { Planet } from '@tutn/slant'

const regions = [
  { id: 'fra', label: 'Frankfurt', lat: 50.11, lon: 8.68 },
  { id: 'iad', label: 'Virginia', lat: 38.95, lon: -77.45, tone: 'warning' },
  { id: 'nrt', label: 'Tokyo', lat: 35.68, lon: 139.69 },
]

// Uncontrolled: the globe keeps its own rotation and selection.
<Planet markers={regions} defaultValue="fra" onValueChange={openRegion} label="Edge regions" />

// Controlled: you own the selection and where the globe faces.
const [region, setRegion] = useState<string | null>('fra')
const [rotation, setRotation] = useState({ lon: 10, lat: 20 })
<Planet markers={regions} value={region} onValueChange={setRegion}
  rotation={rotation} onRotationChange={setRotation} spin={false} label="Edge regions" />

// Smaller and finer, holding still.
<Planet size={200} resolution={2} running={false} label="Where we ship" />`,
  components: ['Planet'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, the globe group.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>The globe is one tab stop. Left and Right turn it 15° of longitude (swapped under RTL), Up and Down 10° of latitude, held within 70° of the equator, and Home turns it back to <code>defaultRotation</code>. Tab then moves through the markers facing you: focusing one turns the globe to face it, and Enter, Space or a click selects it. Markers on the far side are <code>hidden</code>, so they leave the tab order until the globe turns them round. A drag turns it too; a drag that ends on a marker does not select it.</p>

    <h3>Accessibility</h3>
    <p>The root is a <code>role="group"</code> with <code>aria-roledescription="globe"</code>, named by <code>label</code> and described by a hidden hint (<code>messages.globe</code> and <code>messages.globeHint</code>, so a root's <code>messages</code> translates both). Each marker is a button named by its label, with <code>aria-pressed</code> on the selected one; the tooltip that shows the hovered, focused or selected marker's label repeats that name and is hidden from screen readers. The dots are a decorative canvas.</p>

    <h3>Motion</h3>
    <p>With <code>spin</code>, the globe turns 6° a second while nobody drags it, hovers a marker or has focus inside it. The spin drifts the view without reporting it; turns from the keys, a drag or a focused marker go through <code>onRotationChange</code>, and glide over the slowest motion token. Off screen, in a hidden tab or with <code>running=&#123;false&#125;</code> no frame is drawn at all, and turns jump. Under reduced motion there is no spin and no gliding: the globe rests at <code>defaultRotation</code>, and the keys and a drag move it in steps.</p>

    <h3>Drawing</h3>
    <p>Dots sit on rows <code>resolution</code> degrees apart, each row's count following the cosine of its latitude so the poles don't bunch, projected orthographically and drawn as slanted pixels on a canvas sized for the screen's pixel ratio: land in <code>--sl-accent</code>, sea smaller in <code>--sl-line</code>, both fading toward the limb. The colours are read from the tokens and read again when the theme changes. The drawing never mirrors: under <code>dir="rtl"</code> the map keeps its orientation and only the arrow keys swap.</p>
    <p>The land comes from Natural Earth's 1:110m land polygons (public domain), packed into a 2° bitmask of about 2 KB by <code>scripts/build_land_mask.mjs</code>. For a field of pixels that follows the pointer instead, see <a href="/lab/slant/docs/pixel-field">Pixel field</a>.</p>
  </>,
}

export default page
