import { forwardRef, useId, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { ChevronDownIcon, ChevronUpIcon } from '../icons'
import {
  codeLines, diffHunks, diffLines, diffStats, highlightCode, highlightable, renderSegments, useAnnouncer, useControllableState,
  useIsomorphicLayoutEffect, useSlant, type CodeSegment, type CodeToken, type DiffHunk, type DiffLine,
} from '../internal'
// Straight from their files, not the group indexes, so the groups never import each other.
import { Segmented } from '../controls/Segmented'
import { Button } from '../primitives/Button'

export type { DiffHunk, DiffLine } from '../internal'

export type DiffViewLayout = 'unified' | 'split'

export type DiffViewProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> & {
  /** The old text, diffed line by line against `after`. Leave it out for a new file. */
  before?: string
  /** The new text. Leave it out for a deleted file. */
  after?: string
  /**
   * Hunks already cut, from a patch parser or a server, instead of `before`
   * and `after` (which are then ignored). The unchanged lines between them are
   * counted from their line numbers and shown as a count, not lines.
   */
  hunks?: readonly DiffHunk[]
  /** The language, for highlighting: ts, tsx, js, jsx, swift, css, json, html, bash and sh are highlighted; anything else is plain. */
  language?: string
  /** Lightly highlights comments, strings, keywords, numbers and attributes, as CodeBlock does. */
  highlight?: boolean
  /** The bar's title: a file name, say. */
  title?: ReactNode
  /** Controls in the bar after the title and totals, such as a "Viewed" checkbox. */
  header?: ReactNode
  /**
   * The body's accessible name.
   * @default the title, when it is a string; a title that is a node names the body through aria-labelledby
   */
  label?: string
  /** Unified (one column, old and new numbers) or split (old beside new). Pass it to control the layout. */
  layout?: DiffViewLayout
  /** The layout an uncontrolled view starts with. */
  defaultLayout?: DiffViewLayout
  /** Called with the new layout when the toggle changes it. */
  onLayoutChange?: (layout: DiffViewLayout) => void
  /** Shows a Unified/Split toggle in the bar. */
  layoutToggle?: boolean
  /** With `before` and `after`, how many unchanged lines show around each change; the rest fold behind a button. */
  context?: number
  /** Numbers the lines, old and new. */
  lineNumbers?: boolean
  /** Marks the words that changed inside a changed line. */
  wordMarks?: boolean
  /** Shows the +added and −removed totals in the bar. */
  stats?: boolean
  /** Shows previous and next change buttons in the bar (Alt+↑ and Alt+↓ in the body do the same). */
  navigation?: boolean
  /** Wraps long lines instead of scrolling sideways. */
  wrap?: boolean
  /** The height in pixels at which the body starts to scroll. */
  maxHeight?: number
  /**
   * A control for one line, such as a "Comment" button, drawn in the line's
   * gutter: shown while the row is hovered or holds focus, and always in the
   * tab order. Called for each line on show. `index` is the line's place in
   * the whole list (from `before`/`after`, or every hunk's lines in order),
   * the same in both layouts and whatever is folded, so it can key comments.
   */
  renderLineAction?: (line: DiffLine, index: number) => ReactNode
  /**
   * Content under a line, across the full width: a comment thread, say.
   * Called for every line; a line that gets a node is never folded away.
   * `index` is the same as `renderLineAction`'s.
   */
  renderLineAfter?: (line: DiffLine, index: number) => ReactNode
}

// A run of changed lines, a stop for previous/next change: the first and last line indexes.
type Block = { first: number; last: number }

// What the body shows, top to bottom: an unchanged line, a block of changed
// lines, a fold of unchanged lines behind a button, a count of lines a hunk
// list leaves out, or the one "No changes" row.
type Unit =
  | { kind: 'line'; index: number }
  | { kind: 'block'; block: number; indexes: number[] }
  | { kind: 'fold'; start: number; count: number }
  | { kind: 'gap'; at: number; count: number }

// A stretch of the line list to show in order, after `gap` lines the hunks leave out.
type Run = { from: number; to: number; gap: number }

type Source = {
  lines: DiffLine[]
  runs: Run[]
  // With before/after: the lines diffHunks keeps (the changes and their context). Null for hunks: every line shows.
  kept: Uint8Array | null
}

type LineSegments = { old?: CodeSegment[]; new?: CodeSegment[] }

const shown = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''
const signs = { add: '+', remove: '−', context: ' ' } as const
const none: ReadonlySet<number> = new Set()

// Carriage returns before a line break dropped, as splitLines drops them, so
// the highlighted lines line up with the diffed ones character for character.
const clean = (text: string) => text.replace(/\r(?=\n|$)/g, '')

// Hunks as one line list. Lines without numbers get them from their hunk's
// start; the lines between two hunks (and before the first) are counted from
// the old side's numbers, where a side with no lines starts at the line before.
function fromHunks(hunks: readonly DiffHunk[]): Source {
  const lines: DiffLine[] = [], runs: Run[] = []
  let end: number | undefined
  for (const hunk of hunks) {
    const first = hunk.oldLines ? hunk.oldStart : hunk.oldStart + 1
    let oldAt = first, newAt = hunk.newLines ? hunk.newStart : hunk.newStart + 1
    const from = lines.length
    for (const line of hunk.lines) {
      let numbered = line
      if (line.type !== 'add' && line.oldNumber === undefined) numbered = { ...numbered, oldNumber: oldAt }
      if (line.type !== 'remove' && line.newNumber === undefined) numbered = { ...numbered, newNumber: newAt }
      if (numbered.oldNumber !== undefined) oldAt = numbered.oldNumber + 1
      if (numbered.newNumber !== undefined) newAt = numbered.newNumber + 1
      lines.push(numbered)
    }
    if (lines.length > from) runs.push({ from, to: lines.length, gap: Math.max(0, first - (end ?? 1)) })
    end = first + hunk.oldLines
  }
  return { lines, runs, kept: null }
}

// Two texts as one line list, with the lines diffHunks keeps around each change.
function fromTexts(before: string, after: string, context: number): Source {
  const lines = diffLines(before, after)
  const hunks = diffHunks(lines, context)
  if (!hunks.length) return { lines, runs: [], kept: null }
  const kept = new Uint8Array(lines.length)
  const at = new Map(lines.map((line, index) => [line, index]))
  for (const hunk of hunks) {
    const from = at.get(hunk.lines[0]) ?? 0
    kept.fill(1, from, from + hunk.lines.length)
  }
  return { lines, runs: [{ from: 0, to: lines.length, gap: 0 }], kept }
}

// The body's units, and the change blocks among them. A hidden run of lines
// becomes one fold; changed lines next to each other form a block.
function layoutUnits({ lines, runs }: Source, visible: (index: number) => boolean) {
  const units: Unit[] = [], blocks: Block[] = []
  for (const run of runs) {
    if (run.gap) units.push({ kind: 'gap', at: run.from, count: run.gap })
    let block: Extract<Unit, { kind: 'block' }> | null = null
    let hidden = -1
    for (let index = run.from; index <= run.to; index++) {
      const end = index === run.to
      if (!end && !visible(index)) { block = null; if (hidden < 0) hidden = index; continue }
      if (hidden >= 0) { units.push({ kind: 'fold', start: hidden, count: index - hidden }); hidden = -1 }
      if (end) break
      if (lines[index].type === 'context') { block = null; units.push({ kind: 'line', index }); continue }
      if (!block) {
        block = { kind: 'block', block: blocks.length, indexes: [] }
        blocks.push({ first: index, last: index })
        units.push(block)
      }
      block.indexes.push(index)
      blocks[block.block].last = index
    }
  }
  return { units, blocks }
}

// The line's highlighted runs cut at its word marks: [start, end) offsets
// into the text. Each marked stretch is one <mark>, holding its token spans.
type Piece = { text: string; token?: CodeToken; mark: number }
function marked(segments: readonly CodeSegment[], marks: readonly [number, number][] | undefined): ReactNode[] {
  const ranges = marks?.filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0])
  if (!ranges?.length) return renderSegments(segments)
  const pieces: Piece[] = []
  let offset = 0, next = 0
  for (const segment of segments) {
    const end = offset + segment.text.length
    for (let at = offset; at < end;) {
      while (next < ranges.length && ranges[next][1] <= at) next++
      const range = ranges[next]
      const inside = range !== undefined && range[0] <= at
      const stop = Math.min(end, range === undefined ? end : inside ? range[1] : range[0])
      pieces.push({ text: segment.text.slice(at - offset, stop - offset), token: segment.token, mark: inside ? next : -1 })
      at = stop
    }
    offset = end
  }
  const piece = (part: Piece, key: number) => part.token
    ? <span key={key} className="sl-code-token" data-token={part.token}>{part.text}</span>
    : part.text
  const nodes: ReactNode[] = []
  for (let start = 0; start < pieces.length;) {
    const mark = pieces[start].mark
    let end = start
    const run: ReactNode[] = []
    for (; end < pieces.length && pieces[end].mark === mark; end++) run.push(piece(pieces[end], end))
    if (mark < 0) nodes.push(...run)
    else nodes.push(<mark key={`m${start}`} className="sl-diff-mark">{run}</mark>)
    start = end
  }
  return nodes
}

const typing = (element: HTMLElement) => element.isContentEditable || element.matches('input, textarea, select')

// A line diff of two texts, or of hunks already cut, unified or split, with
// the changed words marked, light highlighting, folded unchanged runs, +/−
// totals and keys from change to change. Numbers and signs are hidden from
// screen readers; each changed line starts with a hidden "Added" or
// "Removed". The code is always left to right; the bar follows the page. The
// ref, className, style and other attributes go on the root.
export const DiffView = forwardRef<HTMLDivElement, DiffViewProps>(function DiffView({
  before, after, hunks, language, highlight = true, title, header, label, layout: layoutProp, defaultLayout = 'unified', onLayoutChange,
  layoutToggle = false, context = 3, lineNumbers = true, wordMarks = true, stats = true, navigation = true, wrap = false, maxHeight,
  renderLineAction, renderLineAfter, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const titleId = useId()
  const [layout, setLayout] = useControllableState<DiffViewLayout>({ value: layoutProp, defaultValue: defaultLayout, onChange: onLayoutChange })
  const split = layout === 'split'

  const keep = Math.max(0, context)
  const source = useMemo(() => hunks ? fromHunks(hunks) : fromTexts(before ?? '', after ?? '', keep), [hunks, before, after, keep])
  const { lines } = source
  const totals = useMemo(() => diffStats(lines), [lines])
  const digits = useMemo(() => String(lines.reduce((most, line) => Math.max(most, line.oldNumber ?? 0, line.newNumber ?? 0), 1)).length, [lines])

  // Each line's highlighted runs, per side. With before/after, each text is
  // highlighted whole, so a comment or string that spans lines stays one, and
  // each line takes its side's runs by number (checked against its text).
  // Hunks alone are highlighted a line at a time.
  const segments = useMemo<LineSegments[] | null>(() => {
    if (!highlight || !highlightable(language)) return null
    const whole = hunks ? null : { old: codeLines(highlightCode(clean(before ?? ''), language)), new: codeLines(highlightCode(clean(after ?? ''), language)) }
    const pick = (line: DiffLine, side: 'old' | 'new') => {
      const number = side === 'old' ? line.oldNumber : line.newNumber
      const found = whole && number !== undefined ? whole[side][number - 1] : undefined
      return found && found.map(segment => segment.text).join('') === line.text ? found : highlightCode(line.text, language)
    }
    return lines.map(line => {
      if (!whole && line.type === 'context') { const alone = highlightCode(line.text, language); return { old: alone, new: alone } }
      return { old: line.type === 'add' ? undefined : pick(line, 'old'), new: line.type === 'remove' ? undefined : pick(line, 'new') }
    })
  }, [lines, hunks, before, after, language, highlight])

  // Folds opened (the indexes of the lines they showed) and the current change
  // block, both reset when the lines change.
  const [folds, setFolds] = useState<{ lines: DiffLine[]; open: ReadonlySet<number> }>(() => ({ lines, open: none }))
  const open = folds.lines === lines ? folds.open : none
  const [currentState, setCurrentState] = useState<{ lines: DiffLine[]; block: number }>(() => ({ lines, block: -1 }))

  const afters = renderLineAfter ? lines.map((line, index) => renderLineAfter(line, index)) : null
  const { kept } = source
  const { units, blocks } = layoutUnits(source, index => !kept || kept[index] === 1 || open.has(index) || (afters !== null && shown(afters[index])))
  const current = currentState.lines === lines && currentState.block < blocks.length ? currentState.block : -1
  const empty = !units.length

  const bodyRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<number | null>(null)
  // After a fold opens, focus moves to the first line it showed.
  useIsomorphicLayoutEffect(() => {
    const index = pendingFocus.current
    if (index === null) return
    pendingFocus.current = null
    const body = bodyRef.current
    const row = body?.querySelector<HTMLElement>(`.sl-diff-line[data-index="${index}"]`)
    ;(row ?? body)?.focus()
  })

  const expand = (start: number, count: number) => {
    pendingFocus.current = start
    setFolds(previous => {
      const next = new Set(previous.lines === lines ? previous.open : none)
      for (let index = start; index < start + count; index++) next.add(index)
      return { lines, open: next }
    })
  }

  // Moves to the next or previous change block: from the current one, or from
  // the line holding focus when there is one. Scrolls it into view, focuses its
  // first row and says which change it is. False when there is none that way.
  const go = (step: 1 | -1, from?: number) => {
    let target = current + step
    if (from !== undefined) {
      target = step > 0 ? blocks.findIndex(block => block.first > from) : -1
      if (step < 0) for (let index = blocks.length - 1; index >= 0 && target < 0; index--) if (blocks[index].last < from) target = index
    }
    if (target < 0 || target >= blocks.length) return false
    const element = bodyRef.current?.querySelector<HTMLElement>(`[data-block="${target}"]`)
    element?.scrollIntoView({ block: 'nearest' })
    element?.querySelector<HTMLElement>('.sl-diff-line')?.focus({ preventScroll: true })
    setCurrentState({ lines, block: target })
    announce(messages.diffChangeOf(target + 1, blocks.length))
    return true
  }

  // Alt+↓ and Alt+↑ anywhere in the body, but not from a field (a comment box under a line).
  const onBodyKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const target = event.target as HTMLElement
    if (typing(target)) return
    const row = target.closest<HTMLElement>('[data-index]')
    const from = row && event.currentTarget.contains(row) ? Number(row.dataset.index) : undefined
    if (go(event.key === 'ArrowDown' ? 1 : -1, from)) event.preventDefault()
  }

  const code = (index: number, side: 'old' | 'new', hidden = false) => {
    const line = lines[index]
    const runs = segments?.[index]?.[side] ?? [{ text: line.text }]
    const said = line.type === 'add' ? messages.diffAdded : line.type === 'remove' ? messages.diffRemoved : undefined
    return <span className="sl-diff-code" aria-hidden={hidden || undefined}>
      {said && <span className="sl-sr sl-diff-said">{said}</span>}
      {marked(runs, wordMarks && line.type !== 'context' ? line.marks : undefined)}
    </span>
  }

  const action = (index: number, owner = true) => renderLineAction &&
    <span className="sl-diff-action">{owner ? renderLineAction(lines[index], index) : null}</span>

  const afterRow = (index: number) => afters && shown(afters[index])
    ? <div key={`a${index}`} className="sl-diff-after" data-index={index}><div className="sl-diff-after-content">{afters[index]}</div></div>
    : null

  // Unified: the gutter (action, old number, new number, sign), then the code.
  const unifiedRow = (index: number) => {
    const line = lines[index]
    return <div key={`l${index}`} className="sl-diff-line" data-type={line.type} data-index={index} tabIndex={-1}>
      {action(index)}
      {lineNumbers && <>
        <span className="sl-diff-number" aria-hidden="true">{line.oldNumber}</span>
        <span className="sl-diff-number" aria-hidden="true">{line.newNumber}</span>
      </>}
      <span className="sl-diff-sign" aria-hidden="true">{signs[line.type]}</span>
      {code(index, line.type === 'remove' ? 'old' : 'new')}
    </div>
  }

  // Split: the old side, then the new. An unchanged line shows on both, its
  // old copy hidden from screen readers (so it is read once) and its action
  // on the new side, so every line has one action whatever the layout.
  const splitSide = (index: number | undefined, side: 'old' | 'new') => {
    if (index === undefined) return <div className="sl-diff-side" data-side={side} data-empty="" />
    const line = lines[index]
    const copy = line.type === 'context' && side === 'old'
    return <div className="sl-diff-side" data-side={side} data-type={line.type}>
      {action(index, !copy)}
      {lineNumbers && <span className="sl-diff-number" aria-hidden="true">{side === 'old' ? line.oldNumber : line.newNumber}</span>}
      {code(index, side, copy)}
    </div>
  }
  const splitRow = (left: number | undefined, right: number | undefined) =>
    <div key={`p${left ?? ''}-${right ?? ''}`} className="sl-diff-line" data-split="" data-index={Math.min(left ?? Infinity, right ?? Infinity)} tabIndex={-1}>
      {splitSide(left, 'old')}
      {splitSide(right, 'new')}
    </div>

  // A block's rows. Split pairs its removed and added lines by position, the
  // shorter side padded; each line's after-content follows its row.
  const blockRows = (indexes: number[]) => {
    if (!split) return indexes.flatMap(index => [unifiedRow(index), afterRow(index)])
    const removed = indexes.filter(index => lines[index].type === 'remove')
    const added = indexes.filter(index => lines[index].type !== 'remove')
    const rows: ReactNode[] = []
    for (let pair = 0; pair < Math.max(removed.length, added.length); pair++) {
      const left = removed[pair], right = added[pair]
      rows.push(splitRow(left, right))
      if (left !== undefined) rows.push(afterRow(left))
      if (right !== undefined) rows.push(afterRow(right))
    }
    return rows
  }

  // One flat, keyed list, so the content under a line keeps its key and its
  // parent (the rows, or its block) in both layouts and survives a switch.
  const rows = units.flatMap((unit): ReactNode | ReactNode[] => {
    switch (unit.kind) {
      case 'line': return [split ? splitRow(unit.index, unit.index) : unifiedRow(unit.index), afterRow(unit.index)]
      case 'block': {
        const { first } = blocks[unit.block]
        return <div key={`b${first}`} className="sl-diff-block" data-block={unit.block} data-current={unit.block === current ? '' : undefined}>
          {blockRows(unit.indexes)}
        </div>
      }
      case 'fold': return <div key={`f${unit.start}`} className="sl-diff-fold-row" data-index={unit.start}>
        <button type="button" className="sl-diff-fold" onClick={() => expand(unit.start, unit.count)}>{messages.diffShowLines(unit.count)}</button>
      </div>
      case 'gap': return <div key={`g${unit.at}`} className="sl-diff-gap" data-index={unit.at}>
        <span className="sl-diff-gap-text">{messages.diffHiddenLines(unit.count)}</span>
      </div>
    }
  })

  const name = label ?? (typeof title === 'string' ? title : undefined)
  const labelledBy = name === undefined && shown(title) ? titleId : undefined
  const showNavigation = navigation && blocks.length > 0
  const bar = shown(title) || shown(header) || stats || showNavigation || layoutToggle

  return <div ref={ref} className={cx('sl-diff', className)} data-layout={layout} data-wrap={wrap ? '' : undefined} {...rest}>
    {bar && <div className="sl-diff-bar">
      {shown(title) && <span className="sl-diff-title" id={titleId}>{title}</span>}
      {stats && <span className="sl-diff-stats">
        <span className="sl-sr">{messages.diffStats(totals.added, totals.removed)}</span>
        <span className="sl-diff-stat" data-type="add" aria-hidden="true">+{totals.added}</span>
        <span className="sl-diff-stat" data-type="remove" aria-hidden="true">−{totals.removed}</span>
      </span>}
      {(shown(header) || showNavigation || layoutToggle) && <div className="sl-diff-tools">
        {shown(header) && <div className="sl-diff-header">{header}</div>}
        {showNavigation && <div className="sl-diff-nav">
          <Button variant="ghost" size="sm" icon aria-label={messages.diffPreviousChange} disabled={current <= 0} onClick={() => go(-1)}>
            <ChevronUpIcon size={14} />
          </Button>
          <Button variant="ghost" size="sm" icon aria-label={messages.diffNextChange} disabled={current >= blocks.length - 1} onClick={() => go(1)}>
            <ChevronDownIcon size={14} />
          </Button>
        </div>}
        {layoutToggle && <Segmented size="sm" className="sl-diff-layout" label={messages.diffLayout} value={layout} onValueChange={setLayout}
          options={[{ value: 'unified', label: messages.diffUnified }, { value: 'split', label: messages.diffSplit }]} />}
      </div>}
    </div>}
    <div ref={bodyRef} className="sl-diff-body" dir="ltr" tabIndex={0} role={name !== undefined || labelledBy ? 'region' : undefined}
      aria-label={name} aria-labelledby={labelledBy} onKeyDown={onBodyKeyDown}
      style={{ maxHeight, '--sl-diff-digits': digits } as CSSProperties}>
      <div className="sl-diff-rows">
        {empty ? <div className="sl-diff-empty">{messages.diffNoChanges}</div> : rows}
      </div>
    </div>
  </div>
})
