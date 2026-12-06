import { forwardRef, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { ChevronDownIcon, ChevronUpIcon } from '../icons'
import { useControllableState, useSlant } from '../internal'
import { ScrollArea } from '../layout/ScrollArea'
import { Badge } from '../primitives/Badge'
import { Button } from '../primitives/Button'

export type TerminalProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> & {
  /**
   * The source text. With `ansi` on, its SGR escapes colour it and every other
   * escape is dropped; with `ansi={false}` it is shown and copied exactly as supplied.
   */
  code: string
  /**
   * The visible filename or command label.
   * @default messages.terminal
   */
  title?: string
  /**
   * Offers a button to copy the source.
   * @default true
   */
  copy?: boolean
  /**
   * Reads ANSI escapes in `code`. SGR sequences (`ESC[…m`) set the eight
   * colours (30–37, 90–97), their backgrounds (40–47, 100–107), bold, dim,
   * italic, underline and inverse; 256-colour and truecolor take the nearest of
   * the eight. Other escapes (cursor moves, OSC titles and links) are removed,
   * and Copy writes the text without any escapes.
   * @default true
   */
  ansi?: boolean
  /** The command's exit code, as a badge in the header: success for 0, danger for anything else. */
  exitCode?: number
  /**
   * Folds long output: more than `head` + `tail` + 1 lines shows the first
   * `head` and the last `tail`, with a button between them that shows the
   * rest. `true` keeps 20 of each. Copy always writes all of it.
   * @default false
   */
  fold?: boolean | {
    /**
     * Lines kept above the fold.
     * @default 20
     */
    head?: number
    /**
     * Lines kept below the fold.
     * @default 20
     */
    tail?: number
  }
  /** Whether folded output is open. Pass it to control the fold; leave it out to let the terminal keep its own. */
  expanded?: boolean
  /**
   * Whether folded output starts open, uncontrolled.
   * @default false
   */
  defaultExpanded?: boolean
  /** Called with the next state when the fold button opens or closes the output. */
  onExpandedChange?: (expanded: boolean) => void
}

type CopyState = { source: string; state: 'copying' | 'copied' | 'error' }

// Lines kept on each side of a fold unless `fold` says otherwise.
const foldKeeps = 20
const keep = (count: number | undefined) => count === undefined || !Number.isFinite(count) ? foldKeeps : Math.max(0, Math.floor(count))

export const Terminal = forwardRef<HTMLDivElement, TerminalProps>(function Terminal(
  { code, title, copy = true, ansi = true, exitCode, fold = false, expanded: expandedProp, defaultExpanded = false, onExpandedChange, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const name = title ?? messages.terminal
  const [expanded, setExpanded] = useControllableState({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange })
  // Runs of styled text, or null when there is nothing to read (no escapes, or ansi off).
  const runs = useMemo(() => ansi ? parseAnsi(code) : null, [code, ansi])
  // What Copy writes: the text without its escapes, or the source as supplied.
  const text = useMemo(() => runs ? runs.map(run => run.text).join('') : code, [runs, code])

  const folding = Boolean(fold)
  const head = fold ? keep(fold === true ? undefined : fold.head) : 0
  const tail = fold ? keep(fold === true ? undefined : fold.tail) : 0
  const lines = useMemo(() => folding ? splitRuns(runs ?? [{ text: code, style: plain }]) : null, [folding, runs, code])
  // A final line break ends the last line; it is not an empty line of its own.
  const count = lines ? lines.length - (lines.length > 1 && lines[lines.length - 1].length === 0 ? 1 : 0) : 0
  const hidden = count - head - tail
  const folds = lines !== null && hidden > 1

  const [result, setResult] = useState<CopyState | null>(null)
  // A pending copy of the old source cannot claim the new source was copied.
  const state = result?.source === text ? result.state : undefined
  const copySource = async () => {
    const source = text
    setResult({ source, state: 'copying' })
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(source)
      setResult({ source, state: 'copied' })
    } catch {
      setResult({ source, state: 'error' })
    }
  }
  return <div ref={ref} className={cx('sl-terminal', className)} {...rest}>
    <div className="sl-terminal-header">
      <span className="sl-terminal-pixel" aria-hidden="true" />
      <span className="sl-terminal-title">{name}</span>
      {exitCode !== undefined && <Badge mono tone={exitCode === 0 ? 'success' : 'danger'} className="sl-terminal-exit">{messages.terminalExitCode(exitCode)}</Badge>}
      {copy && <Button size="sm" variant="ghost" aria-label={state === 'copying' ? messages.terminalCopyingCode : state === 'copied' ? messages.terminalCopiedCode : messages.terminalCopyCode} loading={state === 'copying'} onClick={copySource}>
        {state === 'copying' ? messages.terminalCopying : state === 'copied' ? messages.terminalCopied : messages.terminalCopy}
      </Button>}
    </div>
    <ScrollArea className="sl-terminal-scroll" orientation="both" fade={false} label={messages.terminalCode(name)}>
      {/* The fold button sits between the two halves and stays put when it opens, so focus and the pointer stay on it. */}
      {folds && lines ? <pre className="sl-terminal-pre" dir="ltr">
        <code>{renderLines(lines, 0, head)}</code>
        <Button size="sm" variant="ghost" className="sl-terminal-fold" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />}
          {expanded ? messages.terminalFoldLines : messages.terminalShowLines(hidden)}
        </Button>
        <code>{renderLines(lines, expanded ? head : count - tail, lines.length)}</code>
      </pre> : <pre className="sl-terminal-pre" dir="ltr">
        <code>{lines ? renderLines(lines, 0, lines.length) : runs ? renderRuns(runs) : code}</code>
      </pre>}
    </ScrollArea>
    {copy && <p className="sl-terminal-status" role="status" aria-live="polite" aria-atomic="true">
      {state === 'copied' ? messages.terminalCopyDone : state === 'error' ? messages.terminalCopyFailed : ''}
    </p>}
  </div>
})

// ANSI: the eight colours and the SGR styles, read into runs of text.
type AnsiColour = 'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white'
type AnsiStyle = Readonly<{ fg?: AnsiColour; bg?: AnsiColour; bold: boolean; dim: boolean; italic: boolean; underline: boolean; inverse: boolean }>
type AnsiRun = { text: string; style: AnsiStyle }

const colours: readonly AnsiColour[] = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
const plain: AnsiStyle = { bold: false, dim: false, italic: false, underline: false, inverse: false }
const isPlain = (style: AnsiStyle) => style.fg === undefined && style.bg === undefined && !style.bold && !style.dim && !style.italic && !style.underline && !style.inverse
const sameStyle = (a: AnsiStyle, b: AnsiStyle) => a.fg === b.fg && a.bg === b.bg && a.bold === b.bold && a.dim === b.dim
  && a.italic === b.italic && a.underline === b.underline && a.inverse === b.inverse

// Every escape: a CSI sequence (groups: parameters, intermediates, final byte;
// SGR is the one ending in `m`), a string sequence (OSC, DCS, SOS, PM, APC) up
// to its BEL or ST terminator or the end of the line, or ESC with any other
// final byte (charset switches, keypad modes, a lone ESC).
// biome-ignore lint/suspicious/noControlCharactersInRegex: escape sequences start with ESC
const escapes = /\x1b\[([0-?]*)([ -/]*)([@-~])|\x1b[\]PX^_][^\x07\x1b\n]*(?:\x07|\x1b\\)?|\x1b[ -/]*[0-~]?/g

// The source as styled runs (adjacent runs of one style merged), or null when
// it has no escapes, so plain text renders as it always has.
function parseAnsi(source: string): AnsiRun[] | null {
  if (!source.includes('\x1b')) return null
  const runs: AnsiRun[] = []
  let style = plain
  let last = 0
  const push = (text: string) => {
    if (!text) return
    const previous = runs[runs.length - 1]
    if (previous && sameStyle(previous.style, style)) previous.text += text
    else runs.push({ text, style })
  }
  for (const match of source.matchAll(escapes)) {
    push(source.slice(last, match.index))
    last = match.index + match[0].length
    // Only plain SGR parameters; a private marker (`ESC[>4;2m`) is another command.
    if (match[3] === 'm' && !match[2] && /^[\d;:]*$/.test(match[1])) style = sgr(style, match[1])
  }
  push(source.slice(last))
  return runs
}

// Applies one SGR sequence's parameters, in order. Unknown codes change nothing.
function sgr(from: AnsiStyle, parameters: string): AnsiStyle {
  const style: { -readonly [Key in keyof AnsiStyle]: AnsiStyle[Key] } = { ...from }
  const codes = parameters.split(';')
  for (let index = 0; index < codes.length; index++) {
    const [first, ...sub] = codes[index].split(':')
    const code = first === '' ? 0 : Number(first)
    if (code === 38 || code === 48) {
      // 5;n or 2;r;g;b after semicolons, or the colon form inside one parameter (38:5:n, 38:2::r:g:b).
      let args: number[]
      if (sub.length > 0) args = sub.filter(part => part !== '').map(Number)
      else {
        const mode = Number(codes[index + 1])
        const take = mode === 5 ? 2 : mode === 2 ? 4 : 1
        args = codes.slice(index + 1, index + 1 + take).map(Number)
        index += take
      }
      const colour = extendedColour(args)
      if (code === 38) style.fg = colour
      else style.bg = colour
    }
    else if (code === 0) Object.assign(style, plain, { fg: undefined, bg: undefined })
    else if (code === 1) style.bold = true
    else if (code === 2) style.dim = true
    else if (code === 3) style.italic = true
    else if (code === 4) style.underline = true
    else if (code === 7) style.inverse = true
    else if (code === 22) { style.bold = false; style.dim = false }
    else if (code === 23) style.italic = false
    else if (code === 24) style.underline = false
    else if (code === 27) style.inverse = false
    else if (code >= 30 && code <= 37) style.fg = colours[code - 30]
    else if (code === 39) style.fg = undefined
    else if (code >= 40 && code <= 47) style.bg = colours[code - 40]
    else if (code === 49) style.bg = undefined
    else if (code >= 90 && code <= 97) style.fg = colours[code - 90]
    else if (code >= 100 && code <= 107) style.bg = colours[code - 100]
  }
  return style
}

// A 256-colour index (5;n) or a truecolor (2;r;g;b) as the nearest of the
// eight; anything malformed drops to the default colour.
function extendedColour([mode, ...values]: number[]): AnsiColour | undefined {
  const byte = (value: number | undefined): value is number => value !== undefined && Number.isInteger(value) && value >= 0 && value <= 255
  if (mode === 5 && byte(values[0])) return paletteColour(values[0])
  if (mode === 2 && values.length >= 3) {
    const [r, g, b] = values.slice(-3)
    if (byte(r) && byte(g) && byte(b)) return nearestColour(r, g, b)
  }
  return undefined
}

// The xterm palette: 0–15 are the eight and their bright twins, 16–231 a
// 6 × 6 × 6 colour cube, 232–255 a grey ramp.
const cube = [0, 95, 135, 175, 215, 255]
function paletteColour(index: number): AnsiColour {
  if (index < 16) return colours[index % 8]
  if (index >= 232) {
    const level = 8 + (index - 232) * 10
    return nearestColour(level, level, level)
  }
  const cell = index - 16
  return nearestColour(cube[Math.floor(cell / 36)], cube[Math.floor(cell / 6) % 6], cube[cell % 6])
}

// A grey (little chroma) is black or white by its lightness; any other colour
// takes the nearest of the six hues, so a dark red is still red.
const hues: readonly AnsiColour[] = ['red', 'yellow', 'green', 'cyan', 'blue', 'magenta']
function nearestColour(r: number, g: number, b: number): AnsiColour {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), chroma = max - min
  if (chroma < 48) return max + min >= 256 ? 'white' : 'black'
  const sector = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4
  return hues[Math.round(sector) % 6]
}

// The runs regrouped by line, a run that spans lines split at each break.
function splitRuns(runs: readonly AnsiRun[]) {
  const lines: AnsiRun[][] = [[]]
  for (const run of runs) {
    run.text.split('\n').forEach((text, index) => {
      if (index > 0) lines.push([])
      if (text) lines[lines.length - 1].push({ text, style: run.style })
    })
  }
  return lines
}

// Plain runs are bare text; a styled run is a span whose data attributes the stylesheet colours.
function renderRuns(runs: readonly AnsiRun[], key = '') {
  return runs.map((run, index) => isPlain(run.style) ? run.text
    // biome-ignore lint/suspicious/noArrayIndexKey: a run is its position in the source
    : <span key={`${key}${index}`} className="sl-terminal-ansi" data-fg={run.style.fg} data-bg={run.style.bg}
      data-bold={run.style.bold ? '' : undefined} data-dim={run.style.dim ? '' : undefined} data-italic={run.style.italic ? '' : undefined}
      data-underline={run.style.underline ? '' : undefined} data-inverse={run.style.inverse ? '' : undefined}>{run.text}</span>)
}

// Lines `from` to `to` (exclusive), joined by their line breaks.
function renderLines(lines: readonly AnsiRun[][], from: number, to: number) {
  const nodes: ReactNode[] = []
  const start = Math.max(0, from)
  for (let index = start; index < to; index++) {
    if (index > start) nodes.push('\n')
    nodes.push(...renderRuns(lines[index], `${index}:`))
  }
  return nodes
}
