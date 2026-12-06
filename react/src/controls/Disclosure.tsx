import { forwardRef, useId, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { PlusIcon } from '../icons'
import { safeId, useControllableState } from '../internal'

export type DisclosureProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The toggle button's visible text. */
  title: ReactNode
  /** Whether the panel is open. Pass it to control the disclosure; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the panel starts open when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the requested state when the toggle is pressed. */
  onOpenChange?: (open: boolean) => void
  /** The element wrapping the toggle button, so it sits in the page's outline. */
  heading?: 'h2' | 'h3' | 'h4' | 'div'
  /** Disables the toggle button: the panel stays as it is, open or closed, and the toggle leaves the tab order. */
  disabled?: boolean
  /**
   * Extra attributes for the toggle button, such as `id`, `aria-describedby` or
   * `aria-disabled`. With `aria-disabled` the toggle stays focusable but a press
   * does nothing. Its `onClick` runs first and can call `preventDefault()` to
   * keep the panel as it is.
   */
  toggleProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'disabled' | 'aria-expanded' | 'aria-controls' | 'children'>
  /** The panel's content. The panel sets a muted body text style, so pass plain text or `Text`. */
  children?: ReactNode
}

// A heading that opens and closes a panel. Controlled or uncontrolled; a
// one-open-at-a-time list is Accordion's job. The ref, className, style and
// other attributes go on the root div; toggleProps go on the button.
export const Disclosure = forwardRef<HTMLDivElement, DisclosureProps>(function Disclosure(
  { title, open: openProp, defaultOpen = false, onOpenChange, heading: Heading = 'h3', disabled, toggleProps, className, children, ...rest }, ref,
) {
  const panelId = safeId(useId(), 'panel')
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const inert = toggleProps?.['aria-disabled'] === true || toggleProps?.['aria-disabled'] === 'true'
  return <div ref={ref} className={cx('sl-disclosure', className)} data-open={open ? '' : undefined} data-disabled={disabled ? '' : undefined} {...rest}>
    <Heading className="sl-disclosure-heading">
      <button type="button" {...toggleProps} className={cx('sl-disclosure-toggle', toggleProps?.className)}
        aria-expanded={open} aria-controls={panelId} disabled={disabled}
        onClick={event => { toggleProps?.onClick?.(event); if (!event.defaultPrevented && !inert) setOpen(!open) }}>
        {title}<PlusIcon className="sl-disclosure-icon" size={14} />
      </button>
    </Heading>
    <div id={panelId} className="sl-disclosure-panel" hidden={!open}>{children}</div>
  </div>
})
