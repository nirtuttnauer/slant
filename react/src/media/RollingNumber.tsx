import { forwardRef, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { useIsomorphicLayoutEffect, useMergedRefs, useMotionGate } from '../internal'
import { VisuallyHidden } from '../primitives'

export type RollingNumberProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  /** The number to show. A new value rolls each changed digit to its place: up when the number rises, down when it falls. */
  value: number
  /** How to write the number, as for `Intl.NumberFormat`: a currency, a percent, compact notation, a fixed number of decimals. */
  format?: Intl.NumberFormatOptions
  /**
   * The locale the number is written in, e.g. `de-DE`. Pass one when the page is rendered on a server, so the server and the browser write the same thing.
   * @default the runtime's own locale
   */
  locale?: string
  /**
   * How long a roll takes, in milliseconds.
   * @default the --sl-duration-slow token (300ms)
   */
  duration?: number
}

// A digit is a rolling column; a mark (group or decimal separator) sits between
// digits in the number's left-to-right core; a symbol (sign, currency, percent,
// a word) is plain text outside it, so the browser places it as it would in a
// written number, whatever the direction around it.
type DigitCell = { key: string; kind: 'digit'; digit: number }
type TextCell = { key: string; kind: 'mark' | 'symbol'; text: string }
type Cell = DigitCell | TextCell
type Shown = (DigitCell | TextCell) & { exiting?: boolean }
type Core = { key: string; kind: 'core'; cells: Shown[] }

type Change = { value: number; text: string; cells: Cell[]; previous: Cell[] | null; trend: number; serial: number }

const digitParts = new Set(['integer', 'fraction', 'exponentInteger'])
// Text that contains a right-to-left letter or mark is laid out right to left.
const rtlText = /[֐-ࣿיִ-﷿ﹰ-﻿‏]/

// The ten digits as the formatter writes them: 0–9, or another numbering system's.
function digitGlyphs(locale: string | undefined, numberingSystem: string) {
  const writer = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false } as Intl.NumberFormatOptions)
  return Array.from({ length: 10 }, (_, digit) => writer.format(digit))
}

// The formatted parts as cells. Integer digits are keyed by place value from
// the decimal point and fraction digits from it, so a column keeps its
// identity (and rolls) when the number grows or shrinks around it.
function cellsOf(parts: Intl.NumberFormatPart[], glyphs: readonly string[]): Cell[] {
  const count = (type: string) => parts.reduce((total, part) => total + (part.type === type ? [...part.value].length : 0), 0)
  let integer = count('integer')
  let exponent = count('exponentInteger')
  let fraction = 0
  const seen: Record<string, number> = {}
  const cells: Cell[] = []
  for (const part of parts) {
    if (digitParts.has(part.type)) {
      for (const char of part.value) {
        const key = part.type === 'integer' ? `i${--integer}` : part.type === 'fraction' ? `f${fraction++}` : `e${--exponent}`
        const digit = glyphs.indexOf(char)
        cells.push(digit < 0 ? { key, kind: 'mark', text: char } : { key, kind: 'digit', digit })
      }
    } else if (part.type === 'group') cells.push({ key: `g${integer}`, kind: 'mark', text: part.value })
    else if (part.type === 'decimal') cells.push({ key: 'd', kind: 'mark', text: part.value })
    else {
      seen[part.type] = (seen[part.type] ?? -1) + 1
      cells.push({ key: `${part.type}${seen[part.type]}`, kind: 'symbol', text: part.value })
    }
  }
  return cells
}

// The new cells with the vanished ones kept where they stood, marked exiting,
// so they can fade out in place.
function merge(previous: readonly Cell[], next: readonly Cell[]): Shown[] {
  const kept = new Set(next.map(cell => cell.key))
  const before = new Map<string, Shown[]>()
  let pending: Shown[] = []
  for (const cell of previous) {
    if (!kept.has(cell.key)) pending.push({ ...cell, exiting: true })
    else if (pending.length) { before.set(cell.key, pending); pending = [] }
  }
  return [...next.flatMap(cell => [...(before.get(cell.key) ?? []), cell]), ...pending]
}

// Runs of digits and marks become left-to-right cores; symbols stay between them.
function segments(cells: readonly Shown[]) {
  const out: ((TextCell & { exiting?: boolean }) | Core)[] = []
  let cores = 0
  for (const cell of cells) {
    const last = out[out.length - 1]
    if (cell.kind === 'symbol') out.push(cell)
    else if (last?.kind === 'core') last.cells.push(cell)
    else out.push({ key: `core${cores++}`, kind: 'core', cells: [cell] })
  }
  return out
}

// "300ms" or "0.3s" in milliseconds.
function milliseconds(token: string) {
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(token.trim())
  return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : undefined
}

// A strip shows digit `index` (0–19: the digits twice, so a roll can wrap).
const stripOffset = (index: number) => `translateY(${(-index * 5).toFixed(3)}%)`

// Rolls a strip from where it stands to `digit`, the way the number moved:
// rising wraps 8 → 9 → 0 → 1, falling wraps 1 → 0 → 9 → 8. A roll still under
// way is picked up from its current position.
function roll(strip: HTMLElement, from: number, digit: number, trend: number, timing: KeyframeAnimationOptions) {
  let start = from
  const running = strip.getAnimations()
  if (running.length) {
    const cell = strip.offsetHeight / 20
    if (cell > 0) start = -new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42 / cell
    for (const animation of running) animation.cancel()
  }
  start = ((start % 10) + 10) % 10
  let end = digit
  if (trend > 0 && end < start - 0.01) end += 10
  else if (trend < 0 && end > start + 0.01) start += 10
  if (Math.abs(end - start) < 0.01) return
  strip.animate([{ transform: stripOffset(start) }, { transform: stripOffset(end) }], timing)
}

// A column or separator opens from nothing, sliding in from the side the number moved from.
function enter(node: HTMLElement, trend: number, timing: KeyframeAnimationOptions) {
  for (const animation of node.getAnimations()) animation.cancel()
  if (node.classList.contains('sl-rolling-number-symbol')) return node.animate([{ opacity: 0 }, { opacity: 1 }], timing)
  const width = getComputedStyle(node).width
  const from = `translateY(${trend * 0.4}em)`
  return node.animate([{ opacity: 0, width: '0px', transform: from }, { opacity: 1, width, transform: 'translateY(0)' }], timing)
}

// The reverse: a vanished column closes up and slides out the way the number moved.
function leave(node: HTMLElement, trend: number, timing: KeyframeAnimationOptions) {
  const options = { ...timing, fill: 'forwards' as const }
  if (node.classList.contains('sl-rolling-number-symbol')) return node.animate([{ opacity: 1 }, { opacity: 0 }], options)
  const width = getComputedStyle(node).width
  const to = `translateY(${-trend * 0.4}em)`
  return node.animate([{ opacity: 1, width, transform: 'translateY(0)' }, { opacity: 0, width: '0px', transform: to }], options)
}

// A number whose digits roll to their new value, like an odometer: each digit
// is a column holding a strip of digits, moved to the one it shows. Screen
// readers get only the formatted final value (not a live region; add
// aria-live yourself where a change should be announced). Under reduced
// motion, off screen or in a hidden tab, the new value appears at once.
export const RollingNumber = forwardRef<HTMLSpanElement, RollingNumberProps>(function RollingNumber(
  { value, format, locale, duration, className, ...rest }, ref,
) {
  const root = useRef<HTMLSpanElement>(null)
  const mergedRef = useMergedRefs(ref, root)
  const { running } = useMotionGate(root)

  // Inline option objects are new on every render; their contents decide.
  const options = JSON.stringify(format ?? {})
  const { writer, glyphs } = useMemo(() => {
    const writer = new Intl.NumberFormat(locale, JSON.parse(options) as Intl.NumberFormatOptions)
    return { writer, glyphs: digitGlyphs(locale, writer.resolvedOptions().numberingSystem) }
  }, [locale, options])
  const strip = useMemo(() => [0, 1].flatMap(copy => glyphs.map((glyph, digit) => ({ key: `${copy}-${digit}`, glyph }))), [glyphs])
  const text = writer.format(value)
  const cells = useMemo(() => cellsOf(writer.formatToParts(value), glyphs), [writer, glyphs, value])

  // Each new written value is a change: the cells before it and which way the number moved.
  const [change, setChange] = useState<Change>(() => ({ value, text, cells, previous: null, trend: 0, serial: 0 }))
  let current = change
  if (change.text !== text) {
    current = { value, text, cells, previous: change.cells, trend: Math.sign(value - change.value) || 0, serial: change.serial + 1 }
    setChange(current)
  }
  // Vanished cells stay, fading out, until the change has settled.
  const [settled, setSettled] = useState(0)
  const shown: readonly Shown[] = running && current.previous && settled !== current.serial ? merge(current.previous, cells) : cells

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per change; the rest is read as it stands then
  useIsomorphicLayoutEffect(() => {
    const element = root.current
    const before = current.previous
    const done = () => setSettled(current.serial)
    if (!element || !before || !running || typeof element.animate !== 'function') { done(); return }
    const styles = getComputedStyle(element)
    const time = duration ?? milliseconds(styles.getPropertyValue('--sl-duration-slow')) ?? 300
    if (!(time > 0)) { done(); return }
    const timing: KeyframeAnimationOptions = { duration: time, easing: styles.getPropertyValue('--sl-ease-out').trim() || 'cubic-bezier(.2, .7, .2, 1)' }
    const was = new Map(before.map(cell => [cell.key, cell]))
    const exits: Animation[] = []
    for (const node of element.querySelectorAll<HTMLElement>('[data-key]')) {
      const key = node.dataset.key ?? ''
      const old = was.get(key)
      if (node.hasAttribute('data-exiting')) exits.push(leave(node, current.trend, timing))
      else if (!old) enter(node, current.trend, timing)
      else if (old.kind === 'digit' && node.dataset.digit !== undefined) {
        const digit = Number(node.dataset.digit)
        const strip = node.querySelector<HTMLElement>('.sl-rolling-number-strip')
        if (strip && digit !== old.digit) roll(strip, old.digit, digit, current.trend, timing)
      }
    }
    if (!exits.length) { done(); return }
    Promise.all(exits.map(animation => animation.finished)).then(done, () => {})
  }, [current.serial])

  const renderCell = (cell: Shown) => cell.kind === 'digit'
    ? <span key={cell.key} className="sl-rolling-number-digit" data-key={cell.key} data-digit={cell.digit} data-exiting={cell.exiting ? '' : undefined}
      style={{ '--sl-digit': cell.digit } as CSSProperties}>
      <span className="sl-rolling-number-sizer">{glyphs[cell.digit]}</span>
      <span className="sl-rolling-number-strip">{strip.map(item => <span key={item.key}>{item.glyph}</span>)}</span>
    </span>
    : <span key={cell.key} className="sl-rolling-number-mark" data-key={cell.key} data-exiting={cell.exiting ? '' : undefined}>{cell.text}</span>

  return <span ref={mergedRef} className={cx('sl-rolling-number', className)} data-running={running ? '' : undefined} {...rest}>
    <VisuallyHidden>{text}</VisuallyHidden>
    <span className="sl-rolling-number-value" dir={rtlText.test(text) ? 'rtl' : 'ltr'} aria-hidden="true">
      {segments(shown).map(segment => segment.kind === 'core'
        ? <span key={segment.key} className="sl-rolling-number-core" dir="ltr">{segment.cells.map(renderCell)}</span>
        : <span key={segment.key} className="sl-rolling-number-symbol" data-key={segment.key} data-exiting={segment.exiting ? '' : undefined}>{segment.text}</span>)}
    </span>
  </span>
})
