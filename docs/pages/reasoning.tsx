import { useEffect, useRef, useState } from 'react'
import { Button, Reasoning, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const thoughts = [
  'The reader asks where checkpoints are kept.',
  'The project notes say each step writes one to the project folder.',
  'Sync is off by default, so they stay on this machine until it is turned on.',
]

// How long each thought takes to stream in, in milliseconds.
const pace = 800

// A finished thought, folded under its duration. Ask again and it opens,
// shimmers while the thoughts stream in, then folds itself and says how long
// it took. Open or close it mid-thought and it stays as you left it.
function Demo() {
  const [thinking, setThinking] = useState(false)
  const [shown, setShown] = useState(thoughts.length)
  const [duration, setDuration] = useState(4)
  const timer = useRef<number>()
  useEffect(() => () => clearInterval(timer.current), [])
  const ask = () => {
    clearInterval(timer.current)
    let count = 1
    setShown(count)
    setThinking(true)
    timer.current = window.setInterval(() => {
      count += 1
      setShown(count)
      if (count < thoughts.length) return
      clearInterval(timer.current)
      setThinking(false)
      setDuration(Math.round((thoughts.length * pace) / 1000))
    }, pace)
  }
  return <Stack gap={12}>
    <Reasoning thinking={thinking} duration={duration}>{thoughts.slice(0, shown).join(' ')}</Reasoning>
    <Text>{thinking ? 'Working on an answer.' : 'In the project folder, on this machine. Turn on sync to keep a copy in the cloud.'}</Text>
    <div><Button size="sm" onClick={ask}>Ask again</Button></div>
  </Stack>
}

// Reasoning: a model's thinking, open while it thinks and folded when done.
const page: DocPage = {
  Demo,
  piece: pieceById('assistant'),
  usage: `import { Reasoning } from '@tutn/slant'

// Open, with the title shimmering "Thinking…", while the model thinks; folded
// under "Thought for 4 seconds" once thinking turns false.
<Reasoning thinking={streaming} duration={seconds}>{reasoningText}</Reasoning>

// A reader who opens or closes it mid-thought keeps it that way. Controlled,
// open wins, and the folding only reaches onOpenChange.
<Reasoning thinking={streaming} duration={seconds} open={open} onOpenChange={setOpen}>
  {reasoningText}
</Reasoning>

// Your own title. It still shimmers while thinking.
<Reasoning thinking={streaming} title="Planning the migration">{plan}</Reasoning>`,
  components: ['Reasoning'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div, which carries `data-thinking` while thinking. `heading`, `disabled` and `toggleProps` work as on Disclosure.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the toggle' },
    { keys: 'Enter / Space', does: 'opens or folds the reasoning' },
  ],
  a11y: [
    'The toggle is a button inside a heading (`heading`, an h3 by default), with `aria-expanded` and `aria-controls` on the panel, as Disclosure’s.',
    'The title stays real text while it shimmers, so the button is named “Thinking…” and then “Thought for 4 seconds”. The sparkle before it is hidden from screen readers.',
    'When thinking ends it announces `messages.thoughtFor(duration)` once, politely, through the root’s announcer. The reasoning itself is not announced as it streams, so a screen reader is not read every token; open the panel to read it.',
    'It folds itself only for a reader who left it alone: open or close it mid-thought and it stays as you left it.',
  ],
  notes: <>
    <h3>Motion and direction</h3>
    <p>The title’s sweep is Shimmer’s: under <code>prefers-reduced-motion</code> it rests as plain muted text, and the panel opens without Disclosure’s fade. The hairline beside the reasoning sits at the inline start, so under <code>dir="rtl"</code> it moves to the right and the sweep runs from the right.</p>
    <h3>Content</h3>
    <p>The panel sets smaller muted text for the reasoning, so pass plain text, or <code>Text variant="hint"</code>, rather than body text.</p>
  </>,
  related: ['disclosure', 'shimmer', 'sources', 'message', 'thread'],
}

export default page
