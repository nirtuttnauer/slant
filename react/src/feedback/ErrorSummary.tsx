import { forwardRef, useEffect, useId, useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { safeId, tabbables, useMergedRefs, useSlant } from '../internal'
import { Pixel } from '../primitives/Pixel'

export type ErrorSummaryItem = {
  /**
   * Where the error is: an element's id, else the `name` of a control in the
   * same form (then anywhere in the document).
   */
  field: string
  /** What to fix, written as the link's text: "Enter a title". */
  message: ReactNode
}

export type ErrorSummaryProps = Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'autoFocus'> & {
  /** The form's errors, in the order of the fields. While the list is empty the summary renders nothing. */
  errors: readonly ErrorSummaryItem[]
  /**
   * The heading over the list, which also names the summary.
   * @default messages.errorSummaryTitle(count): "There is a problem", "There are 2 problems"
   */
  title?: ReactNode
  /** A line under the heading, before the list: what happened, or what the reader can do. */
  description?: ReactNode
  /** The heading's level, to fit the page's outline. */
  headingLevel?: 2 | 3 | 4
  /**
   * The number of times the form was submitted. Each change moves focus to the
   * summary again while it has errors, so a second failed submit lands the
   * reader on the list again.
   */
  submitCount?: number
  /**
   * Moves focus to the summary when it appears with errors (on mount with
   * errors, or when the list stops being empty). Turn it off for errors that
   * arrive without the reader's doing, such as a server's on load; a change
   * of `submitCount` still moves focus.
   */
  autoFocus?: boolean
}

// The element a link points at: an id first, then a control's name inside the
// summary's form, then anywhere in the document. A name that only a hidden
// input carries (a Select or a Switch submitting through one) points at that
// input's parent, so focus goes to the visible control beside it.
function findTarget(summary: HTMLElement, field: string): HTMLElement | null {
  const document = summary.ownerDocument
  const byId = document.getElementById(field)
  if (byId) return byId
  const selector = `[name="${CSS.escape(field)}"]`
  for (const scope of [summary.closest('form'), document]) {
    if (!scope) continue
    const named = Array.from(scope.querySelectorAll<HTMLElement>(selector))
    const shown = named.find(element => !(element instanceof HTMLInputElement && element.type === 'hidden'))
    if (shown) return shown
    if (named[0]?.parentElement) return named[0].parentElement
  }
  return null
}

// A form's errors at its top, each a link to its field (the GOV.UK pattern):
// a danger-bordered panel with a heading and a list of links, inside an alert
// so it is read when it appears. It takes focus when it appears and after each
// submit. The ref, className, style and other attributes go on the root.
export const ErrorSummary = forwardRef<HTMLDivElement, ErrorSummaryProps>(function ErrorSummary(
  { errors, title, description, headingLevel = 2, submitCount, autoFocus = true, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const root = useRef<HTMLDivElement>(null)
  const merged = useMergedRefs(ref, root)
  const titleId = safeId(useId(), 'title')
  const count = errors.length
  const shown = count > 0

  // Focus when the summary appears with errors. The browser scrolls it into view.
  const focusOnAppear = useRef(autoFocus)
  focusOnAppear.current = autoFocus
  useEffect(() => {
    if (shown && focusOnAppear.current) root.current?.focus()
  }, [shown])

  // Focus again whenever the submit count moves on, while there are errors.
  const submits = useRef(submitCount)
  useEffect(() => {
    if (submits.current === submitCount) return
    submits.current = submitCount
    if (shown) root.current?.focus()
  }, [submitCount, shown])

  if (!shown) return null

  // A link scrolls its target's Field to the middle of the view and focuses
  // the target, or the first stop inside it when it takes no focus itself (a
  // TimeField's group, a Repeater). A target that is gone does nothing.
  const follow = (event: MouseEvent<HTMLAnchorElement>, field: string) => {
    event.preventDefault()
    const summary = root.current
    const target = summary && findTarget(summary, field)
    if (!target) return
    // Read at the moment of the move, so a change of the setting counts at once.
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const box = target.closest<HTMLElement>('.sl-field') ?? target
    box.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
    target.focus({ preventScroll: true })
    if (target.ownerDocument.activeElement !== target) tabbables(target)[0]?.focus({ preventScroll: true })
  }

  const Heading = `h${headingLevel}` as 'h2'
  return <div ref={merged} tabIndex={-1} role="group" aria-labelledby={titleId} className={cx('sl-error-summary', className)} {...rest}>
    <div role="alert" className="sl-error-summary-content">
      <div className="sl-error-summary-head">
        <Pixel tone="danger" className="sl-error-summary-pixel" />
        <Heading id={titleId} className="sl-error-summary-title">{title ?? messages.errorSummaryTitle(count)}</Heading>
      </div>
      {description !== undefined && description !== null && description !== false
        && <div className="sl-error-summary-description">{description}</div>}
      <ul className="sl-error-summary-list">
        {errors.map((error, index) => <li key={`${error.field}-${index}`} className="sl-error-summary-item">
          <a className="sl-error-summary-link" href={`#${error.field}`} onClick={event => follow(event, error.field)}>{error.message}</a>
        </li>)}
      </ul>
    </div>
  </div>
})
