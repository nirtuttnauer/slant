import { useState } from 'react'
import { Chip, List, ListItem, Text, type ChipProps, type Tone } from '@tutn/slant'

const states = ['working', 'waiting', 'stalled', 'done'] as const
type State = typeof states[number]
const labels: Record<State, string> = { working: 'Working', waiting: 'Waiting on you', stalled: 'Stalled', done: 'Done' }
const looks: Record<State, { tone: Tone; indicator: ChipProps['indicator'] }> = {
  working: { tone: 'accent', indicator: 'dots' },
  waiting: { tone: 'warning', indicator: 'pulse' },
  stalled: { tone: 'danger', indicator: 'pixel' },
  done: { tone: 'success', indicator: 'check' },
}

// Agent session states; each chip advances to the next state when pressed.
export default function StatusChips() {
  const [agents, setAgents] = useState<{ name: string; task: string; state: State }[]>([
    { name: 'Aftur', task: 'TASK-24 · Persist checkpoints', state: 'working' },
    { name: 'Review bot', task: 'PR #218 · UI refresh', state: 'waiting' },
    { name: 'Docs agent', task: 'Schema guide', state: 'stalled' },
  ])
  const advance = (index: number) => setAgents(list => list.map((agent, i) =>
    i === index ? { ...agent, state: states[(states.indexOf(agent.state) + 1) % states.length] } : agent))
  return <List>
    {agents.map((agent, index) => <ListItem key={agent.name}>
      <div><Text variant="title">{agent.name}</Text><Text variant="mono" muted as="p">{agent.task}</Text></div>
      <Chip {...looks[agent.state]} onClick={() => advance(index)} aria-label={`${agent.name}: ${labels[agent.state]}. Change state`}>
        {labels[agent.state]}
      </Chip>
    </ListItem>)}
  </List>
}
