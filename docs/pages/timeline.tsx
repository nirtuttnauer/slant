import { useState } from 'react'
import { Button, Row, Stack, Text, Timeline } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const done = [
  { id: 'created', title: 'Task created', meta: 'From the backlog', time: '2h ago', done: true },
  { id: 'saved', title: 'Checkpoint saved', meta: '3 files · next step recorded', time: '1h ago', done: true },
  { id: 'checks', title: 'Checks passed', meta: '42 tests · lint clean', time: '12m ago', done: true },
]

const release = [
  { id: 'plan', title: 'Planned', meta: 'Three steps', done: true },
  { id: 'build', title: 'Built', meta: 'All green', done: true },
  { id: 'review', title: 'In review', meta: 'Waiting for Ada' },
  { id: 'ship', title: 'Shipped', meta: 'Not yet' },
]

function Demo() {
  const [merged, setMerged] = useState(false)
  const items = [...done, { id: 'merge', title: merged ? 'Merged' : 'Merge', meta: merged ? 'Into main' : 'Waiting for you', time: merged ? 'just now' : '—', done: merged, fresh: merged, live: true }]
  return <Stack gap={14}>
    <Timeline items={items} />
    <Row>
      <Button variant="primary" disabled={merged} onClick={() => setMerged(true)}>{merged ? 'Merged' : 'Merge'}</Button>
      {merged && <Button variant="ghost" onClick={() => setMerged(false)}>Undo</Button>}
    </Row>
    <Text variant="hint">Horizontal, for a short run of stages:</Text>
    <Timeline items={release} orientation="horizontal" aria-label="Release stages" />
  </Stack>
}

// Timeline: a vertical or horizontal timeline of checkpoints with live and fresh states.
const page: DocPage = {
  Demo,
  piece: pieceById('timeline'),
  usage: `import { Timeline } from '@tutn/slant'

// The data form: one entry per item, top to bottom. The ref goes to the <ol>.
<Timeline ref={listRef} items={[
  { id: 'created', title: 'Task created', meta: 'From the backlog', time: '2h ago', done: true },
  { id: 'saved', title: 'Checkpoint saved', meta: '3 files', time: '1h ago', done: true },
  // live announces changes; fresh plays the pop animation once.
  { id: 'merge', title: merged ? 'Merged' : 'Merge', meta: 'Waiting for you', done: merged, fresh: merged, live: true },
]} />

// Horizontal: equal columns from the inline start, node on top, text under it.
<Timeline orientation="horizontal" items={stages} aria-label="Release stages" />`,
  components: ['Timeline'],
  // TimelineItem's fields, which the generated table (props only) cannot see.
  props: [
    { name: 'item.id', type: 'string', required: true, description: 'A stable key.' },
    { name: 'item.title / meta / time', type: 'ReactNode', description: 'The headline (required), the detail line, and the time: at the end of the row, or under the text when horizontal.' },
    { name: 'item.done', type: 'boolean', default: 'false', description: 'Fills the node; undone titles are muted.' },
    { name: 'item.fresh', type: 'boolean', default: 'false', description: 'Plays the pop animation on the node.' },
    { name: 'item.live', type: 'boolean', default: 'false', description: 'Makes the entry a polite live region.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLOListElement>', description: 'className, style, the ref and other attributes go on the <ol>.' },
  ],
  notes: <>
    <p>The timeline is an ordered list, so screen readers hear how many steps there are and where each one sits. It takes no focus and has no keyboard behaviour. An entry marked <code>live</code> is a polite live region: change its title or meta and the change is read out.</p>
    <p><code>orientation="horizontal"</code> lays the entries in equal columns, with the node on top, the connector running along the inline axis to the next node, and the text under it. The columns share the width and the text wraps, so there is never a scrolling container: keep a horizontal timeline to a handful of short steps, and use the vertical one for a long history. The orientation is rendered as <code>data-orientation</code>.</p>
    <p>Both layouts use logical properties, so under <code>dir="rtl"</code> they mirror: the vertical connector moves to the right edge, and a horizontal timeline runs from the right.</p>
  </>,
}

export default page
