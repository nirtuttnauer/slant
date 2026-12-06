import { useState, type CSSProperties } from 'react'
import { Button, Gradient, Row, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const variants = [
  { value: 'columns', label: 'Columns' },
  { value: 'glow', label: 'Glow' },
  { value: 'horizon', label: 'Horizon' },
  { value: 'ribbon', label: 'Ribbon' },
] as const

const blueHour: CSSProperties = {
  background: 'var(--sl-bg)',
  '--sl-bg': '#03070c',
  '--sl-gradient-color': '#2589ff',
  '--sl-gradient-highlight': '#d0e6ff',
  '--sl-gradient-height': '24rem',
} as CSSProperties

const dusk: CSSProperties = {
  background: 'var(--sl-bg)',
  '--sl-bg': '#19181a',
  '--sl-gradient-color': '#d17e74',
  '--sl-gradient-secondary': '#5f4f6d',
  '--sl-gradient-highlight': '#ffeadf',
  '--sl-gradient-height': '22rem',
} as CSSProperties

function Demo() {
  const [grain, setGrain] = useState(true)
  const [guides, setGuides] = useState(true)
  const [running, setRunning] = useState(true)
  return <Stack gap={20}>
    <Stack gap={8}>
      <Gradient variant="ribbon" grain={grain} running={running} style={dusk} />
      <Text variant="hint">Dusk: a rolling coral surface, an indigo underfold and a moving pale rim.</Text>
    </Stack>
    <Row gap={16}>
      <Row gap={8}>
        <Text as="span" variant="hint">Grain</Text>
        <Switch size="sm" checked={grain} onCheckedChange={setGrain} aria-label="Grain" />
      </Row>
      <Row gap={8}>
        <Text as="span" variant="hint">Guides</Text>
        <Switch size="sm" checked={guides} onCheckedChange={setGuides} aria-label="Column guides" />
      </Row>
      <Button size="sm" aria-pressed={!running} onClick={() => setRunning(value => !value)}>{running ? 'Pause animation' : 'Play animation'}</Button>
    </Row>
    <Stack gap={8}>
      <Gradient grain={grain} guides={guides} running={running} style={blueHour} />
      <Text variant="hint">Blue Hour: blue light rising through stepped columns.</Text>
    </Stack>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 16 }}>
      {variants.map(variant => <Stack key={variant.value} gap={8}>
        <Gradient variant={variant.value} grain={grain} guides={guides} running={running} style={{ height: 160 }} />
        <Text variant="hint">{variant.label}</Text>
      </Stack>)}
    </div>
    <Text variant="hint">The four samples use the current Slant theme. Change the theme to see their colours follow it.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { useState } from 'react'
import { Button, Gradient } from '@tutn/slant'

// Stepped columns, using the current theme's colours.
<Gradient />

// Two softer shapes for section backgrounds and footers.
<Gradient variant="glow" />
<Gradient variant="horizon" />

// An undulating ribbon with a second colour along its edge.
<Gradient variant="ribbon" />

// A smooth field, without the texture or column guides.
<Gradient grain={false} guides={false} />

// Pause at the current frame, then resume from the same point.
const [running, setRunning] = useState(true)
<Button aria-pressed={!running} onClick={() => setRunning(value => !value)}>
  {running ? 'Pause animation' : 'Play animation'}
</Button>
<Gradient running={running} />

// Blue Hour. These variables stay local to the artwork.
<Gradient className="blue-hour-gradient" />

.blue-hour-gradient {
  --sl-bg: #03070c;
  --sl-gradient-color: #2589ff;
  --sl-gradient-highlight: #d0e6ff;
  --sl-gradient-height: 22rem;
  --sl-gradient-grain-opacity: .28;
  --sl-gradient-duration: 12s;
}

// Dusk: warm light with an indigo edge.
<Gradient variant="ribbon" className="dusk-gradient" />

.dusk-gradient {
  --sl-bg: #19181a;
  --sl-gradient-color: #d17e74;
  --sl-gradient-secondary: #5f4f6d;
  --sl-gradient-highlight: #ffeadf;
  --sl-gradient-duration: 6s;
}

// Only name the artwork when the picture itself matters to the page.
<Gradient label="Blue light rising through seven stepped columns" />`,
  components: ['Gradient'],
  props: [
    { name: '…rest', type: "Omit<HTMLAttributes<HTMLDivElement>, 'children'>", description: 'className, style, other attributes and the ref go on the root div. Put page content beside the artwork, not inside it.' },
  ],
  notes: <>
    <h3>Variants</h3>
    <p><code>columns</code> builds a stepped silhouette with the highest light in the centre. <code>glow</code> spreads the light into a soft pool, and <code>horizon</code> keeps a narrow band near the bottom edge. <code>ribbon</code> rolls a shaded surface: its crest changes shape, a darker fold opens beneath it, and pale light slides over the rim. Each shape can keep its fine grain or become smooth with <code>grain={'{false}'}</code>. <code>guides</code> controls the dotted dividers on columns; it has no effect on the other variants. Blue Hour and Dusk are example palettes you can recreate with the variables below.</p>
    <h3>Colour and sizing</h3>
    <p>The field fills its container's width and is <code>20rem</code> tall by default. Set <code>--sl-gradient-height</code> or a regular CSS height to fit a section. <code>--sl-gradient-color</code> defaults to <code>--sl-accent</code>, <code>--sl-gradient-highlight</code> to <code>--sl-text</code>, and the background reads <code>--sl-bg</code>. The ribbon's second colour uses <code>--sl-gradient-secondary</code>, defaulting to <code>--sl-muted</code>. Set those variables on the component for a custom palette. <code>--sl-gradient-grain-opacity</code> adjusts the texture, from 0 to 1, with a default of .28.</p>
    <h3>Content and accessibility</h3>
    <p>The gradient is a separate decorative surface: it has no children, takes no focus and is hidden from screen readers. A <code>label</code> exposes it as a named image. Keep headings, links and other content in a sibling element, and check their contrast if you position them over the light.</p>
    <h3>Motion</h3>
    <p>All four variants move slowly while <code>running</code> is true, the default. Set <code>running={'{false}'}</code> to freeze the current frame; resuming continues from that point. The animation also pauses automatically off screen and in a hidden tab. Under <code>prefers-reduced-motion</code> the field holds a static composition.</p>
    <p>Set <code>--sl-gradient-duration</code> to change the loop's pace. Columns, glow and horizon default to <code>12s</code>; ribbon defaults to <code>6s</code>. Fine grain shifts subtly as the light moves. Provide a pause button near a long-lived animated field, as in the demo. One state value can pause every gradient in a composition.</p>
    <p>The ribbon uses a small WebGL renderer with bounded resolution. Its CSS artwork remains visible before hydration, with reduced motion, or when a graphics context is unavailable or lost. No video, image download or animation library is needed.</p>
  </>,
  a11y: [
    'Decorative and aria-hidden by default; label gives the artwork role="img" and an accessible name.',
    'The artwork takes no focus. Expose a nearby pause button for its automatic motion; running=false freezes the current frame.',
    'Animation pauses off screen and in hidden tabs. Reduced motion displays a static composition.',
  ],
  related: ['pixel-field', 'theming', 'style'],
}

export default page
