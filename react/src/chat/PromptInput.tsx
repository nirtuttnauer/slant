import {
  forwardRef, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type ChangeEvent, type FormHTMLAttributes, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref,
} from 'react'
import { cx } from '../cx'
// Straight from their files, not the group indexes, so no two groups' index
// modules import each other.
import { FileItem, FileList, type FileItemProps } from '../data/FileList'
import { Textarea } from '../forms/Textarea'
import { ArrowUpIcon, PaperclipIcon, StopIcon } from '../icons'
import {
  Listbox, ListboxPopup, firstOption, optionId, optionText, safeId, stepOption,
  useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant, type ListOption,
} from '../internal'
import { Menu } from '../navigation/Menu'
import { Button } from '../primitives/Button'
import { VisuallyHidden } from '../primitives/VisuallyHidden'

export type PromptAttachment = Pick<FileItemProps, 'name' | 'type' | 'size' | 'progress' | 'status' | 'statusText'> & {
  /** A stable key, passed to onRemoveAttachment. */
  id: string
}

/** One choice in a trigger menu: a ListOption (value, label, textValue, description, disabled). */
export type PromptTriggerOption = ListOption & {
  /** The text the chip shows after the trigger character. By default the option's text (textValue, or a string label). */
  chipLabel?: string
}

/** A menu that opens when the reader types its character: `@` for people and files, `/` for commands. */
export type PromptTrigger = {
  /** The character that opens the menu, typed at the start of the draft or after a space: '@' or '/'. */
  char: string
  /** The menu's accessible name: "People", "Commands". */
  label: string
  /** The choices. They are filtered by the text typed after the character, unless `filter` is false. */
  options: readonly PromptTriggerOption[]
  /**
   * How an option matches the typed text; false leaves filtering to you (with onQueryChange).
   * @default a case-insensitive "contains" on the option's text
   */
  filter?: false | ((option: PromptTriggerOption, query: string) => boolean)
  /** Called with the text typed after the character as it changes, and with null when the menu closes. */
  onQueryChange?: (query: string | null) => void
  /** The choices are on their way: the menu says so. */
  loading?: boolean
  /**
   * The character opens the menu only at the start of the draft, with nothing but spaces before it.
   * @default true for '/', false otherwise
   */
  startOnly?: boolean
  /**
   * What picking does: insert an atomic chip, or plain text (the option's text after the character).
   * @default 'chip'
   */
  insert?: 'chip' | 'text'
}

/** A chip in the draft: the character, the option's value, and the text it shows. Its text in the draft is `char + label`. */
export type PromptChip = { char: string; value: string; label: string }

/** What onSubmit gets with the text: the chips the draft holds, in order. */
export type PromptSubmitDetail = { chips: PromptChip[] }

export type PromptInputProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit' | 'children' | 'defaultValue'> & {
  /**
   * The field's accessible name.
   * @default messages.promptLabel ("Message")
   */
  label?: string
  /** The draft. Pass it with onValueChange to control the field; leave it out and it keeps its own, cleared after each send. */
  value?: string
  /** The draft it starts with, when uncontrolled. */
  defaultValue?: string
  /** Called with the new draft as the reader types, and with '' after a send. */
  onValueChange?: (value: string) => void
  /**
   * Called with the trimmed draft when the reader sends it, with Enter or the send button. Never called with an empty draft, while busy or while disabled.
   * With `triggers` or chips, a second argument holds the draft's chips (`detail?.chips`).
   */
  onSubmit?: (value: string, detail?: PromptSubmitDetail) => void
  /** A reply is being written: the send button becomes Stop (the same button, so focus stays on it), and Enter sends nothing. The field stays editable. */
  busy?: boolean
  /** Called when Stop is pressed, or Escape in the field while busy (unless Escape is closing a trigger's menu). */
  onStop?: () => void
  /**
   * The field's placeholder.
   * @default messages.promptPlaceholder ("Ask anything…")
   */
  placeholder?: string
  /** The lines the field starts at. */
  rows?: number
  /** The lines the field grows to before it scrolls. */
  maxRows?: number
  /** Controls in the bar under the field, at the inline start: PromptInput.Attach, PromptInput.Models, a Menu of tools. */
  toolbar?: ReactNode
  /** Files attached to the draft, listed above the field as FileItems: `{ id, name, type, size?, progress, status?, statusText? }`. */
  attachments?: readonly PromptAttachment[]
  /** Called with an attachment's id when its remove button is pressed; focus then moves to the field. Without it, attachments have no remove button. */
  onRemoveAttachment?: (id: string) => void
  /** Disables the field and its send button. The toolbar's controls and the attachments are yours to disable. */
  disabled?: boolean
  /** The textarea's name, so a plain form submit carries the draft. */
  name?: string
  /**
   * The send button's accessible name.
   * @default messages.send
   */
  sendLabel?: string
  /**
   * The stop button's accessible name.
   * @default messages.stopGenerating
   */
  stopLabel?: string
  /** A ref to the textarea, to focus it. */
  textareaRef?: Ref<HTMLTextAreaElement>
  /**
   * Menus that open as the reader types their character, at the start of the draft or after a space: `@` for people or files, `/` for commands.
   * Focus stays in the field; a pick inserts a chip, or plain text.
   */
  triggers?: readonly PromptTrigger[]
  /** The chips in the draft, each `{ char, value, label }`, its text `char + label`. Pass it with onChipsChange to control them; a chip whose text isn't in the draft is dropped. */
  chips?: readonly PromptChip[]
  /** The chips an uncontrolled composer starts with; their text must be in the draft. */
  defaultChips?: readonly PromptChip[]
  /** Called with the chips, in draft order, whenever one is added, removed or dropped, and with [] after a send. */
  onChipsChange?: (chips: PromptChip[]) => void
}

export type PromptInputAttachProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onChange'> & {
  /** Called with the files the reader picked. */
  onFiles: (files: File[]) => void
  /** The file types the picker offers, as the input's `accept`. */
  accept?: string
  /** Lets the reader pick more than one file. */
  multiple?: boolean
  /**
   * The button's accessible name.
   * @default messages.attachFiles
   */
  label?: string
}

export type PromptModel = {
  /** Passed to onValueChange when the model is picked. */
  id: string
  /** Its name, shown in the menu and on the trigger. */
  label: string
}

export type PromptInputModelsProps = Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'defaultValue'> & {
  /** The models to pick from. */
  models: readonly PromptModel[]
  /** The chosen model's id. Pass it with onValueChange to control the picker. */
  value?: string
  /**
   * The model chosen at first, when uncontrolled.
   * @default the first model
   */
  defaultValue?: string
  /** Called with the picked model's id. */
  onValueChange?: (id: string) => void
  /**
   * The menu's accessible name.
   * @default messages.model
   */
  label?: string
}

// A ghost paperclip button that opens the file picker of a hidden file
// input. The input empties after each pick, so the same file can be picked
// again. The ref and other attributes go on the button.
const Attach = forwardRef<HTMLButtonElement, PromptInputAttachProps>(function PromptInputAttach(
  { onFiles, accept, multiple = true, label, className, onClick, ...rest }, ref,
) {
  const { messages } = useSlant()
  const input = useRef<HTMLInputElement>(null)
  return <>
    <Button ref={ref} variant="ghost" size="sm" icon aria-label={label ?? messages.attachFiles} {...rest} className={cx('sl-prompt-attach', className)}
      onClick={event => { onClick?.(event); if (!event.defaultPrevented) input.current?.click() }}>
      <PaperclipIcon size={15} />
    </Button>
    <input ref={input} type="file" accept={accept} multiple={multiple} hidden tabIndex={-1}
      onChange={event => {
        const picker = event.currentTarget
        const files = Array.from(picker.files ?? [])
        picker.value = ''
        if (files.length) onFiles(files)
      }} />
  </>
})

// A quiet Menu of radio items, one per model; the trigger shows the chosen
// model's name, read after the menu's ("Model, Fast"). The ref and other
// attributes go on the Menu's wrapper.
const Models = forwardRef<HTMLDivElement, PromptInputModelsProps>(function PromptInputModels(
  { models, value: valueProp, defaultValue, onValueChange, label, className, children: _children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue: defaultValue ?? models[0]?.id ?? '', onChange: onValueChange })
  const chosen = models.find(model => model.id === value) ?? models[0]
  const name = label ?? messages.model
  return <Menu ref={ref} className={cx('sl-prompt-models', className)} label={name} placement="top-start"
    triggerProps={{ variant: 'ghost', size: 'sm' }} {...rest}
    trigger={<><VisuallyHidden>{name}, </VisuallyHidden>{chosen?.label}</>} onSelect={setValue}>
    {models.map(model => <Menu.RadioItem key={model.id} id={model.id} checked={model.id === chosen?.id}>{model.label}</Menu.RadioItem>)}
  </Menu>
})

// Where a chip's text sits in the draft: [start, end).
type ChipRange = { chip: PromptChip; start: number; end: number }

// The trigger word the caret is in: the trigger's index, the word's extent
// [start, end) (from the character up to the next space or chip), the query
// (from after the character to the caret), and whether Escape closed its menu.
type Token = { index: number; start: number; end: number; query: string; dismissed?: boolean }

const space = /\s/
const noChips: readonly PromptChip[] = []
const noTriggers: readonly PromptTrigger[] = []
const never = () => false
const keepFocus = (event: MouseEvent) => event.preventDefault()
const chipText = (chip: PromptChip) => chip.char + chip.label
const keyOf = (token: Token | null) => token ? `${token.index}:${token.start}:${token.query}` : ''
const sameChips = (a: readonly PromptChip[], b: readonly PromptChip[]) =>
  a.length === b.length && a.every((chip, index) => chip.char === b[index].char && chip.value === b[index].value && chip.label === b[index].label)
const shift = (range: ChipRange, by: number): ChipRange => ({ ...range, start: range.start + by, end: range.end + by })

// The default filter: the option's text contains the query, ignoring case.
const contains = (option: PromptTriggerOption, query: string) => optionText(option).toLowerCase().includes(query.toLowerCase())

// Finds each chip's text in the draft, in draft order: at its last known
// start when its text is still there (`hints`, one per chip), else at the
// first free place it starts a word. A chip whose text isn't found is left out.
function locate(draft: string, chips: readonly PromptChip[], hints: readonly number[]): ChipRange[] {
  const found: ChipRange[] = []
  const free = (start: number, end: number) => !found.some(range => start < range.end && end > range.start)
  chips.forEach((chip, index) => {
    if (!chip.label) return
    const text = chipText(chip)
    const hint = hints[index]
    let at = hint !== undefined && draft.startsWith(text, hint) && free(hint, hint + text.length) ? hint : -1
    for (let from = draft.indexOf(text); at < 0 && from >= 0; from = draft.indexOf(text, from + 1)) {
      if ((from === 0 || space.test(draft[from - 1])) && free(from, from + text.length)) at = from
    }
    if (at >= 0) found.push({ chip, start: at, end: at + text.length })
  })
  return found.sort((a, b) => a.start - b.start)
}

// The chips after the reader's edit turned `before` into `after`: those
// before the changed part stay, those after it move, and those it touches
// are dropped. The changed part is placed to end at the caret where it can,
// so typing a chip's own text just before it moves the chip, not the new text.
function follow(ranges: readonly ChipRange[], before: string, after: string, caret: number) {
  const most = Math.min(before.length, after.length)
  let tail = 0
  while (tail < Math.min(most, after.length - caret) && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++
  let head = 0
  while (head < most - tail && before[head] === after[head]) head++
  const changedEnd = before.length - tail
  const by = after.length - before.length
  return ranges.flatMap(range => range.end <= head ? [range] : range.start >= changedEnd ? [shift(range, by)] : [])
}

// The trigger word the caret ends, if any: the character at the start of the
// draft (only, with startOnly) or after a space, then no space up to the caret.
// A word that holds a chip, or runs straight on from one, belongs to no trigger.
function detect(draft: string, caret: number, triggers: readonly PromptTrigger[], ranges: readonly ChipRange[]): Token | null {
  let start = caret
  while (start > 0 && !space.test(draft[start - 1])) start--
  if (ranges.some(range => range.start < caret && range.end > start)) return null
  let end = caret
  while (end < draft.length && !space.test(draft[end])) end++
  const next = ranges.find(range => range.start >= caret && range.start < end)
  if (next) end = next.start
  for (let index = 0; index < triggers.length; index++) {
    const { char, startOnly = char === '/' } = triggers[index]
    if (!char || !draft.startsWith(char, start) || start + char.length > caret) continue
    if (startOnly && draft.slice(0, start).trim()) continue
    return { index, start, end, query: draft.slice(start + char.length, caret) }
  }
  return null
}

// A chat composer: one surface holding the attachments, a field that grows
// from `rows` to `maxRows` lines, and a bar with the toolbar at the inline
// start and send at the end. Enter sends the trimmed draft, Shift+Enter breaks
// the line; while busy the send button is Stop, and Escape in the field stops
// too. With `triggers`, typing `@` or `/` opens a menu of choices while focus
// stays in the field, and a pick inserts an atomic chip: text in the draft,
// marked by a mirror layer drawn behind the transparent field. The ref,
// className, style and other attributes go on the <form>.
export const PromptInput = Object.assign(forwardRef<HTMLFormElement, PromptInputProps>(function PromptInput({
  label, value: valueProp, defaultValue = '', onValueChange, onSubmit, busy = false, onStop, placeholder, rows = 1, maxRows = 5,
  toolbar, attachments, onRemoveAttachment, disabled = false, name, sendLabel, stopLabel, textareaRef,
  triggers, chips: chipsProp, defaultChips, onChipsChange, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const listId = safeId(useId(), 'prompt-menu')
  const [draft, setDraft] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [chips, setChips] = useControllableState<readonly PromptChip[]>({
    value: chipsProp, defaultValue: defaultChips ?? noChips, onChange: onChipsChange && (next => onChipsChange([...next])),
  })
  const surface = useRef<HTMLFormElement>(null)
  const formRef = useMergedRefs(ref, surface)
  const field = useRef<HTMLTextAreaElement>(null)
  const fieldRef = useMergedRefs(textareaRef, field)
  const mirror = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const text = draft.trim()
  const triggerList = triggers ?? noTriggers
  // Whether onSubmit gets the chips: only a composer that can hold them, so
  // one without keeps calling onSubmit with the text alone.
  const chipped = triggers !== undefined || chipsProp !== undefined || defaultChips !== undefined

  // Where each chip's text is: found again on every render, at the start
  // each was last seen at (kept in step with every edit), else by search.
  const positions = useRef<number[]>([])
  const ranges = locate(draft, chips, positions.current)
  const commitChips = (next: ChipRange[]) => {
    positions.current = next.map(range => range.start)
    const list = next.map(range => range.chip)
    if (!sameChips(list, chips)) setChips(list)
  }
  // A chip whose text left the draft by other means (a new controlled value) is dropped.
  useEffect(() => {
    if (ranges.length !== chips.length) commitChips(ranges)
  })

  // The trigger word under the caret, while the field has focus.
  const [token, setToken] = useState<Token | null>(null)
  const [active, setActive] = useState<{ key: string; value: string } | null>(null)
  const trigger = token ? triggerList[token.index] : undefined
  const open = Boolean(token && trigger && !token.dismissed && !disabled)
  const tokenKey = keyOf(token)
  const query = token?.query ?? ''
  const match = trigger?.filter === false ? null : trigger?.filter ?? contains
  const visible = !open || !trigger ? [] : match ? trigger.options.filter(option => match(option, query)) : trigger.options
  const loading = open && Boolean(trigger?.loading)
  // With nothing to list (and nothing on the way), the popup holds only the
  // empty line: no listbox, and the field points at none.
  const listed = open && (loading || visible.length > 0)
  const explicit = active?.key === tokenKey ? visible.findIndex(option => option.value === active.value && !option.disabled) : -1
  const activeIndex = !listed ? -1 : explicit >= 0 ? explicit : firstOption(visible)
  const activeOption = activeIndex >= 0 ? visible[activeIndex] : undefined

  // Reads the trigger word from the field's text and caret.
  const track = (element: HTMLTextAreaElement, chipRanges: readonly ChipRange[] = ranges) => {
    const focused = element.ownerDocument.activeElement === element
    const found = focused && triggerList.length > 0 && element.selectionStart === element.selectionEnd
      ? detect(element.value, element.selectionEnd, triggerList, chipRanges) : null
    setToken(previous => {
      if (!found) return null
      // The same word with the same query keeps its menu closed after Escape.
      const kept = keyOf(previous) === keyOf(found) ? previous : null
      return kept && kept.end === found.end ? kept : { ...found, dismissed: kept?.dismissed }
    })
  }

  // The caret the field had before its latest move, and whether the pointer
  // made that move: a caret placed inside a chip goes to the edge it came
  // past from the keys, and to the nearer edge from the pointer.
  const caret = useRef(0)
  const pointer = useRef(false)
  const pendingCaret = useRef<number | null>(null)
  const snap = (element: HTMLTextAreaElement) => {
    const at = element.selectionStart
    if (at !== element.selectionEnd) return
    const range = ranges.find(chip => at > chip.start && at < chip.end)
    if (!range) return
    const from = caret.current
    const to = !pointer.current && from <= range.start ? range.end
      : !pointer.current && from >= range.end ? range.start
      : at - range.start < range.end - at ? range.start : range.end
    element.setSelectionRange(to, to)
  }

  const send = () => {
    if (!text || busy || disabled) return
    if (chipped) onSubmit?.(text, { chips: ranges.map(range => range.chip) })
    // A composer that can't hold chips sends the text alone, as before chips were added.
    else onSubmit?.(text)
    setDraft('')
    if (chips.length) commitChips([])
  }

  const pick = (option: PromptTriggerOption) => {
    if (!token || !trigger) return
    const chipLabel = option.chipLabel ?? optionText(option)
    const inserted = trigger.char + chipLabel
    const after = draft.slice(token.end)
    // One space after the pick, unless one is already there; the caret goes past it.
    const gap = after && space.test(after[0]) ? '' : ' '
    const next = draft.slice(0, token.start) + inserted + gap + after
    const by = next.length - draft.length
    const moved = ranges.map(range => range.start >= token.end ? shift(range, by) : range)
    const chip = trigger.insert === 'text' ? null : { char: trigger.char, value: option.value, label: chipLabel }
    pendingCaret.current = token.start + inserted.length + 1
    setToken(null)
    setDraft(next)
    commitChips(chip ? [...moved, { chip, start: token.start, end: token.start + inserted.length }].sort((a, b) => a.start - b.start) : moved)
    if (chip) announce(messages.chipAdded(chipLabel))
  }

  const removeChip = (range: ChipRange) => {
    const length = range.end - range.start
    pendingCaret.current = range.start
    setDraft(draft.slice(0, range.start) + draft.slice(range.end))
    commitChips(ranges.filter(chip => chip !== range).map(chip => chip.start > range.start ? shift(chip, -length) : chip))
    announce(messages.chipRemoved(range.chip.label))
  }

  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const element = event.target
    const kept = follow(ranges, draft, element.value, element.selectionEnd)
    setDraft(element.value)
    commitChips(kept)
    track(element, kept)
  }

  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter commits an IME's composition rather than sending; Safari reports
    // that keydown as keyCode 229 without isComposing.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    pointer.current = false
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
    if (open) {
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && plain && listed) {
        event.preventDefault()
        const next = stepOption(visible, activeIndex, event.key === 'ArrowDown' ? 1 : -1, true)
        if (next >= 0) setActive({ key: tokenKey, value: visible[next].value })
        return
      }
      if ((event.key === 'Enter' && !event.shiftKey) || (event.key === 'Tab' && plain)) {
        // Picking is all Enter does while an option is active: it never sends.
        if (activeOption) {
          event.preventDefault()
          pick(activeOption)
          return
        }
      } else if (event.key === 'Escape') {
        // Closing the menu is all Escape does here: it doesn't stop a reply,
        // or close a dialog around the composer.
        event.preventDefault()
        event.stopPropagation()
        setToken(previous => previous && { ...previous, dismissed: true })
        return
      }
    }
    // A chip goes whole: Backspace at its end, Delete at its start.
    if ((event.key === 'Backspace' || event.key === 'Delete') && !event.metaKey) {
      const element = event.currentTarget
      const at = element.selectionStart
      const range = at === element.selectionEnd ? ranges.find(chip => event.key === 'Backspace' ? chip.end === at : chip.start === at) : undefined
      if (range) {
        event.preventDefault()
        removeChip(range)
        return
      }
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      // Enter never breaks the line: it sends, or does nothing.
      event.preventDefault()
      send()
    } else if (event.key === 'Escape' && busy && onStop) {
      event.preventDefault()
      onStop()
    }
  }

  // A caret move: snap it out of a chip, then read the trigger word under it.
  // React's onSelect misses some moves (setSelectionRange, in Chrome), so the
  // field's own selectionchange calls it too, except while a press is
  // selecting (onSelect, at the release, snaps that).
  const selected = (element: HTMLTextAreaElement) => {
    snap(element)
    caret.current = element.selectionEnd
    track(element)
  }
  const latestSelected = useRef(selected)
  latestSelected.current = selected
  const pressing = useRef(false)
  useEffect(() => {
    const element = field.current
    if (!element) return
    const doc = element.ownerDocument
    const changed = () => { if (!pressing.current && doc.activeElement === element) latestSelected.current(element) }
    const released = () => { pressing.current = false }
    element.addEventListener('selectionchange', changed)
    doc.addEventListener('selectionchange', changed)
    doc.addEventListener('pointerup', released, true)
    doc.addEventListener('pointercancel', released, true)
    return () => {
      element.removeEventListener('selectionchange', changed)
      doc.removeEventListener('selectionchange', changed)
      doc.removeEventListener('pointerup', released, true)
      doc.removeEventListener('pointercancel', released, true)
    }
  }, [])

  // The mirror scrolls with the field, and scrolls (or not) as it does, so its text wraps at the same width.
  const syncMirror = () => {
    const behind = mirror.current, element = field.current
    if (!behind || !element) return
    behind.style.overflowY = element.style.overflowY
    behind.scrollTop = element.scrollTop
    behind.scrollLeft = element.scrollLeft
  }
  // After a pick or a chip's removal, the caret goes where it belongs.
  useIsomorphicLayoutEffect(() => {
    const element = field.current
    if (element && pendingCaret.current !== null) {
      const at = Math.min(pendingCaret.current, element.value.length)
      pendingCaret.current = null
      element.setSelectionRange(at, at)
      caret.current = at
    }
    syncMirror()
  })
  // A draft set from outside (a send, a pick, the parent) can start or end a
  // trigger word, so the word is read again whenever the draft changes.
  useIsomorphicLayoutEffect(() => {
    if (field.current) track(field.current)
  }, [draft])

  // The query, as it changes, to the open menu's trigger; null when it closes.
  const reported = useRef<{ index: number; query: string; notify?: (query: string | null) => void } | null>(null)
  useEffect(() => {
    const now = open && token && trigger ? { index: token.index, query: token.query, notify: trigger.onQueryChange } : null
    const last = reported.current
    if (last?.index === now?.index && last?.query === now?.query) return
    if (last && last.index !== now?.index) last.notify?.(null)
    now?.notify?.(now.query)
    reported.current = now
  })

  // The number of results, read out politely once typing pauses.
  const count = visible.length
  // biome-ignore lint/correctness/useExhaustiveDependencies: each change of the word or query restarts the wait, so the count is read once typing pauses
  useEffect(() => {
    if (!open || loading) return
    const timer = window.setTimeout(() => announce(messages.results(count)), 400)
    return () => window.clearTimeout(timer)
  }, [open, loading, count, tokenKey, announce, messages])

  // The draft as the mirror draws it: plain text, with each chip's text marked.
  const marked: ReactNode[] = []
  if (ranges.length) {
    let at = 0
    for (const range of ranges) {
      if (range.start > at) marked.push(draft.slice(at, range.start))
      marked.push(<mark key={range.start} className="sl-prompt-chip">{draft.slice(range.start, range.end)}</mark>)
      at = range.end
    }
    // A zero-width space holds a trailing line break's empty line open, as the field does.
    marked.push(`${draft.slice(at)}​`)
  }

  const hasToolbar = toolbar !== undefined && toolbar !== null && toolbar !== false
  return <form ref={formRef} className={cx('sl-prompt', className)} data-busy={busy ? '' : undefined} data-disabled={disabled ? '' : undefined} {...rest}
    onSubmit={event => { event.preventDefault(); send() }}>
    {attachments && attachments.length > 0 && <FileList className="sl-prompt-files">
      {attachments.map(({ id, ...file }) => <FileItem key={id} {...file}
        // The remove button leaves with its item, so focus moves to the field.
        onRemove={onRemoveAttachment && (() => { onRemoveAttachment(id); field.current?.focus() })} />)}
    </FileList>}
    <div className="sl-prompt-editor">
      {marked.length > 0 && <div ref={mirror} className="sl-prompt-mirror" aria-hidden="true">{marked}</div>}
      {/* While a menu is open the field points at it, as a combobox's input
          does, without the combobox role or aria-expanded, which a textarea can't take. */}
      <Textarea ref={fieldRef} className="sl-prompt-field" autosize rows={rows} maxRows={maxRows} name={name} disabled={disabled}
        aria-label={label ?? messages.promptLabel} placeholder={placeholder ?? messages.promptPlaceholder} enterKeyHint="send"
        aria-autocomplete={open ? 'list' : undefined} aria-haspopup={open ? 'listbox' : undefined}
        aria-controls={listed ? listId : undefined} aria-activedescendant={activeOption ? optionId(listId, activeOption.value) : undefined}
        value={draft} onChange={change} onKeyDown={keys} onScroll={syncMirror}
        onPointerDown={() => { pointer.current = true; pressing.current = true }}
        onSelect={event => selected(event.currentTarget)}
        onFocus={event => track(event.currentTarget)} onBlur={() => setToken(null)} />
    </div>
    {/* A press anywhere in the menu (its padding, the empty line) keeps focus in the field. */}
    {open && trigger && <ListboxPopup ref={popup} anchor={surface} placement="top-start" className="sl-prompt-menu" onMouseDown={keepFocus}>
      {listed && <Listbox id={listId} options={visible} active={activeOption?.value} isSelected={never}
        aria-label={trigger.label} aria-busy={loading || undefined}
        onActiveChange={value => setActive({ key: tokenKey, value })}
        onPick={value => { const option = visible.find(item => item.value === value); if (option) pick(option) }} />}
      {loading ? <p className="sl-listbox-empty">{messages.loadingResults}</p>
        : !visible.length && <p className="sl-listbox-empty">{messages.noResults(query)}</p>}
    </ListboxPopup>}
    <div className="sl-prompt-bar">
      {hasToolbar && <div className="sl-prompt-tools">{toolbar}</div>}
      {/* One button for send and stop, so focus survives the swap. An empty
          draft makes it aria-disabled rather than disabled, which would drop
          the focus of a reader who just sent with it. Stop's click is
          prevented: busy may end before the browser's activation runs, when
          the button would be a submit button again. */}
      <Button className="sl-prompt-send" variant="primary" size="sm" icon disabled={disabled}
        type={busy ? 'button' : 'submit'} aria-label={busy ? stopLabel ?? messages.stopGenerating : sendLabel ?? messages.send}
        aria-disabled={!disabled && !busy && !text ? true : undefined}
        onClick={busy ? event => { event.preventDefault(); onStop?.() } : undefined}>
        {busy ? <StopIcon size={14} /> : <ArrowUpIcon size={15} />}
      </Button>
    </div>
  </form>
}), { Attach, Models })
