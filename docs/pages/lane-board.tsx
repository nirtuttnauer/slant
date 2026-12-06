import { useState } from 'react'
import { Kbd, LaneBoard, LockIcon, Stack, Text, type LaneBoardLane, type LaneBoardMove } from '@tutn/slant'
import type { DocPage } from '../types'

// A card's meta row: the task id, who has it, and its estimate.
const meta = (task: string, owner: string, estimate: string) => <><span>{task}</span><span>{owner}</span><span>{estimate}</span></>

const sprint: LaneBoardLane[] = [
  { id: 'backlog', title: 'Backlog', cards: [
    { id: 'TASK-41', title: 'Export frames as PNG', description: 'The selection or the whole canvas, at 1× and 2×.', meta: meta('TASK-41', 'Noa', '3 pts') },
    { id: 'TASK-44', title: 'Snap nodes to the grid', tone: 'neutral', meta: meta('TASK-44', 'Ido', '2 pts') },
    { id: 'TASK-45', title: 'Nudge clips with the arrows', description: 'Shift moves a whole beat.', meta: meta('TASK-45', 'Maya', '1 pt') },
  ] },
  { id: 'doing', title: 'In progress', tone: 'accent', cards: [
    { id: 'TASK-38', title: 'Colour fields in the inspector', description: 'A hex field beside the swatch.', tone: 'accent', meta: meta('TASK-38', 'Nir', '3 pts') },
    { id: 'TASK-36', title: 'Zoom the timeline', tone: 'accent', meta: meta('TASK-36', 'Noa', '5 pts') },
  ] },
  { id: 'review', title: 'Review', tone: 'warning', cards: [] },
  { id: 'done', title: 'Done', tone: 'success', cards: [
    { id: 'TASK-30', title: 'Undo for node moves', tone: 'success', meta: meta('TASK-30', 'Ido', '2 pts') },
    { id: 'TASK-27', title: 'Release 0.4.0', description: 'Shipped; the card is locked.', tone: 'success', disabled: true,
      meta: <><LockIcon size={12} /><span>TASK-27</span></> },
  ] },
]

// A sprint board, controlled: the page keeps the lanes and reports the last move.
function Demo() {
  const [lanes, setLanes] = useState(sprint)
  const [last, setLast] = useState<LaneBoardMove | null>(null)
  const title = (lane: string) => lanes.find(item => item.id === lane)?.title
  return <Stack gap={14}>
    <LaneBoard label="Sprint 14" lanes={lanes} onLanesChange={setLanes} onMove={setLast} />
    <Text variant="hint">
      {last ? `Moved ${last.card} from ${title(last.from.lane)} to ${title(last.to.lane)}, position ${last.to.index + 1}. ` : 'Drag a card, or focus one and press '}
      {!last && <><Kbd>Space</Kbd> to pick it up, the arrows to move it and <Kbd>Space</Kbd> to drop it.</>}
    </Text>
  </Stack>
}

// LaneBoard: lanes of cards moved within and between lanes, by pointer or keyboard.
const page: DocPage = {
  Demo,
  usage: `import { LaneBoard, type LaneBoardLane } from '@tutn/slant'

const lanes: LaneBoardLane[] = [
  { id: 'backlog', title: 'Backlog', cards: [
    { id: 'TASK-41', title: 'Export frames as PNG', description: 'At 1× and 2×.', meta: 'TASK-41 · Noa' },
  ] },
  { id: 'doing', title: 'In progress', tone: 'accent', cards: [
    { id: 'TASK-38', title: 'Colour fields', tone: 'accent' },
    { id: 'TASK-27', title: 'Release 0.4.0', disabled: true },
  ] },
  { id: 'review', title: 'Review', cards: [] },
]

// Uncontrolled: the board keeps its own lanes and reports each drop.
<LaneBoard label="Sprint 14" defaultLanes={lanes} onMove={move => save(move)} />

// Controlled: you hold the lanes. onLanesChange fires once per drop that
// moved a card, never while a card is lifted or on a cancel.
const [board, setBoard] = useState(lanes)
<LaneBoard label="Sprint 14" lanes={board} onLanesChange={setBoard} />

// Your own card content; the card element, its keys and its dragging stay
// the board's. Give such cards a text, the name screen readers hear.
<LaneBoard label="Sprint 14" defaultLanes={lanes}
  renderCard={(card, { lifted }) => <TaskSummary task={card.id} raised={lifted} />} />`,
  components: ['LaneBoard'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the board, the root group element.' },
  ],
  notes: <>
    <p>A lane is <code>{'{ id, title, cards, tone? }'}</code>; a card is <code>{'{ id, title, text?, description?, meta?, tone?, disabled? }'}</code>. A drop that moved a card calls <code>onLanesChange</code> with every lane in the new arrangement and then <code>onMove</code> with <code>{'{ card, from, to }'}</code>, each lane and index as it is after the move. A drop where the card started, and a cancel, call neither. A disabled card can't be picked up; it stays focusable, and other cards move past it.</p>
    <h3>Keyboard</h3>
    <p>The board is one tab stop, the last card focused. Up and Down move focus within a lane, Left and Right to the nearest card in the next lane with cards, Home and End to the lane's first and last card. Space or Enter picks the card up. While it's lifted, Up and Down move it within its lane, Left and Right into the next lane (an empty one too) at the same position, Home and End to the top and bottom; focus stays on the card. Space or Enter drops it, and Escape, or moving focus away, puts it back where it started. Left and Right swap under right-to-left text.</p>
    <h3>Pointer</h3>
    <p>Press a card and move it a few pixels to carry it: it lifts, tilts and follows the pointer, and a dashed slot shows where it will land, found from the lane under the pointer and the midpoints of that lane's cards. Releasing drops it; Escape or a cancelled pointer puts it back. A press that doesn't move only focuses the card. Cards don't scroll the page on touch, so swipe the lane headers or the gaps to scroll.</p>
    <h3>Screen readers</h3>
    <p>The board and each lane are groups named by the board's <code>label</code> and the lane's title; each lane's count is read as "3 cards". A card is a button with the role description "movable card", named by its content (title, description and meta, or what <code>renderCard</code> draws, which must not be interactive) and described by the instructions; it reads as pressed while lifted, and a disabled card as unavailable. Picking up, each keyboard move, dropping and cancelling are announced assertively through the root's live region, with the card's name, its lane and its position, such as "Export frames as PNG: In progress, position 1 of 3." The words come from the root's <code>messages</code>; a card whose title isn't plain text, or one drawn by <code>renderCard</code>, needs a <code>text</code> to be named in them. A pointer drag announces the pick-up, the drop and a cancel, not every slot it passes.</p>
    <h3>Reduced motion</h3>
    <p>Cards move without the lift and tilt transitions, and nothing waits on an animation: a lifted or carried card is drawn in its final state at once.</p>
  </>,
}

export default page
