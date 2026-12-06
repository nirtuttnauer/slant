import { useState } from 'react'
import { Button, DeviceFrame, Gradient, Message, Soundwave, Stack, Text, Thread } from '@tutn/slant'
import type { DocPage } from '../types'

const levels = [0.12, 0.28, 0.52, 0.34, 0.76, 0.94, 0.61, 0.42, 0.7, 0.5, 0.24, 0.12]

function SampleNote() {
  const [sent, setSent] = useState(false)
  return <Stack gap={18} style={{ padding: 20, minHeight: '100%' }}>
    <Text variant="title">A note for later</Text>
    <Text muted>Keep the thought. Pick it up when you have time.</Text>
    <Thread label="Sample conversation" maxHeight={220}>
      <Message author="assistant">What would you like to remember?</Message>
      <Message author="user">Try the warm ribbon behind the next preview.</Message>
      {sent && <Message author="assistant">Saved in this demo.</Message>}
    </Thread>
    <Stack gap={8} style={{ marginBlockStart: 'auto' }}>
      <Soundwave levels={levels} variant="capsules" count={24} size="md" />
      <Text variant="hint">Sample voice note</Text>
      <Button variant="primary" onClick={() => setSent(value => !value)}>{sent ? 'Reset sample' : 'Send sample note'}</Button>
      <Text variant="hint" role="status">{sent ? 'Sample note saved.' : 'Ready to try.'}</Text>
    </Stack>
  </Stack>
}

function Demo() {
  const [running, setRunning] = useState(true)
  return <Stack gap={20}>
    <div style={{ position: 'relative', isolation: 'isolate', padding: '32px 12px', overflow: 'hidden', borderRadius: 'var(--sl-radius-large)' }}>
      <Gradient variant="ribbon" running={running} style={{ position: 'absolute', inset: 0, height: '100%', zIndex: -1 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', alignItems: 'center', gap: 24 }}>
        <DeviceFrame title="Voice notes" role="group" aria-label="Phone note demo" style={{ marginInline: 'auto' }}>
          <SampleNote />
        </DeviceFrame>
        <DeviceFrame variant="browser" title="Voice notes" role="group" aria-label="Browser note demo">
          <SampleNote />
        </DeviceFrame>
      </div>
    </div>
    <div><Button size="sm" aria-pressed={!running} onClick={() => setRunning(value => !value)}>{running ? 'Pause animation' : 'Play animation'}</Button></div>
    <Text variant="hint">Both previews contain live Slant components. Try sending a sample note, then reset it.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Button, DeviceFrame, Gradient, Message, Soundwave, Thread } from '@tutn/slant'

// A compact phone around real content. The frame adds no interaction.
<DeviceFrame title="Voice notes" role="group" aria-label="Phone preview">
  <div style={{ padding: 20 }}>
    <Thread label="Conversation">
      <Message author="assistant">What would you like to remember?</Message>
    </Thread>
    <Soundwave levels={[0.2, 0.6, 0.9, 0.4, 0.2]} variant="capsules" />
    <Button onClick={saveNote}>Save note</Button>
  </div>
</DeviceFrame>

// The browser fills its container. Its dots are decoration, not controls.
<DeviceFrame variant="browser" title="Project preview">
  <Project />
</DeviceFrame>

// Compose a still backdrop as a sibling, keeping the content accessible.
<div className="preview-stage">
  <Gradient variant="ribbon" running={false} className="preview-backdrop" />
  <DeviceFrame className="preview-phone"><App /></DeviceFrame>
</div>

.preview-stage { position: relative; isolation: isolate; padding: 32px 12px; }
.preview-backdrop { position: absolute; inset: 0; height: 100%; z-index: -1; }
.preview-phone { margin-inline: auto; --sl-device-frame-height: 30rem; }`,
  components: ['DeviceFrame'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the outer frame. Children render inside the scrolling viewport.' },
  ],
  notes: <>
    <h3>Live content</h3>
    <p>DeviceFrame supplies a shell for a product preview. Put real components, an image or other content inside; buttons and links keep their normal behaviour. The frame's speaker and browser dots are decorative and take no focus. A frame does not simulate an operating system or change its children's layout.</p>
    <h3>Sizing</h3>
    <p>The phone fills the available width up to 300px. The browser fills its container. Both shrink to fit narrow spaces. Their viewports scroll when content is taller than the frame: <code>30rem</code> for the phone and <code>22rem</code> for the browser. An overflowing viewport takes keyboard focus so arrow keys can scroll it, even when its content has no buttons or links. Set <code>--sl-device-frame-height</code> to change that height, or style <code>.sl-device-frame-viewport</code> directly. Add padding inside your own content so it can also run edge to edge.</p>
    <h3>Titles and accessibility</h3>
    <p><code>title</code> is a visible chrome label and truncates when it is too long. The chrome is hidden from screen readers; meaningful headings belong inside the viewport. For a named preview, pass <code>role="group"</code> and <code>aria-label</code> to the frame. Its children remain readable and keyboard accessible.</p>
  </>,
  a11y: [
    'Only the decorative chrome is aria-hidden; live content keeps its own semantics and tab order.',
    'The chrome adds no controls or tab stops. An overflowing viewport takes focus for keyboard scrolling; a viewport that fits does not.',
    'Name the preview with role="group" and aria-label when it needs a region label.',
  ],
  related: ['gradient', 'message', 'soundwave', 'card'],
}

export default page
