import { useState } from 'react'
import { Button, Shimmer, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// A "Thinking…" line that settles into plain text when the work is done, and
// a faster sweep on a title.
function Demo() {
  const [thinking, setThinking] = useState(true)
  return <Stack gap={14}>
    <Text role="status"><Shimmer active={thinking}>{thinking ? 'Thinking…' : 'Thought for 4 seconds'}</Shimmer></Text>
    <Text variant="title"><Shimmer duration={1200}>Generating a summary of 18 files</Shimmer></Text>
    <div><Button size="sm" onClick={() => setThinking(value => !value)}>{thinking ? 'Finish thinking' : 'Think again'}</Button></div>
  </Stack>
}

// Shimmer: text with a light sweeping across it while work is under way.
const page: DocPage = {
  Demo,
  usage: `import { Shimmer } from '@tutn/slant'

<Shimmer>Thinking…</Shimmer>

// Stop the sweep when the work is done: the children become plain text, in
// the colour around them.
<p role="status">
  <Shimmer active={thinking}>{thinking ? 'Thinking…' : 'Thought for 4 seconds'}</Shimmer>
</p>

// A faster or slower sweep, in milliseconds.
<Shimmer duration={1200}>Generating a summary</Shimmer>`,
  components: ['Shimmer'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLSpanElement>', description: 'className, style and other attributes go on the span, which also takes the ref.' },
  ],
  notes: <>
    <h3>Accessibility</h3>
    <p>The text stays real text: a screen reader reads it, it can be selected and copied, and find-in-page finds it. While active it is drawn in <code>--sl-muted</code>, which holds 4.5:1 against the backgrounds in every theme, and the sweeping band only brightens it towards <code>--sl-text</code>, so the contrast never drops below the muted colour's. Shimmer announces nothing itself; if the words change as the work moves on, put them in a <code>role="status"</code> element, as the demo does.</p>
    <h3>Keyboard</h3>
    <p>None: Shimmer is a span of text and takes no focus.</p>
    <h3>Motion and colour</h3>
    <p>The band is painted with <code>background-clip: text</code>, one sweep per <code>duration</code>, with a pause while it is off the text. Under <code>prefers-reduced-motion</code> it rests off the text, so the line reads as plain muted text, and in forced-colours mode the effect is dropped for the system text colour. <code>active={'{false}'}</code> removes every style, leaving the text in the colour around it.</p>
    <h3>Direction</h3>
    <p>The sweep runs from the inline start: left to right, and right to left under <code>dir="rtl"</code>.</p>
  </>,
}

export default page
