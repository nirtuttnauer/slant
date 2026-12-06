import { forwardRef, useId, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type Ref } from 'react'
import { cx } from '../cx'
import { CheckIcon, XIcon } from '../icons'
import { safeId, useControllableState, useSlant } from '../internal'
import { Pixel } from '../primitives/Pixel'
import { TypingDots } from '../primitives/TypingDots'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'

export type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The chip's colour: its text and indicator read the tone. */
  tone?: Tone
  /**
   * A leading mark in the chip's colour: typing dots, a pixel, a pulsing pixel, or a check.
   * @default 'none', or 'check' while a selectable chip is selected
   */
  indicator?: 'none' | 'dots' | 'pixel' | 'pulse' | 'check'
  /**
   * Whether a selectable chip is selected. Passing this, `defaultSelected` or
   * `onSelectedChange` makes the chip a toggle button (aria-pressed); leave
   * `selected` out to let the chip keep its own state.
   */
  selected?: boolean
  /** The state an uncontrolled selectable chip starts in. */
  defaultSelected?: boolean
  /** Called with the next state when a click, Space or Enter toggles a selectable chip. */
  onSelectedChange?: (selected: boolean) => void
  /**
   * Makes the chip removable: a small × button after its text, which calls
   * this, as do Backspace and Delete on the chip's buttons.
   */
  onRemove?: () => void
  /**
   * The remove button's name, read before the chip's text ("Remove Design").
   * @default messages.remove
   */
  removeLabel?: string
}

const isRemoveKey = (event: KeyboardEvent) => event.key === 'Backspace' || event.key === 'Delete'

// A small chip for status, filters and tags. It renders a plain span; with
// onClick, a button; selectable, a toggle button (aria-pressed). Removable, it
// adds a × button, and when it is also pressable the span holds two sibling
// buttons, the chip's own and the remove one, never one inside the other.
// The ref goes to the outermost element in every shape.
export const Chip = forwardRef<HTMLElement, ChipProps>(function Chip({
  tone = 'neutral', indicator, selected: selectedProp, defaultSelected, onSelectedChange, onRemove, removeLabel,
  className, children, onClick, disabled, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = useId()
  const selectable = selectedProp !== undefined || defaultSelected !== undefined || onSelectedChange !== undefined
  const [selectedState, setSelected] = useControllableState({ value: selectedProp, defaultValue: defaultSelected ?? false, onChange: onSelectedChange })
  const selected = selectable && selectedState
  const pressable = selectable || onClick !== undefined
  const removable = onRemove !== undefined
  const mark = indicator ?? (selected ? 'check' : 'none')
  const contentId = safeId('sl-chip', id, 'content'), removeTextId = safeId('sl-chip', id, 'remove')

  const content = <>
    {mark === 'dots' && <TypingDots />}
    {mark === 'pixel' && <Pixel tone="current" />}
    {mark === 'pulse' && <Pixel tone="current" className="sl-chip-pulse" />}
    {mark === 'check' && <CheckIcon size={12} />}
    {removable ? <span id={contentId} className="sl-chip-label">{children}</span> : children}
  </>
  const root = { className: cx('sl-chip', className), 'data-tone': tone, 'data-selected': selected ? '' : undefined }
  const press = {
    'aria-pressed': selectable ? selected : undefined,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event)
      if (selectable && !event.defaultPrevented) setSelected(!selected)
    },
  }

  if (!removable) {
    if (pressable) return <button ref={ref as Ref<HTMLButtonElement>} type="button" {...root} {...press} disabled={disabled} {...rest}>{content}</button>
    return <span ref={ref as Ref<HTMLSpanElement>} {...root} {...(rest as HTMLAttributes<HTMLSpanElement>)}>{content}</span>
  }

  const onRemoveKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!isRemoveKey(event)) return
    event.preventDefault()
    onRemove()
  }
  return <span ref={ref as Ref<HTMLSpanElement>} {...root} data-removable="" data-disabled={disabled ? '' : undefined}
    {...(rest as HTMLAttributes<HTMLSpanElement>)}>
    {pressable
      ? <button type="button" className="sl-chip-main" {...press} disabled={disabled} onKeyDown={onRemoveKey}>{content}</button>
      : content}
    <button type="button" className="sl-chip-remove" aria-labelledby={`${removeTextId} ${contentId}`} disabled={disabled}
      onClick={() => onRemove()} onKeyDown={onRemoveKey}>
      <VisuallyHidden id={removeTextId}>{removeLabel ?? messages.remove}</VisuallyHidden>
      <XIcon size={12} />
    </button>
  </span>
})
