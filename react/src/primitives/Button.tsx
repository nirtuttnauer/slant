import { Children, cloneElement, forwardRef, isValidElement, type ButtonHTMLAttributes, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import { cx } from '../cx'
import { Slot, useButtonGroup } from '../internal'
// Straight from its file, not the feedback index, so the two groups' index
// modules never import each other.
import { Spinner } from '../feedback/Spinner'
import type { Tone } from '../theme'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /**
   * Emphasis: a solid fill in the tone's colour, a raised surface, or no background.
   * @default 'secondary', or the ButtonGroup's
   */
  variant?: 'primary' | 'secondary' | 'ghost'
  /**
   * Semantic colour. `primary` fills with it, so `tone="danger" variant="primary"`
   * is a destructive button; `secondary` and `ghost` take it as their text and
   * border colour. With `accent` and `neutral` they keep their usual look.
   */
  tone?: Tone
  /**
   * Height on the control scale: 28, 34 or 40px at regular density. `lg` also sets larger text and padding.
   * @default 'md', or the ButtonGroup's
   */
  size?: 'sm' | 'md' | 'lg'
  /** A square button holding only an icon; give it an aria-label. */
  icon?: boolean
  /**
   * Shows a small Spinner before the label, in the button's text colour, and
   * sets aria-busy and aria-disabled. The button keeps focus, so a screen reader stays on it, but
   * clicks are ignored until loading ends.
   */
  loading?: boolean
  /** Stretches the button to the width of its container. */
  fullWidth?: boolean
  /**
   * Renders the single child (a link, a router's Link) instead of a button,
   * with the button's class, data attributes and handlers merged onto it. No
   * `type` is added, and `disabled` becomes aria-disabled, which a link
   * understands.
   */
  asChild?: boolean
}

const preventDefault = (event: MouseEvent) => event.preventDefault()

// A clickable control in three variants, five tones and three sizes. It
// defaults to type="button", so it never submits a form by accident.
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, tone = 'accent', size, icon, loading, fullWidth, asChild, className, children, disabled, type = 'button', onClick, ...rest }, ref,
) {
  // Inside a ButtonGroup (or a ToggleGroup), the group's size and variant are
  // the defaults, and an attached group joins its buttons into one bar.
  const group = useButtonGroup()
  // A loading button, or a disabled one rendered as a link, keeps its focus
  // and says it is unavailable; its clicks go nowhere.
  const inert = Boolean(loading || (asChild && disabled))
  const props = {
    className: cx('sl-btn', className),
    'data-variant': variant ?? group?.variant ?? 'secondary',
    'data-tone': tone,
    'data-size': size ?? group?.size ?? 'md',
    'data-attached': group?.attached ? group.orientation : undefined,
    'data-icon': icon ? '' : undefined,
    'data-full': fullWidth ? '' : undefined,
    'aria-busy': loading || undefined,
    'aria-disabled': inert || undefined,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      if (inert) event.preventDefault()
      else onClick?.(event)
    },
    ...rest,
  }
  if (asChild) return <Slot ref={ref} {...props}>{slotted(children, loading, inert)}</Slot>
  return <button ref={ref} type={type} disabled={disabled} {...props}>
    {loading && <Spinner size="sm" />}{children}
  </button>
})

// asChild: the spinner goes inside the child, before its own content, and
// while the button is inert the child's own click handler is held back too.
function slotted(children: ReactNode, loading: boolean | undefined, inert: boolean) {
  if (!loading && !inert) return children
  const child = Children.only(children)
  if (!isValidElement(child)) return child
  const element = child as ReactElement<{ children?: ReactNode; onClick?: (event: MouseEvent) => void }>
  const props = inert ? { onClick: preventDefault } : undefined
  return loading ? cloneElement(element, props, <Spinner size="sm" />, element.props.children) : cloneElement(element, props)
}
