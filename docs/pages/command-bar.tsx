import { useState } from 'react'
import { Card, CommandBar, type Command } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const commands: Command[] = [
  { id: 'new', name: 'New task', hint: 'T', keywords: ['create', 'add'] },
  { id: 'save', name: 'Save checkpoint', hint: 'S' },
  { id: 'handoff', name: 'Hand off to agent', hint: 'H', keywords: ['delegate'] },
  { id: 'memory', name: 'Open project memory', hint: 'M' },
  { id: 'review', name: 'Review changes', hint: 'R', keywords: ['diff'] },
  { id: 'deploy', name: 'Deploy preview', hint: 'D', disabled: true, reason: 'Commit or stash your changes first' },
]

function Demo() {
  const [ran, setRan] = useState<Command | null>(null)
  return <Card padding={false}>
    <CommandBar commands={commands} onRun={setRan} status={ran ? <>Ran <strong>{ran.name}</strong></> : undefined} />
  </Card>
}

// Command bar: a searchable command palette with keyboard navigation.
const page: DocPage = {
  Demo,
  piece: pieceById('command'),
  usage: `import { Card, CommandBar, Slant, type Command } from '@tutn/slant'

const commands: Command[] = [
  { id: 'new', name: 'New task', hint: 'T', keywords: ['create'] },
  { id: 'save', name: 'Save checkpoint', hint: 'S' },
  // Listed but can't run: the arrows reach it and its reason shows under it.
  { id: 'deploy', name: 'Deploy preview', disabled: true, reason: 'Commit or stash your changes first' },
]

// Uncontrolled: it keeps its own query, which clears after a command runs.
// It fills its container edge to edge: put it in a Card with padding={false}.
<Card padding={false}>
  <CommandBar commands={commands} onRun={command => run(command.id)} />
</Card>

// Controlled: own the query to prefill it, keep it, or clear it from outside.
const [query, setQuery] = useState('')
<CommandBar commands={commands} value={query} onValueChange={setQuery} onRun={command => run(command.id)} />

// The built-in strings come from the root's messages; a prop still wins.
<Slant messages={{ searchCommands: 'Rechercher', noCommands: q => \`Aucune commande « \${q} »\` }}>
  <CommandBar commands={commands} onRun={command => run(command.id)} />
</Slant>`,
  components: ['CommandBar'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div.' },
  ],
  notes: <>
    <p>A <code>Command</code> is <code>{'{ id, name, hint?, keywords?, disabled?, reason? }'}</code>. The query matches the name and keywords, ignoring case. The <code>id</code> may hold any characters: the option elements get ids made safe from it, so <code>aria-activedescendant</code> always resolves.</p>
    <h3>Disabled commands</h3>
    <p>A <code>disabled</code> command stays in the list, muted and marked <code>aria-disabled</code>. Unlike a disabled option in a <a href="/lab/slant/docs/select">Select</a>, the arrows and the pointer still move onto it, so a reader can find out why it can’t run: its <code>reason</code> shows as a line under its name and is the option’s accessible description, read once (it is kept out of the name). Enter and a click on it run nothing and keep the query, and Enter still doesn’t reach a form around the bar.</p>
  </>,
}

export default page
