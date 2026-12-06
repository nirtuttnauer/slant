import { useState, type ReactNode } from 'react'
import { Marker, Message, Segmented, SparklesIcon, Stack, Thread } from '@tutn/slant'
import type { DocPage } from '../types'

const models = [{ value: 'Fast', label: 'Fast' }, { value: 'Balanced', label: 'Balanced' }, { value: 'Deep', label: 'Deep' }] as const
type Model = typeof models[number]['value']

type Turn =
  | { id: number; kind: 'message'; author: 'user' | 'assistant'; text: string }
  | { id: number; kind: 'marker'; text: string; tone?: 'neutral' | 'accent' | 'warning'; icon?: ReactNode; time?: string }

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

// A conversation with notes between its turns. Pick another model: a marker
// says so, in the thread, and the log reads it out.
function Demo() {
  const [model, setModel] = useState<Model>('Balanced')
  const [turns, setTurns] = useState<Turn[]>([
    { id: 1, kind: 'marker', text: 'Conversation started', tone: 'neutral', time: '09:41' },
    { id: 2, kind: 'message', author: 'user', text: 'Summarise what changed in TASK-24.' },
    { id: 3, kind: 'message', author: 'assistant', text: 'Checkpoints are saved after each step, and the handoff is drafted.' },
    { id: 4, kind: 'marker', text: 'Context compacted: older turns summarised', tone: 'warning', time: '09:58' },
    { id: 5, kind: 'message', author: 'user', text: 'Hand it to the review bot when it passes.' },
  ])
  const pick = (next: Model) => {
    setModel(next)
    // The time is read in the event, never during render, so the server's HTML and the client's agree.
    const at = time.format(new Date())
    setTurns(list => [...list, { id: list.length + 1, kind: 'marker', text: `Switched to ${next}`, tone: 'accent', icon: <SparklesIcon size={13} />, time: at }])
  }
  return <Stack gap={12}>
    <Segmented size="sm" options={models} value={model} onValueChange={pick} label="Model" />
    <Thread label="Conversation" maxHeight={300}>
      {turns.map(turn => turn.kind === 'marker'
        ? <Marker key={turn.id} tone={turn.tone} icon={turn.icon} time={turn.time}>{turn.text}</Marker>
        : <Message key={turn.id} author={turn.author}>{turn.text}</Message>)}
    </Thread>
  </Stack>
}

// Marker: an inline note between turns of a conversation.
const page: DocPage = {
  Demo,
  usage: `import { Marker, Message, SparklesIcon, Thread } from '@tutn/slant'

// Between messages in a Thread it stretches across the log, a hairline out to
// each side of the note. The slanted pixel leads it unless you pass an icon.
<Thread label="Conversation">
  <Message author="user">Go deeper on the migration.</Message>
  <Marker icon={<SparklesIcon size={13} />} time="14:02">Switched to Deep</Marker>
  <Message author="assistant">Here is the full plan.</Message>
</Thread>

// tone colours the mark only; the text stays muted.
<Marker tone="warning" time={<time dateTime="2026-10-31T09:58">09:58</time>}>Context compacted</Marker>
<Marker tone="neutral">Conversation started</Marker>`,
  components: ['Marker'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, the ref and other attributes reach the root <div role="note">.' },
  ],
  a11y: [
    'The marker is a `role="note"`. Inside a Thread’s polite log, a marker added later is read out like a new message.',
    'The icon is `aria-hidden`: the text says what happened, and the tone only colours the mark, so nothing depends on colour alone.',
    'The text and the time are muted, which holds 4.5:1 on the background in every theme. A visually hidden comma keeps them apart when the note is read as one line.',
    'The hairlines are drawn by CSS, not elements, so they add nothing to the reading order.',
  ],
  notes: <p>The row is centred, and under <code>dir="rtl"</code> it mirrors: the mark leads from the right. It rises in with the same short entrance as the messages around it, which reduced motion removes.</p>,
  related: ['thread', 'message', 'pixel', 'separator'],
}

export default page
