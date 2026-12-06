import { useState } from 'react'
import { Avatar, Button, Card, Row, Skeleton, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// A profile card that swaps between its skeleton and its content. The card is
// named and marked busy while it loads; the skeleton itself is hidden.
function Demo() {
  const [loading, setLoading] = useState(true)
  return <Stack gap={14}>
    <Card as="section" aria-label="Profile" aria-busy={loading}>
      <Row align="start" gap={12} wrap={false}>
        {loading ? <Skeleton variant="circle" width={40} /> : <Avatar name="Maya Chen" initials="MC" size={40} />}
        <Stack gap={4} style={{ flex: 1, minInlineSize: 0 }}>
          {loading ? <>
            <Skeleton width="40%" />
            <Skeleton lines={3} />
          </> : <>
            <Text variant="title">Maya Chen</Text>
            <Text muted>Runs the evaluation harness and owns the nightly regression suite. Back from leave on Monday; ping her in #evals for anything urgent.</Text>
          </>}
        </Stack>
      </Row>
    </Card>
    <Skeleton variant="block" height={96} />
    <div><Button size="sm" onClick={() => setLoading(value => !value)}>{loading ? 'Show content' : 'Show skeleton'}</Button></div>
  </Stack>
}

// Skeleton: placeholder lines, blocks and circles.
const page: DocPage = {
  Demo,
  usage: `import { Skeleton } from '@tutn/slant'

// Lines of text; the last of several is shorter.
<Skeleton lines={3} />
<Skeleton width="40%" />

// A block for an image or a chart, a circle for an avatar.
<Skeleton variant="block" height={120} />
<Skeleton variant="circle" width={40} />

// Skeletons are aria-hidden: mark the region busy, and name it.
<section aria-label="Profile" aria-busy={loading}>
  {loading ? <Skeleton lines={3} /> : <Profile />}
</section>

// Held still, with no sweep.
<Skeleton lines={2} animate={false} />`,
  components: ['Skeleton'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLSpanElement>', description: 'className, style and other attributes go on the root span, which also takes the ref. aria-hidden is always set.' },
  ],
  notes: <>
    <h3>Accessibility</h3>
    <p>A skeleton is always <code>aria-hidden</code>: a screen reader has nothing to gain from grey bars. Set <code>aria-busy</code> on the region that is loading and give it a name, so it is heard as "Profile, busy" rather than empty, and drop <code>aria-busy</code> when the content arrives. If the wait is long or the arrival matters, say so with a <code>role="status"</code> line as well.</p>
    <h3>Keyboard</h3>
    <p>None: nothing in a skeleton is focusable. Keep real controls out of the loading region until they work.</p>
    <h3>Layout</h3>
    <p>Every variant is block-level. Text and block fill their container unless given a <code>width</code>; a circle is 32px and keeps its width as its height. Each text line is a bar in a 1.5em line box, so a three-line skeleton takes the room of three lines of body text and the layout doesn't jump when the text arrives. In a flex Row, give the text a <code>flex: 1</code> wrapper, as the demo does.</p>
    <h3>Motion and direction</h3>
    <p>A soft band sweeps across each shape from the inline start: left to right, and right to left under <code>dir="rtl"</code>, where the short last line also sits at the right. Under <code>prefers-reduced-motion</code>, or with <code>animate={'{false}'}</code>, the shapes hold still. In forced-colours mode they are drawn as outlines.</p>
  </>,
}

export default page
