import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Button, CheckIcon, CopyIcon, FolderIcon, UndoIcon, XIcon } from '@tutn/slant'
import { StatusMenu, Tabs, slug, transitions, type Status } from './parts'

type Ticket = { title: string; status: Status; description: string; criteria: string[]; checkpoint: string; next: string; history: string[] }
const start: Ticket = {
  title: 'Persist agent checkpoints',
  status: 'In review',
  description: 'Save progress so every new chat starts with the next step.',
  criteria: ['The intended behavior is verified.', 'The next step is recorded.'],
  checkpoint: 'Saved task progress and verified restart recovery.',
  next: 'Review the saved handoff and accept the outcome.',
  history: ['Demo agent saved a checkpoint.'],
}
const tabs = ['Overview', 'History & evidence'] as const
type Tab = typeof tabs[number]

// Aftur's ticket: a header with the copy-prompt action, an editable title, a
// status menu with its save state, the description and completion criteria,
// and the history that every status change adds to.
export default function TicketPanel() {
  const id = useId()
  const [ticket, setTicket] = useState(start)
  const [tab, setTab] = useState<Tab>('Overview')
  const [editing, setEditing] = useState(false)
  const [feedback, setFeedback] = useState('Saved')
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(true)
  const title = useRef<HTMLTextAreaElement>(null)
  const copyable = !['Backlog', 'Canceled'].includes(ticket.status) && ticket.title.trim() !== ''

  useLayoutEffect(() => {
    const field = title.current
    if (field) { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px` }
  }, [ticket.title, open])

  const patch = (changes: Partial<Ticket>) => { setTicket(current => ({ ...current, ...changes })); setFeedback('Unsaved changes'); setCopied(false) }
  const commit = () => setFeedback(ticket.title.trim() ? 'Saved' : 'Add a ticket title before saving.')
  const move = (label: string, to: Status) => {
    setTicket(current => ({ ...current, status: to, history: [`${label} · Demo editor`, ...current.history] }))
    setFeedback('Saved')
    setCopied(false)
  }
  const reset = () => { setTicket(start); setTab('Overview'); setEditing(false); setFeedback('Saved'); setCopied(false) }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`TASK-24: ${ticket.title}\nGoal: ${ticket.description}\nStatus: ${ticket.status}\nCompletion criteria:\n${ticket.criteria.join('\n')}\nLast update: ${ticket.checkpoint}\nNext: ${ticket.next}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { setFeedback('Clipboard unavailable.') }
  }

  if (!open) return <div className="kw kw-ticket kw-closed" data-density="compact">
    <p className="kw-empty">Ticket closed.</p>
    <Button onClick={() => setOpen(true)}>Reopen TASK-24</Button>
  </div>

  return <div className="kw kw-ticket" data-density="compact">
    <header className="kw-ticket-top">
      <button type="button" className="kw-icon" aria-label="Close ticket" onClick={() => setOpen(false)}><XIcon size={15} /></button>
      <span className="kw-path"><span className="kw-path-prefix">Tickets › </span>TASK-24</span>
      <Button variant="primary" disabled={!copyable} onClick={copy}
        title={ticket.status === 'Backlog' ? 'Approve scope before copying an execution prompt.' : undefined}>
        {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}{copied ? 'Copied' : 'Copy prompt'}
      </Button>
    </header>

    <textarea ref={title} className="kw-title" rows={1} aria-label="Ticket title" placeholder="Ticket title" value={ticket.title}
      onChange={event => patch({ title: event.target.value.replace(/\n/g, ' ') })} onBlur={commit} />
    <div className="kw-ticket-status">
      <StatusMenu status={ticket.status} task="TASK-24" onMove={move} />
      <span className="kw-saved" role="status"><CheckIcon size={13} />{feedback}</span>
    </div>

    {ticket.status === 'Backlog' && <div className="kw-approval">
      <Button variant="primary" onClick={() => move('Approve scope', 'Ready')}>Approve scope</Button>
      <small>Proposed scope · awaiting your approval</small>
    </div>}

    <dl className="kw-props">
      <div><dt>Repository</dt><dd><FolderIcon size={14} />Project-wide</dd></div>
      <div><dt>Source</dt><dd><FolderIcon size={14} />Agent continuity PRD</dd></div>
    </dl>

    <Tabs label="Ticket sections" tabs={tabs} value={tab} onValueChange={setTab} base={id} />
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${slug(tab)}`} tabIndex={0} className="kw-ticket-body">
      {tab === 'Overview' ? <>
        <section>
          <h4>Description</h4>
          {editing
            ? <textarea className="kw-area" rows={3} aria-label="Task description" value={ticket.description} onChange={event => patch({ description: event.target.value })} onBlur={commit} />
            : <p>{ticket.description}</p>}
          <button type="button" className="kw-quiet" onClick={() => setEditing(value => !value)}>{editing ? 'Read description' : 'Edit description'}</button>
        </section>
        <section>
          <h4>Completion criteria</h4>
          <ul className="kw-criteria">{ticket.criteria.map(line => <li key={line}><span aria-hidden="true" />{line}</li>)}</ul>
        </section>
        <details>
          <summary>Last update</summary>
          <p className="kw-byline">Demo agent · Saved checkpoint</p>
          <p>{ticket.checkpoint}</p>
          <details><summary>Next step</summary><p>{ticket.next}</p></details>
        </details>
      </> : <>
        <section>
          <h4>History</h4>
          <ul className="kw-history">{ticket.history.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul>
        </section>
        <section><h4>Saved checkpoint</h4><p>{ticket.checkpoint}</p></section>
        <button type="button" className="kw-quiet" onClick={reset}><UndoIcon size={12} />Reset demo</button>
      </>}
    </div>

    {ticket.status === 'In review' && <footer className="kw-ticket-actions">
      <Button variant="primary" onClick={() => move(transitions['In review'][0].label, 'Done')}>Accept outcome</Button>
      <Button onClick={() => move(transitions['In review'][1].label, 'In progress')}>Return to work</Button>
    </footer>}
  </div>
}
