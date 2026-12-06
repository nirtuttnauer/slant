import { createContext, forwardRef, useContext, useRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { CheckIcon, CopyIcon } from '../icons'
import { useClipboard, useSlant } from '../internal'
// Straight from its file, not the primitives index, so the groups never import each other.
import { Button } from '../primitives/Button'

export type DescriptionItem = {
  /** The term: what the value is. */
  term: ReactNode
  /** The value. A missing one (undefined, null or '') shows the list's `emptyText`. */
  value?: ReactNode
  /**
   * Adds a copy button after the value. `true` copies the value when it is a
   * string or number (anything else as the text it shows); a string is the
   * text to copy instead.
   */
  copyable?: boolean | string
  /**
   * The copy button's accessible name. While it shows the check, its name is `messages.copied`.
   * @default messages.copyTerm(term) when the term is a string, else messages.copy
   */
  copyLabel?: string
  /** Sets the value in the monospace font: ids, hashes, paths. */
  mono?: boolean
  /** A hint under the value. */
  description?: ReactNode
  /** Makes the item a nested group: the term heads it, and these items are listed under it. */
  items?: readonly DescriptionItem[]
  /**
   * The item's React key, for lists whose items move.
   * @default its position
   */
  id?: string
}

export type DescriptionListProps = HTMLAttributes<HTMLDListElement> & {
  /** The items, in order: `{ term, value?, copyable?, copyLabel?, mono?, description?, items?, id? }`. */
  items?: readonly DescriptionItem[]
  /** `DescriptionList.Item` parts, when there are no `items`. */
  children?: ReactNode
  /** One column, or two that drop to one in a narrow container (under about 500px). */
  columns?: 1 | 2
  /** The term beside its value, or above it. */
  layout?: 'inline' | 'stacked'
  /** The type scale: `sm` for side panels and dense cards. */
  size?: 'sm' | 'md'
  /**
   * What a missing value shows, muted.
   * @default messages.noValue
   */
  emptyText?: ReactNode
}

export type DescriptionListItemProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & Omit<DescriptionItem, 'id'>

type ListContextValue = { layout: 'inline' | 'stacked'; size: 'sm' | 'md'; emptyText?: ReactNode }
const ListContext = createContext<ListContextValue>({ layout: 'inline', size: 'md' })

const missing = (value: ReactNode) => value === undefined || value === null || value === ''

// One term and its value: a div holding a dt and a dd, which is valid inside a
// dl. With `items` it is a group instead, whose dd holds a nested list. The
// ref, className and other attributes go on the div.
const DescriptionListItem = forwardRef<HTMLDivElement, DescriptionListItemProps>(function DescriptionListItem({
  term, value, copyable, copyLabel, mono, description, items, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const list = useContext(ListContext)
  const shown = useRef<HTMLSpanElement>(null)
  const { copy, copied } = useClipboard()

  if (items) {
    return <div ref={ref} className={cx('sl-description-group', className)} {...rest}>
      <dt className="sl-description-term">{term}</dt>
      <dd className="sl-description-value">
        <DescriptionList items={items} layout={list.layout} size={list.size} emptyText={list.emptyText} data-nested="" />
      </dd>
    </div>
  }

  const empty = missing(value)
  const canCopy = Boolean(copyable) && !empty
  const name = copyLabel ?? (typeof term === 'string' ? messages.copyTerm(term) : messages.copy)
  const text = () => typeof copyable === 'string' ? copyable
    : typeof value === 'string' || typeof value === 'number' ? String(value)
      : shown.current?.textContent ?? ''
  return <div ref={ref} className={cx('sl-description-item', className)}
    data-empty={empty ? '' : undefined} data-mono={mono ? '' : undefined} {...rest}>
    <dt className="sl-description-term">{term}</dt>
    <dd className="sl-description-value">
      <span ref={shown} className="sl-description-text">{empty ? list.emptyText ?? messages.noValue : value}</span>
      {canCopy && <Button variant="ghost" size="sm" icon className="sl-description-copy" data-copied={copied ? '' : undefined}
        aria-label={copied ? messages.copied : name} onClick={() => { void copy(text(), shown.current) }}>
        {copied ? <CheckIcon className="sl-description-copy-icon" size={14} /> : <CopyIcon className="sl-description-copy-icon" size={14} />}
      </Button>}
      {description !== undefined && description !== null && <span className="sl-description-hint">{description}</span>}
    </dd>
  </div>
})

// Facts as terms and values: a dl of term-and-value pairs in one or two
// columns, the term beside its value or above it. Items can nest a group, copy
// their value, and say when a value is missing. Pass `items` for uniform
// facts, or compose DescriptionList.Item children. The ref, className, style
// and other attributes go on the dl.
export const DescriptionList = Object.assign(forwardRef<HTMLDListElement, DescriptionListProps>(function DescriptionList({
  items, children, columns = 1, layout = 'inline', size = 'md', emptyText, className, ...rest
}, ref) {
  return <ListContext.Provider value={{ layout, size, emptyText }}>
    <dl ref={ref} className={cx('sl-description-list', className)} data-columns={columns} data-layout={layout} data-size={size} {...rest}>
      {items
        ? items.map(({ id, ...item }, index) => <DescriptionListItem key={id ?? index} {...item} />)
        : children}
    </dl>
  </ListContext.Provider>
}), {
  Item: DescriptionListItem,
})
