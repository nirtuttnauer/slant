import { useId, useState } from 'react'
import { PixelBuddy, Row, Stack, Switch, Text, type AvatarCustomization } from '@tutn/slant'
import type { DocPage } from '../types'

const team = ['Ada K.', 'Milo L.', 'Juno R.', 'Tal S.', 'Omer B.', 'Noa P.']
const sizes = [16, 24, 40, 64]
// A customized buddy: the thinking glance, with headphones on.
const assistant: AvatarCustomization = { version: 1, color: { kind: 'palette', id: 'teal' }, face: 'glance', accent: 'blush', accessory: 'headphones' }

function Demo() {
  const [working, setWorking] = useState(true)
  const switchId = useId()
  return <Stack gap={22}>
    <Row gap={18} align="start">
      {team.map(name => <Stack key={name} gap={8} style={{ justifyItems: 'center' }}>
        <PixelBuddy seed={name} size={44} />
        <Text variant="hint">{name}</Text>
      </Stack>)}
    </Row>
    <Row gap={14} align="end">
      {sizes.map(size => <PixelBuddy key={size} seed="Ada K." size={size} />)}
      <Text variant="hint">One seed at 16, 24, 40 and 64px.</Text>
    </Row>
    <Row gap={18}>
      <PixelBuddy seed="session-42" avatar={assistant} size={72} motion={working ? 'working' : 'rest'} label={working ? 'Assistant, working' : 'Assistant'} />
      <Stack gap={6}>
        <Row gap={8}>
          <Switch id={switchId} checked={working} onCheckedChange={setWorking} size="sm" />
          <Text as="label" htmlFor={switchId}>Working</Text>
        </Row>
        <Text variant="hint">Working floats and blinks; at rest it stands still and hops when the pointer passes.</Text>
      </Stack>
    </Row>
  </Stack>
}

// Pixel buddy: a seeded slanted-pixel character for anyone without a photo.
const page: DocPage = {
  Demo,
  usage: `import { PixelBuddy, buddySpec, seededBuddy } from '@tutn/slant'

// Seeded: the same id always draws the same buddy.
<PixelBuddy seed={user.id} />

// Named for screen readers, and floating while it works.
<PixelBuddy seed={session.id} size={64} motion="working" label="Assistant, working" />

// A customization saved from AvatarEditor replaces the seeded look.
<PixelBuddy seed={user.id} avatar={user.avatar} />

// The data underneath: the starting customization, and what to draw.
seededBuddy(user.id)          // { version: 1, color: { kind: 'palette', id }, face, accent, accessory: 'none' }
buddySpec(user.id, saved)     // { fill, ink, face, accent, accessory }`,
  components: ['PixelBuddy'],
  props: [
    { name: '…rest', type: 'SVGAttributes<SVGSVGElement>', description: 'className, style, the ref and other attributes go on the <svg>.' },
  ],
  notes: <>
    <h3>One seed, one buddy</h3>
    <p>A 32-bit FNV-1a hash of the seed picks the colour, the face and the accent from separate bits, so the same seed draws the same buddy on every visit and every device, and nothing leaves the browser to make it. Seeded buddies wear nothing; an accessory comes only from a customization. <code>seededBuddy(seed)</code> returns the seeded buddy as a customization (where an <a href="/lab/slant/docs/avatar-editor">AvatarEditor</a> starts), and <code>buddySpec(seed, avatar)</code> resolves what to draw. The tables are exported as <code>buddyPalette</code>, <code>buddyFaces</code>, <code>buddyAccents</code> and <code>buddyAccessories</code>.</p>

    <h3>The identity palette</h3>
    <p>A buddy's body colours are fixed brand colours, not theme tokens, so a person keeps their buddy in Sage, Moon, Ember and Paper alike: the one documented exception to Slant's tokens-only rule (the blush, shine and shade accents belong to the same palette). Every palette ink keeps at least 3:1 against its fill, the non-text contrast minimum. A custom fill takes whichever of the two inks reads better on it, and a custom fill that is not <code>#RRGGBB</code> falls back to the seeded colour. The ground under a working buddy and the motion come from the theme.</p>

    <h3>Accessibility</h3>
    <p>A buddy is decorative and <code>aria-hidden</code> by default, as it usually sits beside a visible name (use it in place of <a href="/lab/slant/docs/avatar">Avatar</a>'s initials). Given a <code>label</code>, it is <code>role="img"</code> with that name.</p>

    <h3>Motion</h3>
    <p><code>motion="working"</code> floats and blinks, each buddy at its own point in the loop, so a row of busy sessions never bobs in step. A resting buddy stands still. Under a mouse, any running buddy hops once with a squash and stretch. Off screen, in a hidden tab or with <code>running=&#123;false&#125;</code>, the buddy stands in its resting pose, on the ground with its eyes open, and the svg drops <code>data-running</code>. Under reduced motion it rests there too, and never hops.</p>
  </>,
}

export default page
