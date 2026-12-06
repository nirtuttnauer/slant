import { useState } from 'react'
import { AvatarStack, Button, Row, Stack, Text, UserPlusIcon, type AvatarPerson } from '@tutn/slant'

const team: AvatarPerson[] = [
  { id: 'ak', initials: 'AK', name: 'Ada K.', status: 'online' },
  { id: 'ml', initials: 'ML', name: 'Milo L.', status: 'online' },
  { id: 'jr', initials: 'JR', name: 'Juno R.', status: 'away' },
]
const invitees: AvatarPerson[] = [
  { id: 'ts', initials: 'TS', name: 'Tal S.', status: 'online' },
  { id: 'ob', initials: 'OB', name: 'Omer B.', status: 'away' },
  { id: 'np', initials: 'NP', name: 'Noa P.', status: 'online' },
]

// An avatar stack with presence dots; Invite adds the next teammate.
export default function Presence() {
  const [people, setPeople] = useState(team)
  const [others, setOthers] = useState(12)
  const next = invitees.find(person => !people.includes(person))
  const invite = () => {
    if (next) setPeople(list => [...list, next])
    else setOthers(count => count + 1)
  }
  const online = people.filter(person => person.status === 'online').length
  return <Stack>
    <Row gap={12}>
      <AvatarStack people={people} label="People on this project" />
      <Text muted>and {others} others</Text>
    </Row>
    <Row justify="between">
      <Text muted aria-live="polite">{online} online now</Text>
      <Button onClick={invite}><UserPlusIcon size={14} />Invite</Button>
    </Row>
  </Stack>
}
