import { forwardRef, useMemo, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { ButtonGroupContext, useButtonGroup } from '../internal'

export type ButtonGroupProps = HTMLAttributes<HTMLDivElement> & {
  /** The group's accessible name, for a set of related actions such as "Text alignment". */
  label?: string
  /** Joins the buttons into one bar with shared borders, instead of spacing them apart. */
  attached?: boolean
  /** A row of buttons, or a column. */
  orientation?: 'horizontal' | 'vertical'
  /** The size every button inside takes, unless it sets its own. */
  size?: 'sm' | 'md' | 'lg'
  /** The variant every button inside takes, unless it sets its own. */
  variant?: 'primary' | 'secondary' | 'ghost'
}

export type ButtonGroupSeparatorProps = HTMLAttributes<HTMLDivElement>

export type ButtonGroupTextProps = HTMLAttributes<HTMLSpanElement> & {
  /**
   * Height and text size, matching the buttons beside it.
   * @default the group's size, else 'md'
   */
  size?: 'sm' | 'md' | 'lg'
}

// A hairline between the group's buttons, across the group's direction: an
// upright line in a row, a level one in a column. In an attached bar it sits
// on the border its neighbours share.
const ButtonGroupSeparator = forwardRef<HTMLDivElement, ButtonGroupSeparatorProps>(function ButtonGroupSeparator({ className, ...rest }, ref) {
  const group = useButtonGroup()
  const across = group?.orientation === 'vertical' ? 'horizontal' : 'vertical'
  return <div ref={ref} className={cx('sl-btn-group-separator', className)} {...rest} role="separator" aria-orientation={across}
    data-attached={group?.attached ? '' : undefined} data-variant={group?.variant} />
})

// A static cell drawn in a button's box, for a count ("1 of 5") or a unit
// between the buttons. It is text, not a control: never focusable.
const ButtonGroupText = forwardRef<HTMLSpanElement, ButtonGroupTextProps>(function ButtonGroupText({ size, className, ...rest }, ref) {
  const group = useButtonGroup()
  return <span ref={ref} className={cx('sl-btn-group-text', className)} data-size={size ?? group?.size ?? 'md'}
    data-attached={group?.attached ? group.orientation : undefined} {...rest} />
})

// Related buttons in one group: spaced apart, or attached into a single bar.
// The buttons inside take the group's size and variant as their defaults; an
// Input, a ButtonGroup.Text cell and a ButtonGroup.Separator can sit between them.
export const ButtonGroup = Object.assign(forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup({
  label, attached = false, orientation = 'horizontal', size, variant, className, children, ...rest
}, ref) {
  const value = useMemo(() => ({ size, variant, attached, orientation }), [size, variant, attached, orientation])
  return <ButtonGroupContext.Provider value={value}>
    <div ref={ref} role="group" aria-label={label} className={cx('sl-btn-group', className)} data-orientation={orientation}
      data-attached={attached ? '' : undefined} {...rest}>{children}</div>
  </ButtonGroupContext.Provider>
}), { Separator: ButtonGroupSeparator, Text: ButtonGroupText })
