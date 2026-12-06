import { forwardRef, useId, useRef, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon, XIcon } from '../icons'
import { safeId, useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
// Straight from their files, not the primitives index, so no two groups'
// index modules import each other.
import { Button } from '../primitives/Button'
import { Pixel } from '../primitives/Pixel'

/** How a request was answered: rejected, allowed this once, or allowed from now on. */
export type AgentApprovalDecision = 'reject' | 'once' | 'always'

export type AgentApprovalProps = Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'defaultValue' | 'onChange'> & {
  /** What the agent wants to do: "Run a shell command". Also the card's accessible name. */
  title: ReactNode
  /** Why it wants to: "To run the failing test on its own." */
  reason?: ReactNode
  /** The tool or subject asking, shown above the title in monospace: "Bash", "GitHub". */
  tool?: ReactNode
  /** The exact request: the command, the path, the diff. A CodeBlock or plain text; it scrolls past a few lines. */
  children?: ReactNode
  /** The decision, for a controlled card: `null` while it waits for one. */
  value?: AgentApprovalDecision | null
  /** The decision it starts with when uncontrolled; leave it out for a card that waits. */
  defaultValue?: AgentApprovalDecision | null
  /** Called with the decision when Reject, Allow once or Allow always is pressed, or Enter or Escape is used. */
  onValueChange?: (decision: AgentApprovalDecision) => void
  /**
   * Offers Allow always. False leaves Reject and Allow once, and Allow once becomes the primary button.
   * @default true
   */
  allowAlways?: boolean
  /** Replaces the Allow once button's text, e.g. "Run it". */
  allowLabel?: string
  /** The element wrapping the title, so the request sits in the page's outline. */
  heading?: 'h3' | 'h4' | 'div'
}

const present = (node: ReactNode) => node !== undefined && node !== null && node !== false
const join = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

// Where neither key answers: a text field keeps Enter and Escape for itself.
const fields = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]'
// Where Enter presses what has focus instead of allowing.
const pressables = 'button, a[href], summary, [role="button"], [role="link"]'
// The closest match inside the card, so an ancestor of the card never counts.
const inside = (card: HTMLElement, target: Element, selector: string) => {
  const hit = target.closest(selector)
  return hit !== null && card.contains(hit)
}

// An agent's request to use a tool, inline in a conversation: a strip that
// says it waits, the tool, what it wants and why, the exact request in a
// region that scrolls, and three answers. Once answered, the answers give way
// to a status line, and the decision is announced. Enter allows once and
// Escape rejects from anywhere in the card but a text field (Enter on a
// button presses it). The ref, className, style and other attributes go on
// the root <div>.
export const AgentApproval = forwardRef<HTMLDivElement, AgentApprovalProps>(function AgentApproval({
  title, reason, tool, children, value, defaultValue, onValueChange, allowAlways = true, allowLabel, heading: Heading = 'div',
  className, onKeyDown, onFocus, onBlur, 'aria-describedby': ownDescribedBy, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const base = safeId('sl-approval', useId())
  const titleId = `${base}-title`
  const reasonId = `${base}-reason`
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const [decision, setDecision] = useControllableState<AgentApprovalDecision | null>({
    value, defaultValue: defaultValue ?? null, onChange: next => { if (next) onValueChange?.(next) },
  })
  const resolved = decision !== null

  // The element inside the card that last took focus, so a decision that
  // removes it (a pressed button) can catch the focus it drops.
  const focused = useRef<Element | null>(null)
  const focusIn = (event: FocusEvent<HTMLDivElement>) => {
    focused.current = event.target
    onFocus?.(event)
  }
  const focusOut = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) focused.current = null
    onBlur?.(event)
  }

  // A change of decision after the first render speaks; a card that mounts
  // decided, or a controlled one that comes in decided, says nothing. Focus
  // the change dropped on the body moves to the card instead.
  const previous = useRef(decision)
  useIsomorphicLayoutEffect(() => {
    if (previous.current === decision) return
    previous.current = decision
    if (decision === null) return
    const card = root.current
    const last = focused.current
    const active = document.activeElement
    if (card && last && !last.isConnected && (active === null || active === document.body)) card.focus()
    focused.current = null
    announce(messages.approvalDecided(decision))
  }, [decision, announce, messages])

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || resolved) return
    if (event.key !== 'Enter' && event.key !== 'Escape') return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    // Enter commits an IME's composition; Safari reports that keydown as keyCode 229 without isComposing.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    const card = event.currentTarget
    const target = event.target
    // Only the card's own DOM: a menu portaled from inside it keeps its keys.
    if (!(target instanceof Element) || !card.contains(target) || inside(card, target, fields)) return
    if (event.key === 'Enter' && inside(card, target, pressables)) return
    // Handled here, so a Dialog around the card stays open on Escape.
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    setDecision(event.key === 'Enter' ? 'once' : 'reject')
  }

  const state = decision === null ? 'waiting' : decision === 'reject' ? 'rejected' : 'allowed'
  const hasReason = present(reason)
  const detail = present(children)
    ? typeof children === 'string' ? <pre className="sl-approval-text">{children}</pre> : children
    : null

  return <div role="group" aria-labelledby={titleId} {...rest} ref={rootRef} className={cx('sl-approval', className)}
    data-state={state} data-decision={decision ?? undefined} tabIndex={resolved ? -1 : rest.tabIndex}
    aria-describedby={join(hasReason && reasonId, ownDescribedBy)}
    onKeyDown={keys} onFocus={focusIn} onBlur={focusOut}>
    {!resolved && <div className="sl-approval-strip">
      <Pixel tone="warning" size={7} className="sl-approval-pulse" />
      <span className="sl-approval-waiting">{messages.approvalWaiting}</span>
    </div>}
    <div className="sl-approval-body">
      {present(tool) && <div className="sl-approval-tool">{tool}</div>}
      <Heading id={titleId} className="sl-approval-title">{title}</Heading>
      {hasReason && <p id={reasonId} className="sl-approval-reason">{reason}</p>}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the request scrolls past eight lines, so its region keeps a tab stop for the arrow and page keys */}
      {detail && <div className="sl-approval-detail" role="group" aria-label={messages.approvalDetail} tabIndex={0}>{detail}</div>}
    </div>
    {resolved
      ? <div className="sl-approval-status" data-tone={decision === 'reject' ? 'danger' : 'success'}>
        <span className="sl-approval-mark" aria-hidden="true">{decision === 'reject' ? <XIcon size={12} upright /> : <CheckIcon size={12} upright />}</span>
        <span className="sl-approval-decided">{messages.approvalDecided(decision)}</span>
      </div>
      : <div className="sl-approval-actions">
        <span className="sl-approval-keys">{messages.approvalKeys}</span>
        <div className="sl-approval-buttons">
          <Button size="sm" variant="secondary" className="sl-approval-reject" onClick={() => setDecision('reject')}>{messages.approvalReject}</Button>
          <Button size="sm" variant={allowAlways ? 'secondary' : 'primary'} className="sl-approval-once" onClick={() => setDecision('once')}>
            {allowLabel ?? messages.approvalAllowOnce}
          </Button>
          {allowAlways && <Button size="sm" variant="primary" className="sl-approval-always" onClick={() => setDecision('always')}>
            {messages.approvalAllowAlways}
          </Button>}
        </div>
      </div>}
  </div>
})
