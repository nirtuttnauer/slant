import { useState } from 'react'
import { HoldButton, Row, Stack, Text, TrashIcon } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  const [last, setLast] = useState<string | null>(null)
  return <Stack gap={14}>
    <Row>
      <HoldButton onConfirm={() => setLast('Project deleted')}><TrashIcon size={14} />Delete project</HoldButton>
      <HoldButton variant="primary" onConfirm={() => setLast('Key revoked')}>Revoke key</HoldButton>
      <HoldButton tone="neutral" variant="ghost" duration={800} onConfirm={() => setLast('Thread archived')}>Archive</HoldButton>
    </Row>
    <Text muted>{last ? `${last}.` : 'Nothing confirmed yet.'}</Text>
    <Text variant="hint">Press and hold with the pointer, or hold Space or Enter. Let go early and the fill drains back.</Text>
  </Stack>
}

// HoldButton: press and hold to confirm, the wait drawn as a slanted-pixel fill.
const page: DocPage = {
  Demo,
  usage: `import { HoldButton } from '@tutn/slant'

// Danger by default: hold for 1.2s and onConfirm runs once.
<HoldButton onConfirm={deleteProject}>Delete project</HoldButton>

// Variant, tone and size work as on Button; duration is the hold in ms.
<HoldButton variant="primary" duration={2000} onConfirm={revoke}>Revoke key</HoldButton>
<HoldButton tone="neutral" variant="ghost" size="sm" onConfirm={archive}>Archive</HoldButton>

// The hint is the accessible description. Set it here, or for every hold
// button through the root's messages.holdToConfirm.
<HoldButton hint="Hold for two seconds to revoke" duration={2000} onConfirm={revoke}>Revoke</HoldButton>

// A click alone never submits; submit from onConfirm instead.
<HoldButton onConfirm={() => form.current?.requestSubmit()}>Delete account</HoldButton>`,
  components: ['HoldButton'],
  props: [
    { name: 'disabled', type: 'boolean', default: 'false', description: 'The native attribute. Disabling the button mid-hold drops the hold and empties the fill.' },
    { name: '…rest', type: 'ButtonHTMLAttributes', description: 'aria-*, data-* and handlers pass through to the button, which also takes the ref, className and style. onClick still hears clicks, but a click confirms nothing and its default action is prevented.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>Space or Enter starts the hold and releasing the key ends it; a key that auto-repeats doesn't restart it. A tap of either key does nothing, because the hold replaces the native click. Moving focus away lets go too.</p>

    <h3>Pointer</h3>
    <p>Only the primary button (or a single finger) holds. Lifting it, sliding off the button or a cancelled touch ends the hold, and an early release drains the fill back to empty in about 200ms. Pressing again mid-drain picks up from where the fill has got to.</p>

    <h3>Accessibility</h3>
    <p>The label stays the button's name and the hint, "Press and hold to confirm" by default, is its description. On reaching the end it calls <code>onConfirm</code> once, says "Confirmed" through the root's polite announcer, and sets <code>data-confirmed</code> until you let go. <code>data-holding</code> is present while it is held. The fill is decorative and hidden from assistive technology; the label keeps its contrast over it in every theme.</p>

    <h3>Motion and direction</h3>
    <p>The progress is written to <code>--sl-hold-progress</code> every frame from JavaScript, so the fill still runs when reduced motion removes Slant's transitions: the hold is functional, not decoration. It fills from the inline start, so under <code>dir="rtl"</code> it grows from the right.</p>
  </>,
}

export default page
