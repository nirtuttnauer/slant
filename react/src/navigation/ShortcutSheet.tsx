import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react'
import { cx } from '../cx'
import { SearchField } from '../forms/SearchField'
import { XIcon } from '../icons'
import { ariaKeyShortcuts, formatCombo, parseCombo, safeId, speak, useControllableState, useSlant } from '../internal'
import { Dialog } from '../overlays/Dialog'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import { KeyCombo, alternatives, useAppleKeys, type Shortcut } from './KeyHints'

export type ShortcutSheetProps = {
  /** The shortcuts, as data: the same list a KeyHints bar takes. Every one shows here, whatever its `hint`. */
  shortcuts: readonly Shortcut[]
  /** Whether it is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. */
  open?: boolean
  /**
   * Whether it starts open, when uncontrolled.
   * @default false
   */
  defaultOpen?: boolean
  /** Called with the new state whenever it opens or closes: the trigger, Escape, the backdrop, the close button. */
  onOpenChange?: (open: boolean) => void
  /** An element that opens it when clicked (a Button, say), rendered just before it with `aria-haspopup="dialog"`. */
  trigger?: ReactElement
  /**
   * The dialog's title, which names it. From the root's `messages.keyboardShortcuts`.
   * @default 'Keyboard shortcuts'
   */
  title?: ReactNode
  /** The sections' order, by group name. Groups it doesn't list follow, in the order they first appear in `shortcuts`. */
  groups?: readonly string[]
  /** Shows a search field over the list, focused on opening, that filters by label, description, group and keys. */
  searchable?: boolean
  /** A class for the dialog surface. */
  className?: string
  /** Styles for the dialog surface; `--sl-dialog-width` sets its width. */
  style?: CSSProperties
}

type Section = { name: string; items: Shortcut[] }

// Everything a search can find a shortcut by, in lower case, one field per
// line so a query never matches across two: the label, the description, the
// group, and each combo as written and as drawn ("Mod+K", "Ctrl K", "Ctrl+K",
// "⌘K", "Control+K").
function searchText(shortcut: Shortcut, general: string, apple: boolean) {
  const keys = alternatives(shortcut.keys).flatMap(text => {
    const combo = parseCombo(text)
    if (!combo) return [text]
    const caps = formatCombo(combo, apple)
    return [text, caps.join(' '), caps.join('+'), caps.join(''), ariaKeyShortcuts(combo, apple)]
  })
  return [shortcut.label, shortcut.description ?? '', shortcut.group ?? general, ...keys].join('\n').toLowerCase()
}

// The sections in `order`, then the others in first-appearance order. A
// shortcut without a group goes under `general`, with any group of that name.
function sectionsOf(shortcuts: readonly Shortcut[], order: readonly string[], general: string): Section[] {
  const byName = new Map<string, Shortcut[]>()
  for (const shortcut of shortcuts) {
    const name = shortcut.group ?? general
    const items = byName.get(name)
    if (items) items.push(shortcut)
    else byName.set(name, [shortcut])
  }
  const names = new Set([...order.filter(name => byName.has(name)), ...byName.keys()])
  return [...names].map(name => ({ name, items: byName.get(name) ?? [] }))
}

// Every shortcut in a dialog, grouped by where it works, with a search over
// them. Built on Dialog: the ref reaches the <dialog>, and className and style
// its surface. Escape in a non-empty search clears it; Escape again closes.
export const ShortcutSheet = forwardRef<HTMLDialogElement, ShortcutSheetProps>(function ShortcutSheet({
  shortcuts, open: openProp, defaultOpen = false, onOpenChange, trigger, title, groups = [], searchable = true, className, style,
}, ref) {
  const { messages } = useSlant()
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const apple = useAppleKeys()
  const base = safeId(useId(), 'group')

  const general = messages.generalShortcuts
  const needle = query.trim().toLowerCase()
  const found = needle ? shortcuts.filter(shortcut => searchText(shortcut, general, apple).includes(needle)) : shortcuts
  const sections = sectionsOf(found, groups, general)

  // Each opening starts from the whole list.
  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  // The count, once the query has settled for a moment, so every keystroke
  // doesn't interrupt the reader. It goes to a live region inside the sheet:
  // the root's announcer sits in the page the modal makes inert.
  const status = useRef<HTMLElement>(null)
  const latest = useRef({ count: found.length, messages })
  latest.current = { count: found.length, messages }
  useEffect(() => {
    if (!open || !needle) return
    const timer = window.setTimeout(() => speak(status.current, latest.current.messages.results(latest.current.count)), 400)
    return () => window.clearTimeout(timer)
  }, [open, needle])

  return <Dialog ref={ref} open={open} onOpenChange={setOpen} trigger={trigger} className={cx('sl-shortcut-sheet', className)} style={style}
    initialFocus={searchable ? search : undefined}>
    <div className="sl-shortcut-sheet-header">
      <Dialog.Title className="sl-shortcut-sheet-title">{title ?? messages.keyboardShortcuts}</Dialog.Title>
      <Dialog.Close variant="ghost" size="sm" icon aria-label={messages.close} className="sl-shortcut-sheet-close"><XIcon size={14} /></Dialog.Close>
    </div>
    {searchable && <div className="sl-shortcut-sheet-search">
      <SearchField ref={search} size="sm" label={messages.searchShortcuts} value={query} onValueChange={setQuery} />
      <VisuallyHidden ref={status} role="status" className="sl-shortcut-sheet-status" />
    </div>}
    <Dialog.Body className="sl-shortcut-sheet-body">
      {sections.length > 0
        ? sections.map((section, index) => {
          const id = `${base}-${index}`
          return <section key={section.name} className="sl-shortcut-group" aria-labelledby={id}>
            <h3 id={id} className="sl-shortcut-group-title">{section.name}</h3>
            <dl className="sl-shortcut-list">
              {section.items.map(shortcut => <div key={shortcut.id} className="sl-shortcut-row" data-disabled={shortcut.disabled ? '' : undefined}>
                <dt className="sl-shortcut-term">
                  <span className="sl-shortcut-label">{shortcut.label}</span>
                  {shortcut.description && <span className="sl-shortcut-description">{shortcut.description}</span>}
                </dt>
                <dd className="sl-shortcut-keys"><KeyCombo keys={shortcut.keys} /></dd>
              </div>)}
            </dl>
          </section>
        })
        : <p className="sl-shortcut-sheet-empty">{messages.noShortcuts(query.trim())}</p>}
    </Dialog.Body>
  </Dialog>
})
