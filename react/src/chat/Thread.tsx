import { forwardRef, useEffect, useRef, useState, type HTMLAttributes, type ReactNode, type UIEvent } from 'react'
import { cx } from '../cx'
import { ArrowDownIcon, CheckIcon, CopyIcon, RefreshIcon, ThumbsDownIcon, ThumbsUpIcon } from '../icons'
import { useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useReducedMotion, useSlant } from '../internal'
// Straight from their files, not the group indexes, so no two groups' index
// modules import each other.
import { Button } from '../primitives/Button'
import { TypingDots } from '../primitives/TypingDots'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import { ToggleButton } from '../controls/ToggleButton'

// How close to the bottom, in pixels, still counts as reading the newest message.
const stickiness = 24
const atBottom = (log: HTMLElement) => log.scrollHeight - log.scrollTop - log.clientHeight <= stickiness

// How long the Copy button shows its check after a copy, in milliseconds.
const copiedFor = 1600

export type ThreadProps = HTMLAttributes<HTMLDivElement> & {
  /** The log's accessible name. */
  label: string
  /**
   * Keeps the newest message in view when the children change, but only for a
   * reader already at the bottom (within 24px). A reader who scrolled up to
   * read back stays where they are.
   */
  autoScroll?: boolean
  /** The height in pixels at which the log starts to scroll. */
  maxHeight?: number
  /**
   * Shows a Jump to latest button over the log's foot while the reader is
   * scrolled up from the newest message (more than 24px from the bottom).
   * Pressing it scrolls the log to the bottom and moves focus to the log. The
   * button sits beside the log, never inside its live region.
   */
  jumpToLatest?: boolean
  /**
   * The jump button's text.
   * @default messages.jumpToLatest
   */
  jumpLabel?: string
}

// A chat log. It scrolls itself, never the page around it, and follows new
// messages only while the reader is at the bottom. It takes focus (tabIndex 0
// unless the caller passes another), so keyboard users can scroll it too.
// The log sits in a frame that holds the Jump to latest button as its
// sibling; the ref, className, style and other attributes go on the log.
export const Thread = forwardRef<HTMLDivElement, ThreadProps>(function Thread(
  { label, autoScroll = true, maxHeight = 210, jumpToLatest = true, jumpLabel, tabIndex = 0, className, style, onScroll, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const reduced = useReducedMotion()
  const log = useRef<HTMLDivElement>(null)
  const logRef = useMergedRefs(log, ref)
  // Whether the reader is at the bottom: measured on every scroll, and again
  // after each change, so the next change knows where the reader was before
  // the new content moved the bottom away.
  const stuck = useRef(true)
  // Whether the jump button shows: hidden on the server and the first client
  // frame, then measured. The ref mirrors it, so state is set only on a change.
  const [away, setAway] = useState(false)
  const shown = useRef(false)
  const measure = (element: HTMLElement) => {
    stuck.current = atBottom(element)
    const next = jumpToLatest && !stuck.current
    if (next === shown.current) return
    shown.current = next
    setAway(next)
  }
  const scrolled = (event: UIEvent<HTMLDivElement>) => {
    measure(event.currentTarget)
    onScroll?.(event)
  }
  // Follow prop changes before paint, and streamed text or nested child
  // updates even when the Thread's children prop keeps its identity.
  useIsomorphicLayoutEffect(() => {
    const element = log.current
    if (!element) return
    const update = () => {
      if (autoScroll && stuck.current) element.scrollTop = element.scrollHeight
      measure(element)
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(element, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [children, autoScroll, jumpToLatest])
  // Focus goes to the log first, because the button disappears once the log
  // reaches the bottom; then the scroll, smooth unless motion is reduced.
  const jump = () => {
    const element = log.current
    if (!element) return
    element.focus({ preventScroll: true })
    element.scrollTo({ top: element.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }
  return <div className="sl-thread-frame">
    <div ref={logRef} className={cx('sl-thread', className)} role="log" aria-live="polite" aria-label={label}
      tabIndex={tabIndex} style={{ maxHeight, ...style }} onScroll={scrolled} {...rest}>
      {children}
    </div>
    {away && <Button size="sm" className="sl-thread-jump" onClick={jump}>
      <ArrowDownIcon size={14} />{jumpLabel ?? messages.jumpToLatest}
    </Button>}
  </div>
})

export type MessageRating = 'up' | 'down' | null

export type MessageProps = HTMLAttributes<HTMLDivElement> & {
  /** Who wrote it: aligns and colours the bubble. */
  author: 'user' | 'assistant'
  /**
   * The prefix read to screen readers before the text.
   * @default messages.you or messages.assistant ("You: ", "Assistant: ")
   */
  authorLabel?: string
  /** Shows the typing dots, named by `messages.youTyping` or `messages.assistantTyping`, instead of the children. A typing message has no actions. */
  typing?: boolean
  /**
   * Shows a Copy button under an assistant answer. It copies `copyText`, or
   * else the text the reader sees in the bubble (without the hidden author
   * prefix), shows a check for a moment and announces `messages.copied`.
   */
  copyable?: boolean
  /** The text the Copy button copies, when it is not the answer's visible text (markdown source, say). */
  copyText?: string
  /** Shows a Retry button under an assistant answer, which calls this. */
  onRetry?: () => void
  /** The reader's rating of an assistant answer. Pass it with onRatingChange to control the rate buttons; null is no rating. */
  rating?: MessageRating
  /**
   * The rating it starts with, when uncontrolled. Passing it also shows the rate buttons.
   * @default null
   */
  defaultRating?: MessageRating
  /** Shows the rate buttons (good and bad response) under an assistant answer, and is called with the new rating; pressing the pressed one again clears it to null. */
  onRatingChange?: (rating: MessageRating) => void
  /** More actions, after the built-in ones, in the same row under the answer: small ghost Buttons, say. */
  actions?: ReactNode
}

// The text a reader sees in the bubble. innerText keeps the line breaks
// between blocks; screen-reader-only text (the author prefix among it) and
// aria-hidden decoration (a code block's line numbers) are taken out of the
// layout for the moment of reading, then put back before anything paints.
function visibleText(bubble: HTMLElement) {
  const hidden = Array.from(bubble.querySelectorAll<HTMLElement | SVGElement>('.sl-sr, [aria-hidden="true"]'))
  const displays = hidden.map(element => element.style.display)
  for (const element of hidden) element.style.display = 'none'
  const text = bubble.innerText
  hidden.forEach((element, index) => { element.style.display = displays[index] })
  return text.trim()
}

// One chat message, aligned by author: the bubble, and under an assistant's
// answer a row of actions (copy, retry, rate, and your own). The root is a
// <div>, so an answer can hold block content such as a code block.
export const Message = forwardRef<HTMLDivElement, MessageProps>(function Message(
  { author, authorLabel, typing, copyable, copyText, onRetry, rating: ratingProp, defaultRating, onRatingChange, actions, className, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const user = author === 'user'
  const [rating, setRating] = useControllableState<MessageRating>({ value: ratingProp, defaultValue: defaultRating ?? null, onChange: onRatingChange })
  const rates = onRatingChange !== undefined || ratingProp !== undefined || defaultRating !== undefined
  const extra = actions !== undefined && actions !== null && actions !== false
  const acts = !user && !typing && (Boolean(copyable) || onRetry !== undefined || rates || extra)

  const bubble = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const timer = useRef<number>()
  const alive = useRef(false)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(timer.current)
    }
  }, [])
  // Announced only when the clipboard took the text; a refused write does nothing.
  const copy = async () => {
    const text = copyText ?? (bubble.current ? visibleText(bubble.current) : '')
    try { await navigator.clipboard.writeText(text) } catch { return }
    if (!alive.current) return
    setCopied(true)
    announce(messages.copied)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), copiedFor)
  }

  return <div ref={ref} className={cx('sl-message', className)} data-author={author} data-typing={typing ? '' : undefined} {...rest}>
    <div ref={bubble} className="sl-message-bubble">
      {typing
        ? <TypingDots label={user ? messages.youTyping : messages.assistantTyping} />
        : <><VisuallyHidden>{authorLabel ?? (user ? messages.you : messages.assistant)}</VisuallyHidden>{children}</>}
    </div>
    {acts && <div className="sl-message-actions" role="group" aria-label={messages.messageActions}>
      {copyable && <Button variant="ghost" size="sm" icon className="sl-message-action" aria-label={messages.copy}
        data-copied={copied ? '' : undefined} onClick={copy}>
        {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      </Button>}
      {onRetry && <Button variant="ghost" size="sm" icon className="sl-message-action" aria-label={messages.retry} onClick={() => onRetry()}>
        <RefreshIcon size={14} />
      </Button>}
      {rates && <>
        <ToggleButton variant="ghost" size="sm" icon className="sl-message-action" aria-label={messages.goodResponse}
          pressed={rating === 'up'} onPressedChange={pressed => setRating(pressed ? 'up' : null)}>
          <ThumbsUpIcon size={14} />
        </ToggleButton>
        <ToggleButton variant="ghost" size="sm" icon className="sl-message-action" aria-label={messages.badResponse}
          pressed={rating === 'down'} onPressedChange={pressed => setRating(pressed ? 'down' : null)}>
          <ThumbsDownIcon size={14} />
        </ToggleButton>
      </>}
      {actions}
    </div>}
  </div>
})
