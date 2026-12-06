import { useState } from 'react'
import { Button, Pixel, Row, Slider, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const tones = ['accent', 'success', 'warning', 'danger', 'neutral'] as const

// Every tone at a size you pick, pixels with their meaning in text, and tone="current" inside buttons.
function Demo() {
  const [size, setSize] = useState(12)
  return <Stack gap={14}>
    <Slider label="Size" min={4} max={32} value={size} onValueChange={setSize} format={value => `${value}px`} />
    <Row gap={16} style={{ minBlockSize: 32 }}>
      {tones.map(tone => <Row key={tone} gap={8}><Pixel tone={tone} size={size} /><Text variant="mono" muted>{tone}</Text></Row>)}
    </Row>
    <Stack gap={6}>
      <Row gap={8}><Pixel tone="success" /><Text>Ada K. is online</Text></Row>
      <Row gap={8}><Pixel tone="warning" /><Text>Juno R. is away</Text></Row>
    </Stack>
    <Row><Button variant="primary"><Pixel tone="current" />Deploy</Button><Button tone="danger" variant="ghost"><Pixel tone="current" />Stop agent</Button></Row>
    <Text variant="hint">With tone="current" the pixel takes the text colour around it.</Text>
  </Stack>
}

// Pixel: the slanted pixel, the kit's mark.
const page: DocPage = {
  Demo,
  usage: `import { Pixel, Row, Text } from '@tutn/slant'

<Pixel />                          // accent, 8px
<Pixel tone="danger" size={12} />

// It's decorative: say what it means in text beside it.
<Row gap={8}><Pixel tone="success" /><Text>Ada K. is online</Text></Row>

// current paints it in the surrounding text colour.
<Button variant="primary"><Pixel tone="current" />Deploy</Button>`,
  components: ['Pixel'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style and every other attribute go on the <span>, and a ref reaches it. A width or height in style wins over size.' },
  ],
  a11y: [
    'Every pixel renders with `aria-hidden="true"`, so screen readers skip it. Say what it means in text beside it, never with the colour alone.',
    'To make one pixel meaningful on its own, override that: `aria-hidden={false}` with `role="img"` and an `aria-label`.',
  ],
  notes: <p>The shape is an 8px square with 2px corners, skewed 9° by <code>--sl-slant</code>: the backslant of the TUTN logo. The skew is a transform, so the pixel keeps its square layout box and lines up in a row like any inline block. Badge's <code>pixel</code> and Chip's <code>pixel</code> and <code>pulse</code> indicators are this component; Switch's knob, Slider's thumb and the typing dots share its slant.</p>,
  related: ['badge', 'chip', 'typing-dots', 'switch'],
}

export default page
