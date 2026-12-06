import { Fragment, forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
// Straight from their files, not the group indexes, so no two groups' index
// modules import each other.
import { Segmented } from '../controls/Segmented'
import { Textarea, type TextareaProps } from '../forms/Textarea'
import { BoldIcon, CodeIcon, ImageIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, QuoteIcon, type IconComponent } from '../icons'
import {
  FieldReset, ariaKeyShortcuts, formatCombo, isApple, matchesCombo, parseCombo, safeId, useControllableState, useField,
  useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus, useSlant, type KeyCombo, type SlantMessages,
} from '../internal'
import { Tooltip } from '../overlays/Tooltip'
import { Button } from '../primitives/Button'
import { Kbd } from '../primitives/Kbd'

export type MarkdownTool = 'bold' | 'italic' | 'link' | 'code' | 'bulletList' | 'numberedList' | 'quote' | 'image'

type MarkdownImage = { url: string; alt?: string }
type Mode = 'write' | 'preview'

export type MarkdownEditorProps = Omit<TextareaProps, 'value' | 'defaultValue'> & {
  /** The markdown. Pass it with onValueChange to control the editor; leave it out and it keeps its own. */
  value?: string
  /**
   * The markdown an uncontrolled editor starts with.
   * @default ''
   */
  defaultValue?: string
  /** Called with the new markdown as the reader types and whenever a tool or shortcut changes it. */
  onValueChange?: (value: string) => void
  /**
   * Draws the preview of the markdown, with your own renderer (react-markdown in
   * Prose, say), so the editor needs no parser. Without it there is no
   * Write/Preview switch.
   */
  renderPreview?: (text: string) => ReactNode
  /** Write or Preview. Pass it with onModeChange to control the switch; leave it out and the editor keeps its own. */
  mode?: Mode
  /**
   * The mode an uncontrolled editor starts in.
   * @default 'write'
   */
  defaultMode?: Mode
  /** Called with the new mode when the switch changes it, or when the browser finds the field invalid while previewing. */
  onModeChange?: (mode: Mode) => void
  /**
   * The formatting tools, in order. `image` shows only with `onImage`.
   * @default every tool but 'image', and 'image' last when onImage is given
   */
  tools?: readonly MarkdownTool[]
  /**
   * Called by the image tool for the picture to insert, as `![alt](https://…)` at
   * the caret: open your picker or upload, then resolve with its URL and alt
   * text. Null or undefined inserts nothing.
   */
  onImage?: () => Promise<MarkdownImage | null | undefined> | MarkdownImage | null | undefined
  /**
   * The textarea's accessible name, unless a Field's label or `aria-labelledby`
   * names it.
   */
  label?: string
  /**
   * The text size: `sm` (13px) for comments and side panels, `md` (14px), and
   * `lg`, which also pads the field more and draws the tools at the md control height.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
}

// Every tool in its toolbar order: the inline marks, then the line prefixes, then the image.
const allTools: readonly MarkdownTool[] = ['bold', 'italic', 'link', 'code', 'bulletList', 'numberedList', 'quote', 'image']
const groupOf: Record<MarkdownTool, number> = { bold: 0, italic: 0, link: 0, code: 0, bulletList: 1, numberedList: 1, quote: 1, image: 2 }
const iconOf: Record<MarkdownTool, IconComponent> = {
  bold: BoldIcon, italic: ItalicIcon, link: LinkIcon, code: CodeIcon,
  bulletList: ListIcon, numberedList: ListOrderedIcon, quote: QuoteIcon, image: ImageIcon,
}
const shortcutOf: Partial<Record<MarkdownTool, KeyCombo>> = {
  bold: parseCombo('Mod+B') ?? undefined,
  italic: parseCombo('Mod+I') ?? undefined,
  link: parseCombo('Mod+K') ?? undefined,
}
const nameOf = (tool: MarkdownTool, messages: SlantMessages) => ({
  bold: messages.markdownBold, italic: messages.markdownItalic, link: messages.markdownLink, code: messages.markdownCode,
  bulletList: messages.markdownBulletList, numberedList: messages.markdownNumberedList, quote: messages.markdownQuote, image: messages.markdownImage,
})[tool]

// One change to the text: replace [start, end) with `text`, then select
// [selectStart, selectEnd) in the new text.
type Edit = { start: number; end: number; text: string; selectStart: number; selectEnd: number }

const replace = (start: number, end: number, text: string, selectStart: number, selectEnd = selectStart): Edit =>
  ({ start, end, text, selectStart, selectEnd })

// A selection with spaces at its ends ("word " from a double click) leaves
// them outside the marks, which markdown wouldn't read as bold otherwise.
function trimSelection(value: string, start: number, end: number): [number, number] {
  const selected = value.slice(start, end)
  if (!selected.trim()) return [start, end]
  return [start + selected.length - selected.trimStart().length, end - (selected.length - selected.trimEnd().length)]
}

// The whole lines the selection touches, [from, to). A selection that ends
// just after a newline (a triple click's line) stops on the line before it.
function lineRange(value: string, start: number, end: number) {
  const from = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end
  const newline = value.indexOf('\n', last)
  return { from, to: newline === -1 ? value.length : newline }
}

// Bold and italic: marks around the selection, or taken off when the
// selection is already inside them or holds them. A single-character mark
// next to its double ("**") belongs to the double, so italic leaves bold alone.
function wrapInline(value: string, from: number, to: number, marker: string, alternates: readonly string[]): Edit {
  const [start, end] = trimSelection(value, from, to)
  const selected = value.slice(start, end)
  for (const mark of alternates) {
    const n = mark.length
    const lone = (char: string | undefined) => n > 1 || char !== mark
    if (selected.length >= 2 * n && selected.startsWith(mark) && selected.endsWith(mark)
      && lone(selected[n]) && lone(selected[selected.length - n - 1])) {
      const inner = selected.slice(n, selected.length - n)
      return replace(start, end, inner, start, start + inner.length)
    }
    if (start >= n && value.slice(start - n, start) === mark && value.slice(end, end + n) === mark
      && lone(value[start - n - 1]) && lone(value[end + n])) {
      return replace(start - n, end + n, selected, start - n, start - n + selected.length)
    }
  }
  const n = marker.length
  return replace(start, end, marker + selected + marker, start + n, start + n + selected.length)
}

const longestRun = (text: string, char: string) =>
  Math.max(0, ...Array.from(text.matchAll(new RegExp(`${char === '`' ? '`' : '~'}+`, 'g')), match => match[0].length))

const fenceOpen = /^(`{3,}|~{3,})[^`]*$/
// Whether `line` closes the fence `opening` began: the same character, at least as many.
function closesFence(opening: string, line: string) {
  const open = fenceOpen.exec(opening)?.[1]
  const close = line.trim()
  return Boolean(open) && /^(`+|~+)$/.test(close) && close[0] === open?.[0] && close.length >= (open?.length ?? 0)
}

// Code over several lines: a fenced block around the whole lines, or the
// fences taken off when they're inside the selection or just around it.
function fence(value: string, start: number, end: number): Edit {
  const { from, to } = lineRange(value, start, end)
  const block = value.slice(from, to)
  const lines = block.split('\n')
  if (lines.length >= 2 && fenceOpen.test(lines[0]) && closesFence(lines[0], lines[lines.length - 1])) {
    const inner = lines.slice(1, -1).join('\n')
    return replace(from, to, inner, from, from + inner.length)
  }
  if (from > 0 && to < value.length) {
    const previousEnd = from - 1
    const previousStart = previousEnd === 0 ? 0 : value.lastIndexOf('\n', previousEnd - 1) + 1
    const previous = value.slice(previousStart, previousEnd)
    const nextNewline = value.indexOf('\n', to + 1)
    const nextEnd = nextNewline === -1 ? value.length : nextNewline
    if (fenceOpen.test(previous) && closesFence(previous, value.slice(to + 1, nextEnd))) {
      return replace(previousStart, nextEnd, block, previousStart, previousStart + block.length)
    }
  }
  const marks = '`'.repeat(Math.max(3, longestRun(block, '`') + 1))
  const inner = from + marks.length + 1
  return replace(from, to, `${marks}\n${block}\n${marks}`, inner, inner + block.length)
}

// Inline code: backticks around the selection (one more than the longest
// run inside it), or taken off; a selection over lines becomes a fence.
function code(value: string, from: number, to: number): Edit {
  if (value.slice(from, to).includes('\n')) return fence(value, from, to)
  const [start, end] = trimSelection(value, from, to)
  const selected = value.slice(start, end)
  const leading = /^`+/.exec(selected)?.[0].length ?? 0
  const trailing = /`+$/.exec(selected)?.[0].length ?? 0
  if (leading && leading === trailing && selected.length > 2 * leading) {
    const inner = selected.slice(leading, selected.length - leading)
    return replace(start, end, inner, start, start + inner.length)
  }
  const before = /`+$/.exec(value.slice(0, start))?.[0].length ?? 0
  const after = /^`+/.exec(value.slice(end))?.[0].length ?? 0
  if (before && before === after) return replace(start - before, end + after, selected, start - before, start - before + selected.length)
  const marks = '`'.repeat(longestRun(selected, '`') + 1)
  return replace(start, end, marks + selected + marks, start + marks.length, start + marks.length + selected.length)
}

const urlLike = /^[a-z][a-z\d+.-]*:\/\/\S+$/i

// A link: `[selection](` and `)` with the caret between the parentheses, for
// the URL; `[]()` with the caret in the brackets when nothing is selected; a
// selected URL becomes the target with the caret in the brackets. A selected
// link, or a link's selected text, goes back to plain text (a link with no
// text, to its URL).
function link(value: string, from: number, to: number): Edit {
  const [start, end] = trimSelection(value, from, to)
  const selected = value.slice(start, end)
  const whole = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(selected)
  if (whole) {
    const text = whole[1] || whole[2]
    return replace(start, end, text, start, start + text.length)
  }
  const target = value[start - 1] === '[' ? /^\]\([^)\n]*\)/.exec(value.slice(end)) : null
  if (target) return replace(start - 1, end + target[0].length, selected, start - 1, start - 1 + selected.length)
  if (!selected || urlLike.test(selected)) return replace(start, end, `[](${selected})`, start + 1)
  return replace(start, end, `[${selected}]()`, start + selected.length + 3)
}

type LineTool = 'bulletList' | 'numberedList' | 'quote'
const listMarker: Record<'bulletList' | 'numberedList', RegExp> = { bulletList: /^([ \t]*)[-*+][ \t]+/, numberedList: /^([ \t]*)\d+[.)][ \t]+/ }
const blank = (line: string) => line.trim() === ''

// Bullets, numbers and quotes on every line the selection touches, or taken
// off when every one of them already has it. In a selection of several lines,
// blank lines stay blank in a list and become `>` in a quote, so it stays one
// quote. A bullet replaces a number and a number a bullet.
function prefixLines(value: string, start: number, end: number, tool: LineTool): Edit {
  const { from, to } = lineRange(value, start, end)
  const lines = value.slice(from, to).split('\n')
  const targets = lines.map((line, index) => tool === 'quote' || lines.length === 1 || !blank(line) ? index : -1).filter(index => index >= 0)
  const has = (line: string) => tool === 'quote' ? line.startsWith('>') : listMarker[tool].test(line)
  const off = targets.length > 0 && targets.every(index => has(lines[index]))
  let number = 0
  const next = lines.map((line, index) => {
    if (!targets.includes(index)) return line
    if (tool === 'quote') {
      if (off) return line.replace(/^> ?/, '')
      if (has(line)) return line
      return line || lines.length === 1 ? `> ${line}` : '>'
    }
    if (off) return line.replace(listMarker[tool], '$1')
    number += 1
    const other = listMarker[tool === 'bulletList' ? 'numberedList' : 'bulletList']
    const plain = line.replace(other, '$1').replace(listMarker[tool], '$1')
    const indent = /^[ \t]*/.exec(plain)?.[0] ?? ''
    return `${indent}${tool === 'bulletList' ? '- ' : `${number}. `}${plain.slice(indent.length)}`
  })
  const text = next.join('\n')
  if (start === end) {
    // A caret stays where it was in its line's text, past the new prefix.
    const column = start - from
    const moved = Math.min(next[0].length, Math.max(0, column + next[0].length - lines[0].length))
    return replace(from, to, text, from + moved)
  }
  return replace(from, to, text, from, from + text.length)
}

const toolEdits: Record<Exclude<MarkdownTool, 'image'>, (value: string, start: number, end: number) => Edit> = {
  bold: (value, start, end) => wrapInline(value, start, end, '**', ['**', '__']),
  italic: (value, start, end) => wrapInline(value, start, end, '_', ['_', '*']),
  link,
  code,
  bulletList: (value, start, end) => prefixLines(value, start, end, 'bulletList'),
  numberedList: (value, start, end) => prefixLines(value, start, end, 'numberedList'),
  quote: (value, start, end) => prefixLines(value, start, end, 'quote'),
}

// Alt text can't close its brackets early; a URL can't hold spaces or
// parentheses, which would end the link.
const escapeAlt = (text: string) => text.replace(/\s*\n\s*/g, ' ').replace(/[\\[\]]/g, '\\$&')
const urlEscapes: Record<string, string> = { ' ': '%20', '(': '%28', ')': '%29', '<': '%3C', '>': '%3E' }
const escapeUrl = (url: string) => url.trim().replace(/[\s()<>]/g, char => urlEscapes[char] ?? encodeURIComponent(char))

// Makes the edit as typing would, so the browser's undo takes it back:
// select the range and insertText over it. Where that isn't supported (or
// the textarea can't take focus) the range is set directly and an input event
// sent, so React's onChange still hears it. Then the new selection.
function apply(textarea: HTMLTextAreaElement, edit: Edit) {
  const before = textarea.value
  const expected = before.slice(0, edit.start) + edit.text + before.slice(edit.end)
  textarea.focus()
  if (expected !== before) {
    const doc = textarea.ownerDocument
    textarea.setSelectionRange(edit.start, edit.end)
    let done = false
    if (doc.activeElement === textarea) {
      try {
        done = edit.text ? doc.execCommand('insertText', false, edit.text) : doc.execCommand('delete', false)
      } catch {
        done = false
      }
    }
    if (!done || textarea.value !== expected) {
      if (done) textarea.setRangeText(expected, 0, textarea.value.length)
      else textarea.setRangeText(edit.text, edit.start, edit.end)
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
  textarea.setSelectionRange(edit.selectStart, edit.selectEnd)
}

const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault()

// A markdown textarea with a formatting toolbar. Each tool inserts at the
// selection (and takes its marks off again), ⌘B, ⌘I and ⌘K do the same from
// the field, and with `renderPreview` a Write/Preview switch shows the text
// drawn by your own renderer. It is a Textarea underneath: the ref, Field
// wiring and every other attribute reach the <textarea>; className and style
// go on the frame around the toolbar and the field.
export const MarkdownEditor = forwardRef<HTMLTextAreaElement, MarkdownEditorProps>(function MarkdownEditor({
  value: valueProp, defaultValue = '', onValueChange, renderPreview, mode: modeProp, defaultMode = 'write', onModeChange,
  tools, onImage, label, size = 'md', rows = 6, autosize, invalid, className, style, onChange, onKeyDown, onInvalid, ...rest
}, ref) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [modeState, setMode] = useControllableState<Mode>({ value: modeProp, defaultValue: defaultMode, onChange: onModeChange })
  const mode: Mode = renderPreview ? modeState : 'write'
  const inner = useRef<HTMLTextAreaElement>(null)
  const textareaRef = useMergedRefs(ref, inner)
  const preview = useRef<HTMLElement>(null)

  // Inside a Field: the field's id, description, error and states, applied
  // to the inner Textarea below, which is kept from reading the field again.
  const field = useFieldControl({ ...rest, invalid })
  // A Field's label (through `for`) or aria-labelledby names the textarea;
  // aria-label would override either, so it is left off then.
  const fieldLabel = useField()?.hasLabel
  const named = Boolean(rest['aria-labelledby'] || fieldLabel)
  const generated = safeId(useId(), 'markdown')
  const textareaId = field.id ?? generated

  // The key caps and aria-keyshortcuts depend on the platform, which the
  // server can't know: they start as the non-Apple ones, as the server renders them.
  const [apple, setApple] = useState(false)
  useIsomorphicLayoutEffect(() => { setApple(isApple()) }, [])

  const shown = (tools ?? allTools).filter((tool, index, list) => list.indexOf(tool) === index && (tool !== 'image' || onImage))
  const inactive = Boolean(field.disabled || field.readOnly)
  const toolsOff = inactive || mode === 'preview'
  // The toolbar's one tab stop: the tool last used or focused, else the first.
  const [stop, setStop] = useState<MarkdownTool>()
  const tabStop = stop && shown.includes(stop) ? stop : shown[0]
  const roving = useRovingFocus({ selector: '.sl-markdown-tool' })

  const [pending, setPending] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const insertImage = async () => {
    const textarea = inner.current
    if (!onImage || !textarea || pending) return
    const before = textarea.value
    const [start, end] = [textarea.selectionStart, textarea.selectionEnd]
    setPending(true)
    let image: MarkdownImage | null | undefined
    try {
      image = await onImage()
    } finally {
      if (mounted.current) setPending(false)
    }
    const element = inner.current
    if (!image?.url || !element || !mounted.current) return
    // The text changed while the picker was open: insert at the caret as it is now.
    const [from, to] = element.value === before ? [start, end] : [element.selectionStart, element.selectionEnd]
    const alt = escapeAlt(image.alt ?? element.value.slice(from, to))
    const text = `![${alt}](${escapeUrl(image.url)})`
    // With no alt text, the caret waits in the brackets for one.
    apply(element, replace(from, to, text, alt ? from + text.length : from + 2))
  }

  const run = (tool: MarkdownTool) => {
    const textarea = inner.current
    if (!textarea || toolsOff) return
    if (tool === 'image') {
      void insertImage()
      return
    }
    apply(textarea, toolEdits[tool](textarea.value, textarea.selectionStart, textarea.selectionEnd))
  }

  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing || toolsOff) return
    for (const tool of shown) {
      const combo = shortcutOf[tool]
      if (combo && matchesCombo(event, combo)) {
        event.preventDefault()
        run(tool)
        return
      }
    }
  }

  // Switching back to Write puts the reader in the field, once it's shown.
  const focusField = useRef(false)
  useEffect(() => {
    if (mode !== 'write' || !focusField.current) return
    focusField.current = false
    inner.current?.focus()
  }, [mode])

  // The preview takes the field's box: its height as the least, and as the
  // most too unless the field grows with its text (autosize).
  const height = useRef(0)
  useIsomorphicLayoutEffect(() => {
    const element = inner.current
    if (mode !== 'write' || !element) return
    const record = () => { if (element.offsetHeight) height.current = element.offsetHeight }
    record()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(record)
    observer.observe(element)
    return () => observer.disconnect()
  }, [mode])
  // `mode` is a dependency because the preview mounts when it changes.
  useIsomorphicLayoutEffect(() => {
    const element = preview.current
    if (!element) return
    const box = height.current ? `${height.current}px` : ''
    element.style.minBlockSize = box
    element.style.maxBlockSize = autosize ? '' : box
  }, [mode, autosize])

  // The preview is in the tab order only while it scrolls, so a keyboard can
  // scroll it; otherwise there's nothing to do there.
  const [scrolls, setScrolls] = useState(false)
  // `mode` and `value` are dependencies: the preview mounts with the mode,
  // and the text changes what overflows.
  useIsomorphicLayoutEffect(() => {
    const element = preview.current
    if (!element) {
      setScrolls(false)
      return
    }
    const measure = () => setScrolls(element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const child of Array.from(element.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [mode, value])

  const buttonSize = size === 'lg' ? 'md' : 'sm'
  const iconSize = size === 'lg' ? 16 : 15
  const empty = !value.trim()

  return <div className={cx('sl-markdown-editor', className)} style={{ '--sl-markdown-editor-rows': rows, ...style } as CSSProperties}
    data-size={size} data-mode={mode} data-invalid={field.invalid ? '' : undefined}
    data-disabled={field.disabled ? '' : undefined} data-readonly={field.readOnly ? '' : undefined}>
    <FieldReset>
      <div className="sl-markdown-editor-bar">
        {shown.length > 0 && <div className="sl-markdown-toolbar" role="toolbar" aria-label={messages.markdownToolbar} aria-controls={textareaId}
          onKeyDown={roving.onKeyDown}>
          {shown.map((tool, index) => {
            const name = nameOf(tool, messages)
            const combo = shortcutOf[tool]
            const Icon = iconOf[tool]
            const separated = index > 0 && groupOf[shown[index - 1]] !== groupOf[tool]
            return <Fragment key={tool}>
              {separated && <span className="sl-markdown-toolbar-separator" aria-hidden="true" />}
              <Tooltip disabled={toolsOff} content={<span className="sl-markdown-tip">
                {name}
                {combo && <span className="sl-markdown-tip-keys">{formatCombo(combo, apple).map(cap => <Kbd key={cap}>{cap}</Kbd>)}</span>}
              </span>}>
                <Button className="sl-markdown-tool" variant="ghost" size={buttonSize} icon aria-label={name}
                  aria-keyshortcuts={combo ? ariaKeyShortcuts(combo, apple) : undefined}
                  data-tool={tool} tabIndex={tool === tabStop ? 0 : -1} disabled={toolsOff}
                  loading={tool === 'image' && pending}
                  // A press keeps focus (and the selection) in the field.
                  onMouseDown={keepFocus} onFocus={() => setStop(tool)}
                  onClick={() => { setStop(tool); run(tool) }}>
                  <Icon size={iconSize} />
                </Button>
              </Tooltip>
            </Fragment>
          })}
        </div>}
        {renderPreview && <Segmented className="sl-markdown-mode" size="sm" label={messages.markdownMode} disabled={field.disabled}
          options={[{ value: 'write', label: messages.markdownWrite }, { value: 'preview', label: messages.markdownPreview }]}
          value={mode} onValueChange={next => {
            if (next === 'write') focusField.current = true
            setMode(next)
          }} />}
      </div>
      {/* In preview the field stays mounted, hidden, so it still submits. */}
      <Textarea {...rest} ref={textareaRef} className="sl-markdown-editor-field" rows={rows} autosize={autosize} hidden={mode === 'preview'}
        aria-label={named ? undefined : label ?? rest['aria-label']}
        id={textareaId} disabled={field.disabled} required={field.required} readOnly={field.readOnly} invalid={field.invalid}
        aria-describedby={field.describedBy}
        value={value} onChange={event => { onChange?.(event); setValue(event.target.value) }} onKeyDown={keys}
        // The browser found it invalid on submit: show it, so the reader can fix it.
        onInvalid={event => { onInvalid?.(event); if (mode === 'preview') setMode('write') }} />
      {mode === 'preview' && <section ref={preview} className="sl-markdown-preview" aria-label={messages.markdownPreview}
        tabIndex={scrolls ? 0 : undefined} data-empty={empty ? '' : undefined}>
        {empty ? <p className="sl-markdown-preview-empty">{messages.markdownNothingToPreview}</p> : renderPreview?.(value)}
      </section>}
    </FieldReset>
  </div>
})
