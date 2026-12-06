import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { CommandIcon, SendIcon } from '../icons'
import { safeId, useAnnouncer, useControllableState, useDismiss, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { TypingDots } from '../primitives/TypingDots'
import type { Tone } from '../theme'

export type CommandDockRow = {
  /** Unique among one answer's rows: it keys the row, so rows already shown don't animate again. */
  id: string
  /** The row's visible text, on one line (cut off with an ellipsis when it doesn't fit). */
  label: ReactNode
  /** The label as plain text, for a `label` that isn't (a styled fragment, a glyph): screen readers read it in the label's place. */
  text?: string
  /** A muted second line under the label. */
  description?: ReactNode
  /** Drawn before the label in the row's tone; without one, the row shows a slanted pixel in that tone. */
  icon?: ReactNode
  /**
   * Colours the row's icon or pixel.
   * @default 'neutral'
   */
  tone?: Tone
  /** Makes the row a button that runs this when pressed; rows without it are plain text. */
  onSelect?: () => void
}

/**
 * Answers a question with rows, one at a time: an async generator is the usual
 * source, and it sets the pace. `signal` aborts when the answer is stopped,
 * replaced by a new question, or the dock closes.
 */
export type CommandDockSource = (query: string, options: { signal: AbortSignal }) => AsyncIterable<CommandDockRow> | Iterable<CommandDockRow>

export type CommandDockProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'onSubmit' | 'title'> & {
  /** Called with each question (trimmed) and the run's abort signal; the rows it yields stream in under the field. */
  source: CommandDockSource
  /** Whether the dock is open as a field. Pass it to control the dock; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the dock starts open when uncontrolled. Starting open doesn't move focus. */
  defaultOpen?: boolean
  /** Called with the requested state: true from the button, false from Escape or a press outside. */
  onOpenChange?: (open: boolean) => void
  /** The question in the field. Pass it to control the field; leave it out and the dock keeps its own. */
  value?: string
  /** The question the field starts with when uncontrolled. */
  defaultValue?: string
  /** Called with the new question as the user types. The question stays after it is asked. */
  onValueChange?: (query: string) => void
  /** Called with the question (trimmed) when it is asked, by Enter or the ask button, before the source runs. */
  onSubmit?: (query: string) => void
  /**
   * The field's accessible name. From the root's `messages.ask`.
   * @default 'Ask'
   */
  label?: string
  /**
   * Shown in the empty field. From the root's `messages.askPlaceholder`.
   * @default 'Ask or run a command…'
   */
  placeholder?: string
  /**
   * The closed button's visible text, and its name. From the root's `messages.ask`.
   * @default 'Ask'
   */
  title?: ReactNode
  /**
   * Drawn on the closed button and at the start of the field.
   * @default <CommandIcon />
   */
  icon?: ReactNode
  /** The button's and the field's height, on the control scale. */
  size?: 'sm' | 'md'
}

type Run = { controller: AbortController; count: number }
type Phase = 'idle' | 'running' | 'done'

// The row buttons inside the list, in order.
const rowButtons = (list: HTMLElement | null) =>
  list ? Array.from(list.querySelectorAll<HTMLButtonElement>('.sl-command-dock-action')) : []

// A small button that opens into a field; asking streams the answer in under it,
// one row at a time, from the caller's source. Escape stops a running answer,
// then closes; a press outside closes. The ref, className, style and other
// attributes go on the root div, which sets the width the field opens to.
export const CommandDock = forwardRef<HTMLDivElement, CommandDockProps>(function CommandDock({
  source, open: openProp, defaultOpen = false, onOpenChange, value, defaultValue = '', onValueChange, onSubmit,
  label, placeholder, title, icon, size = 'md', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const id = safeId(useId())
  const panelId = `${id}-panel`
  const statusId = `${id}-status`
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const surface = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [query, setQuery] = useControllableState({ value, defaultValue, onChange: onValueChange })
  const [rows, setRows] = useState<readonly CommandDockRow[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  // Each question is a run; its number keys the rows, so a new answer's rows animate in afresh.
  const [runNumber, setRunNumber] = useState(0)
  const active = useRef<Run | null>(null)
  // Whether closing should hand focus back to the button: yes after Escape,
  // no after a press outside, and otherwise only when focus was in the dock.
  const focusOnClose = useRef<boolean | null>(null)
  // The latest strings and announcer, for runs that end after a re-render.
  const latest = useRef({ messages, announce })
  latest.current = { messages, announce }

  const doneText = (count: number) => count === 0 ? latest.current.messages.noAnswer : latest.current.messages.answerDone(count)

  // Ends the running answer: aborts its signal, keeps the rows so far, and
  // (when the run finished or was stopped) announces how many there are.
  const end = (speak: boolean) => {
    const run = active.current
    if (!run) return
    active.current = null
    run.controller.abort()
    setPhase('done')
    if (speak) latest.current.announce(doneText(run.count))
  }

  const consume = async (run: Run, question: string) => {
    try {
      const answer = source(question, { signal: run.controller.signal })
      for await (const row of answer) {
        if (active.current !== run) break
        run.count += 1
        setRows(previous => [...previous, row])
      }
    } catch {
      // A source that fails ends the answer quietly, with the rows so far.
    }
    if (active.current === run) end(true)
  }

  const ask = () => {
    const question = query.trim()
    if (!question) return
    onSubmit?.(question)
    end(false)
    const run: Run = { controller: new AbortController(), count: 0 }
    active.current = run
    setRunNumber(previous => previous + 1)
    setRows([])
    setPhase('running')
    announce(messages.answering)
    void consume(run, question)
  }

  const close = (focusButton: boolean | null) => {
    focusOnClose.current = focusButton
    setOpen(false)
  }

  // Opening moves focus into the field (never on mount); closing aborts the
  // answer and, when focus was in the dock, returns it to the button.
  const wasOpen = useRef(open)
  useIsomorphicLayoutEffect(() => {
    if (wasOpen.current === open) return
    wasOpen.current = open
    if (open) {
      input.current?.focus()
      return
    }
    end(false)
    const intent = focusOnClose.current
    focusOnClose.current = null
    if (intent ?? root.current?.contains(document.activeElement)) trigger.current?.focus()
  }, [open])

  // An unmounted dock stops listening to its source.
  useEffect(() => () => {
    active.current?.controller.abort()
    active.current = null
  }, [])

  // The closed button's own width, which the surface grows from when it
  // opens. Until measured (and on the server) the surface fits its content.
  useIsomorphicLayoutEffect(() => {
    const button = trigger.current
    const box = surface.current
    if (open || !button || !box) return
    const measure = () => {
      const width = button.offsetWidth
      if (width) box.style.setProperty('--sl-command-dock-closed', `${width + box.offsetWidth - box.clientWidth}px`)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(button)
    return () => observer.disconnect()
  }, [open])

  // A press outside closes it and leaves focus where the press put it. Escape
  // pressed elsewhere (the dock's own keys handle it inside) closes it as the
  // top layer, moving focus only if it was in the dock.
  useDismiss({
    open,
    inside: [root],
    focusOut: false,
    onDismiss: reason => close(reason === 'outside' ? false : null),
  })

  const running = phase === 'running'

  // Escape in the field or on its button: stop a running answer, else close.
  const escapeKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (running) end(true)
    else close(true)
  }

  const inputKeys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') escapeKeys(event)
    else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      ask()
    } else if (event.key === 'ArrowDown') {
      const first = rowButtons(list.current)[0]
      if (first) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  const listKeys = (event: KeyboardEvent<HTMLUListElement>) => {
    const buttons = rowButtons(list.current)
    const index = buttons.indexOf(event.target as HTMLButtonElement)
    if (index < 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      buttons[index + 1]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (index === 0) input.current?.focus()
      else buttons[index - 1].focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      input.current?.focus()
    }
  }

  const name = title ?? messages.ask
  const glyph = icon ?? <CommandIcon size={15} />
  const status = phase === 'idle' ? null : running ? messages.answering : doneText(rows.length)

  return <div ref={rootRef} className={cx('sl-command-dock', className)} data-size={size} data-open={open ? '' : undefined}
    data-busy={running ? '' : undefined} {...rest}>
    <div ref={surface} className="sl-command-dock-surface">
      <button ref={trigger} type="button" className="sl-command-dock-trigger" aria-expanded={open} aria-controls={panelId}
        hidden={open} onClick={() => setOpen(true)}>
        <span className="sl-command-dock-icon" aria-hidden="true">{glyph}</span>
        <span className="sl-command-dock-title">{name}</span>
        <span className="sl-command-dock-pixel" aria-hidden="true" />
      </button>
      <div id={panelId} className="sl-command-dock-panel" hidden={!open}>
        <div className="sl-command-dock-field">
          <span className="sl-command-dock-icon" aria-hidden="true">{glyph}</span>
          <input ref={input} type="text" className="sl-command-dock-input" aria-label={label ?? messages.ask}
            aria-describedby={status === null ? undefined : statusId} placeholder={placeholder ?? messages.askPlaceholder}
            autoComplete="off" enterKeyHint="send" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={inputKeys} />
          {running
            ? <button type="button" className="sl-command-dock-send" data-stop="" aria-label={messages.stop} title={messages.stop}
              onClick={() => end(true)} onKeyDown={escapeKeys}>
              <span className="sl-command-dock-stop" aria-hidden="true" />
            </button>
            : <button type="button" className="sl-command-dock-send" aria-label={messages.ask} title={messages.ask}
              disabled={!query.trim()} onClick={ask} onKeyDown={escapeKeys}>
              <SendIcon size={14} />
            </button>}
        </div>
        {phase !== 'idle' &&
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role under list-style: none; this puts it back
          <ul ref={list} className="sl-command-dock-rows" role="list" aria-busy={running} onKeyDown={listKeys}>
          {rows.map(row => {
            // The row reads as its text: the label (or `text` in its place) and the description.
            const content = <>
              <span className="sl-command-dock-mark" data-tone={row.tone ?? 'neutral'} aria-hidden="true">
                {row.icon ?? <span className="sl-command-dock-mark-pixel" />}
              </span>
              <span className="sl-command-dock-row-text">
                {row.text
                  ? <span className="sl-command-dock-row-label"><span aria-hidden="true">{row.label}</span><span className="sl-sr">{row.text}</span></span>
                  : <span className="sl-command-dock-row-label">{row.label}</span>}
                {row.description !== undefined && row.description !== null &&
                  <span className="sl-command-dock-row-description">{row.description}</span>}
              </span>
            </>
            return <li key={`${runNumber}:${row.id}`} className="sl-command-dock-row">
              {row.onSelect
                ? <button type="button" className="sl-command-dock-action" onClick={row.onSelect}>{content}</button>
                : <div className="sl-command-dock-entry">{content}</div>}
            </li>
          })}
        </ul>}
        {status !== null && <p id={statusId} className="sl-command-dock-status">
          {running
            ? <TypingDots className="sl-command-dock-dots" />
            : <span className="sl-command-dock-done" aria-hidden="true" />}
          <span className="sl-command-dock-status-text">{status}</span>
        </p>}
      </div>
    </div>
  </div>
})
