import { useEffect, useRef, useState } from 'react'
import { Badge, Button, EmptyState, List, ListItem, RefreshIcon, Row, Segmented, Shimmer, Skeleton, Stack, Text, VisuallyHidden, type Tone } from '@tutn/slant'

type Phase = 'loading' | 'empty' | 'loaded'
type Task = { id: string; title: string; agent: string; status: string; tone: Tone }

const phases = [{ value: 'loading', label: 'Loading' }, { value: 'empty', label: 'Empty' }, { value: 'loaded', label: 'Loaded' }] as const
const tasks: Task[] = [
  { id: 'TASK-24', title: 'Persist checkpoints', agent: 'Aftur', status: 'In review', tone: 'accent' },
  { id: 'TASK-31', title: 'Retry failed uploads', agent: 'Review bot', status: 'Needs changes', tone: 'warning' },
  { id: 'TASK-37', title: 'Theme the settings sheet', agent: 'Aftur', status: 'Approved', tone: 'success' },
]
const status: Record<Phase, string> = { loading: 'Loading tasks', empty: 'No tasks waiting', loaded: `${tasks.length} tasks` }
const skeletonWidths = ['72%', '58%', '66%']

// A review queue in its three states. While it loads, skeleton rows stand in
// for the tasks under a shimmering "Thinking…" line, and Refresh shows its
// spinner; the queue is aria-busy, and each change of state is announced.
// Refresh loads for a moment, then lands on the list.
export default function LoadingStates() {
  const [phase, setPhase] = useState<Phase>('loading')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const choose = (next: Phase) => {
    window.clearTimeout(timer.current)
    setPhase(next)
  }
  const refresh = () => {
    choose('loading')
    timer.current = window.setTimeout(() => setPhase('loaded'), 1600)
  }
  const loading = phase === 'loading'

  return <Stack gap={12}>
    <Row justify="between">
      <Segmented size="sm" label="State" options={phases} value={phase} onValueChange={choose} />
      <Button size="sm" loading={loading} onClick={refresh}>{!loading && <RefreshIcon size={14} />}Refresh</Button>
    </Row>
    <VisuallyHidden aria-live="polite">{status[phase]}</VisuallyHidden>
    <div className="rc-queue" aria-busy={loading}>
      {phase === 'loading' && <Stack gap={4}>
        <Text muted><Shimmer>Thinking…</Shimmer></Text>
        <List aria-hidden="true">
          {skeletonWidths.map(width => <ListItem key={width}>
            <Skeleton lines={2} width={width} />
            <Skeleton variant="block" width={62} height={20} />
          </ListItem>)}
        </List>
      </Stack>}
      {phase === 'empty' && <EmptyState title="Nothing waiting on you" titleAs="h4" size="sm"
        actions={<Button size="sm" variant="primary" onClick={() => choose('loaded')}>Show all tasks</Button>}>
        When an agent asks for a review, it lands here.
      </EmptyState>}
      {phase === 'loaded' && <List>
        {tasks.map(task => <ListItem key={task.id}>
          <Stack gap={2}>
            <Text>{task.title}</Text>
            <Text variant="mono" muted>{task.id} · {task.agent}</Text>
          </Stack>
          <Badge tone={task.tone}>{task.status}</Badge>
        </ListItem>)}
      </List>}
    </div>
  </Stack>
}
