import { useEffect, useRef, useState } from 'react'
import { Field, Row, SaveStatus, type SaveState, Stack, Switch, Text, Textarea } from '@tutn/slant'
import type { DocPage } from '../types'

const every: SaveState[] = ['saved', 'saving', 'unsaved', 'offline', 'conflict', 'error']

// An autosaving note: an edit marks it unsaved, 800 ms later it saves, and
// 600 ms after that it is saved. Working offline holds the save, with Retry.
// Under it, every state with the same props, each as wide as the others.
function Demo() {
  const [text, setText] = useState('Agenda for the planning call')
  const [state, setState] = useState<SaveState>('saved')
  const [savedAt, setSavedAt] = useState(() => Date.now() - 4 * 60_000)
  const [offline, setOffline] = useState(false)
  const offlineNow = useRef(offline)
  const timers = useRef<number[]>([])
  const clear = () => { for (const timer of timers.current) window.clearTimeout(timer); timers.current = [] }
  useEffect(() => () => { for (const timer of timers.current) window.clearTimeout(timer) }, [])

  const save = () => {
    clear()
    if (offlineNow.current) { setState('offline'); return }
    setState('saving')
    timers.current.push(window.setTimeout(() => { setState('saved'); setSavedAt(Date.now()) }, 600))
  }
  const edit = (value: string) => {
    setText(value)
    clear()
    setState('unsaved')
    timers.current.push(window.setTimeout(save, 800))
  }
  const goOffline = (next: boolean) => {
    setOffline(next)
    offlineNow.current = next
    if (!next && state === 'offline') save()
  }

  return <Stack gap={18}>
    <Stack gap={10}>
      <Field>
        <Field.Label>Note</Field.Label>
        <Textarea value={text} onChange={event => edit(event.target.value)} rows={2} />
      </Field>
      <Row justify="between">
        <SaveStatus state={state} savedAt={savedAt} onRetry={save} />
        <Field orientation="horizontal">
          <Field.Label>Work offline</Field.Label>
          <Switch checked={offline} onCheckedChange={goOffline} />
        </Field>
      </Row>
    </Stack>
    <Stack gap={6}>
      <Text variant="label">Every state</Text>
      <div style={{ display: 'grid', justifyItems: 'start', gap: 4 }}>
        {every.map(each => <SaveStatus key={each} state={each} savedAt={savedAt} announce={false} size="sm" />)}
      </div>
    </Stack>
  </Stack>
}

// SaveStatus: where an editor stands with its saves.
const page: DocPage = {
  Demo,
  usage: `import { Button, SaveStatus } from '@tutn/slant'

// An autosave's state, when it last saved, and a retry for a failed or held save.
<SaveStatus state={autosave.state} savedAt={entry.savedAt} onRetry={autosave.flush} />

// Changed elsewhere: your own action beside the line.
<SaveStatus state="conflict" savedAt={entry.savedAt}
  action={<Button size="sm" variant="ghost" onClick={review}>Review</Button>} />

// Your own line in place of the state's; the mark still follows the state.
<SaveStatus state="unsaved">Draft: incomplete</SaveStatus>

// A dense toolbar, and no announcements (another part of the page speaks).
<SaveStatus state={state} size="sm" announce={false} />`,
  components: ['SaveStatus'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root, which carries `data-state`.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'reaches the time (with savedAt; focus shows its full date), then Retry in error and offline, and your action; the hidden Retry in other states is no stop' },
    { keys: 'Enter / Space', does: 'on Retry, calls onRetry' },
  ],
  a11y: [
    'The mark is decorative (`aria-hidden`); the state is the line’s text, `messages.saveState(state)` (“Unsaved changes”, “Couldn’t save”), or your `children`.',
    'The root is not a live region, since a RelativeTime ticking inside it would be read again and again. A change of state into `saved` (from `saving` only), `offline`, `conflict` or `error` speaks the line through the root’s polite announcer. Nothing is said on mount, or for `saving` and `unsaved`, which change with every keystroke; `announce={false}` turns it off.',
    'The labels of the other states are stacked under the shown one with `visibility: hidden` and `aria-hidden`, so they hold the width and are never read. The hidden Retry is `inert` and `aria-hidden` too.',
    'Pressing Retry usually moves the state to `saving`, which hides it; focus then moves to the status itself (`tabIndex={-1}` with `onRetry`) instead of falling to the page.',
  ],
  notes: <>
    <h3>No layout shift</h3>
    <p>Nothing around the status moves when its state changes. The line is one grid cell holding every state’s label stacked, the shown one visible, so it is always as wide as the longest; with <code>children</code>, the cell stacks it too. The mark sits in a fixed square. With <code>savedAt</code>, the time follows the line in every state (“Unsaved changes · 2 minutes ago”: when it last saved stays worth knowing), so a change of state never adds or removes it. With <code>onRetry</code>, the Retry keeps its room in every state and shows only in <code>error</code> and <code>offline</code>. Only the time’s own words change its width, as the minutes pass.</p>
    <h3>The states</h3>
    <ul>
      <li><code>saved</code>: a check in the success tone; the line is muted.</li>
      <li><code>saving</code>: the Spinner; muted.</li>
      <li><code>unsaved</code>: the accent pixel; changes not saved yet.</li>
      <li><code>offline</code>: a warning triangle; saves are held until the connection is back. Retry shows.</li>
      <li><code>conflict</code>: a warning triangle; someone changed it elsewhere. Pass an <code>action</code> to review it.</li>
      <li><code>error</code>: a danger icon; the last save failed. Retry shows.</li>
    </ul>
  </>,
  related: ['relative-time', 'spinner', 'alert', 'error-summary'],
}

export default page
