import { useState, type CSSProperties } from 'react'
import { BrandField, Row, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const charcoal = {
  '--sl-bg': '#111113',
  '--sl-text': '#f1f1f3',
  '--sl-brand-field-height': '26rem',
} as CSSProperties

function Demo() {
  const [guides, setGuides] = useState(true)
  return <Stack gap={20}>
    <BrandField guides={guides} style={charcoal} />
    <Row justify="between">
      <Text variant="hint">Quiet Mark: an embossed Slant pixel with construction lines fading into charcoal.</Text>
      <Row gap={8}>
        <Text as="span" variant="hint">Guides</Text>
        <Switch size="sm" checked={guides} onCheckedChange={setGuides} aria-label="Construction guides" />
      </Row>
    </Row>
    <BrandField guides={guides} style={{ height: 240 }} />
    <Text variant="hint">The second field follows the current Slant theme, including Paper.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { BrandField } from '@tutn/slant'

// A quiet closing surface, using the current theme.
<BrandField />

// Keep only the embossed pixel.
<BrandField guides={false} />

// Quiet Mark: a charcoal field with a larger mark.
<BrandField className="quiet-mark" />

.quiet-mark {
  --sl-bg: #111113;
  --sl-text: #f1f1f3;
  --sl-brand-field-height: 28rem;
  --sl-brand-field-mark-size: 80px;
}

// Only name the artwork when the image itself matters to the page.
<BrandField label="An embossed Slant pixel and its construction lines" />`,
  components: ['BrandField'],
  props: [
    { name: '…rest', type: "Omit<HTMLAttributes<HTMLDivElement>, 'children'>", description: 'className, style, attributes and the ref go on the root div. Keep page content in sibling elements.' },
  ],
  notes: <>
    <h3>A quiet closing surface</h3>
    <p>BrandField draws Slant's slanted pixel with faint horizontal, vertical and diagonal construction lines. Quiet Mark pairs it with a charcoal background. Use it beneath footer links, after a section, or as a standalone brand illustration. It is a separate decorative surface; headings and links belong beside it.</p>
    <h3>Colour and sizing</h3>
    <p>The field uses <code>--sl-bg</code> and <code>--sl-text</code> from its theme. Set them on the component for a custom surface. <code>--sl-brand-field-height</code> defaults to <code>24rem</code>, and <code>--sl-brand-field-mark-size</code> defaults to <code>72px</code>. A regular CSS height also works. On narrow screens the outer lines crop while the central mark keeps its size.</p>
    <h3>Guides and accessibility</h3>
    <p>Set <code>guides={'{false}'}</code> to show the embossed mark alone. The artwork is hidden from screen readers by default and contains no focusable elements. A <code>label</code> exposes it as a named image when needed.</p>
    <h3>Motion</h3>
    <p>The field is still: there is no pointer tracking, automatic animation or reduced-motion alternative to configure.</p>
  </>,
  a11y: [
    'Decorative and aria-hidden by default; label gives the artwork role="img" and an accessible name.',
    'No keyboard interaction or automatic motion. Keep interactive content outside the decorative field.',
  ],
  related: ['gradient', 'pixel-field', 'theming'],
}

export default page
