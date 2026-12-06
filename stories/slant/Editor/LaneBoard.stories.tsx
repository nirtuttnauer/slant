import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, LaneBoard, Slant, type LaneBoardLane } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const lanes: LaneBoardLane[] = [
  { id: 'backlog', title: 'Backlog', cards: [
    { id: 'brief', title: 'Write the brief' },
    { id: 'fonts', title: 'Pick fonts', tone: 'accent' },
    { id: 'logo', title: 'Sketch the logo', description: 'Three directions.' },
  ] },
  { id: 'doing', title: 'In progress', tone: 'accent', cards: [
    { id: 'export', title: 'Build export', description: 'PNG and SVG.', meta: 'TASK-38' },
    { id: 'sync', title: 'Fix sync', disabled: true },
  ] },
  { id: 'review', title: 'Review', cards: [] },
  { id: 'done', title: 'Done', tone: 'success', cards: [
    { id: 'ship', title: 'Ship 0.4', tone: 'success', meta: 'TASK-27' },
  ] },
]

const meta = {
  title: 'Slant/Editor/LaneBoard',
  component: LaneBoard,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Sprint',
    defaultLanes: lanes,
    onLanesChange: fn(),
    onMove: fn(),
  },
} satisfies Meta<typeof LaneBoard>
export default meta
type Story = StoryObj<typeof meta>

// Finders: a card by its title (a card is named by all its text, so its name
// starts with the title), a lane by its title, and a lane's cards in order.
const cardIn = (root: HTMLElement, title: string) =>
  within(root).getByRole('button', { name: name => name === title || name.startsWith(`${title} `) })
const laneIn = (root: HTMLElement, title: string) => within(root).getByRole('group', { name: title })
const order = (root: HTMLElement, title: string) =>
  Array.from(laneIn(root, title).querySelectorAll('.sl-lane-card')).map(card => card.textContent)
const tabStops = (root: HTMLElement) => within(root).getAllByRole('button').filter(card => card.tabIndex === 0)
// Each lane's id and card ids, from what onLanesChange reported.
const ids = (reported: unknown) => (reported as LaneBoardLane[]).map(lane => [lane.id, lane.cards.map(card => card.id)])

// The root's assertive live region: Slant writes into it a beat after clearing it.
const region = (root: HTMLElement) => root.querySelector('[data-sl-announcer="assertive"]')
const announced = (root: HTMLElement, text: string) => waitFor(() => expect(region(root)).toHaveTextContent(text))
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// Not lifted, the arrows only move focus: Up and Down within a lane, Home and
// End to its ends, Left and Right to the nearest card of the next lane with
// cards (Review is empty, so it's skipped). One tab stop, the last focused card.
export const FocusKeys: Story = {
  name: 'Focus keys',
  play: async ({ canvasElement, args }) => {
    const card = (name: string) => cardIn(canvasElement, name)
    await expect(tabStops(canvasElement)).toEqual([card('Write the brief')])
    await userEvent.tab()
    await expect(card('Write the brief')).toHaveFocus()
    await expect(card('Write the brief')).toHaveAttribute('aria-roledescription', 'movable card')
    await userEvent.keyboard('{ArrowDown}')
    await expect(card('Pick fonts')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowDown}')
    await expect(card('Sketch the logo')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(card('Write the brief')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(card('Write the brief')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(card('Sketch the logo')).toHaveFocus()
    // Index 2 lands on In progress's last card, 1 (disabled cards still take focus).
    await userEvent.keyboard('{ArrowRight}')
    await expect(card('Fix sync')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(card('Ship 0.4')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(card('Ship 0.4')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(card('Build export')).toHaveFocus()
    await expect(tabStops(canvasElement)).toEqual([card('Build export')])
    await userEvent.keyboard('{ArrowLeft}')
    await expect(card('Write the brief')).toHaveFocus()
    await expect(within(canvasElement).getAllByRole('button').filter(item => item.hasAttribute('aria-pressed'))).toHaveLength(0)
    await expect(args.onLanesChange).not.toHaveBeenCalled()
    await expect(region(canvasElement)).toBeEmptyDOMElement()
  },
}

// Under RTL the lanes run from the right, and Left and Right swap.
export const FocusRightToLeft: Story = {
  name: 'Focus right to left',
  render: args => <Slant dir="rtl"><LaneBoard {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const card = (name: string) => cardIn(canvasElement, name)
    await expect(laneIn(canvasElement, 'In progress').getBoundingClientRect().left).toBeLessThan(laneIn(canvasElement, 'Backlog').getBoundingClientRect().left)
    card('Write the brief').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(card('Build export')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(card('Ship 0.4')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(card('Build export')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(card('Write the brief')).toHaveFocus()
  },
}

// Space picks the card up; Up, Down, Home and End move it within its lane,
// each move announced with focus kept on it; Space drops it. The caller hears
// one change, on the drop.
export const ReorderInLane: Story = {
  name: 'Reorder within a lane',
  play: async ({ canvasElement, args }) => {
    const brief = () => cardIn(canvasElement, 'Write the brief')
    brief().focus()
    await userEvent.keyboard('[Space]')
    await expect(brief()).toHaveAttribute('aria-pressed', 'true')
    await expect(brief()).toHaveAttribute('data-lifted')
    await announced(canvasElement, 'Picked up Write the brief. Backlog, position 1 of 3.')
    await userEvent.keyboard('{ArrowDown}')
    await expect(order(canvasElement, 'Backlog')).toEqual(['Pick fonts', 'Write the brief', 'Sketch the logoThree directions.'])
    await expect(brief()).toHaveFocus()
    await announced(canvasElement, 'Write the brief: Backlog, position 2 of 3.')
    await userEvent.keyboard('{ArrowDown}')
    await announced(canvasElement, 'Write the brief: Backlog, position 3 of 3.')
    await userEvent.keyboard('{ArrowDown}')
    await expect(order(canvasElement, 'Backlog')[2]).toBe('Write the brief')
    await userEvent.keyboard('{ArrowUp}')
    await announced(canvasElement, 'Write the brief: Backlog, position 2 of 3.')
    await userEvent.keyboard('{Home}')
    await announced(canvasElement, 'Write the brief: Backlog, position 1 of 3.')
    await userEvent.keyboard('{End}')
    await announced(canvasElement, 'Write the brief: Backlog, position 3 of 3.')
    await expect(brief()).toHaveFocus()
    await expect(args.onLanesChange).not.toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()

    await userEvent.keyboard('[Space]')
    await announced(canvasElement, 'Dropped Write the brief in Backlog, position 3 of 3.')
    await expect(brief()).not.toHaveAttribute('aria-pressed')
    await expect(brief()).toHaveFocus()
    await expect(args.onLanesChange).toHaveBeenCalledTimes(1)
    await expect(ids((args.onLanesChange as ReturnType<typeof fn>).mock.calls[0][0])).toEqual([
      ['backlog', ['fonts', 'logo', 'brief']], ['doing', ['export', 'sync']], ['review', []], ['done', ['ship']],
    ])
    await expect(args.onMove).toHaveBeenCalledTimes(1)
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'brief', from: { lane: 'backlog', index: 0 }, to: { lane: 'backlog', index: 2 } })
    await expect(order(canvasElement, 'Backlog')).toEqual(['Pick fonts', 'Sketch the logoThree directions.', 'Write the brief'])
  },
}

// Left and Right carry the lifted card into the adjacent lane at the same
// index (clamped), an empty lane too; Enter drops it. The counts follow.
export const MoveBetweenLanes: Story = {
  name: 'Move between lanes',
  play: async ({ canvasElement, args }) => {
    const logo = () => cardIn(canvasElement, 'Sketch the logo')
    logo().focus()
    await userEvent.keyboard('{Enter}')
    await announced(canvasElement, 'Picked up Sketch the logo. Backlog, position 3 of 3.')
    await userEvent.keyboard('{ArrowRight}')
    await announced(canvasElement, 'Sketch the logo: In progress, position 3 of 3.')
    await expect(cardIn(laneIn(canvasElement, 'In progress'), 'Sketch the logo')).toHaveFocus()
    await expect(logo()).toHaveAttribute('aria-pressed', 'true')
    await expect(laneIn(canvasElement, 'In progress')).toHaveAttribute('data-over')
    await userEvent.keyboard('{ArrowRight}')
    await announced(canvasElement, 'Sketch the logo: Review, position 1 of 1.')
    await expect(laneIn(canvasElement, 'Review')).not.toHaveTextContent('No cards')
    await expect(logo()).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await announced(canvasElement, 'Sketch the logo: Done, position 1 of 2.')
    await userEvent.keyboard('{ArrowRight}')
    await expect(order(canvasElement, 'Done')[0]).toBe('Sketch the logoThree directions.')
    await userEvent.keyboard('{ArrowLeft}')
    await announced(canvasElement, 'Sketch the logo: Review, position 1 of 1.')
    await expect(laneIn(canvasElement, 'Backlog')).toHaveTextContent('2 cards')
    await expect(args.onMove).not.toHaveBeenCalled()

    await userEvent.keyboard('{Enter}')
    await announced(canvasElement, 'Dropped Sketch the logo in Review, position 1 of 1.')
    await expect(logo()).toHaveFocus()
    await expect(args.onMove).toHaveBeenCalledTimes(1)
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'logo', from: { lane: 'backlog', index: 2 }, to: { lane: 'review', index: 0 } })
    await expect(args.onLanesChange).toHaveBeenCalledTimes(1)
    await expect(laneIn(canvasElement, 'Review')).toHaveTextContent('1 card')
    await expect(laneIn(canvasElement, 'Backlog')).toHaveTextContent('2 cards')
    // Lane counts: a visible number and the words for screen readers.
    await expect(laneIn(canvasElement, 'Review').querySelector('.sl-lane-count-number')).toHaveTextContent('1')
  },
}

// Under RTL, Left carries the lifted card to the next lane and Right back.
export const MoveRightToLeft: Story = {
  name: 'Move right to left',
  render: args => <Slant dir="rtl"><LaneBoard {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    cardIn(canvasElement, 'Write the brief').focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowLeft}')
    await announced(canvasElement, 'Write the brief: In progress, position 1 of 3.')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowRight}')
    await announced(canvasElement, 'Write the brief: In progress, position 1 of 3.')
    await userEvent.keyboard('[Space]')
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'brief', from: { lane: 'backlog', index: 0 }, to: { lane: 'doing', index: 0 } })
    await expect(order(canvasElement, 'In progress')[0]).toBe('Write the brief')
  },
}

// Escape puts the card back where it started, keeps focus on it and says so;
// nothing reaches the caller.
export const EscapeCancels: Story = {
  name: 'Escape cancels',
  play: async ({ canvasElement, args }) => {
    const fonts = () => cardIn(canvasElement, 'Pick fonts')
    fonts().focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowDown}')
    await announced(canvasElement, 'Pick fonts: In progress, position 3 of 3.')
    await userEvent.keyboard('{Escape}')
    await announced(canvasElement, 'Move cancelled. Pick fonts is back in Backlog, position 2 of 3.')
    await expect(order(canvasElement, 'Backlog')).toEqual(['Write the brief', 'Pick fonts', 'Sketch the logoThree directions.'])
    await expect(order(canvasElement, 'In progress')).toEqual(['Build exportPNG and SVG.TASK-38', 'Fix sync'])
    await expect(fonts()).toHaveFocus()
    await expect(fonts()).not.toHaveAttribute('aria-pressed')
    await expect(args.onLanesChange).not.toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()
    // Escape on a card that isn't lifted does nothing.
    await userEvent.keyboard('{Escape}')
    await expect(fonts()).toHaveFocus()
  },
}

// Moving focus away from a lifted card cancels the move too, without taking
// focus back.
export const BlurCancels: Story = {
  name: 'Blur cancels',
  render: args => <><LaneBoard {...args} /><Button>Elsewhere</Button></>,
  play: async ({ canvasElement, args }) => {
    const brief = () => cardIn(canvasElement, 'Write the brief')
    brief().focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowRight}')
    await announced(canvasElement, 'Write the brief: In progress, position 1 of 3.')
    // The move to another lane re-rendered the card; it is still lifted.
    await expect(brief()).toHaveAttribute('aria-pressed', 'true')
    await userEvent.tab()
    await expect(within(canvasElement).getByRole('button', { name: 'Elsewhere' })).toHaveFocus()
    await announced(canvasElement, 'Move cancelled. Write the brief is back in Backlog, position 1 of 3.')
    await expect(order(canvasElement, 'Backlog')[0]).toBe('Write the brief')
    await expect(brief()).not.toHaveAttribute('aria-pressed')
    await expect(args.onLanesChange).not.toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()
  },
}

// A drop where the card started is announced, but changes nothing for the caller.
export const DropInPlace: Story = {
  name: 'Drop in place',
  play: async ({ canvasElement, args }) => {
    cardIn(canvasElement, 'Write the brief').focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('[Space]')
    await announced(canvasElement, 'Dropped Write the brief in Backlog, position 1 of 3.')
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowUp}')
    await userEvent.keyboard('{Enter}')
    await announced(canvasElement, 'Dropped Write the brief in Backlog, position 1 of 3.')
    await expect(args.onLanesChange).not.toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()
  },
}

// A disabled card takes focus but can't be lifted, by keys or pointer; a
// lifted card moves past it.
export const DisabledCard: Story = {
  name: 'Disabled card',
  play: async ({ canvasElement, args }) => {
    const sync = cardIn(canvasElement, 'Fix sync')
    await expect(sync).toHaveAttribute('aria-disabled', 'true')
    sync.focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{Enter}')
    await expect(sync).not.toHaveAttribute('aria-pressed')
    const box = sync.getBoundingClientRect()
    fireEvent.pointerDown(sync, { pointerId: 1, button: 0, clientX: box.left + 10, clientY: box.top + 10 })
    fireEvent.pointerMove(sync, { pointerId: 1, clientX: box.left + 40, clientY: box.top + 40 })
    fireEvent.pointerUp(sync, { pointerId: 1, clientX: box.left + 40, clientY: box.top + 40 })
    await expect(sync).not.toHaveAttribute('data-dragging')
    await sleep(120)
    await expect(region(canvasElement)).toBeEmptyDOMElement()

    cardIn(canvasElement, 'Build export').focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('[Space]')
    await expect(args.onMove).toHaveBeenCalledTimes(1)
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'export', from: { lane: 'doing', index: 0 }, to: { lane: 'doing', index: 1 } })
    await expect(order(canvasElement, 'In progress')).toEqual(['Fix sync', 'Build exportPNG and SVG.TASK-38'])
  },
}

// Uncontrolled: the board keeps its own lanes, so a second move starts from
// where the first left the card.
export const Uncontrolled: Story = {
  play: async ({ canvasElement, args }) => {
    cardIn(canvasElement, 'Write the brief').focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('[Space]')
    await expect(args.onMove).toHaveBeenCalledTimes(2)
    await expect(args.onMove).toHaveBeenLastCalledWith({ card: 'brief', from: { lane: 'doing', index: 0 }, to: { lane: 'doing', index: 1 } })
    await expect(ids((args.onLanesChange as ReturnType<typeof fn>).mock.lastCall?.[0])[1]).toEqual(['doing', ['export', 'brief', 'sync']])
    await expect(order(canvasElement, 'Backlog')).toEqual(['Pick fonts', 'Sketch the logoThree directions.'])
  },
}

const controlledChange = fn()
const controlledMove = fn()
// A parent that holds the lanes, and either keeps what the board reports or turns it down.
function Controlled({ accept }: { accept: boolean }) {
  const [state, setState] = useState(lanes)
  return <LaneBoard label="Sprint" lanes={state} onMove={controlledMove}
    onLanesChange={next => { controlledChange(next); if (accept) setState(next) }} />
}

// Controlled: while the card is lifted the board shows the move itself; the
// parent hears one change, on the drop, and the board shows what it keeps.
export const ControlledLanes: Story = {
  name: 'Controlled',
  render: () => <Controlled accept />,
  play: async ({ canvasElement }) => {
    controlledChange.mockClear()
    controlledMove.mockClear()
    const export_ = () => cardIn(canvasElement, 'Build export')
    export_().focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowDown}')
    await expect(order(canvasElement, 'Backlog')[1]).toBe('Build exportPNG and SVG.TASK-38')
    await expect(controlledChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await expect(controlledChange).toHaveBeenCalledTimes(1)
    await expect(controlledMove).toHaveBeenCalledWith({ card: 'export', from: { lane: 'doing', index: 0 }, to: { lane: 'backlog', index: 1 } })
    await expect(order(canvasElement, 'Backlog')[1]).toBe('Build exportPNG and SVG.TASK-38')
    await expect(export_()).toHaveFocus()
  },
}

// A parent that turns the change down: the card goes back where it was,
// keeping focus.
export const ControlledRejects: Story = {
  name: 'Controlled, change turned down',
  render: () => <Controlled accept={false} />,
  play: async ({ canvasElement }) => {
    controlledChange.mockClear()
    controlledMove.mockClear()
    const brief = () => cardIn(canvasElement, 'Write the brief')
    brief().focus()
    await userEvent.keyboard('[Space]')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('[Space]')
    await expect(controlledChange).toHaveBeenCalledTimes(1)
    await expect(ids(controlledChange.mock.calls[0][0])[1]).toEqual(['doing', ['brief', 'export', 'sync']])
    await expect(controlledMove).toHaveBeenCalledTimes(1)
    await expect(order(canvasElement, 'Backlog')[0]).toBe('Write the brief')
    await expect(brief()).toHaveFocus()
  },
}

// The middle of an element, and a point in a lane's column below its cards.
const middle = (element: Element) => {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
const point = (x: number, y: number) => ({ pointerId: 1, button: 0, clientX: x, clientY: y })

// A pointer drag: past 4px the card lifts, follows the pointer and leaves a
// slot where it would land; over another lane (here the empty Review) the
// slot moves there; releasing drops it, with the same announcement and one change.
export const PointerBetweenLanes: Story = {
  name: 'Pointer between lanes',
  play: async ({ canvasElement, args }) => {
    const board = within(canvasElement).getByRole('group', { name: 'Sprint' })
    const brief = () => cardIn(canvasElement, 'Write the brief')
    const start = middle(brief())
    const grab = start.x - brief().getBoundingClientRect().left
    fireEvent.pointerDown(brief(), point(start.x, start.y))
    fireEvent.pointerMove(board, point(start.x + 2, start.y + 2))
    await sleep(30)
    await expect(brief()).not.toHaveAttribute('data-dragging')
    fireEvent.pointerMove(board, point(start.x + 10, start.y))
    await waitFor(() => expect(brief()).toHaveAttribute('data-dragging'))
    await expect(brief()).toHaveAttribute('aria-pressed', 'true')
    await expect(brief()).toHaveFocus()
    await expect(board).toHaveAttribute('data-dragging')
    await expect(laneIn(canvasElement, 'Backlog').querySelector('.sl-lane-placeholder')).not.toBeNull()
    await announced(canvasElement, 'Picked up Write the brief. Backlog, position 1 of 3.')

    const review = laneIn(canvasElement, 'Review').getBoundingClientRect()
    const target = { x: review.left + review.width / 2, y: review.top + review.height / 2 }
    fireEvent.pointerMove(board, point(target.x, target.y))
    await waitFor(() => expect(cardIn(laneIn(canvasElement, 'Review'), 'Write the brief')).toBeInTheDocument())
    await expect(laneIn(canvasElement, 'Review').querySelector('.sl-lane-placeholder')).not.toBeNull()
    await expect(laneIn(canvasElement, 'Backlog').querySelector('.sl-lane-placeholder')).toBeNull()
    await expect(laneIn(canvasElement, 'Review')).toHaveAttribute('data-over')
    // The carried card hangs from the point it was grabbed at, against the board.
    await expect(brief().offsetParent).toBe(board)
    await expect(Math.abs(brief().offsetLeft - (target.x - grab - board.getBoundingClientRect().left))).toBeLessThanOrEqual(1)
    await expect(args.onMove).not.toHaveBeenCalled()

    fireEvent.pointerUp(board, point(target.x, target.y))
    await announced(canvasElement, 'Dropped Write the brief in Review, position 1 of 1.')
    await expect(brief()).not.toHaveAttribute('data-dragging')
    await expect(board).not.toHaveAttribute('data-dragging')
    await expect(canvasElement.querySelector('.sl-lane-placeholder')).toBeNull()
    await expect(args.onMove).toHaveBeenCalledTimes(1)
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'brief', from: { lane: 'backlog', index: 0 }, to: { lane: 'review', index: 0 } })
    await expect(args.onLanesChange).toHaveBeenCalledTimes(1)
    await expect(order(canvasElement, 'Review')).toEqual(['Write the brief'])
  },
}

// Within a lane, the slot comes from the lane's other cards: below the
// midpoint of the last one, the card lands at the end.
export const PointerWithinLane: Story = {
  name: 'Pointer within a lane',
  play: async ({ canvasElement, args }) => {
    const board = within(canvasElement).getByRole('group', { name: 'Sprint' })
    const brief = cardIn(canvasElement, 'Write the brief')
    const start = middle(brief)
    const logo = cardIn(canvasElement, 'Sketch the logo').getBoundingClientRect()
    const fonts = middle(cardIn(canvasElement, 'Pick fonts'))
    fireEvent.pointerDown(brief, point(start.x, start.y))
    fireEvent.pointerMove(board, point(start.x, start.y + 8))
    await waitFor(() => expect(cardIn(canvasElement, 'Write the brief')).toHaveAttribute('data-dragging'))
    // Just past Pick fonts' midpoint: the second slot.
    fireEvent.pointerMove(board, point(start.x, fonts.y + 2))
    await waitFor(() => expect(order(canvasElement, 'Backlog')[1]).toBe('Write the brief'))
    fireEvent.pointerMove(board, point(start.x, logo.bottom + 10))
    await waitFor(() => expect(order(canvasElement, 'Backlog')[2]).toBe('Write the brief'))
    fireEvent.pointerUp(board, point(start.x, logo.bottom + 10))
    await announced(canvasElement, 'Dropped Write the brief in Backlog, position 3 of 3.')
    await expect(args.onMove).toHaveBeenCalledTimes(1)
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'brief', from: { lane: 'backlog', index: 0 }, to: { lane: 'backlog', index: 2 } })
    await expect(order(canvasElement, 'Backlog')).toEqual(['Pick fonts', 'Sketch the logoThree directions.', 'Write the brief'])
  },
}

// A press that doesn't travel only focuses the card (and makes it the tab stop).
export const PointerPress: Story = {
  name: 'Pointer press focuses',
  play: async ({ canvasElement, args }) => {
    const logo = cardIn(canvasElement, 'Sketch the logo')
    await userEvent.click(logo)
    await expect(logo).toHaveFocus()
    await expect(logo).not.toHaveAttribute('aria-pressed')
    await expect(tabStops(canvasElement)).toEqual([logo])
    await sleep(120)
    await expect(region(canvasElement)).toBeEmptyDOMElement()
    await expect(args.onMove).not.toHaveBeenCalled()
  },
}

// A cancelled pointer, or Escape mid-drag, puts the card back and says so.
export const PointerCancel: Story = {
  name: 'Pointer cancel and Escape',
  play: async ({ canvasElement, args }) => {
    const board = within(canvasElement).getByRole('group', { name: 'Sprint' })
    const fonts = () => cardIn(canvasElement, 'Pick fonts')
    const start = middle(fonts())
    const doing = middle(laneIn(canvasElement, 'In progress'))

    fireEvent.pointerDown(fonts(), point(start.x, start.y))
    fireEvent.pointerMove(board, point(start.x + 10, start.y))
    fireEvent.pointerMove(board, point(doing.x, doing.y))
    await waitFor(() => expect(order(canvasElement, 'In progress')).toContain('Pick fonts'))
    fireEvent.pointerCancel(board, point(doing.x, doing.y))
    await announced(canvasElement, 'Move cancelled. Pick fonts is back in Backlog, position 2 of 3.')
    await expect(order(canvasElement, 'Backlog')[1]).toBe('Pick fonts')
    await expect(fonts()).not.toHaveAttribute('data-dragging')

    const again = middle(fonts())
    fireEvent.pointerDown(fonts(), point(again.x, again.y))
    fireEvent.pointerMove(board, point(again.x + 10, again.y))
    fireEvent.pointerMove(board, point(doing.x, doing.y))
    await waitFor(() => expect(order(canvasElement, 'In progress')).toContain('Pick fonts'))
    await expect(fonts()).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await announced(canvasElement, 'Move cancelled. Pick fonts is back in Backlog, position 2 of 3.')
    await expect(order(canvasElement, 'Backlog')[1]).toBe('Pick fonts')
    // The press is over: later moves and the release do nothing.
    fireEvent.pointerMove(board, point(doing.x, doing.y + 20))
    fireEvent.pointerUp(board, point(doing.x, doing.y + 20))
    await sleep(30)
    await expect(fonts()).not.toHaveAttribute('data-dragging')
    await expect(args.onMove).not.toHaveBeenCalled()
    await expect(args.onLanesChange).not.toHaveBeenCalled()
  },
}

// renderCard draws the content, which names the card; the card element and
// its keys stay the board's, and announcements use the card's `text`.
export const CustomCards: Story = {
  name: 'Custom cards',
  args: {
    defaultLanes: lanes.map(lane => ({ ...lane, cards: lane.cards.map(card => ({ ...card, text: `Task ${card.id}` })) })),
    renderCard: (card, { lifted }) => <span>{lifted ? `Moving ${card.text}` : card.text}</span>,
  },
  play: async ({ canvasElement, args }) => {
    const brief = cardIn(canvasElement, 'Task brief')
    await expect(brief).toHaveClass('sl-lane-card')
    brief.focus()
    await userEvent.keyboard('[Space]')
    await expect(cardIn(canvasElement, 'Moving Task brief')).toHaveFocus()
    await announced(canvasElement, 'Picked up Task brief. Backlog, position 1 of 3.')
    await userEvent.keyboard('{ArrowDown}')
    await announced(canvasElement, 'Task brief: Backlog, position 2 of 3.')
    await userEvent.keyboard('[Space]')
    await expect(args.onMove).toHaveBeenCalledWith({ card: 'brief', from: { lane: 'backlog', index: 0 }, to: { lane: 'backlog', index: 1 } })
    await expect(cardIn(canvasElement, 'Task brief')).toHaveFocus()
  },
}

// The ref reaches the board, and className and other attributes land on it.
const boardRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <LaneBoard {...args} ref={boardRef} className="sprint-board" data-testid="sprint" />,
  play: async ({ canvasElement }) => {
    const board = within(canvasElement).getByRole('group', { name: 'Sprint' })
    await expect(boardRef.current).toBe(board)
    await expect(board).toHaveClass('sl-lane-board', 'sprint-board')
    await expect(board).toHaveAttribute('data-testid', 'sprint')
    await expect(within(board).getAllByRole('group')).toHaveLength(4)
    await expect(laneIn(canvasElement, 'Review')).toHaveTextContent('No cards')
    const brief = cardIn(canvasElement, 'Write the brief')
    await expect(document.getElementById(brief.getAttribute('aria-describedby') ?? '')).toHaveTextContent('Press Space to pick the card up')
  },
}

export const DocsDemo = docsDemo('lane-board')
