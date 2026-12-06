import { useState } from 'react'
import { Button, Gradient, Pixel, Row, Stack, Text, Ticket } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [saved, setSaved] = useState(false)
  return <Stack gap={14}>
    <Ticket
      media={<Gradient variant="columns" running={false} style={{ height: '100%', minHeight: 200 }} />}
      footer={<><Text variant="mono" muted>SL / 024</Text><Button size="sm" aria-pressed={saved} onClick={() => setSaved(value => !value)}>{saved ? 'Saved' : 'Save ticket'}</Button></>}
    >
      <Stack gap={18}>
        <Row gap={10}>
          <Text variant="mono" muted>IDEA</Text>
          <span aria-hidden="true" style={{ flex: 1, height: 1, background: 'var(--sl-line-strong)' }} />
          <Pixel />
          <Text variant="mono" muted>BUILT</Text>
        </Row>
        <Text as="h3" variant="title">Field notes</Text>
        <Text muted>A small space for the things you notice, the questions you keep, and the ideas worth another look.</Text>
      </Stack>
    </Ticket>
    <Text variant="hint" role="status">{saved ? 'Ticket saved in this demo.' : 'Try saving the ticket. Its content stays interactive.'}</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Button, Gradient, Ticket } from '@tutn/slant'

<Ticket
  media={<Gradient variant="columns" running={false} style={{ height: '100%' }} />}
  footer={<><span>SL / 024</span><Button onClick={save}>Save ticket</Button></>}
>
  <h3>Field notes</h3>
  <p>A small space for the ideas worth another look.</p>
</Ticket>

// An image can carry the visual. Give it useful alt text, or alt="" if decorative.
<Ticket media={<img src="/project.webp" alt="A notebook open on a desk" />}>
  <h3>Notes from the studio</h3>
  <a href="/projects/notes">Read the project</a>
</Ticket>

// The footer accepts your own code, barcode image or metadata.
<Ticket footer={<img src="/ticket-code.svg" alt="Ticket SL024 barcode" />}>
  <h3>Studio visit</h3>
</Ticket>`,
  components: ['Ticket'],
  props: [{ name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'Native attributes, className, style and the ref reach the outer container. Children fill the main panel.' }],
  notes: <>
    <h3>A seam between two panels</h3>
    <p>The visual takes one third of the width and the content takes the rest. A perforated seam and circular cutouts separate them. The cutouts are transparent masks, so they reveal the real background beneath the ticket, including images and gradients. With no <code>media</code>, the ticket is a single panel without a seam.</p>
    <h3>Small spaces</h3>
    <p>Below 480px of available width, the visual moves above the content and the cutouts move to the horizontal join. This follows the ticket's container, including a narrow column on a wide screen. Text wraps and the footer can break onto a second row.</p>
    <h3>Composition</h3>
    <p>Use <code>media</code> for an image, a still gradient or your own artwork, and <code>footer</code> for actions or metadata. A barcode belongs in that slot when needed; Ticket does not invent a scannable code. Keep meaningful alt text on a supplied barcode image and the code in readable text nearby.</p>
    <h3>Accessibility</h3>
    <p>The ticket is a plain container with no forced role or click behaviour. Give its content a real heading and use native links or buttons for actions. Only the paper shape is decorative; the media and content keep the semantics you supply.</p>
  </>,
  a11y: [
    'The outer div adds no role, tab stop or click action. Its children remain live and readable.',
    'Use real buttons or links for actions and meaningful alt text for informative media.',
    'The ticket adds no automatic motion.',
  ],
  related: ['card', 'gradient', 'device-frame'],
}

export default page
