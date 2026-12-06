import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronDownIcon } from '@tutn/slant'

export const statuses = ['Backlog', 'Ready', 'In progress', 'In review', 'Done', 'Canceled'] as const
export type Status = typeof statuses[number]

// What can happen to a task next, as Aftur offers it. Done and Canceled are final.
export const transitions: Record<Status, { label: string; to: Status }[]> = {
  Backlog: [{ label: 'Approve scope', to: 'Ready' }, { label: 'Cancel task', to: 'Canceled' }],
  Ready: [{ label: 'Start work', to: 'In progress' }, { label: 'Cancel task', to: 'Canceled' }],
  'In progress': [{ label: 'Send to review', to: 'In review' }, { label: 'Release claim', to: 'Ready' }],
  'In review': [{ label: 'Accept outcome', to: 'Done' }, { label: 'Return to work', to: 'In progress' }],
  Done: [],
  Canceled: [],
}

export const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-')

// A slanted pixel whose fill says how far along the task is. The label always
// sits beside it, so the state never rests on the mark alone.
export function StatusMark({ status }: { status: Status }) {
  return <span className={`kw-mark ${slug(status)}`} aria-hidden="true" />
}

// The status control: a combo-style button that opens the task's next moves.
// Arrows move, Enter or Space chooses, Escape closes and returns focus. A final
// status has no moves, so it is a plain label.
export function StatusMenu({ status, task, onMove }: { status: Status; task: string; onMove: (label: string, to: Status) => void }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [up, setUp] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const options = transitions[status]

  useEffect(() => { if (open) items.current[active]?.focus() }, [open, active])
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  if (!options.length) return <span className="kw-status final"><StatusMark status={status} />{status}</span>

  const close = () => { setOpen(false); button.current?.focus() }
  const toggle = () => {
    if (open) return close()
    // Open upward when the card below would clip the menu.
    const room = (button.current?.closest('.kit-card')?.getBoundingClientRect().bottom ?? innerHeight) - (button.current?.getBoundingClientRect().bottom ?? 0)
    setUp(room < options.length * 34 + 20)
    setActive(0)
    setOpen(true)
  }
  const choose = (index: number) => {
    const option = options[index]
    setOpen(false)
    button.current?.focus()
    onMove(option.label, option.to)
  }
  const keys = (event: KeyboardEvent) => {
    const last = options.length - 1
    const moves: Record<string, number> = { ArrowDown: (active + 1) % options.length, ArrowUp: (active - 1 + options.length) % options.length, Home: 0, End: last }
    if (event.key in moves) { event.preventDefault(); setActive(moves[event.key]) }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(active) }
    else if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); close() }
  }

  return <span ref={root} className="kw-status-wrap">
    <button ref={button} type="button" className="kw-status" aria-haspopup="menu" aria-expanded={open} aria-controls={`${id}-menu`}
      aria-label={`${task} status: ${status}. Change status`} onClick={toggle}
      onKeyDown={event => { if (event.key === 'ArrowDown' && !open) { event.preventDefault(); toggle() } }}>
      <StatusMark status={status} />{status}<ChevronDownIcon size={12} />
    </button>
    {open && <div id={`${id}-menu`} className={`kw-menu${up ? ' up' : ''}`} role="menu" aria-label={`Move ${task}`} onKeyDown={keys}>
      {options.map((option, index) => <button key={option.label} ref={element => { items.current[index] = element }} type="button" role="menuitem"
        tabIndex={active === index ? 0 : -1} className={active === index ? 'active' : undefined}
        onClick={() => choose(index)} onPointerEnter={() => setActive(index)}>
        {option.label}<span className="kw-menu-to">{option.to}</span>
      </button>)}
    </div>}
  </span>
}

// Tabs with automatic activation: arrows, Home and End move between them. The
// panel they control is the caller's, labelled by the selected tab's id.
export function Tabs<T extends string>({ label, tabs, value, onValueChange, base, counts }: {
  label: string; tabs: readonly T[]; value: T; onValueChange: (tab: T) => void; base: string; counts?: Partial<Record<T, number>>
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const index = tabs.indexOf(value)
  const keys = (event: KeyboardEvent) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    onValueChange(tabs[next])
    buttons.current[next]?.focus()
  }
  return <div className="kw-tabs" role="tablist" aria-label={label} onKeyDown={keys}>
    {tabs.map((tab, i) => <button key={tab} ref={element => { buttons.current[i] = element }} type="button" role="tab" id={`${base}-${slug(tab)}`}
      aria-selected={tab === value} aria-controls={`${base}-panel`} tabIndex={tab === value ? 0 : -1} onClick={() => onValueChange(tab)}>
      {tab}{counts && <span className="kw-count">{counts[tab] ?? 0}</span>}
    </button>)}
  </div>
}
