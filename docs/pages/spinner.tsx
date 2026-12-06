import { useEffect, useRef, useState } from 'react'
import { Button, Row, Spinner, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const tones = ['accent', 'success', 'warning', 'danger', 'neutral'] as const

// The three sizes, the tones, a status line, a named spinner on its own, and
// the spinner a loading Button draws.
function Demo() {
  const [saving, setSaving] = useState(false)
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = () => { setSaving(true); timer.current = window.setTimeout(() => setSaving(false), 1500) }
  return <Stack gap={14}>
    <Row align="center" gap={16}><Spinner size="sm" /><Spinner /><Spinner size="lg" /></Row>
    <Row align="center" gap={16}>{tones.map(tone => <Spinner key={tone} tone={tone} />)}</Row>
    <Row align="center" gap={8} role="status"><Spinner size="sm" /><Text as="span" muted>Syncing 12 files</Text></Row>
    <Row align="center" gap={16}>
      <Spinner size="lg" tone="accent" label="Loading the preview" />
      <Button variant="primary" loading={saving} onClick={save}>{saving ? 'Deploying…' : 'Deploy'}</Button>
    </Row>
  </Stack>
}

// Spinner: a small busy mark built from the slanted pixel.
const page: DocPage = {
  Demo,
  usage: `import { Button, Row, Spinner, Text } from '@tutn/slant'

// Decorative by default: put it beside the words that say what is happening.
<Row role="status"><Spinner size="sm" /><Text as="span">Syncing 12 files</Text></Row>

// On its own, name it: it becomes an image with that label.
<Spinner size="lg" label="Loading the preview" />

// It paints in the surrounding text colour; tone picks a semantic one.
<Spinner tone="accent" />

// A loading Button draws a small one before its label.
<Button variant="primary" loading={saving} onClick={save}>Save</Button>`,
  components: ['Spinner'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLSpanElement>', description: 'className, style and other attributes go on the root span, which also takes the ref.' },
  ],
  notes: <>
    <h3>Accessibility</h3>
    <p>Without a <code>label</code> the spinner is <code>aria-hidden</code>, which is right beside text that already says what is happening ("Syncing 12 files"), or inside a loading Button, whose label stays its name. With a <code>label</code> it is <code>role="img"</code> with that name. Either way it announces nothing itself: when a wait starts or ends, set <code>aria-busy</code> on the region that is loading, or put the words in a <code>role="status"</code> element.</p>
    <h3>Keyboard</h3>
    <p>None: the spinner is never focusable. A loading Button keeps its own focus while it spins.</p>
    <h3>Motion and colour</h3>
    <p>Four slanted pixels light in turn, about once a second, each fading as the light moves on. Under <code>prefers-reduced-motion</code> it rests on one frame of that trail, the lit pixel full and the others fading, so it still reads as busy. It paints in <code>currentColor</code> unless given a <code>tone</code>, so it matches any button or line of text it sits in; in forced-colours mode it keeps the system text colour.</p>
    <h3>Direction</h3>
    <p>The 2×2 grid is logical: under <code>dir="rtl"</code> the light starts at the inline start, on the right, and turns the other way.</p>
    <p>Button's loading state used to show the typing dots; it now draws <code>&lt;Spinner size="sm" /&gt;</code>. <a href="/lab/slant/docs/thread">TypingDots</a> remain for a chat partner who is typing.</p>
  </>,
}

export default page
