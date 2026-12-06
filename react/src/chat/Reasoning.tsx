import { forwardRef, useRef, type ReactNode } from 'react'
import { Disclosure, type DisclosureProps } from '../controls/Disclosure'
import { cx } from '../cx'
import { Shimmer } from '../feedback/Shimmer'
import { SparklesIcon } from '../icons'
import { useAnnouncer, useControllableState, useIsomorphicLayoutEffect, useSlant } from '../internal'

export type ReasoningProps = Omit<DisclosureProps, 'title' | 'defaultOpen'> & {
  /**
   * While true, the title shimmers ("Thinking…") and the panel opens to show the
   * reasoning as it streams in. When it turns false the panel folds itself away,
   * unless the reader opened or closed it meanwhile, or `open` is controlled.
   */
  thinking?: boolean
  /** How long the model thought, in seconds, for the title once it is done ("Thought for 4 seconds"). */
  duration?: number
  /**
   * Replaces the title. It shimmers while thinking.
   * @default messages.thinking, then messages.thoughtFor(duration)
   */
  title?: ReactNode
  /**
   * Whether the panel starts open when uncontrolled.
   * @default thinking
   */
  defaultOpen?: boolean
}

// A model's reasoning, folded under a title: a Disclosure that opens itself
// while the model thinks, with the title shimmering, and folds itself away when
// the thought is done. A reader who toggles it mid-thought keeps it as they left
// it. Controlled, `open` wins and the folding only reaches onOpenChange. The
// ref, className, style and other attributes go on the root div, toggleProps
// on the toggle button.
export const Reasoning = forwardRef<HTMLDivElement, ReasoningProps>(function Reasoning(
  { thinking = false, duration, title, open: openProp, defaultOpen, onOpenChange, toggleProps, className, children, ...rest }, ref,
) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen ?? thinking, onChange: onOpenChange })
  // Whether the reader toggled the panel during the current thought; if so,
  // its end leaves the panel as the reader set it.
  const touched = useRef(false)
  // The thinking state the last effect saw, so only a change opens, folds or announces.
  const was = useRef(thinking)
  // Before paint, so the panel never flashes in its old state.
  useIsomorphicLayoutEffect(() => {
    if (was.current === thinking) return
    was.current = thinking
    if (thinking) {
      touched.current = false
      setOpen(true)
      return
    }
    if (!touched.current) setOpen(false)
    touched.current = false
    announce(messages.thoughtFor(duration))
  }, [thinking, duration, messages, announce, setOpen])

  const toggle = (next: boolean) => {
    if (thinking) touched.current = true
    setOpen(next)
  }

  const label = title ?? (thinking ? messages.thinking : messages.thoughtFor(duration))
  return <Disclosure {...rest} ref={ref} className={cx('sl-reasoning', className)} data-thinking={thinking ? '' : undefined}
    open={open} onOpenChange={toggle}
    toggleProps={{ ...toggleProps, className: cx('sl-reasoning-toggle', toggleProps?.className) }}
    title={<>
      <SparklesIcon className="sl-reasoning-icon" size={14} />
      <Shimmer className="sl-reasoning-title" active={thinking}>{label}</Shimmer>
    </>}>
    {children != null && <div className="sl-reasoning-body">{children}</div>}
  </Disclosure>
})
