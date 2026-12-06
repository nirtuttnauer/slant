import { useState } from 'react'
import { Pixel, Row, Stack, Text, XYPad, type XYPadValue } from '@tutn/slant'
import type { DocPage } from '../types'

const percent = (value: number) => `${value}%`
const degrees = (value: number) => `${value > 0 ? '+' : ''}${value}°`

// A key light placed over a frame, the way an editor's inspector would: the
// pad sets where the light sits, the stage beside it shows the result. The
// stage is decoration (the pad already says everything), and is drawn with
// physical left/top like the gradient, since the docs read left to right.
function Demo() {
  const [light, setLight] = useState<XYPadValue>({ x: 30, y: 70 })
  const top = 100 - light.y
  return <Stack gap={14}>
    <Row gap={20} align="start">
      <XYPad label="Key light position" value={light} onValueChange={setLight} x={{ format: percent }} y={{ format: percent }} />
      <div aria-hidden="true" style={{
        position: 'relative', width: 200, maxWidth: '100%', aspectRatio: '1', border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)',
        background: `radial-gradient(circle at ${light.x}% ${top}%, var(--sl-accent-soft), var(--sl-surface) 60%)`,
      }}>
        <Pixel size={10} style={{ position: 'absolute', left: `${light.x}%`, top: `${top}%`, margin: -5 }} />
      </div>
      <XYPad label="Camera" size="sm" x={{ min: -45, max: 45, label: 'Pan', format: degrees }} y={{ min: -30, max: 30, step: 5, label: 'Tilt', format: degrees }} />
    </Row>
    <Text variant="hint">Drag across a pad, or focus it and use the arrow keys; Shift takes ten steps at a time. The camera pad keeps its own value, starting at the centre, and names its axes Pan and Tilt.</Text>
  </Stack>
}

// XY pad: two numbers set with one drag across a field, or with the arrow keys.
const page: DocPage = {
  Demo,
  usage: `import { XYPad, type XYPadValue } from '@tutn/slant'

// Controlled: pass value and onValueChange, which gets { x, y } as numbers.
const [light, setLight] = useState<XYPadValue>({ x: 30, y: 70 })
<XYPad label="Key light position" value={light} onValueChange={setLight}
  x={{ format: value => \`\${value}%\` }} y={{ format: value => \`\${value}%\` }} />

// Uncontrolled: leave value out; it starts from defaultValue, or the centre
// of each axis. Each axis has its own range, step, name and format.
<XYPad label="Camera" size="sm"
  x={{ min: -45, max: 45, label: 'Pan', format: value => \`\${value}°\` }}
  y={{ min: -30, max: 30, step: 5, label: 'Tilt', format: value => \`\${value}°\` }} />

// In a form: a name submits both values, as light-x and light-y.
<XYPad label="Key light position" name="light" defaultValue={{ x: 30, y: 70 }} />`,
  components: ['XYPad'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, the group that holds the field and the readout.' },
  ],
  notes: <>
    <p>An axis is <code>{'{ min?, max?, step?, label?, format? }'}</code>, from 0 to 100 in steps of 1 by default. Every value is clamped to its axis and snapped to its step, whether it comes from a key or the pointer. The top of the pad is y's <code>max</code>.</p>
    <h3>Keyboard</h3>
    <p>Tab reaches the pad once, on the axis used last (X at first). Left and Right move x, Up and Down move y, and focus follows the axis that changed. Shift multiplies the step to <code>largeStep</code> (ten steps by default), Page Up and Page Down move y by it, and Home and End send x to its ends. Under <code>&lt;Slant dir="rtl"&gt;</code> the pad mirrors, so Left and Right swap.</p>
    <h3>Pointer</h3>
    <p>Pressing anywhere on the field moves the thumb there, and dragging carries it, even past the edges (the values clamp). The press focuses the X input without scrolling, so the arrow keys carry on from where the pointer left off.</p>
    <h3>Screen readers</h3>
    <p>The pad is a group named by <code>label</code> holding two native range inputs, one per axis, each named by its axis's label and described as a “2D slider” (<code>messages.xyPad</code>). Each reads its own value, through <code>format</code> when given, so moving the light reads “X, 31%”. The readout under the field shows the same values and is hidden from assistive technology. With a <code>name</code>, the inputs submit as <code>name-x</code> and <code>name-y</code>; a disabled pad submits nothing.</p>
    <h3>Motion</h3>
    <p>Key steps glide the thumb and crosshair over <code>--sl-duration-fast</code>; a drag follows the pointer exactly. Under reduced motion every move lands at once, and the thumb always rests where the value is, on the server too.</p>
  </>,
}

export default page
