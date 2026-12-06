import { forwardRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { cx } from '../cx'
import { CheckIcon, CopyIcon } from '../icons'
import { useButtonGroup, useClipboard, useSlant } from '../internal'
// Straight from their files, not the group indexes, so the groups never import each other.
import { Tooltip } from '../overlays/Tooltip'
import { Button, type ButtonProps } from '../primitives/Button'

export type CopyButtonProps = Omit<ButtonProps, 'value' | 'onClick' | 'children' | 'icon' | 'asChild'> & {
  /** The text to copy. Give this or `getValue`: one of the two is required. */
  value?: string
  /**
   * Reads the text to copy at the moment of the press, for a value that is
   * costly to keep in props (an editor's content). Give this or `value`: one
   * of the two is required. It wins over `value`.
   */
  getValue?: () => string
  /**
   * The button's text, after the copy icon. From the root's `messages.copy`.
   * @default 'Copy'
   */
  children?: ReactNode
  /**
   * The text shown for a moment after a copy, in the same space: the button
   * keeps the width of the wider of the two. From the root's `messages.copied`.
   * @default 'Copied'
   */
  copiedChildren?: ReactNode
  /** Shows only the icon, in a square button. Give it a `label`, such as "Copy run ID". */
  iconOnly?: boolean
  /**
   * The accessible name. With `iconOnly` it names the button, "Copy" (the
   * root's `messages.copy`) by default. With visible text the text names it,
   * and a `label` should start with that text ("Copy" for "Copy run ID"), as
   * voice control finds the button by what it shows. While the button says
   * Copied, its name is the copied text (or `messages.copied`).
   */
  label?: string
  /**
   * An element whose text is selected when the clipboard refuses the copy, so
   * the reader can copy it themselves: the input or code that shows the value.
   * Where the page has no clipboard at all, the button stays pressable with
   * one, and a press selects its text.
   */
  fallback?: RefObject<HTMLElement | null>
  /** Called with the text after it reaches the clipboard. */
  onCopied?: (text: string) => void
  /** Called on every press before the copy; preventing its default skips the copy. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

const iconSize = { sm: 14, md: 15, lg: 17 } as const

// A Button that copies a value and says so: the copy icon turns to a check
// and the text to "Copied" for a moment, in the same space, so nothing beside
// it moves. The result is announced through the root's announcer. Where the
// page has no clipboard (an insecure origin), a tooltip says so: with a
// fallback, a press selects the fallback's text instead; without one, the
// button is aria-disabled. The ref, className, style and other attributes
// reach the Button.
export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(function CopyButton({
  value, getValue, children, copiedChildren, iconOnly = false, label, fallback, onCopied, onClick, size, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const group = useButtonGroup()
  // What was last copied, so a `value` that changes meanwhile shows Copy
  // again: the button never claims to have copied what it now holds.
  const [copiedText, setCopiedText] = useState<string | null>(null)
  const { copy, copied, available } = useClipboard({
    onCopied: text => {
      setCopiedText(text)
      onCopied?.(text)
    },
  })
  const shown = copied && (getValue !== undefined || copiedText === (value ?? ''))

  // No clipboard and nothing to select instead: the button can do nothing.
  // With a fallback it stays pressable, and the copy, failing at once,
  // selects the fallback's text and says so.
  const inert = !available && !fallback
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (inert) return
    onClick?.(event)
    if (event.defaultPrevented) return
    void copy(getValue ? getValue() : value ?? '', fallback?.current)
  }

  const name = label ?? rest['aria-label']
  const Icon = shown ? CheckIcon : CopyIcon
  // Set only while inert, so a loading button keeps Button's own.
  const unavailable = inert ? { 'aria-disabled': true } : undefined
  const button = <Button ref={ref} className={cx('sl-copy-button', className)} size={size} icon={iconOnly}
    data-copied={shown ? '' : undefined} {...rest} {...unavailable}
    // Icon only, the label names it; with text, the text on show does,
    // unless a label (holding that text) was given.
    aria-label={iconOnly ? (shown ? messages.copied : name ?? messages.copy) : shown ? undefined : name}
    onClick={press}>
    <Icon className="sl-copy-button-icon" size={iconSize[size ?? group?.size ?? 'md']} />
    {!iconOnly && <span className="sl-copy-button-text">
      {/* Both labels share one cell, so the button is as wide as the wider;
          the one not on show is hidden from sight and from the name. */}
      <span className="sl-copy-button-label" aria-hidden={shown || undefined}>{children ?? messages.copy}</span>
      <span className="sl-copy-button-label" aria-hidden={shown ? undefined : true}>{copiedChildren ?? messages.copied}</span>
    </span>}
  </Button>
  if (available) return button
  return <Tooltip content={fallback ? messages.copyUnavailableSelect : messages.copyUnavailable}>{button}</Tooltip>
})
