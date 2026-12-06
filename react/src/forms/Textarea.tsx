import { forwardRef, useCallback, useRef, type TextareaHTMLAttributes } from 'react'
import { cx } from '../cx'
import { useFieldControl, useIsomorphicLayoutEffect, useMergedRefs } from '../internal'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** The visible lines of text: the height, or with `autosize` the smallest height. */
  rows?: number
  /** Grows the textarea with its content, from `rows` lines up to `maxRows`, and drops the resize handle. */
  autosize?: boolean
  /**
   * With `autosize`, the most lines it grows to before it scrolls.
   * @default no limit
   */
  maxRows?: number
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this and points the textarea at its error. */
  invalid?: boolean
  /** Monospace text, for code, logs and keys. */
  mono?: boolean
}

// What decides how tall a textarea's text is, copied onto the measuring one.
const typography = [
  'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'font-stretch', 'font-kerning',
  'font-feature-settings', 'font-variation-settings', 'letter-spacing', 'word-spacing', 'line-height',
  'text-indent', 'text-transform', 'text-rendering', 'tab-size', 'white-space', 'word-break', 'overflow-wrap',
  'hyphens', 'direction', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right',
] as const

// Autosize measures text in a hidden textarea of its own, made on first use
// and styled like the real one, so the real one never has to shrink to be
// measured (which would make a scrolled page jump while you type).
let measurer: HTMLTextAreaElement | null = null

function measureIn(textarea: HTMLTextAreaElement) {
  const doc = textarea.ownerDocument
  if (!measurer || measurer.ownerDocument !== doc || !measurer.isConnected) {
    measurer = doc.createElement('textarea')
    measurer.setAttribute('aria-hidden', 'true')
    measurer.tabIndex = -1
    measurer.readOnly = true
    doc.body.append(measurer)
  }
  return measurer
}

const px = (value: string) => Number.parseFloat(value) || 0

// Sets the textarea's height to fit its text, between `rows` and `maxRows`
// lines, and lets it scroll only past `maxRows`.
function fit(textarea: HTMLTextAreaElement, rows: number, maxRows: number | undefined) {
  // Not laid out (display: none, or detached): nothing to measure against.
  if (textarea.offsetWidth === 0) return
  const style = getComputedStyle(textarea)
  const shadow = measureIn(textarea)
  shadow.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;overflow:hidden;box-sizing:content-box;border:0;margin:0;height:0;min-height:0;max-height:none'
  for (const property of typography) shadow.style.setProperty(property, style.getPropertyValue(property))
  const paddingInline = px(style.paddingLeft) + px(style.paddingRight)
  const borderInline = px(style.borderLeftWidth) + px(style.borderRightWidth)
  // The width without a scrollbar, the one the text wraps at below maxRows.
  shadow.style.width = `${Math.max(0, textarea.offsetWidth - borderInline - paddingInline)}px`

  shadow.value = 'x'
  const one = shadow.scrollHeight
  shadow.value = 'x\nx'
  // The resolved line-height is in pixels unless it is `normal`; then the
  // difference between one line and two.
  const line = px(style.lineHeight) || shadow.scrollHeight - one
  shadow.value = textarea.value || textarea.placeholder || 'x'
  const content = shadow.scrollHeight - one + line

  const min = rows * line
  const max = maxRows === undefined ? Number.POSITIVE_INFINITY : Math.max(rows, maxRows) * line
  const inner = Math.min(max, Math.max(min, content))
  const chrome = style.boxSizing === 'border-box'
    ? px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth)
    : 0
  textarea.style.height = `${inner + chrome}px`
  // A pixel of slack for rounding, so text that exactly fills maxRows doesn't scroll.
  textarea.style.overflowY = content > max + 1 ? 'auto' : 'hidden'
}

// A multi-line text field, styled like Input. With `autosize` it grows with
// its content from `rows` to `maxRows` lines, then scrolls; without, it has a
// vertical resize handle. Inside a Field it takes the field's id, description,
// error, disabled and required states. The ref and every attribute reach the
// <textarea>.
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({
  rows = 3, autosize = false, maxRows, invalid, mono, className, onChange, ...rest
}, ref) {
  const inner = useRef<HTMLTextAreaElement>(null)
  const mergedRef = useMergedRefs(ref, inner)
  const field = useFieldControl({ ...rest, invalid })

  const resize = useCallback(() => {
    if (autosize && inner.current) fit(inner.current, rows, maxRows)
  }, [autosize, rows, maxRows])
  const latest = useRef(resize)
  latest.current = resize

  // Measure on mount, when the sizing changes, and when a controlled value or
  // the placeholder changes. Typing into an uncontrolled one measures in onChange.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the value and placeholder change what is measured
  useIsomorphicLayoutEffect(resize, [resize, rest.value, rest.placeholder])

  // Measure again when the width changes, which rewraps the text; and hand the
  // height back to the stylesheet when autosize goes off.
  useIsomorphicLayoutEffect(() => {
    const element = inner.current
    if (!autosize || !element) return
    let width = element.offsetWidth
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (element.offsetWidth === width) return
      width = element.offsetWidth
      latest.current()
    })
    observer?.observe(element)
    return () => {
      observer?.disconnect()
      element.style.removeProperty('height')
      element.style.removeProperty('overflow-y')
    }
  }, [autosize])

  return <textarea ref={mergedRef} className={cx('sl-textarea', className)} rows={rows}
    data-autosize={autosize ? '' : undefined} data-mono={mono ? '' : undefined} {...rest}
    onChange={autosize ? event => { onChange?.(event); resize() } : onChange}
    id={field.id} disabled={field.disabled} required={field.required} readOnly={field.readOnly}
    aria-invalid={field.invalid || undefined} aria-describedby={field.describedBy} />
})
