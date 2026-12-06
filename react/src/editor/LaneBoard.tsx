import {
  forwardRef, useId, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import type { SlantMessages } from '../internal'
import type { Tone } from '../theme'

export type LaneBoardCard = {
  /** The card's id, unique across the board: what `onMove` reports. */
  id: string
  /** The card's visible title. The card is named by its content: title, description and meta, in that order. */
  title: ReactNode
  /**
   * The card's name in announcements, for a `title` that isn't plain text (or cards drawn by `renderCard`).
   * @default the title when it's a string, else the id
   */
  text?: string
  /** A muted line or two under the title. */
  description?: ReactNode
  /** A row of small details under the description: an id, an owner, a due date. */
  meta?: ReactNode
  /** Marks the card with a slanted pixel in this colour. */
  tone?: Tone
  /** The card can't be picked up, by keyboard or pointer. It stays focusable, and other cards move past it. */
  disabled?: boolean
}

export type LaneBoardLane = {
  /** The lane's id, unique across the board: what `onMove` reports. */
  id: string
  /** The lane's visible title, and the name of its group. */
  title: string
  /** The cards in the lane, top to bottom. */
  cards: readonly LaneBoardCard[]
  /** Marks the lane's header with a slanted pixel in this colour. */
  tone?: Tone
}

export type LaneBoardMove = {
  /** The id of the card that moved. */
  card: string
  /** Where it was: its lane's id and its index there. */
  from: { lane: string; index: number }
  /** Where it landed: its lane's id and its index in that lane after the move. */
  to: { lane: string; index: number }
}

export type LaneBoardProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The lanes and their cards, when controlled. Pass `onLanesChange` too and keep what it reports. */
  lanes?: readonly LaneBoardLane[]
  /**
   * The lanes an uncontrolled board starts with; it keeps its own after that.
   * @default []
   */
  defaultLanes?: readonly LaneBoardLane[]
  /**
   * Called with every lane, in the new arrangement, once per drop that moved a
   * card. Not called while a card is lifted, on a cancel, or on a drop where the card started.
   */
  onLanesChange?: (lanes: LaneBoardLane[]) => void
  /** Called with the move once per drop that changed a card's position, after `onLanesChange`. */
  onMove?: (move: LaneBoardMove) => void
  /** The board's accessible name. */
  label: string
  /**
   * Draws a card's content in place of its title, description and meta. The
   * card element (focus, keys, dragging, its look) stays the board's, and is
   * named by this content, which must not be interactive. Give such cards a
   * `text` for the announcements.
   */
  renderCard?: (card: LaneBoardCard, state: { lifted: boolean }) => ReactNode
}

type Spot = { lane: string; index: number }
// A card held by the keyboard or the pointer, and where it would land if
// dropped now. While a card is held the board shows that arrangement; the
// lanes it holds (or the caller holds) change only on the drop.
type Lift = { card: string; to: Spot; via: 'keyboard' | 'pointer'; size?: { width: number; height: number } }
type Press = { card: string; pointerId: number; x: number; y: number; grab: { x: number; y: number }; dragging: boolean }
type Announcement = SlantMessages['cardMoved']

// Presses that travel further than this are drags; shorter ones only focus the card.
const dragDistance = 4
const keys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', ' ', 'Enter', 'Escape'])

const nameOf = (card: LaneBoardCard) =>
  card.text ?? (typeof card.title === 'string' || typeof card.title === 'number' ? String(card.title) : card.id)

function locate(lanes: readonly LaneBoardLane[], card: string): Spot | null {
  for (const lane of lanes) {
    const index = lane.cards.findIndex(item => item.id === card)
    if (index >= 0) return { lane: lane.id, index }
  }
  return null
}

// The lanes with the card taken out of its lane and put at `to` (an index in
// the target lane once the card has left it). Lanes it doesn't touch keep
// their identity.
function arrange(lanes: readonly LaneBoardLane[], card: string, to: Spot): LaneBoardLane[] {
  let moved: LaneBoardCard | undefined
  const without = lanes.map(lane => {
    const index = lane.cards.findIndex(item => item.id === card)
    if (index < 0) return lane
    moved = lane.cards[index]
    return { ...lane, cards: lane.cards.filter((_, at) => at !== index) }
  })
  const placed = moved
  if (!placed) return [...lanes]
  return without.map(lane => lane.id !== to.lane ? lane
    : { ...lane, cards: [...lane.cards.slice(0, to.index), placed, ...lane.cards.slice(to.index)] })
}

// What a held card means for the lanes as they are now: where it came from,
// where it would land (clamped to its lane), and the arrangement to show. A
// card the caller took away mid-move, or a lift of nothing, holds nothing.
function resolve(lanes: readonly LaneBoardLane[], lift: Lift | null) {
  const origin = lift ? locate(lanes, lift.card) : null
  if (!lift || !origin) return { held: null, origin: null, to: null, shown: lanes }
  const target = lanes.find(lane => lane.id === lift.to.lane)
  const to = target
    ? { lane: target.id, index: Math.min(lift.to.index, target.cards.filter(card => card.id !== lift.card).length) }
    : origin
  return { held: lift, origin, to, shown: arrange(lanes, lift.card, to) as readonly LaneBoardLane[] }
}

// Lanes of cards, moved within a lane and between lanes by keyboard or pointer.
// The board is one tab stop (the last focused card). Space or Enter picks the
// focused card up; while it's lifted the arrows, Home and End move it (Left
// and Right swap under RTL), Space or Enter drops it, and Escape or leaving
// the card puts it back. A pointer drag lifts the card once the press travels
// a few pixels, shows the slot it would land in, and drops on release.
// Pick-ups, keyboard moves, drops and cancels are announced through the
// root's announcer; the caller hears one change per drop that moved a card.
export const LaneBoard = forwardRef<HTMLDivElement, LaneBoardProps>(function LaneBoard({
  lanes: lanesProp, defaultLanes, onLanesChange, onMove, label, renderCard,
  className, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, ...rest
}, ref) {
  const { messages, announce } = useSlant()
  const base = useId()
  const hintId = safeId(base, 'hint')
  const [lanes, setLanes] = useControllableState<readonly LaneBoardLane[]>({
    value: lanesProp,
    defaultValue: defaultLanes ?? [],
    onChange: next => onLanesChange?.(next as LaneBoardLane[]),
  })
  const [lift, setLiftState] = useState<Lift | null>(null)
  const [active, setActive] = useState<string | null>(null)

  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const cardElements = useRef(new Map<string, HTMLElement>())
  const laneElements = useRef(new Map<string, HTMLElement>())
  // The latest lift and lanes, for handlers that run before the render a
  // previous event asked for (pointer moves come faster than renders).
  const liftRef = useRef(lift)
  const lanesRef = useRef(lanes)
  lanesRef.current = lanes
  const setLift = (next: Lift | null) => { liftRef.current = next; setLiftState(next) }
  const press = useRef<Press | null>(null)
  // The card to focus once the next render lands: a moved card is a new
  // element when it changes lanes, and can lose focus when it changes places.
  const refocus = useRef<{ card: string; scroll: boolean } | null>(null)
  // Set while a keyboard move re-renders the lifted card, so a blur that
  // comes with it isn't taken for the user leaving.
  const moving = useRef(false)
  // Where the carried card sits, in px from the board's padding box.
  const carried = useRef({ x: 0, y: 0 })

  const { held, to, shown } = resolve(lanes, lift)
  // The one tab stop: the last focused card while it's on the board, else the first.
  const all = shown.flatMap(lane => lane.cards)
  const tabStop = all.some(card => card.id === active) ? active : all[0]?.id

  useIsomorphicLayoutEffect(() => {
    // The lifted card left the lanes (the caller removed it): nothing is held.
    if (lift && !held) setLift(null)
    const next = refocus.current
    if (next) {
      refocus.current = null
      const element = cardElements.current.get(next.card)
      if (element && element.ownerDocument.activeElement !== element) element.focus({ preventScroll: !next.scroll })
    }
    moving.current = false
  })

  const current = () => resolve(lanesRef.current, liftRef.current)
  const cardById = (id: string) => lanesRef.current.flatMap(lane => lane.cards).find(card => card.id === id)
  const say = (message: Announcement, card: LaneBoardCard, arrangement: readonly LaneBoardLane[], spot: Spot) => {
    const lane = arrangement.find(item => item.id === spot.lane)
    announce(message(nameOf(card), lane?.title ?? '', spot.index + 1, lane?.cards.length ?? 0), 'assertive')
  }

  const pickUp = (card: LaneBoardCard, via: Lift['via'], size?: Lift['size']) => {
    const from = locate(lanesRef.current, card.id)
    if (!from) return
    setLift({ card: card.id, to: from, via, size })
    say(messages.cardPickedUp, card, lanesRef.current, from)
  }

  // Moves the held card to a new spot: shown at once, focus kept on it, and
  // announced for keyboard moves.
  const moveTo = (card: LaneBoardCard, spot: Spot, announceIt: boolean) => {
    const now = current()
    if (!now.held || !now.to || (spot.lane === now.to.lane && spot.index === now.to.index)) return
    moving.current = true
    refocus.current = { card: card.id, scroll: now.held.via === 'keyboard' }
    setLift({ ...now.held, to: spot })
    if (announceIt) say(messages.cardMoved, card, arrange(lanesRef.current, card.id, spot), spot)
  }

  // Drops the held card where it is: one change for the caller when it moved.
  const drop = (card: LaneBoardCard) => {
    const { origin, to: spot } = current()
    if (!origin || !spot) return
    const next = arrange(lanesRef.current, card.id, spot)
    setLift(null)
    refocus.current = { card: card.id, scroll: false }
    say(messages.cardDropped, card, next, spot)
    if (origin.lane === spot.lane && origin.index === spot.index) return
    setLanes(next)
    onMove?.({ card: card.id, from: origin, to: spot })
  }

  // Puts the held card back where it started.
  const cancel = (card: LaneBoardCard, keepFocus: boolean) => {
    const { origin } = current()
    if (!origin) return
    setLift(null)
    if (keepFocus) refocus.current = { card: card.id, scroll: false }
    say(messages.cardMoveCancelled, card, lanesRef.current, origin)
  }

  const endPress = () => {
    const ended = press.current
    press.current = null
    if (ended?.dragging) {
      try { root.current?.releasePointerCapture(ended.pointerId) } catch { /* already released */ }
    }
  }

  const focusCard = (id: string | undefined) => { if (id) cardElements.current.get(id)?.focus() }

  const onCardKeyDown = (event: KeyboardEvent<HTMLDivElement>, card: LaneBoardCard) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !keys.has(event.key)) return
    const key = event.key
    const now = current()
    const rtl = isRtl(event.currentTarget)
    const sideways = key === 'ArrowRight' ? (rtl ? -1 : 1) : key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0
    const laneIndex = now.shown.findIndex(lane => lane.cards.some(item => item.id === card.id))
    if (laneIndex < 0) return
    const lane = now.shown[laneIndex]
    const index = lane.cards.findIndex(item => item.id === card.id)

    // A pointer drag in progress: Escape cancels it, other keys wait.
    if (now.held?.via === 'pointer') {
      event.preventDefault()
      if (key === 'Escape' && now.held.card === card.id) { endPress(); cancel(card, true) }
      return
    }

    if (now.held?.card === card.id) {
      event.preventDefault()
      const last = lane.cards.length - 1
      if (key === ' ' || key === 'Enter') drop(card)
      else if (key === 'Escape') cancel(card, true)
      else if (key === 'ArrowUp' && index > 0) moveTo(card, { lane: lane.id, index: index - 1 }, true)
      else if (key === 'ArrowDown' && index < last) moveTo(card, { lane: lane.id, index: index + 1 }, true)
      else if (key === 'Home') moveTo(card, { lane: lane.id, index: 0 }, true)
      else if (key === 'End') moveTo(card, { lane: lane.id, index: last }, true)
      else if (sideways) {
        // The adjacent lane, empty or not, at the same index or its end.
        const next = now.shown[laneIndex + sideways]
        if (next) moveTo(card, { lane: next.id, index: Math.min(index, next.cards.length) }, true)
      }
      return
    }

    // Not lifted. Escape is left to whatever holds the board (a dialog, say).
    if (key === 'Escape') return
    event.preventDefault()
    if (key === ' ' || key === 'Enter') { if (!card.disabled) pickUp(card, 'keyboard'); return }
    if (key === 'ArrowUp') focusCard(lane.cards[index - 1]?.id)
    else if (key === 'ArrowDown') focusCard(lane.cards[index + 1]?.id)
    else if (key === 'Home') focusCard(lane.cards[0]?.id)
    else if (key === 'End') focusCard(lane.cards[lane.cards.length - 1]?.id)
    else {
      // The nearest lane that way with cards in it, at the nearest index.
      for (let at = laneIndex + sideways; at >= 0 && at < now.shown.length; at += sideways) {
        const next = now.shown[at]
        if (next.cards.length) { focusCard(next.cards[Math.min(index, next.cards.length - 1)].id); break }
      }
    }
  }

  const onCardBlur = (card: LaneBoardCard) => {
    const lifted = liftRef.current
    if (lifted?.via === 'keyboard' && lifted.card === card.id && !moving.current) cancel(card, false)
  }

  const onCardPointerDown = (event: PointerEvent<HTMLDivElement>, card: LaneBoardCard) => {
    // A press that never travelled may have ended outside the board unseen; a new one replaces it.
    if (event.button !== 0 || card.disabled || liftRef.current || press.current?.dragging) return
    const box = event.currentTarget.getBoundingClientRect()
    press.current = {
      card: card.id, pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      grab: { x: event.clientX - box.left, y: event.clientY - box.top }, dragging: false,
    }
  }

  // The spot under the pointer: the lane whose column holds it (else the
  // nearest), and the slot among that lane's other cards by their midpoints.
  const hitTest = (x: number, y: number, card: string): Spot | null => {
    let best: { lane: LaneBoardLane; distance: number } | null = null
    for (const lane of current().shown) {
      const box = laneElements.current.get(lane.id)?.getBoundingClientRect()
      if (!box) continue
      const distance = x < box.left ? box.left - x : x > box.right ? x - box.right : 0
      if (!best || distance < best.distance) best = { lane, distance }
    }
    if (!best) return null
    let index = 0
    for (const item of best.lane.cards) {
      if (item.id === card) continue
      const box = cardElements.current.get(item.id)?.getBoundingClientRect()
      if (box && box.top + box.height / 2 < y) index++
    }
    return { lane: best.lane.id, index }
  }

  // Writes the carried card's position. Physical px (left and top), because
  // the pointer's coordinates are physical.
  const carry = (x: number, y: number, pressed: Press) => {
    const board = root.current
    if (!board) return
    const box = board.getBoundingClientRect()
    carried.current = { x: x - pressed.grab.x - box.left - board.clientLeft, y: y - pressed.grab.y - box.top - board.clientTop }
    const element = cardElements.current.get(pressed.card)
    element?.style.setProperty('--sl-lane-carry-x', `${carried.current.x}px`)
    element?.style.setProperty('--sl-lane-carry-y', `${carried.current.y}px`)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const pressed = press.current
    if (!pressed || event.pointerId !== pressed.pointerId) return
    const card = cardById(pressed.card)
    if (!card) { press.current = null; return }
    if (!pressed.dragging) {
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) <= dragDistance) return
      const element = cardElements.current.get(card.id)
      const box = element?.getBoundingClientRect()
      pressed.dragging = true
      // The board takes the capture, since the card's element changes as it changes lanes.
      try { root.current?.setPointerCapture(event.pointerId) } catch { /* not an active pointer (a synthetic event) */ }
      element?.focus({ preventScroll: true })
      carry(event.clientX, event.clientY, pressed)
      pickUp(card, 'pointer', { width: box?.width ?? 0, height: box?.height ?? 0 })
    } else {
      carry(event.clientX, event.clientY, pressed)
    }
    event.preventDefault()
    const spot = hitTest(event.clientX, event.clientY, card.id)
    if (spot) moveTo(card, spot, false)
  }

  const handlePointerUp = () => {
    const pressed = press.current
    endPress()
    const card = pressed?.dragging ? cardById(pressed.card) : undefined
    if (card) drop(card)
  }

  const handlePointerCancel = () => {
    const pressed = press.current
    endPress()
    const card = pressed?.dragging ? cardById(pressed.card) : undefined
    if (card) cancel(card, true)
  }

  const dragging = held?.via === 'pointer'
  return <div {...rest} ref={rootRef} className={cx('sl-lane-board', className)} role="group" aria-label={label}
    data-dragging={dragging ? '' : undefined}
    onPointerMove={event => { onPointerMove?.(event); handlePointerMove(event) }}
    onPointerUp={event => { onPointerUp?.(event); if (press.current?.pointerId === event.pointerId) handlePointerUp() }}
    onPointerCancel={event => { onPointerCancel?.(event); if (press.current?.pointerId === event.pointerId) handlePointerCancel() }}
    onLostPointerCapture={event => {
      onLostPointerCapture?.(event)
      // The capture went without a release (the board lost it): put the card back.
      if (press.current?.dragging && press.current.pointerId === event.pointerId) handlePointerCancel()
    }}>
    <div className="sl-lane-board-lanes">
      {shown.map(lane => {
        const titleId = safeId(base, 'lane', lane.id)
        return <div key={lane.id} ref={element => { if (element) laneElements.current.set(lane.id, element); else laneElements.current.delete(lane.id) }}
          className="sl-lane" role="group" aria-labelledby={titleId} data-over={to?.lane === lane.id ? '' : undefined}>
          <div className="sl-lane-header">
            {lane.tone && <span className="sl-lane-pixel" data-tone={lane.tone} aria-hidden="true" />}
            <span className="sl-lane-title" id={titleId}>{lane.title}</span>
            <span className="sl-lane-count">
              <span className="sl-lane-count-number" aria-hidden="true">{lane.cards.length}</span>
              <span className="sl-sr">{messages.cardCount(lane.cards.length)}</span>
            </span>
          </div>
          {lane.cards.length ? <ul className="sl-lane-list" role="list">
            {lane.cards.map(card => {
              const lifted = held?.card === card.id
              const carriedHere = lifted && dragging
              const style = carriedHere ? {
                '--sl-lane-carry-x': `${carried.current.x}px`,
                '--sl-lane-carry-y': `${carried.current.y}px`,
                '--sl-lane-carry-width': `${held?.size?.width ?? 0}px`,
              } as CSSProperties : undefined
              return <li key={card.id} className="sl-lane-item">
                {carriedHere && <div className="sl-lane-placeholder" aria-hidden="true" style={{ blockSize: held?.size?.height }} />}
                <div ref={element => { if (element) cardElements.current.set(card.id, element); else cardElements.current.delete(card.id) }}
                  className="sl-lane-card" role="button" tabIndex={card.id === tabStop ? 0 : -1}
                  aria-roledescription={messages.movableCard} aria-describedby={hintId}
                  aria-pressed={lifted ? true : undefined} aria-disabled={card.disabled || undefined}
                  data-tone={card.tone} data-lifted={lifted ? '' : undefined} data-dragging={carriedHere ? '' : undefined} style={style}
                  onFocus={() => setActive(card.id)} onBlur={() => onCardBlur(card)}
                  onKeyDown={event => onCardKeyDown(event, card)} onPointerDown={event => onCardPointerDown(event, card)}>
                  {/* The card is named by its content, all of it visible text (axe's label-in-name). */}
                  {renderCard ? renderCard(card, { lifted }) : <>
                    <span className="sl-lane-card-head">
                      {card.tone && <span className="sl-lane-card-pixel" data-tone={card.tone} aria-hidden="true" />}
                      <span className="sl-lane-card-title">{card.title}</span>
                    </span>
                    {card.description != null && <span className="sl-lane-card-description">{card.description}</span>}
                    {card.meta != null && <span className="sl-lane-card-meta">{card.meta}</span>}
                  </>}
                </div>
              </li>
            })}
          </ul> : <div className="sl-lane-empty">{messages.laneEmpty}</div>}
        </div>
      })}
    </div>
    <span id={hintId} hidden>{messages.laneBoardHint}</span>
  </div>
})
