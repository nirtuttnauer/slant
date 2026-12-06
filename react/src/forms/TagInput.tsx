import {
  forwardRef, useEffect, useId, useMemo, useRef, useState,
  type ChangeEvent, type ClipboardEvent, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent,
} from 'react'
import { cx } from '../cx'
import { XIcon } from '../icons'
import {
  Listbox, ListboxPopup, firstOption, isRtl, lastOption, optionId, optionText, safeId, stepOption,
  useAnnouncer, useControllableState, useDismiss, useField, useFieldControl, useMergedRefs, useSlant,
} from '../internal'
import type { SelectOption } from './Select'

export type TagInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'type' | 'max'> & {
  /** The tags. Pass it to control the field; leave it out to let the field keep its own. */
  value?: string[]
  /**
   * The tags an uncontrolled field starts with.
   * @default []
   */
  defaultValue?: string[]
  /** Called with the new list whenever a tag is added or removed. */
  onValueChange?: (value: string[]) => void
  /**
   * Tags to offer as the reader types. The input becomes a combobox over a
   * list of them, filtered by the text and leaving out the tags already
   * added. A tag that is a suggestion's value shows the suggestion's label.
   */
  suggestions?: readonly SelectOption[]
  /** Whether typed text that is no suggestion can become a tag. Set it to false to accept suggestions only. */
  allowCustom?: boolean
  /** Checks typed text before it becomes a tag (an email address, say). Text it turns down stays in the input. Suggestions skip it. */
  validate?: (text: string) => boolean
  /** The most tags the field takes. At the limit, adding stops and the suggestions stay closed. */
  max?: number
  /**
   * The strings that end a tag as they are typed or pasted. Enter always
   * adds, and pasted newlines split too; pass `[]` for Enter alone.
   * @default [',']
   */
  delimiters?: string[]
  /** The accessible name, unless a Field's label or `aria-labelledby` names the field. */
  label?: string
  /** Submits the tags with a form: one hidden input per tag, so `formData.getAll(name)` is the list, and none while it is empty. */
  name?: string
  /** The id of a form elsewhere on the page that the hidden inputs belong to. */
  form?: string
  /** Height on the control scale (28, 34 or 40px at regular density) while the tags fit on one line; the field grows a line at a time. */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
}

const comma = [',']

// What a reader typed or pasted, cut at the delimiters and at line breaks.
const split = (text: string, delimiters: readonly string[]) =>
  delimiters.filter(Boolean).reduce((pieces, delimiter) => pieces.flatMap(piece => piece.split(delimiter)), text.split(/\r\n|\r|\n/))

const same = (a: string) => (b: string) => a.toLowerCase() === b.toLowerCase()
const unselected = () => false
const keepFocus = (event: MouseEvent) => event.preventDefault()
// What a press on the field's padding or a tag's text leaves alone.
const interactive = 'input, button, a[href], [tabindex]'

// A field whose value is a list of tags: removable tags before an input that
// adds them on Enter, a delimiter or a paste. With `suggestions` the input is
// a combobox over a filtered listbox, and focus never leaves it while the list
// is open. The tags' × buttons are out of the tab order: the arrow keys reach
// them from the input's start. The ref and other attributes reach the
// <input>, className and style the field around it, and a `name` submits one
// hidden input per tag.
export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(function TagInput({
  value: valueProp, defaultValue, onValueChange, suggestions, allowCustom = true, validate, max, delimiters = comma,
  label, name, form, size = 'md', invalid, className, style, onKeyDown, onPaste, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const [tags, setTags] = useControllableState<string[]>({ value: valueProp, defaultValue: defaultValue ?? [], onChange: onValueChange })
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  // The suggestion the arrow keys or the pointer made active, if any.
  const [active, setActive] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const mergedRef = useMergedRefs(ref, input)
  const listId = safeId(useId(), 'tag-input', 'list')

  // Inside a Field: its id, description, error and states, on the input.
  const field = useFieldControl({ ...rest, invalid })
  const fieldContext = useField()
  // A Field's label (through `for`) or aria-labelledby names the input;
  // aria-label would override either, so it is left off then.
  const named = Boolean(rest['aria-labelledby'] || fieldContext?.hasLabel)
  const locked = Boolean(field.disabled || field.readOnly)
  const full = max !== undefined && tags.length >= max
  const combo = suggestions !== undefined
  const joiner = delimiters.find(Boolean) ?? ' '

  const suggestion = (tag: string) => suggestions?.find(option => option.value === tag)
  const textOf = (tag: string) => {
    const option = suggestion(tag)
    return option ? optionText(option) : tag
  }

  // The suggestions still to add that match the text, by "contains".
  const query = text.trim().toLowerCase()
  const options = useMemo(() => (suggestions ?? []).filter(option =>
    !tags.some(same(option.value)) && (!query || optionText(option).toLowerCase().includes(query))), [suggestions, tags, query])
  // The active suggestion: the one the reader moved to, else, when only
  // suggestions are accepted, the first match, so Enter takes it. Otherwise
  // none, and Enter adds the text as typed.
  const current = options.find(option => option.value === active && !option.disabled)?.value
    ?? (!allowCustom && query ? options[firstOption(options)]?.value : undefined)
  const listShown = combo && open && !locked && !full && options.length > 0
  // Accepting suggestions only, an empty list says so; otherwise it stays closed.
  const emptyShown = combo && open && !locked && !full && options.length === 0 && !allowCustom
  const expanded = listShown || emptyShown

  useDismiss({ open: expanded, inside: [root, popup], escape: false, onDismiss: () => setOpen(false) })

  // While the list is open, the number of matches is read out once the reader pauses.
  const results = expanded && query ? (options.length ? messages.results(options.length) : messages.noResults(text.trim())) : ''
  useEffect(() => {
    if (!results) return
    const timer = window.setTimeout(() => announce(results), 400)
    return () => window.clearTimeout(timer)
  }, [results, announce])

  // The tag that typed text makes: a suggestion's value when the text is its
  // value or text, the text itself when custom tags are allowed, else null.
  const resolve = (piece: string): { tag: string; custom: boolean } | null => {
    const match = suggestions?.find(option => same(piece)(option.value) || same(piece)(optionText(option).trim()))
    if (match) return match.disabled ? null : { tag: match.value, custom: false }
    return allowCustom ? { tag: piece, custom: true } : null
  }
  const commit = (next: string[], added: string[]) => {
    setTags(next)
    announce(added.map(tag => messages.tagAdded(textOf(tag))).join('. '))
  }
  // Adds every piece it can. Returns what was added and the pieces left for
  // the reader to fix (turned down, or past the limit); empty pieces and tags
  // already there are dropped.
  const addPieces = (pieces: string[]) => {
    const next = [...tags], added: string[] = [], kept: string[] = []
    for (const raw of pieces) {
      const piece = raw.trim()
      if (!piece) continue
      const made = resolve(piece)
      if (made && next.some(same(made.tag))) continue
      if (!made || (made.custom && validate && !validate(piece)) || (max !== undefined && next.length >= max)) {
        kept.push(piece)
        continue
      }
      next.push(made.tag)
      added.push(made.tag)
    }
    if (added.length) commit(next, added)
    return { added, kept }
  }
  const pick = (value: string) => {
    if (locked || full || tags.some(same(value))) return
    commit([...tags, value], [value])
    setText('')
    setOpen(false)
    setActive(undefined)
  }
  // Removes a tag, then puts focus on the next tag's ×, or in the input.
  const remove = (index: number, focus: 'next' | 'input' | 'none') => {
    const tag = tags[index]
    if (tag === undefined || locked) return
    const next = tags[index + 1]
    if (focus === 'next' && next !== undefined) buttons.current.get(next)?.focus()
    else if (focus !== 'none') input.current?.focus()
    setTags(tags.filter((_, at) => at !== index))
    announce(messages.tagRemoved(textOf(tag)))
  }
  const focusTag = (index: number) => {
    const tag = tags[index]
    if (tag !== undefined) buttons.current.get(tag)?.focus()
  }

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const typed = event.target.value
    setActive(undefined)
    setOpen(true)
    if (!delimiters.some(delimiter => delimiter && typed.includes(delimiter))) {
      setText(typed)
      return
    }
    // A delimiter ends the pieces before it; the text after it is still being typed.
    const pieces = split(typed, delimiters)
    const last = pieces.pop() ?? ''
    const { added, kept } = addPieces(pieces)
    if (!added.length) {
      setText(typed)
      return
    }
    setText([...kept, last].join(joiner))
    setOpen(false)
  }

  // A paste holding delimiters or line breaks adds each piece (an <input>
  // would drop the line breaks), and leaves the ones turned down in the text.
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event)
    if (event.defaultPrevented || locked) return
    const pasted = event.clipboardData.getData('text/plain')
    if (!/[\r\n]/.test(pasted) && !delimiters.some(delimiter => delimiter && pasted.includes(delimiter))) return
    event.preventDefault()
    const element = event.currentTarget
    const start = element.selectionStart ?? text.length, end = element.selectionEnd ?? text.length
    const { added, kept } = addPieces(split(text.slice(0, start) + pasted + text.slice(end), delimiters))
    setText(kept.join(joiner))
    setActive(undefined)
    if (added.length) setOpen(false)
  }

  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing) return
    const element = event.currentTarget
    const back = isRtl(root.current) ? 'ArrowRight' : 'ArrowLeft'
    const plain = !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey
    if (event.key === 'Enter') {
      if (listShown && current !== undefined) {
        event.preventDefault()
        pick(current)
      } else if (text.trim()) {
        // With text, Enter adds it; it doesn't also submit the form.
        event.preventDefault()
        if (locked) return
        const { added, kept } = addPieces(split(text, delimiters))
        if (added.length) {
          setText(kept.join(joiner))
          setOpen(false)
        }
      }
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && combo && !locked) {
      event.preventDefault()
      const down = event.key === 'ArrowDown'
      const index = options.findIndex(option => option.value === current)
      const next = !listShown || index < 0 ? (down ? firstOption(options) : lastOption(options)) : stepOption(options, index, down ? 1 : -1, true)
      setOpen(true)
      setActive(options[next]?.value)
    } else if (event.key === 'Escape') {
      // Closing the list, or else clearing the text, is all Escape does: a
      // dialog around the field stays open.
      if (expanded) {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
      } else if (text && !field.readOnly) {
        event.preventDefault()
        event.stopPropagation()
        setText('')
      }
    } else if (event.key === 'Backspace' && !text && tags.length && !locked) {
      event.preventDefault()
      remove(tags.length - 1, 'none')
    } else if (event.key === back && plain && tags.length && !locked && element.selectionStart === 0 && element.selectionEnd === 0) {
      event.preventDefault()
      setOpen(false)
      focusTag(tags.length - 1)
    }
  }

  // On a tag's ×: the arrows move along the tags (and back into the input),
  // Backspace and Delete remove it.
  const tagKeys = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = isRtl(root.current)
    const back = rtl ? 'ArrowRight' : 'ArrowLeft', forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    if (event.key === back) {
      event.preventDefault()
      focusTag(Math.max(0, index - 1))
    } else if (event.key === forward) {
      event.preventDefault()
      if (index + 1 < tags.length) focusTag(index + 1)
      else {
        input.current?.focus()
        input.current?.setSelectionRange(0, 0)
      }
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      remove(index, 'next')
    }
  }

  // A press on the field's padding, or on a tag's text, focuses the input.
  const focusInput = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0) return
    const hit = (event.target as Element).closest(interactive)
    if (hit && event.currentTarget.contains(hit)) return
    const element = input.current
    if (!element || element.disabled) return
    event.preventDefault()
    element.focus()
  }

  // With suggestions, the input is a combobox over the list.
  const comboProps = combo ? {
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': expanded,
    // The list, or the line that stands in for it (axe wants an expanded combobox to name what it controls).
    'aria-controls': expanded ? listId : undefined,
    'aria-activedescendant': listShown && current !== undefined ? optionId(listId, current) : undefined,
  } as const : undefined
  // The listbox is named as the input is.
  const listName = fieldContext?.hasLabel ? { 'aria-labelledby': fieldContext.labelId }
    : rest['aria-labelledby'] ? { 'aria-labelledby': rest['aria-labelledby'] }
    : { 'aria-label': label ?? rest['aria-label'] }

  // biome-ignore lint/a11y/noStaticElementInteractions: a press on the field's padding only moves focus into its input, which takes the keys
  return <div ref={root} className={cx('sl-tag-input', className)} style={style} data-size={size}
    data-invalid={field.invalid ? '' : undefined} data-disabled={field.disabled ? '' : undefined}
    data-readonly={field.readOnly && !field.disabled ? '' : undefined} onMouseDown={focusInput}>
    {tags.length > 0 &&
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role once its markers are gone (list-style: none)
      <ul className="sl-tag-input-tags" role="list">
        {tags.map((tag, index) => {
          const tagText = textOf(tag)
          return <li key={tag} className="sl-tag-input-tag">
            <span className="sl-tag-input-tag-label">{suggestion(tag)?.label ?? tag}</span>
            {!locked && <button type="button" className="sl-tag-input-tag-remove" tabIndex={-1} aria-label={messages.removeTag(tagText)}
              ref={node => { if (node) buttons.current.set(tag, node); else buttons.current.delete(tag) }}
              onMouseDown={keepFocus} onKeyDown={tagKeys(index)}
              onClick={event => {
                // Enter or Space on a focused × moves on to the next tag; a
                // press (which never focused it) goes back to the input.
                remove(index, event.currentTarget === event.currentTarget.ownerDocument.activeElement ? 'next' : 'input')
              }}>
              <XIcon size={12} />
            </button>}
          </li>
        })}
      </ul>}
    <input autoComplete="off" {...rest} ref={mergedRef} type="text" className="sl-tag-input-field"
      aria-label={named ? undefined : label ?? rest['aria-label']}
      id={field.id} disabled={field.disabled} readOnly={field.readOnly}
      // Required means at least one tag, so the text itself is only required while there is none.
      required={field.required && tags.length === 0 ? true : undefined} aria-required={field.required || undefined}
      aria-invalid={field.invalid || undefined} aria-describedby={field.describedBy} {...comboProps}
      value={text} onChange={change} onKeyDown={keys} onPaste={paste} />
    {name !== undefined && tags.map(tag => <input key={tag} type="hidden" name={name} form={form} value={tag} disabled={field.disabled} />)}
    {expanded && <ListboxPopup ref={popup} anchor={root}>
      {listShown
        ? <Listbox id={listId} options={options} active={current} isSelected={unselected} onActiveChange={setActive} onPick={pick} {...listName} />
        : <p id={listId} className="sl-listbox-empty">{messages.noResults(text.trim())}</p>}
    </ListboxPopup>}
  </div>
})
