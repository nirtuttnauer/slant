import { useEffect, useRef, useState } from 'react'
import { Button, Chip, Row, Stack, Text, TypingDots } from '@tutn/slant'
import type { DocPage } from '../types'

const colours = ['var(--sl-accent)', 'var(--sl-success)', 'var(--sl-warning)', 'var(--sl-danger)', 'var(--sl-muted)']

// The dots in the text colour of whatever holds them, then the places Slant
// already uses them: a chip's indicator and a loading button.
function Demo() {
  const [saving, setSaving] = useState(false)
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = () => {
    setSaving(true)
    timer.current = window.setTimeout(() => setSaving(false), 1600)
  }
  return <Stack gap={14}>
    <Row gap={18}>
      <TypingDots label="The assistant is typing" />
      {colours.slice(1).map(colour => <span key={colour} style={{ color: colour }}><TypingDots /></span>)}
    </Row>
    <Row>
      <Chip tone="accent" indicator="dots">Working</Chip>
      <Button loading={saving} onClick={save}>{saving ? 'Saving' : 'Save'}</Button>
      <Text variant="hint">Press Save to see the dots in a loading button.</Text>
    </Row>
  </Stack>
}

// TypingDots: three slanted pixels pulsing in turn, in the current text colour.
const page: DocPage = {
  Demo,
  usage: `import { TypingDots } from '@tutn/slant'

// With a label it is an image with that name; without one it is decoration.
<TypingDots label="The assistant is typing" />
<TypingDots />

// It draws in the current text colour.
<span style={{ color: 'var(--sl-accent)' }}><TypingDots /></span>

// Three components draw it for you.
<Message author="assistant" typing />
<Chip tone="accent" indicator="dots">Working</Chip>
<Button loading>Saving</Button>`,
  components: ['TypingDots'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, the ref and other attributes reach the root <span>.' },
  ],
  a11y: [
    'With `label` the dots are `role="img"` with that name. Without it they are `aria-hidden`, so say what is happening in text nearby.',
    'They are not a live region, so showing them announces nothing. Put them inside one if they should be heard: a Thread is a polite live log.',
    'When the reader prefers reduced motion they stop pulsing and rest as three still pixels.',
    'Inside a loading Button they are decorative; the button says it is busy with `aria-busy`.',
  ],
  related: ['message', 'chip', 'button', 'loaders'],
}

export default page
