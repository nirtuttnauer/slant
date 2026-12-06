import { useState } from 'react'
import { AvatarEditor, PixelBuddy, Row, Stack, Text, seededBuddy, type AvatarCustomization } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const seed = 'ada@tutn.io'

// The saved shape, in one line: the colour (a palette id or a custom fill), face, accent and accessory.
const describe = (avatar: AvatarCustomization) =>
  [avatar.color.kind === 'palette' ? avatar.color.id : avatar.color.fill, avatar.face, avatar.accent, avatar.accessory].join(' · ')

function Demo() {
  const [avatar, setAvatar] = useState<AvatarCustomization>(() => seededBuddy(seed))
  return <Stack gap={16}>
    <AvatarEditor seed={seed} name="Ada K." value={avatar} onValueChange={setAvatar} />
    <Row gap={10}>
      <PixelBuddy seed={seed} avatar={avatar} size={24} />
      <Text variant="mono" muted>{describe(avatar)}</Text>
    </Row>
  </Stack>
}

// Avatar editor: pick a pixel buddy's colour, expression, accent and accessory.
const page: DocPage = {
  Demo,
  piece: pieceById('buddy-editor'),
  usage: `import { AvatarEditor, PixelBuddy, seededBuddy, type AvatarCustomization } from '@tutn/slant'

// Controlled: keep what the person picks, then draw it anywhere with PixelBuddy.
const [avatar, setAvatar] = useState<AvatarCustomization>(() => user.avatar ?? seededBuddy(user.id))
<AvatarEditor seed={user.id} name={user.name} value={avatar} onValueChange={setAvatar} />
<PixelBuddy seed={user.id} avatar={avatar} />

// Back to the seeded buddy.
setAvatar(seededBuddy(user.id))

// Uncontrolled: starts from the seeded buddy (or defaultValue) and keeps its own.
<AvatarEditor seed={session.id} name="Release notes" onValueChange={saveAvatar} />`,
  components: ['AvatarEditor'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root, a group named messages.buddy.' },
  ],
  notes: <>
    <h3>What it saves</h3>
    <p>The value is an <code>AvatarCustomization</code>: <code>version: 1</code>, a colour that is a palette id (<code>&#123; kind: 'palette', id: 'teal' &#125;</code>) or a custom <code>#RRGGBB</code> fill (<code>&#123; kind: 'custom', fill: '#3366CC' &#125;</code>), a face, an accent and an accessory. Palette colours are saved by id, so the palette can grow without breaking saved buddies. Store it as it comes and hand it to <a href="/lab/slant/docs/pixel-buddy">PixelBuddy</a>'s <code>avatar</code>. To go back to the seeded buddy, set <code>seededBuddy(seed)</code>.</p>

    <h3>Keyboard</h3>
    <p>Colour, Expression, Accent and Accessory are four radio groups, each named by its visible heading. Tab moves between the groups and reaches only the checked option of each; the arrow keys move and select at once (Left and Right swap under right-to-left text), and Home and End jump to the first and last option. While a custom colour is chosen no swatch is checked, and Tab lands on the first.</p>

    <h3>Custom colour</h3>
    <p>Under the swatches, the native colour picker and a hex field choose any colour. The hex field keeps what you type to itself until it is a full <code>#RRGGBB</code>, then commits it; an incomplete value is marked invalid when you leave the field, and Escape puts back the committed colour. A swatch, the picker or Randomize replaces whatever was typed. A custom fill takes whichever face ink reads better on it.</p>

    <h3>Strings and motion</h3>
    <p>The headings, colour names, option names and Randomize come from the root's <code>messages</code> (<code>buddyColor</code>, <code>buddyColors</code>, <code>buddyFaces</code>, <code>buddyRandomize</code> and the rest). The preview hops when a pick or Randomize changes it, and every option's buddy hops under the pointer; off screen, and under reduced motion, nothing moves.</p>
  </>,
}

export default page
