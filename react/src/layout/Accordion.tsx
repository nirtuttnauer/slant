import { createContext, forwardRef, useContext, useId, type HTMLAttributes, type ReactNode } from 'react'
import { Disclosure, type DisclosureProps } from '../controls/Disclosure'
import { cx } from '../cx'
import { safeId, useControllableState, useRovingFocus } from '../internal'

type AccordionHeading = 'h2' | 'h3' | 'h4' | 'div'

export type AccordionEntry = {
  /** The item's value: what `value`, `defaultValue` and `onValueChange` carry. */
  id: string
  /** The toggle's visible text. */
  title: ReactNode
  /** The panel shown while the item is open. */
  content: ReactNode
  /** Takes the item's toggle out of clicks, keys and the tab order. */
  disabled?: boolean
}

export type AccordionProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> & {
  /**
   * The sections, for uniform content. Leave it out and compose
   * `Accordion.Item`s as children instead.
   */
  items?: readonly AccordionEntry[]
  /** Lets several items stay open at once. Without it, opening one closes the other. */
  multiple?: boolean
  /** The open items' ids, when controlled. Without `multiple` it holds at most one. */
  value?: string[]
  /** The items open first, when uncontrolled. */
  defaultValue?: string[]
  /** Called with the open items' ids whenever an item opens or closes. */
  onValueChange?: (value: string[]) => void
  /**
   * Without `multiple`: whether the open item closes again when its toggle is
   * pressed. When false, one item always stays open, and its toggle says so
   * with `aria-disabled`.
   */
  collapsible?: boolean
  /** The element wrapping each toggle, so the items sit in the page's outline. An item's own `heading` wins. */
  heading?: AccordionHeading
}

export type AccordionItemProps = Omit<DisclosureProps, 'open' | 'defaultOpen' | 'onOpenChange'> & {
  /** Which item this is: the id the accordion's `value` carries. */
  value: string
  /** Takes the item's toggle out of clicks, keys and the tab order. */
  disabled?: boolean
}

type AccordionContextValue = {
  // Every item carries it as data-accordion, so the keys reach this
  // accordion's own toggles and never a nested one's.
  group: string
  heading: AccordionHeading
  open: readonly string[]
  // Single and not collapsible: the open item can't close.
  locks: boolean
  toggle: (value: string, open: boolean) => void
}

const AccordionContext = createContext<AccordionContextValue | null>(null)
function useAccordion() {
  const context = useContext(AccordionContext)
  if (!context) throw new Error('<Accordion.Item> must be rendered inside <Accordion>.')
  return context
}

// One section: a controlled Disclosure that asks the accordion to open or
// close it. The ref, className and other attributes go on its root div.
const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { value, disabled, heading, toggleProps, className, ...rest }, ref,
) {
  const accordion = useAccordion()
  const open = accordion.open.includes(value)
  const locked = open && accordion.locks
  return <Disclosure {...rest} ref={ref} className={cx('sl-accordion-item', className)} data-accordion={accordion.group}
    heading={heading ?? accordion.heading} disabled={disabled}
    toggleProps={locked ? { ...toggleProps, 'aria-disabled': true } : toggleProps}
    open={open} onOpenChange={next => accordion.toggle(value, next)} />
})

// A group of disclosures: one open at a time, or several with `multiple`.
// Every toggle stays in the tab order; Up and Down move between this
// accordion's toggles (wrapping), Home and End jump to the first and last.
// Pass `items` for uniform sections, or compose Accordion.Item children.
export const Accordion = Object.assign(forwardRef<HTMLDivElement, AccordionProps>(function Accordion(
  { items, multiple = false, value, defaultValue = [], onValueChange, collapsible = true, heading = 'h3', className, children, onKeyDown, ...rest }, ref,
) {
  const group = safeId(useId(), 'accordion')
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange })
  const open = multiple ? current : current.slice(0, 1)

  // The items are the headings of enabled toggles, so an aria-disabled toggle
  // (the locked open item) is still reached, while a disabled one is skipped.
  const headings = `[data-accordion="${group}"]:not([data-disabled]) > .sl-disclosure-heading`
  const roving = useRovingFocus({
    orientation: 'vertical', selector: headings, focus: false,
    onMove: item => item.querySelector<HTMLElement>('.sl-disclosure-toggle')?.focus(),
  })

  const context: AccordionContextValue = {
    group, heading, open, locks: !multiple && !collapsible,
    toggle: (id, next) => {
      if (multiple) setCurrent(previous => previous.includes(id) === next ? previous : next ? [...previous, id] : previous.filter(other => other !== id))
      else if (next) setCurrent([id])
      else if (collapsible) setCurrent([])
    },
  }
  return <AccordionContext.Provider value={context}>
    {/* biome-ignore lint/a11y/noStaticElementInteractions: the keys come from the toggle buttons inside, delegated here so the roving focus can see them all */}
    <div ref={ref} className={cx('sl-accordion', className)} data-multiple={multiple ? '' : undefined} {...rest}
      onKeyDown={event => {
        onKeyDown?.(event)
        // Only a key on one of this accordion's toggles: arrows typed in a
        // panel's own content, or in a nested accordion, stay theirs.
        const target = event.target as HTMLElement
        if (target.parentElement?.matches(headings)) roving.onKeyDown(event)
      }}>
      {items
        ? items.map(item => <AccordionItem key={item.id} value={item.id} title={item.title} disabled={item.disabled}>{item.content}</AccordionItem>)
        : children}
    </div>
  </AccordionContext.Provider>
}), {
  Item: AccordionItem,
})
