import { useState } from 'react'
import { CommandBar, type Command } from '@tutn/slant'

const commands: Command[] = [
  { id: 'new-task', name: 'New task', hint: 'T' },
  { id: 'save-checkpoint', name: 'Save checkpoint', hint: 'S' },
  { id: 'hand-off', name: 'Hand off to agent', hint: 'H' },
  { id: 'memory', name: 'Open project memory', hint: 'M' },
  { id: 'review', name: 'Review changes', hint: 'R' },
  { id: 'workspace', name: 'Switch workspace', hint: 'W' },
]

// A command palette: type to filter, arrows to move, Enter to run.
export default function CommandPalette() {
  const [ran, setRan] = useState('')
  return <CommandBar commands={commands} onRun={command => setRan(command.name)} status={ran ? <>Ran <strong>{ran}</strong></> : undefined} />
}
