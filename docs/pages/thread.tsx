import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowUpIcon, Button, Input, Message, Row, Stack, Switch, Text, Thread } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Line = { id: number; author: 'user' | 'assistant'; text: string }

const replies = [
  'Noted. I saved a checkpoint and drafted the handoff.',
  'Done. The next session starts from step 3.',
  'I opened a draft PR and listed what changed.',
]

// A log that already overflows, a composer, and autoScroll on a switch. Scroll
// up and send: the log keeps your place, and Jump to latest takes you back.
function Demo() {
  const id = useId()
  const [lines, setLines] = useState<Line[]>([
    { id: 1, author: 'assistant', text: 'Hi. What should the next session pick up?' },
    { id: 2, author: 'user', text: 'Persist checkpoints for TASK-24.' },
    { id: 3, author: 'assistant', text: 'Saved one after each step. Anything else?' },
    { id: 4, author: 'user', text: 'Hand it to the review bot when it passes.' },
  ])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const [follow, setFollow] = useState(true)
  const timer = useRef<number>()
  const reply = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const send = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || typing) return
    setLines(list => [...list, { id: Date.now(), author: 'user', text }])
    setDraft('')
    setTyping(true)
    timer.current = window.setTimeout(() => {
      const answer = replies[reply.current++ % replies.length]
      setLines(list => [...list, { id: Date.now(), author: 'assistant', text: answer }])
      setTyping(false)
    }, 1100)
  }
  return <Stack gap={12}>
    <Thread label="Conversation" maxHeight={180} autoScroll={follow}>
      {lines.map(line => <Message key={line.id} author={line.author}>{line.text}</Message>)}
      {typing && <Message author="assistant" typing />}
    </Thread>
    <Row as="form" wrap={false} onSubmit={send}>
      <Input placeholder="Ask the assistant…" value={draft} onChange={event => setDraft(event.target.value)} aria-label="Message" autoComplete="off" />
      <Button type="submit" variant="primary" icon aria-label="Send" disabled={!draft.trim() || typing}><ArrowUpIcon size={15} /></Button>
    </Row>
    <Row gap={10}>
      <Switch size="sm" checked={follow} onCheckedChange={setFollow} aria-labelledby={`${id}-follow`} />
      <Text id={`${id}-follow`} variant="hint">Follow new messages (autoScroll)</Text>
    </Row>
  </Stack>
}

// Thread: a chat log that scrolls itself and follows new messages.
const page: DocPage = {
  Demo,
  piece: pieceById('assistant'),
  usage: `import { Message, Thread } from '@tutn/slant'

// The log scrolls itself, never the page. It follows new messages while the
// reader is at the bottom; a reader who scrolled up to read back stays put,
// with a Jump to latest button over the log's foot to take them back.
<Thread label="Conversation" maxHeight={240}>
  {lines.map(line => <Message key={line.id} author={line.author}>{line.text}</Message>)}
  {typing && <Message author="assistant" typing />}
</Thread>

// autoScroll={false} never moves the reader; jumpToLatest={false} drops the button.
<Thread label="Transcript" autoScroll={false} jumpToLatest={false}>{messages}</Thread>

// jumpLabel renames the button for one log.
<Thread label="Conversation" jumpLabel="New messages">{messages}</Thread>`,
  components: ['Thread'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, onScroll, the ref and other attributes reach the log <div>. tabIndex is 0 unless you pass another. The log sits in a <div class="sl-thread-frame">, which holds the jump button; to size the thread in a flex or grid layout, style that wrapper.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the log, then the Jump to latest button while it shows' },
    { keys: '↑ / ↓', does: 'scrolls the log a line at a time' },
    { keys: 'PageUp / PageDown', does: 'scrolls it a screen at a time' },
    { keys: 'Home / End', does: 'jumps to the oldest or the newest message' },
    { keys: 'Enter / Space', does: 'on Jump to latest: scrolls to the newest message and puts focus back on the log' },
  ],
  a11y: [
    'The log has `role="log"` and `aria-live="polite"`, named by `label`, so screen readers read new messages when they arrive without cutting in.',
    'It is in the tab order (`tabIndex` 0), so keyboard users can scroll it with the browser’s own keys.',
    'It follows new messages only for a reader at the bottom (within 24px). Anyone who scrolled up to read back keeps their place until they scroll down again.',
    'Jump to latest shows only while the reader is scrolled up, and stays while new messages arrive below. It is the log’s sibling, outside the live region, so its coming and going is never announced. Pressing it moves focus to the log, because the button goes once the log reaches the bottom.',
    'Keep the composer outside the log, with a labelled field and send button, as the demo does.',
  ],
  notes: <>
    <h3>Motion</h3>
    <p>Jump to latest scrolls smoothly, or at once when the reader prefers reduced motion, and the button rises in with the same short entrance as the messages, which reduced motion also removes.</p>
    <h3>Server rendering</h3>
    <p>The button is hidden in the server’s HTML and the first client frame; the log measures where the reader is after it mounts, so hydration always matches.</p>
  </>,
  related: ['message', 'marker', 'typing-dots', 'prompt-input', 'input'],
}

export default page
