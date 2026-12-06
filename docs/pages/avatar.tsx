import { useState } from 'react'
import { Avatar, Row, Segmented, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const team = ['Juno Rao', 'Ada Lovelace', 'Linus Pauling', 'Grace Hopper', 'Noa Peretz']

const statuses = [{ value: 'online', label: 'Online' }, { value: 'away', label: 'Away' }, { value: 'offline', label: 'Offline' }, { value: 'none', label: 'None' }] as const

// A stand-in photo, inline so the demo loads nothing.
const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="#f2c79f"/><stop offset="1" stop-color="#c9805f"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="40" r="17" fill="#5b3a2e"/><path d="M14 96c4-20 18-30 34-30s30 10 34 30z" fill="#5b3a2e"/></svg>')}`

// One avatar whose status you pick, with what a screen reader hears, then a
// photo, initials taken from the name, the tones and a few sizes, then a
// team in their own tints and a task nobody has picked up.
function Demo() {
  const [status, setStatus] = useState<typeof statuses[number]['value']>('online')
  const presence = status === 'none' ? undefined : status
  return <Stack gap={14}>
    <Segmented size="sm" options={statuses} value={status} onValueChange={setStatus} label="Status" />
    <Row gap={12}>
      <Avatar initials="AK" name="Ada K." status={presence} size={44} />
      <Text variant="hint">Screen readers hear “{presence ? `Ada K., ${presence}` : 'Ada K.'}”</Text>
    </Row>
    <Row gap={12}>
      <Avatar name="Ada K." src={photo} status="online" />
      <Avatar initials="JR" name="Juno R." tone="accent" status="away" />
      <Avatar name="Tal Shapiro" size={26} />
      <Avatar initials="NP" name="Noa P." status="online" />
      <Avatar initials="OB" name="Omer B." tone="accent" size={56} />
    </Row>
    <Row gap={12}>
      {team.map(name => <Avatar key={name} name={name} tone="tint" />)}
      <Avatar />
      <Text variant="hint">Each name keeps its tint everywhere; no name is “Unassigned”.</Text>
    </Row>
  </Stack>
}

// Avatar: a photo or initials in a circle, with an optional presence pixel.
const page: DocPage = {
  Demo,
  usage: `import { Avatar } from '@tutn/slant'

// name is the tooltip and what screen readers hear; status adds the presence pixel.
<Avatar initials="AK" name="Ada K." status="online" />
<Avatar initials="JR" name="Juno R." status="away" tone="accent" />

// Without initials, they come from the name: "Tal Shapiro" gives "TS".
<Avatar name="Tal Shapiro" />

// A photo covers the initials once it loads. If it fails, the initials stay.
<Avatar name="Ada K." src="/people/ada.jpg" status="online" />

// size is the diameter in pixels, 34 by default.
<Avatar initials="TS" name="Tal S." size={44} />

// tone="tint": one of five tints, picked from the name, the same everywhere.
// tint picks one yourself (and implies the tone).
<Avatar name="Ada Lovelace" tone="tint" />
<Avatar name="Ada Lovelace" tint={4} />

// No name: the dashed "Unassigned" placeholder.
<Avatar />
<Avatar name={task.assignee?.name} tone="tint" />`,
  components: ['Avatar'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, the ref and other attributes reach the root <span>.' },
  ],
  a11y: [
    'The initials and the pixel are hidden from assistive technology. Screen readers hear the name with the status instead, from `messages.presence` (“Ada K., online” in English), or the name alone when there is no status.',
    'A `src` photo is an `<img alt="">` over the initials: the name is already read from the hidden text, so the image adds nothing to hear. The initials show until it loads and stay if it fails, including a failure before hydration, which is caught on mount.',
    'The presence pixel is colour only. Where presence matters, say it in text too, as the Presence piece does with its “online now” count.',
    'An avatar is not interactive. To make one open a profile, wrap it in a link or button: its hidden name becomes the control’s name.',
    'A tint is never the only cue: the name is still the tooltip and the hidden text, and the initials sit in `--sl-text`, at 4.5:1 or more on every tint in all four themes.',
    'Without a name, the avatar reads `messages.unassigned` (“Unassigned”), as its tooltip and its hidden text, with the status after it when there is one. The person glyph is hidden.',
    'Rename what screen readers hear with `presence` on a `<Slant messages>` root.',
  ],
  notes: <>
    <h3>Tints</h3>
    <p><code>tone="tint"</code> gives each name one of five tints, rendered as <code>data-tint="1"</code> to <code>"5"</code>: a soft mix of <code>--sl-chart-1</code> to <code>--sl-chart-5</code> with the surface. The tint is picked by a fixed hash of the name (FNV-1a over the code points of the trimmed name, mod 5), so “Ada Lovelace” has the same tint in every list, on every page and after a reload, and server and client agree. Pass <code>tint</code> to pick one instead, for a person whose colour is set elsewhere; on its own it implies <code>tone="tint"</code>, and another tone wins over it.</p>
    <h3>Unassigned</h3>
    <p><code>name</code> is optional. Without one, or with only spaces, the avatar is the placeholder for nobody: a dashed hairline circle with no fill and a muted person glyph, marked <code>data-unassigned</code>, for the assignee of a task no one has picked up. <code>initials</code> and the tint don't apply; <code>status</code> still does.</p>
  </>,
  related: ['avatar-stack', 'pixel', 'conventions'],
}

export default page
