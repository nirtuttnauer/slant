import { forwardRef, useMemo, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { InputGroupContext } from '../internal'

export type InputGroupProps = HTMLAttributes<HTMLDivElement> & {
  /** An addon before the control: a muted icon or prefix ("https://"), or a small Button. */
  leading?: ReactNode
  /** An addon after the control: a unit, a key hint, or a small Button. */
  trailing?: ReactNode
  /**
   * Height on the control scale: 28, 34 or 40px at regular density. The Input
   * inside takes the group's size.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
}

// What a pointer-down on the group leaves alone: the control itself, and
// anything in an addon that takes its own clicks.
const interactive = 'input, textarea, select, button, a[href], label, [tabindex], [contenteditable]:not([contenteditable="false"])'

// The control the group frames: its first field outside the addons.
function control(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('input:not([type="hidden"]), textarea, select'))
    .find(element => !element.closest('.sl-input-group-addon'))
}

// One field drawn around an input and its addons: the group takes the border,
// background, focus and invalid states, and the Input inside goes bare and
// takes the group's size. A pointer-down on the group's padding or a text
// addon focuses the input. The ref, className and other attributes go on the
// group's div.
export const InputGroup = forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup({
  leading, trailing, size = 'md', className, children, onMouseDown, ...rest
}, ref) {
  const context = useMemo(() => ({ size }), [size])
  const focusControl = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    const target = event.target as Element
    const hit = target.closest(interactive)
    if (hit && event.currentTarget.contains(hit)) return
    const input = control(event.currentTarget)
    if (!input || (input as HTMLInputElement).disabled) return
    // Keep the browser from moving focus to the body (or selecting the
    // addon's text), then put it in the field.
    event.preventDefault()
    input.focus()
  }
  return <InputGroupContext.Provider value={context}>
    <div ref={ref} className={cx('sl-input-group', className)} data-size={size} onMouseDown={focusControl} {...rest}>
      {leading !== undefined && leading !== null && leading !== false && <span className="sl-input-group-addon" data-side="start">{leading}</span>}
      {children}
      {trailing !== undefined && trailing !== null && trailing !== false && <span className="sl-input-group-addon" data-side="end">{trailing}</span>}
    </div>
  </InputGroupContext.Provider>
})
