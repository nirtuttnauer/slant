import { useEffect, useRef, useState } from 'react'
import { Badge, Button, CheckIcon, Row, Stack } from '@tutn/slant'

type SaveState = 'idle' | 'saving' | 'saved'

// Button variants, a button with a loading state, and badges.
export default function Buttons() {
  const [state, setState] = useState<SaveState>('idle')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  // Loading ignores clicks by itself; the guard also covers the "saved" beat.
  const save = () => {
    if (state !== 'idle') return
    setState('saving')
    timers.current.push(window.setTimeout(() => setState('saved'), 1200), window.setTimeout(() => setState('idle'), 2800))
  }
  return <Stack>
    <Row>
      <Button variant="primary">Deploy</Button>
      <Button>Secondary</Button>
      <Button variant="ghost">Ghost</Button>
    </Row>
    <Row>
      <Button variant="primary" className="rc-save" onClick={save} loading={state === 'saving'} aria-live="polite">
        {state === 'saving' ? 'Saving…' : state === 'saved' ? <><CheckIcon size={14} />Checkpoint saved</> : 'Save checkpoint'}
      </Button>
    </Row>
    <Row>
      <Badge tone="accent" pixel>New</Badge>
      <Badge tone="success">Shipped</Badge>
      <Badge tone="warning">Beta</Badge>
      <Badge tone="danger">Failed</Badge>
      <Badge>Draft</Badge>
    </Row>
  </Stack>
}
