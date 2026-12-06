import { forwardRef, useId, useRef, type FocusEvent, type HTMLAttributes, type MouseEvent } from 'react'
import { Chip } from '../controls/Chip'
import { cx } from '../cx'
import { Select } from '../forms/Select'
import { FieldReset, safeId, tabbables, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'
import { Badge } from '../primitives/Badge'
import { Button } from '../primitives/Button'

export type FilterCondition = {
  /** A stable, unique key for removal and rendering. */
  id: string
  /** The field or condition name, such as "State". */
  label: string
  /** Its human-readable value, such as "Open or in progress". */
  value: string
}

export type FilterView = {
  /** A stable, unique key: the picker's value, and what onViewChange reports. */
  id: string
  /** The view's name, shown in the picker. */
  label: string
}

export type FilterBarProps = HTMLAttributes<HTMLDivElement> & {
  /** The applied conditions. The caller owns their state and filtering logic. */
  conditions: readonly FilterCondition[]
  /** The group's accessible name. */
  label: string
  /** Requests removal of one condition. Update conditions to complete it. */
  onRemove: (id: string) => void
  /** Adds a clear-all button while there are conditions to remove. */
  onClear?: () => void
  /**
   * The clear-all button's text.
   * @default messages.clearFilters
   */
  clearLabel?: string
  /**
   * Saved views: adds a leading picker, a small Select named `messages.savedView`. Choosing a view calls
   * onViewChange; your app swaps the conditions for the view's own.
   */
  views?: readonly FilterView[]
  /** The current view's id, or null for none. Pass it with onViewChange to control the picker; leave it out to let it keep its own. */
  view?: string | null
  /** The view an uncontrolled picker starts with. Without one nothing is chosen and the picker shows its placeholder. */
  defaultView?: string | null
  /** Called with the view's id when the reader chooses a different one. */
  onViewChange?: (id: string) => void
  /**
   * Whether the conditions differ from the current view's saved ones; your app decides. With `views`, it shows a
   * "Modified" badge (`messages.viewModified`, announced politely) after the picker, then the Reset and Update buttons.
   */
  modified?: boolean
  /** Adds a Reset button (`messages.resetView`) while modified: put the view's saved conditions back. */
  onResetView?: () => void
  /** Adds an Update button (`messages.updateView`) while modified: save the current conditions to the view. */
  onUpdateView?: () => void
}

export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(function FilterBar({
  conditions, label, onRemove, onClear, clearLabel, views, view: viewProp, defaultView, onViewChange, modified = false,
  onResetView, onUpdateView, children, className, ...rest
}, forwardedRef) {
  const { messages } = useSlant()
  const root = useRef<HTMLDivElement>(null)
  const ref = useMergedRefs(root, forwardedRef)
  const picker = useRef<HTMLButtonElement>(null)
  const statusId = safeId(useId(), 'filter-view-status')
  const pending = useRef<{ id: string | null; index: number; origin: Element | null } | null>(null)
  // The Reset or Update button that holds focus, or was last pressed (Safari
  // doesn't focus a pressed button), until focus moves on.
  const viewAction = useRef<HTMLElement | null>(null)
  const [view, setView] = useControllableState<string | null>({
    value: viewProp, defaultValue: defaultView ?? null, onChange: next => { if (next !== null) onViewChange?.(next) },
  })

  useIsomorphicLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const owner = element.ownerDocument
    // Reset and Update leave once `modified` turns false: the one that held
    // focus hands it to the picker, unless focus has gone somewhere else.
    const action = viewAction.current
    if (action && !action.isConnected) {
      viewAction.current = null
      const active = owner.activeElement
      if (active === null || active === owner.body) (picker.current ?? tabbables(element)[0] ?? element).focus()
    }

    const request = pending.current
    if (!request) return
    if (request.id === null ? conditions.length > 0 : conditions.some(condition => condition.id === request.id)) return
    pending.current = null
    const active = owner.activeElement
    // A delayed owner update must not pull focus back after the user moves on.
    if (active !== request.origin && active !== owner.body) return
    const buttons = element.querySelectorAll<HTMLButtonElement>('.sl-filter-bar-condition .sl-chip-remove')
    // With no condition left, a remaining action after them comes first, then the view picker.
    const controls = tabbables(element)
    const next = buttons[Math.min(request.index, buttons.length - 1)]
      ?? controls.find(control => !control.closest('.sl-filter-bar-view')) ?? controls[0] ?? element
    next.focus()
  })

  const remove = (id: string, index: number) => {
    pending.current = { id, index, origin: root.current?.ownerDocument.activeElement ?? null }
    onRemove(id)
  }
  const clear = () => {
    pending.current = { id: null, index: 0, origin: root.current?.ownerDocument.activeElement ?? null }
    onClear?.()
  }

  // Focus that leaves a view action forgets it. A blur caused by the button's
  // own removal leaves it disconnected, so the layout effect still sees it.
  const track = {
    onFocus: (event: FocusEvent<HTMLButtonElement>) => { viewAction.current = event.currentTarget },
    onBlur: (event: FocusEvent<HTMLButtonElement>) => {
      const button = event.currentTarget
      queueMicrotask(() => { if (viewAction.current === button && button.isConnected) viewAction.current = null })
    },
  }
  const press = (callback: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
    viewAction.current = event.currentTarget
    callback()
  }

  return <div ref={ref} role="group" aria-label={label} tabIndex={-1}
    className={cx('sl-filter-bar', className)} {...rest}>
    {views && <FieldReset>
      <div className="sl-filter-bar-view">
        <Select ref={picker} size="sm" className="sl-filter-bar-view-picker" label={messages.savedView}
          aria-describedby={modified ? statusId : undefined}
          options={views.map(item => ({ value: item.id, label: item.label }))} value={view} onValueChange={setView} />
        {/* Always rendered, so the badge's arrival is announced. */}
        <span id={statusId} role="status" className="sl-filter-bar-view-status">
          {modified && <Badge tone="accent" pixel>{messages.viewModified}</Badge>}
        </span>
        {modified && onResetView && <Button size="sm" variant="ghost" tone="neutral" {...track} onClick={press(onResetView)}>
          {messages.resetView}
        </Button>}
        {modified && onUpdateView && <Button size="sm" variant="secondary" {...track} onClick={press(onUpdateView)}>
          {messages.updateView}
        </Button>}
      </div>
    </FieldReset>}
    {conditions.map((condition, index) => <Chip key={condition.id} className="sl-filter-bar-condition"
      onRemove={() => remove(condition.id, index)}>
      <span className="sl-filter-bar-key">{condition.label}:</span>{' '}
      <span className="sl-filter-bar-value">{condition.value}</span>
    </Chip>)}
    {children != null && <div className="sl-filter-bar-actions">{children}</div>}
    {onClear && conditions.length > 0 && <Button size="sm" variant="ghost" tone="neutral" onClick={clear}>
      {clearLabel ?? messages.clearFilters}
    </Button>}
  </div>
})
