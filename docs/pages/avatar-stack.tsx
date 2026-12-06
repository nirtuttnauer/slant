import { useState } from 'react'
import { AvatarStack, Segmented, Stack, Text, type AvatarPerson } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const people: AvatarPerson[] = [
  { id: 'ak', initials: 'AK', name: 'Ada K.', status: 'online' },
  { id: 'ml', initials: 'ML', name: 'Milo L.', status: 'online' },
  { id: 'jr', initials: 'JR', name: 'Juno R.', status: 'away' },
  { id: 'ts', initials: 'TS', name: 'Tal S.', status: 'offline' },
  { id: 'ob', initials: 'OB', name: 'Omer B.', status: 'online' },
  { id: 'np', initials: 'NP', name: 'Noa P.', status: 'away' },
]

// Twenty watchers, for the capped overflow bubble.
const crowd: AvatarPerson[] = Array.from({ length: 20 }, (_, index) => {
  const letter = String.fromCharCode(65 + index)
  return { id: letter, initials: letter, name: `Watcher ${letter}` }
})

const caps = [{ value: 'all', label: 'All' }, { value: '4', label: 'Max 4' }, { value: '2', label: 'Max 2' }] as const

// A stack whose max you pick (its bubble opens everyone), then one with a
// custom overflow label that stays a static bubble.
function Demo() {
  const [cap, setCap] = useState<typeof caps[number]['value']>('4')
  return <Stack gap={14}>
    <Segmented size="sm" options={caps} value={cap} onValueChange={setCap} label="How many to show" />
    <AvatarStack people={people} label="People on this project" max={cap === 'all' ? undefined : Number(cap)} />
    <Stack gap={6}>
      <Text variant="hint">Twenty watchers, capped at “9+”:</Text>
      <AvatarStack people={crowd} label="Watchers" max={3} expandable={false} overflow={hidden => hidden > 9 ? '9+' : `+${hidden}`} />
    </Stack>
  </Stack>
}

// AvatarStack: overlapping avatars, with one bubble for the rest.
const page: DocPage = {
  Demo,
  piece: pieceById('presence'),
  usage: `import { AvatarStack, type AvatarPerson } from '@tutn/slant'

const people: AvatarPerson[] = [
  { id: 'ak', initials: 'AK', name: 'Ada K.', status: 'online' },
  { id: 'jr', initials: 'JR', name: 'Juno R.', status: 'away' },
  { id: 'ts', initials: 'TS', name: 'Tal S.' },
]

// Past max, the rest collapse into one "+N" bubble, a button that opens a
// list of everyone under the stack. It keeps its own open state.
<AvatarStack people={people} label="People on this project" max={4} />

// Control it with open and onOpenChange, or keep a static bubble.
<AvatarStack people={reviewers} label="Reviewers" max={3} open={open} onOpenChange={setOpen} />
<AvatarStack people={watchers} label="Watchers" max={3} expandable={false} />

// overflow draws the bubble's text; screen readers still hear "17 more".
<AvatarStack people={watchers} label="Watchers" max={3}
  overflow={hidden => hidden > 9 ? '9+' : \`+\${hidden}\`} />`,
  components: ['AvatarStack'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, the ref and other attributes reach the root <ul>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'reaches the "+N" bubble, the only stop in a stack' },
    { keys: 'Enter / Space', does: 'opens or closes the list of everyone' },
  ],
  a11y: [
    'The stack is a list (`<ul>`) named by `label`, with one item per avatar and one for the bubble.',
    'Each avatar reads as Avatar does: the name with the status, from `messages.presence` (“Ada K., online”).',
    'The bubble reads `messages.more` (“2 more”) whatever `overflow` draws, so a short visible label such as “9+” loses nothing.',
    'When people are hidden, the bubble is a button (`expandable`, on by default) with `aria-expanded` and `aria-controls`. Enter or Space opens an inline list of everyone right after the stack, each row read once through `messages.presence`; focus stays on the bubble. The list is the stack’s next sibling, so put the stack in a column for it to open underneath.',
    'Presence is colour only. Where it matters, say it in text too, such as a count of who is online.',
  ],
  related: ['avatar', 'list', 'conventions'],
}

export default page
