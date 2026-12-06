import { useState } from 'react'
import {
  CodeIcon, CommandDock, CommandIcon, CopyIcon, DownloadIcon, GridIcon, ImageIcon, LayersIcon, Stack, Text,
  type CommandDockRow, type CommandDockSource,
} from '@tutn/slant'
import type { DocPage } from '../types'

// Resolves after `ms`, or rejects as soon as the answer is stopped.
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms)
  signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
})

const selection = 'Parse, Validate and Store'

function Demo() {
  const [query, setQuery] = useState('')
  const [ran, setRan] = useState<string | null>(null)
  const act = (label: string) => () => setRan(label)
  // A suggestion fills the field with a question to ask next.
  const suggest = (question: string): CommandDockRow =>
    ({ id: question, label: `Ask “${question}”`, icon: <CommandIcon />, onSelect: () => setQuery(question) })

  // Stands in for a model: it reads the question and streams back actions on
  // the selected nodes, a row every 250ms.
  const answer: CommandDockSource = async function* (question, { signal }) {
    const asked = question.toLowerCase()
    const rows: CommandDockRow[] = asked.includes('align') || asked.includes('distribute') ? [
      { id: 'note', label: `3 nodes selected: ${selection}` },
      { id: 'left', label: 'Align left edges', description: 'Snap all three to x 120', icon: <LayersIcon />, tone: 'accent', onSelect: act('Align left edges') },
      { id: 'middle', label: 'Align vertical centres', description: 'Line them up on y 240', icon: <LayersIcon />, onSelect: act('Align vertical centres') },
      { id: 'distribute', label: 'Distribute horizontally', description: 'Even 40px gaps between them', icon: <GridIcon />, onSelect: act('Distribute horizontally') },
    ] : asked.includes('group') ? [
      { id: 'frame', label: 'Group into a frame', description: `${selection} move together`, icon: <GridIcon />, tone: 'accent', onSelect: act('Group into a frame') },
      { id: 'lane', label: 'Make a lane', description: 'A labelled row the three can sit in', icon: <LayersIcon />, onSelect: act('Make a lane') },
    ] : asked.includes('export') || asked.includes('copy') ? [
      { id: 'svg', label: 'Export the selection as SVG', icon: <ImageIcon />, tone: 'accent', onSelect: act('Export the selection as SVG') },
      { id: 'json', label: 'Copy the nodes as JSON', description: 'With their positions and links', icon: <CopyIcon />, onSelect: act('Copy the nodes as JSON') },
      { id: 'code', label: 'Copy as a Flow snippet', icon: <CodeIcon />, onSelect: act('Copy as a Flow snippet') },
      { id: 'png', label: 'Download a PNG', description: 'At 2× for slides', icon: <DownloadIcon />, onSelect: act('Download a PNG') },
    ] : [
      { id: 'none', label: `Nothing on the canvas answers “${question}”. Try:` },
      suggest('align selected nodes'),
      suggest('group the selection'),
      suggest('export as SVG'),
    ]
    for (const row of rows) {
      await wait(250, signal)
      yield row
    }
  }

  return <Stack gap={12}>
    <Text variant="label">Flow · 3 nodes selected</Text>
    <CommandDock source={answer} value={query} onValueChange={setQuery} onSubmit={() => setRan(null)}
      placeholder="Align, group or export the selection…" style={{ maxWidth: 460 }} />
    <Text variant="hint">
      {ran ? <>Ran “{ran}”.</> : 'Ask “align selected nodes”, “group” or “export”. Escape stops an answer, a second Escape closes the dock.'}
    </Text>
  </Stack>
}

// Command dock: a small button that opens into a field, with the answer
// streaming in under it one row at a time.
const page: DocPage = {
  Demo,
  usage: `import { CommandDock, type CommandDockSource } from '@tutn/slant'

// The source answers a question with rows, one at a time. An async generator
// sets the pace; the signal aborts when the answer is stopped, replaced by a
// new question, or the dock closes.
const answer: CommandDockSource = async function* (query, { signal }) {
  const response = await fetch(\`/api/ask?q=\${encodeURIComponent(query)}\`, { signal })
  for await (const action of readActions(response)) {
    yield { id: action.id, label: action.title, description: action.detail, onSelect: () => run(action) }
  }
}

// Uncontrolled: it keeps its own open state and question. It opens to the
// width of its own box, so give it one in a flex row.
<CommandDock source={answer} style={{ maxWidth: 460 }} />

// Controlled: own the open state (to open it from a shortcut, say) and the
// question (to prefill it). Opening it moves focus into the field.
const [open, setOpen] = useState(false)
const [query, setQuery] = useState('')
<CommandDock source={answer} open={open} onOpenChange={setOpen}
  value={query} onValueChange={setQuery} onSubmit={query => log(query)} />`,
  components: ['CommandDock'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div, whose width is the width the field opens to.' },
  ],
  notes: <>
    <p>A row is <code>{'{ id, label, text?, description?, icon?, tone?, onSelect? }'}</code>. A row with <code>onSelect</code> is a button filling the row; one without is plain text, for notes and headings in the answer. The <code>tone</code> colours the row's icon, or the slanted pixel drawn in its place. The source may be an async generator or any iterable; when it throws, the answer ends quietly with the rows it gave.</p>
    <h3>Keyboard</h3>
    <p>Enter or Space on the closed button opens it and moves focus to the field. Enter asks; a new question while one is answering aborts the old answer. The ask button turns into Stop while the answer streams in. ArrowDown from the field reaches the first row button, Up and Down move between row buttons (passing over plain rows), and ArrowUp from the first row or Escape from any row returns to the field. Escape in the field stops a running answer; otherwise it closes the dock, and focus returns to the button.</p>
    <h3>Pointer</h3>
    <p>A press outside the dock closes it, aborting any answer, and leaves focus where the press put it. The question and the rows stay while it is closed, so reopening shows the last answer.</p>
    <h3>Screen readers</h3>
    <p>The closed button reports <code>aria-expanded</code> and controls the panel. While an answer streams, the list is <code>aria-busy</code>, and the announcer says “Answering…” when it starts and the count when it ends (politely, so typing isn't interrupted); the status line under the rows says the same, and describes the field. The list and the status line carry no live role of their own, so nothing is read twice. Strings come from the root's <code>messages</code> (<code>ask</code>, <code>askPlaceholder</code>, <code>answering</code>, <code>answerDone</code>, <code>noAnswer</code>, <code>stop</code>).</p>
    <h3>Motion</h3>
    <p>Opening grows the surface from the button's width to the field's, and each row rises in as it arrives. Under reduced motion the dock opens and the rows appear at once, and the answering dots stand still.</p>
  </>,
}

export default page
