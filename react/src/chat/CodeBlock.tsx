import { Fragment, forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon, CopyIcon, WrapTextIcon } from '../icons'
import { codeLines, highlightCode, renderSegments, useAnnouncer, useControllableState, useSlant, type CodeSegment } from '../internal'
// Straight from their files, not the group indexes, so the groups never import each other.
import { Button } from '../primitives/Button'
import { ToggleButton } from '../controls/ToggleButton'

export type CodeBlockProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> & {
  /** The source. Trailing whitespace is trimmed. */
  code: string
  /**
   * The language, shown in the bar unless `title` replaces it, and used to pick the highlighting.
   * ts, tsx, js, jsx, swift, css, json, html, bash and sh are highlighted; anything else is plain.
   */
  language?: string
  /** Replaces the language in the bar: a file name, say. */
  title?: ReactNode
  /** Controls in the bar before the title, such as tabs between two versions of the source. */
  header?: ReactNode
  /** Shows the copy button. */
  copyable?: boolean
  /** Lightly highlights comments, strings, keywords, numbers and attributes. */
  highlight?: boolean
  /** Numbers the lines. */
  lineNumbers?: boolean
  /**
   * The first line's number, with `lineNumbers`: 120 for a snippet from line
   * 120 of a file. The number column fits the widest number.
   * @default 1
   */
  startLine?: number
  /**
   * Wraps long lines instead of scrolling sideways. Pass it to control
   * wrapping; leave it out to let the block keep its own, from `defaultWrap`.
   */
  wrap?: boolean
  /**
   * Whether an uncontrolled block starts wrapped.
   * @default false
   */
  defaultWrap?: boolean
  /** Called with the next state when the wrap toggle is pressed. */
  onWrapChange?: (wrap: boolean) => void
  /** Shows a toggle button in the bar that wraps and unwraps the lines, named `messages.codeWrap`. */
  wrapToggle?: boolean
  /** The height in pixels at which the code starts to scroll. */
  maxHeight?: number
  /**
   * The copy button's accessible name. It should contain the button's visible
   * text, `messages.copy` ("Copy"). While the button says "Copied", its name is
   * `messages.copied`, so the name always holds the text on show.
   * @default messages.copyCode
   */
  copyLabel?: string
  /** Called with the source after it is copied. */
  onCopied?: (code: string) => void
  /** Attributes for the `<pre>`: an id, and a role and aria-labelledby when it is a tab panel. */
  preProps?: HTMLAttributes<HTMLPreElement>
}

// How long the copy button says "Copied".
const copiedFor = 1600

const shown = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== ''

// Source with light highlighting, a bar for its language (or a file name) and
// a copy button, and with wrapToggle a pressed-or-not button that wraps the
// lines (controlled through wrap and onWrapChange, or not). The highlighting is a small deterministic tokenizer, so the
// server and the browser render the same markup. The code is always
// left-to-right, under RTL too; the bar follows the page's direction. The
// ref, className, style and other attributes go on the root; preProps on the pre.
export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(function CodeBlock(
  {
    code, language, title, header, copyable = true, highlight = true, lineNumbers = false, startLine = 1,
    wrap: wrapProp, defaultWrap = false, onWrapChange, wrapToggle = false, maxHeight, copyLabel, onCopied, preProps, className, ...rest
  }, ref,
) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const [wrap, setWrap] = useControllableState({ value: wrapProp, defaultValue: defaultWrap, onChange: onWrapChange })
  const source = code.trimEnd()
  const segments = useMemo(() => highlightCode(source, language, highlight), [source, language, highlight])
  const lines = useMemo(() => lineNumbers ? codeLines(segments) : null, [segments, lineNumbers])

  const [copied, setCopied] = useState(false)
  const timer = useRef<number>()
  const alive = useRef(false)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; window.clearTimeout(timer.current) }
  }, [])
  // Writes the source (never the line numbers) to the clipboard. A refused or
  // missing clipboard changes nothing.
  const copy = async () => {
    try { await navigator.clipboard.writeText(source) } catch { return }
    if (!alive.current) return
    setCopied(true)
    announce(messages.copied)
    onCopied?.(source)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), copiedFor)
  }

  const label = title ?? language
  const bar = shown(header) || shown(label) || copyable || wrapToggle
  return <div ref={ref} className={cx('sl-code', className)} data-language={language || undefined}
    data-wrap={wrap ? '' : undefined} data-numbered={lineNumbers ? '' : undefined} {...rest}>
    {bar && <div className="sl-code-bar">
      {shown(header) && <div className="sl-code-header">{header}</div>}
      {shown(label) && <span className="sl-code-title">{label}</span>}
      {wrapToggle && <ToggleButton variant="ghost" size="sm" icon className="sl-code-wrap" aria-label={messages.codeWrap}
        pressed={wrap} onPressedChange={setWrap}>
        <WrapTextIcon size={14} />
      </ToggleButton>}
      {copyable && <Button variant="ghost" size="sm" className="sl-code-copy" data-copied={copied ? '' : undefined}
        aria-label={copied ? messages.copied : copyLabel ?? messages.copyCode} onClick={copy}>
        {copied ? <CheckIcon className="sl-code-copy-icon" size={14} /> : <CopyIcon className="sl-code-copy-icon" size={14} />}
        {copied ? messages.copied : messages.copy}
      </Button>}
    </div>}
    <pre tabIndex={0} {...preProps} className={cx('sl-code-pre', preProps?.className)} dir="ltr" style={{ maxHeight, ...preProps?.style }}>
      <code className="sl-code-text">{lines ? numbered(lines, startLine) : renderSegments(segments)}</code>
    </pre>
  </div>
})

// Numbered lines: each number (hidden from screen readers, and from a copied
// selection) beside its line, as two cells of a grid, so a wrapped line keeps
// its number at the top and the continuation under the code, not the number.
// The number column is as wide as its widest number, counting from `start`.
const numbered = (lines: CodeSegment[][], start: number) => lines.map((line, index) =>
  // biome-ignore lint/suspicious/noArrayIndexKey: a line is its position in the source
  <Fragment key={index}>
    <span className="sl-code-number" aria-hidden="true">{start + index}</span>
    <span className="sl-code-line">{renderSegments(line)}</span>
  </Fragment>)
