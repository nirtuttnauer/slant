import {
  createContext, forwardRef, useCallback, useContext, useId, useRef, useState,
  type ButtonHTMLAttributes, type ForwardedRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefAttributes,
} from 'react'
import { cx } from '../cx'
import { safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus } from '../internal'

export type TabsOrientation = 'horizontal' | 'vertical'

export type TabItem<T extends string> = {
  /** The tab's value: what `value`, `defaultValue` and `onValueChange` carry. */
  id: T
  /** The tab's visible label. */
  label: ReactNode
  /** The panel shown while the tab is selected. */
  content: ReactNode
  /** Takes the tab out of clicks and arrow keys. */
  disabled?: boolean
}

export type TabsProps<T extends string> = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /**
   * The tabs and their panels, for uniform content. Leave it out and compose
   * `Tabs.List`, `Tabs.Tab` and `Tabs.Panel` as children instead.
   */
  items?: readonly TabItem<T>[]
  /** The selected tab, when controlled. A value that names no tab shows the first enabled one. */
  value?: T
  /**
   * The tab selected first, when uncontrolled.
   * @default the first enabled tab
   */
  defaultValue?: T
  /** Called with the tab's value when the user selects another tab. */
  onValueChange?: (value: T) => void
  /**
   * The tablist's accessible name. With `items` it names the list Tabs renders;
   * in the compound form `Tabs.List`'s own `label` wins.
   */
  label?: string
  /**
   * A row of tabs over the panels (left and right arrows, swapped under RTL),
   * or a column beside them (up and down arrows).
   */
  orientation?: 'horizontal' | 'vertical'
}

export type TabsListProps = HTMLAttributes<HTMLDivElement> & {
  /** The tablist's accessible name; falls back to the root's `label`. */
  label?: string
}

export type TabsTabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'type'> & {
  /** Which tab this is; the `Tabs.Panel` with the same value is its panel. */
  value: string
  /** Takes the tab out of clicks and arrow keys. */
  disabled?: boolean
}

export type TabsPanelProps = HTMLAttributes<HTMLDivElement> & {
  /** The `Tabs.Tab` this panel belongs to. */
  value: string
}

type TabsContextValue = {
  base: string
  orientation: TabsOrientation
  label?: string
  // The value asked for (state, or the first enabled item when that names no
  // item), and the one shown once Tabs.List has checked it against its tabs.
  requested: string | undefined
  selected: string | undefined
  select: (value: string) => void
  resolve: (from: string | undefined, to: string | undefined) => void
  // Values with a mounted Tabs.Panel, so a tab only points at a panel that exists.
  panels: ReadonlySet<string>
  registerPanel: (value: string) => () => void
}

const TabsContext = createContext<TabsContextValue | null>(null)
function useTabs(part: string) {
  const context = useContext(TabsContext)
  if (!context) throw new Error(`<Tabs.${part}> must be rendered inside <Tabs>.`)
  return context
}

const tabSelector = '[role="tab"]'
const tabId = (base: string, value: string) => safeId(base, 'tab', value)
const panelId = (base: string, value: string) => safeId(base, 'panel', value)

// The tablist. It owns the keys (arrows by orientation, left and right swapped
// under RTL, Home and End, disabled tabs skipped) and the indicator, which
// follows the selected tab whenever the list or any tab changes size.
const TabsList = forwardRef<HTMLDivElement, TabsListProps>(function TabsList({ label, className, children, onKeyDown, ...rest }, ref) {
  const tabs = useTabs('List')
  const { orientation, requested, resolve, select } = tabs
  const list = useRef<HTMLDivElement>(null)
  const indicator = useRef<HTMLSpanElement>(null)
  const listRef = useMergedRefs(ref, list)
  const roving = useRovingFocus({
    orientation, selector: tabSelector,
    onMove: item => { if (item.dataset.value !== undefined) select(item.dataset.value) },
  })

  // The compound form only learns its tabs from the DOM: a value that names
  // none of them shows the first enabled tab instead.
  useIsomorphicLayoutEffect(() => {
    if (!list.current) return
    const items = Array.from(list.current.querySelectorAll<HTMLButtonElement>(tabSelector))
    const known = !items.length || items.some(item => item.dataset.value === requested)
    resolve(requested, known ? requested : items.find(item => !item.disabled)?.dataset.value)
  })

  // offsetLeft/offsetTop are layout values, so a transformed ancestor doesn't
  // skew them, and they're physical, like the indicator's CSS.
  useIsomorphicLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const measure = () => {
      const bar = indicator.current
      if (!bar) return
      const tab = Array.from(element.querySelectorAll<HTMLElement>(tabSelector)).find(item => item.getAttribute('aria-selected') === 'true')
      bar.style.setProperty('--x', `${tab?.offsetLeft ?? 0}px`)
      bar.style.setProperty('--y', `${tab?.offsetTop ?? 0}px`)
      bar.style.setProperty('--w', `${tab?.offsetWidth ?? 0}px`)
      bar.style.setProperty('--h', `${tab?.offsetHeight ?? 0}px`)
      // The first position lands without sliding in from the corner: flush it,
      // then let [data-ready] turn the transition on.
      if (tab && !bar.hasAttribute('data-ready')) {
        bar.getBoundingClientRect()
        bar.setAttribute('data-ready', '')
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    // The list for its own width, every tab for its label (a font landing, a
    // count changing), since a tab can grow without the list resizing.
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const tab of element.querySelectorAll(tabSelector)) observer.observe(tab)
    return () => observer.disconnect()
  })

  return <div aria-label={label ?? tabs.label} {...rest} ref={listRef} className={cx('sl-tablist', className)} role="tablist"
    aria-orientation={orientation} data-orientation={orientation}
    onKeyDown={event => { onKeyDown?.(event); roving.onKeyDown(event) }}>
    {children}
    <span ref={indicator} className="sl-tab-indicator" aria-hidden="true" />
  </div>
})

// One tab. Only the selected tab is in the tab order; a click selects it.
const TabsTab = forwardRef<HTMLButtonElement, TabsTabProps>(function TabsTab({ value, disabled, className, onClick, children, ...rest }, ref) {
  const tabs = useTabs('Tab')
  const selected = tabs.selected === value
  return <button type="button" {...rest} ref={ref} className={cx('sl-tab', className)} role="tab" id={tabId(tabs.base, value)}
    aria-selected={selected} aria-controls={tabs.panels.has(value) ? panelId(tabs.base, value) : undefined}
    tabIndex={selected ? 0 : -1} disabled={disabled} data-value={value} data-orientation={tabs.orientation}
    onClick={event => { onClick?.(event); if (!event.defaultPrevented) tabs.select(value) }}>
    {children}
  </button>
})

// One panel. Every panel stays mounted, so its state survives a tab switch;
// the unselected ones are `hidden`. It's in the tab order (pass tabIndex={-1}
// when it starts with something focusable).
const TabsPanel = forwardRef<HTMLDivElement, TabsPanelProps>(function TabsPanel({ value, tabIndex = 0, className, children, ...rest }, ref) {
  const tabs = useTabs('Panel')
  const { registerPanel } = tabs
  useIsomorphicLayoutEffect(() => registerPanel(value), [registerPanel, value])
  return <div {...rest} ref={ref} className={cx('sl-tabpanel', className)} role="tabpanel" tabIndex={tabIndex}
    id={panelId(tabs.base, value)} aria-labelledby={tabId(tabs.base, value)} hidden={tabs.selected !== value} data-orientation={tabs.orientation}>
    {children}
  </div>
})

// Tabs with automatic activation: the arrows select as they move, Home and End
// jump, an indicator slides to the selected tab and the panel animates in.
// Pass `items` for uniform tabs, or compose Tabs.List, Tabs.Tab and Tabs.Panel.
export const Tabs = Object.assign(forwardRef(function Tabs<T extends string>(
  { items, value, defaultValue, onValueChange, label, orientation = 'horizontal', className, children, ...rest }: TabsProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const base = useId()
  const firstEnabled = items?.find(item => !item.disabled)?.id
  const [current, setCurrent] = useControllableState<T | undefined>({
    value, defaultValue: defaultValue ?? firstEnabled, onChange: onValueChange as ((value: T | undefined) => void) | undefined,
  })
  // With items the fallback is known while rendering; the compound form gets
  // it from Tabs.List after the first render, before anything paints.
  const requested = items && !items.some(item => item.id === current) ? firstEnabled : current
  const [repair, setRepair] = useState<{ from: string | undefined; to: string | undefined }>()
  const selected = repair && repair.from === requested ? repair.to : requested
  const resolve = useCallback((from: string | undefined, to: string | undefined) => setRepair(previous =>
    from === to ? undefined : previous && previous.from === from && previous.to === to ? previous : { from, to }), [])

  const [panels, setPanels] = useState<ReadonlySet<string>>(() => new Set())
  const registerPanel = useCallback((panel: string) => {
    setPanels(previous => previous.has(panel) ? previous : new Set(previous).add(panel))
    return () => setPanels(previous => {
      if (!previous.has(panel)) return previous
      const next = new Set(previous)
      next.delete(panel)
      return next
    })
  }, [])

  const context: TabsContextValue = {
    base, orientation, label, requested, selected, resolve, panels, registerPanel,
    select: next => { if (next !== selected) setCurrent(next as T) },
  }
  return <TabsContext.Provider value={context}>
    <div ref={ref} className={cx('sl-tabs', className)} data-orientation={orientation} {...rest}>
      {items ? <>
        <TabsList>
          {items.map(item => <TabsTab key={item.id} value={item.id} disabled={item.disabled}>{item.label}</TabsTab>)}
        </TabsList>
        {items.map(item => <TabsPanel key={item.id} value={item.id}>{item.content}</TabsPanel>)}
      </> : children}
    </div>
  </TabsContext.Provider>
}) as <T extends string>(props: TabsProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null, {
  List: TabsList,
  Tab: TabsTab,
  Panel: TabsPanel,
})
