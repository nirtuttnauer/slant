import { forwardRef, useId, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { SearchIcon } from '../icons'
import { optionId as listOptionId, safeId, stepOption, useControllableState, useSlant } from '../internal'
import { optionReasonId } from '../internal/listbox'
import { Input } from '../primitives/Input'
import { Kbd } from '../primitives/Kbd'

export type Command = {
  /** Unique among the commands; it also names the option's element. */
  id: string
  /** The visible name, which the query matches. */
  name: string
  /** A shortcut shown after the name. */
  hint?: string
  /** Extra words the query matches against, besides the name. */
  keywords?: string[]
  /** Shown muted and can't run: the arrows still move onto it, so its reason is heard, but Enter and a click do nothing. */
  disabled?: boolean
  /** Why a disabled command can't run: a line under its name and the option's accessible description. Ignored unless `disabled`. */
  reason?: string
}

export type CommandBarProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> & {
  /** The commands to filter. The query matches each one's name and keywords, ignoring case. */
  commands: Command[]
  /** Called with the command run by Enter or a click; the query then clears. Never called for a disabled command. */
  onRun: (command: Command) => void
  /** The query in the search box. Pass it to control the query; leave it out and the bar keeps its own. */
  value?: string
  /** The query the search box starts with when uncontrolled. */
  defaultValue?: string
  /** Called with the new query as the user types, and with `''` after a command runs. */
  onValueChange?: (value: string) => void
  /**
   * The search box's accessible name. From the root's `messages.searchCommands`.
   * @default 'Search commands'
   */
  label?: string
  /**
   * Shown in the empty search box. From the root's `messages.searchCommandsPlaceholder`.
   * @default 'Search commands…'
   */
  placeholder?: string
  /** The key hint after the search box; pass null to hide it. */
  shortcut?: ReactNode
  /**
   * The live status line under the list. From the root's `messages.commandHint`.
   * @default '↑ ↓ to move · Enter to run'
   */
  status?: ReactNode
  /**
   * What the list shows when nothing matches. From the root's `messages.noCommands`.
   * @default query => `No commands match “${query}”`
   */
  emptyText?: (query: string) => ReactNode
  /**
   * Focuses the search box on mount.
   * @default false
   */
  autoFocus?: boolean
}

const matches = (command: Command, query: string) =>
  [command.name, ...(command.keywords ?? [])].some(word => word.toLowerCase().includes(query))

// A command palette: type to filter, arrows to move, Enter or click to run.
// It fills whatever box it is given edge to edge. The ref, className, style
// and other attributes go on the root div.
export const CommandBar = forwardRef<HTMLDivElement, CommandBarProps>(function CommandBar({
  commands, onRun, value, defaultValue = '', onValueChange, label, placeholder, shortcut = '⌘K', status, emptyText, autoFocus, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId())
  const listId = `${id}-list`
  // The listbox helpers Select and Combobox share: the same option ids, and
  // the same wrapping step through the list.
  const optionId = (command: Command) => listOptionId(id, command.id)
  // A disabled command's reason, by the listbox's rule for naming reasons.
  const reasonId = (command: Command) => command.disabled && command.reason ? optionReasonId(id, command.id) : undefined
  const [query, setQuery] = useControllableState({ value, defaultValue, onChange: onValueChange })
  const [active, setActive] = useState(0)
  // Any new query, typed or set by a controlling parent, starts the highlight
  // at the top (state adjusted during render, React's pattern for this).
  const [activeFor, setActiveFor] = useState(query)
  if (activeFor !== query) {
    setActiveFor(query)
    setActive(0)
  }
  const needle = query.trim().toLowerCase()
  const found = commands.filter(command => matches(command, needle))
  const current = Math.min(active, Math.max(0, found.length - 1))
  const run = (command: Command) => {
    if (command.disabled) return
    onRun(command)
    setQuery('')
    setActive(0)
  }
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      // Disabled commands stay steppable (they go to the listbox helper as
      // enabled options), so moving onto one reads its reason.
      const next = stepOption(found.map(command => ({ value: command.id, label: command.name })), current, event.key === 'ArrowDown' ? 1 : -1, true)
      setActive(Math.max(0, next))
    } else if (event.key === 'Enter' && found[current]) {
      // On a disabled command Enter is still the bar's, and does nothing.
      event.preventDefault()
      run(found[current])
    }
  }
  return <div ref={ref} className={cx('sl-command', className)} {...rest}>
    <div className="sl-command-search">
      <SearchIcon className="sl-command-search-icon" size={15} />
      <Input className="sl-command-input" role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
        aria-label={label ?? messages.searchCommands} aria-activedescendant={found[current] ? optionId(found[current]) : undefined}
        placeholder={placeholder ?? messages.searchCommandsPlaceholder} value={query} autoFocus={autoFocus}
        onChange={event => setQuery(event.target.value)} onKeyDown={keys} />
      {shortcut !== null && shortcut !== undefined && <Kbd>{shortcut}</Kbd>}
    </div>
    <ul id={listId} className="sl-command-list" role="listbox" aria-label={messages.commands}>
      {found.map((command, index) => {
        const reason = reasonId(command)
        const name = <span className="sl-command-name">{command.name}</span>
        // The reason is hidden from the option's name, which its content
        // gives, and read once as its description, as the listbox does.
        return <li key={command.id} id={optionId(command)} className="sl-command-option" role="option" aria-selected={index === current}
          aria-disabled={command.disabled || undefined} aria-describedby={reason}
          onMouseEnter={() => setActive(index)} onClick={() => run(command)}>
          {reason
            ? <span className="sl-command-text">{name}<span id={reason} className="sl-command-reason" aria-hidden="true">{command.reason}</span></span>
            : name}
          {command.hint && <Kbd>{command.hint}</Kbd>}
        </li>
      })}
      {!found.length && <li className="sl-command-option" role="option" aria-selected="false" aria-disabled="true">
        {emptyText ? emptyText(query) : messages.noCommands(query)}
      </li>}
    </ul>
    <p className="sl-command-status" aria-live="polite">{status ?? messages.commandHint}</p>
  </div>
})
