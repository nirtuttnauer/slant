import { useId, useState } from 'react'
import { AvatarEditor, Badge, Button, CheckIcon, PixelBuddy, Row, Stack, Text, UndoIcon, seededBuddy, type AvatarCustomization } from '@tutn/slant'

const seed = 'ada@tutn.io'
const name = 'Ada Kim'
const original = seededBuddy(seed)
// Teammates keep their seeded buddies; Juno is at work, so hers floats.
const team = [
  { seed: 'milo@tutn.io', name: 'Milo', working: false },
  { seed: 'juno@tutn.io', name: 'Juno', working: true },
  { seed: 'tal@tutn.io', name: 'Tal', working: false },
]

// Two customizations that draw the same buddy.
const key = (avatar: AvatarCustomization) =>
  [avatar.color.kind === 'palette' ? avatar.color.id : avatar.color.fill.toUpperCase(), avatar.face, avatar.accent, avatar.accessory].join(' ')

// A profile card: the AvatarEditor holds the draft, the small buddy beside the
// name follows it, and Save puts it on your seat in the team row. Save and
// Reset report through a status line and stay focusable when there is nothing
// to do (aria-disabled), so the keyboard never loses its place.
export default function BuddyEditor() {
  const [draft, setDraft] = useState<AvatarCustomization>(original)
  const [saved, setSaved] = useState<AvatarCustomization>(original)
  const [status, setStatus] = useState('')
  const teamId = useId()
  const unsaved = key(draft) !== key(saved)
  const atOriginal = key(draft) === key(original)
  const edit = (next: AvatarCustomization) => { setDraft(next); setStatus('') }
  const save = () => { if (!unsaved) return; setSaved(draft); setStatus('Saved.') }
  const reset = () => { if (atOriginal) return; setDraft(original); setStatus('Back to the original buddy.') }

  return <Stack gap={16} className="rc-buddy">
    <Row gap={10} wrap={false} className="rc-buddy-head">
      <PixelBuddy seed={seed} avatar={draft} size={30} />
      <div className="rc-buddy-who">
        <Text variant="title" as="h3">{name}</Text>
        <Text variant="mono" muted>{seed}</Text>
      </div>
      {unsaved && <Badge tone="accent" pixel>Unsaved</Badge>}
    </Row>

    <AvatarEditor seed={seed} name={name} value={draft} onValueChange={edit} previewSize={112} />

    <div className="rc-buddy-team">
      <Text variant="label" as="h3" id={teamId}>Team</Text>
      <Row as="ul" gap={18} aria-labelledby={teamId}>
        <li><PixelBuddy seed={seed} avatar={saved} size={32} /><span>You</span></li>
        {team.map(person => <li key={person.seed}>
          <PixelBuddy seed={person.seed} size={32} motion={person.working ? 'working' : 'rest'} />
          <span>{person.name}</span>
          {person.working && <Text variant="mono" muted>working</Text>}
        </li>)}
      </Row>
    </div>

    <Row justify="between" gap={8}>
      <Text variant="hint" role="status" className="rc-buddy-status">{status}</Text>
      <Row gap={8}>
        <Button variant="ghost" aria-disabled={atOriginal} onClick={reset}><UndoIcon />Reset</Button>
        <Button variant="primary" aria-disabled={!unsaved} onClick={save}><CheckIcon />Save</Button>
      </Row>
    </Row>
  </Stack>
}
