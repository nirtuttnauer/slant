import {
  createContext, forwardRef, useCallback, useContext, useId, useRef, useState,
  type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus, useSlant } from '../internal'
import type { Tone } from '../theme'

type ToolbarOrientation = 'horizontal' | 'vertical'

export type ToolbarItem = {
  /** What choosing the tool sets the toolbar's value to. */
  value: string
  /** The tool's name: its accessible name and its tooltip. */
  label: string
  /** The tool's icon, drawn in a square button. */
  icon?: ReactNode
  /**
   * The key that picks the tool, shown in the tooltip and given as
   * `aria-keyshortcuts`. The app listens for it; the toolbar doesn't.
   */
  shortcut?: string
  /** Greys the tool out; clicks and the arrow keys pass over it. */
  disabled?: boolean
}

export type ToolbarProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The toolbar's accessible name. */
  label: string
  /**
   * A row of items (Left and Right move, swapped under RTL) or a column
   * (Up and Down move).
   */
  orientation?: 'horizontal' | 'vertical'
  /** The chosen tool, when controlled. */
  value?: string
  /**
   * The tool chosen first, when uncontrolled.
   * @default the first enabled tool
   */
  defaultValue?: string
  /** Called with the tool's value when Enter, Space or a click chooses another tool. */
  onValueChange?: (value: string) => void
  /**
   * Shorthand for uniform tools: a `Toolbar.Tools` of these, rendered first,
   * before the children (actions, separators, more tools).
   */
  tools?: readonly ToolbarItem[]
  /** The items' height, and width when they hold only an icon, on the control scale. */
  size?: 'sm' | 'md'
  /**
   * `framed` sits on the surface with a hairline border; `floating` drops the
   * border for a shadow, to sit over a canvas.
   */
  variant?: 'framed' | 'floating'
}

export type ToolbarToolsProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * The radiogroup's accessible name.
   * @default messages.tools ("Tools")
   */
  label?: string
}

export type ToolbarToolProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'type'> & {
  /** What choosing the tool sets the toolbar's value to. */
  value: string
  /** The tool's name: its `aria-label` when it has no visible text, and its tooltip. */
  label: string
  /** The tool's icon. */
  icon?: ReactNode
  /** The key that picks the tool, shown in the tooltip and given as `aria-keyshortcuts`. */
  shortcut?: string
  /** Greys the tool out; clicks and the arrow keys pass over it. */
  disabled?: boolean
}

export type ToolbarButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The action's name: its `aria-label` when it has no visible text, and its tooltip. Icon-only buttons need it. */
  label?: string
  /** The action's icon. */
  icon?: ReactNode
  /** Colours the icon: `danger` for a destructive action, say. */
  tone?: Tone
  /** Makes the button a toggle: `aria-pressed`, and the pressed look while true. */
  pressed?: boolean
}

export type ToolbarSeparatorProps = HTMLAttributes<HTMLDivElement>

// Filled in while the items render, in document order (on the server too):
// the first enabled item, and the first enabled tool with its value. A fresh
// one per Toolbar render, so it answers "who comes first" without the DOM.
type Claims = { item?: string; tool?: string; value?: string }

type ToolbarContextValue = {
  orientation: ToolbarOrientation
  // The chosen tool's value, when it's known before the tools render: state,
  // `defaultValue`, or the first enabled tool in `tools`.
  value: string | undefined
  // The item holding the tab stop, when that's decided before the items render.
  stop: string | undefined
  claims: Claims
  select: (value: string) => void
  focused: (key: string) => void
  check: () => void
}

const ToolbarContext = createContext<ToolbarContextValue | null>(null)
function useToolbar(part: string) {
  const context = useContext(ToolbarContext)
  if (!context) throw new Error(`<Toolbar.${part}> must be rendered inside <Toolbar>.`)
  return context
}

const toolKey = (value: string) => `tool:${value}`
const hasContent = (children: ReactNode) => children !== undefined && children !== null && children !== false && children !== ''

// One item's place in the toolbar: it claims "first" while rendering, holds
// the tab stop when it's the remembered item (or, before any, the chosen tool
// or the first enabled item), and has the toolbar check the DOM after commit.
function useToolbarItem(part: string, key: string, disabled: boolean | undefined, tool?: string) {
  const toolbar = useToolbar(part)
  const { claims, check } = toolbar
  if (!disabled) {
    claims.item ??= key
    if (tool !== undefined && claims.tool === undefined) {
      claims.tool = key
      claims.value = tool
    }
  }
  useIsomorphicLayoutEffect(() => { check() })
  const stop = !disabled && (toolbar.stop !== undefined ? toolbar.stop === key : claims.item === key)
  return { toolbar, stop }
}

// The tools: a radiogroup with a pill that slides to the chosen tool, measured
// like Tabs' indicator. Until it has a first position the chosen tool draws
// its own pill, so the server's HTML already shows the choice.
const ToolbarTools = forwardRef<HTMLDivElement, ToolbarToolsProps>(function ToolbarTools({ label, className, children, ...rest }, ref) {
  const { orientation } = useToolbar('Tools')
  const { messages } = useSlant()
  const group = useRef<HTMLDivElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const groupRef = useMergedRefs(ref, group)

  // offsetLeft/offsetTop are layout values, so a transformed ancestor doesn't
  // skew them, and they're physical, like the pill's CSS.
  useIsomorphicLayoutEffect(() => {
    const element = group.current
    if (!element) return
    const own = () => Array.from(element.querySelectorAll<HTMLElement>('.sl-toolbar-tool'))
      .filter(tool => tool.closest('.sl-toolbar-tools') === element)
    const measure = () => {
      const bar = pill.current
      if (!bar) return
      const tool = own().find(item => item.getAttribute('aria-checked') === 'true')
      // No chosen tool here: hide the pill, and land without sliding next time.
      if (!tool) {
        bar.removeAttribute('data-ready')
        return
      }
      bar.style.setProperty('--x', `${tool.offsetLeft}px`)
      bar.style.setProperty('--y', `${tool.offsetTop}px`)
      bar.style.setProperty('--w', `${tool.offsetWidth}px`)
      bar.style.setProperty('--h', `${tool.offsetHeight}px`)
      // The first position lands without sliding in from the corner: flush it,
      // then let [data-ready] show the pill and turn the transition on.
      if (!bar.hasAttribute('data-ready')) {
        bar.getBoundingClientRect()
        bar.setAttribute('data-ready', '')
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    // The group for its own size, every tool for its label, since a tool can
    // grow without the group resizing.
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const tool of own()) observer.observe(tool)
    return () => observer.disconnect()
  })

  return <div aria-label={label ?? messages.tools} {...rest} ref={groupRef} className={cx('sl-toolbar-tools', className)}
    role="radiogroup" data-orientation={orientation}>
    <span ref={pill} className="sl-toolbar-pill" aria-hidden="true" />
    {children}
  </div>
})

// One tool: a radio. Enter, Space and a click choose it; the arrows only move
// focus, as in APG's toolbar.
const ToolbarTool = forwardRef<HTMLButtonElement, ToolbarToolProps>(function ToolbarTool({
  value, label, icon, shortcut, disabled, title, className, children, onClick, onFocus, ...rest
}, ref) {
  const key = toolKey(value)
  const { toolbar, stop } = useToolbarItem('Tool', key, disabled, value)
  const checked = toolbar.value !== undefined ? toolbar.value === value : toolbar.claims.tool === key
  const text = hasContent(children)
  return <button type="button" aria-label={text ? undefined : label} title={title ?? (shortcut ? `${label} (${shortcut})` : label)}
    aria-keyshortcuts={shortcut} {...rest} ref={ref} className={cx('sl-toolbar-item', 'sl-toolbar-tool', className)}
    role="radio" aria-checked={checked} tabIndex={stop ? 0 : -1} disabled={disabled}
    data-roving-item={key} data-text={text ? '' : undefined}
    onFocus={event => { onFocus?.(event); toolbar.focused(key) }}
    onClick={event => { onClick?.(event); if (!event.defaultPrevented) toolbar.select(value) }}>
    {icon !== undefined && <span className="sl-toolbar-icon">{icon}</span>}
    {text && <span className="sl-toolbar-text">{children}</span>}
  </button>
})

// One action. A `pressed` button is a toggle.
const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(function ToolbarButton({
  label, icon, tone, pressed, disabled, title, className, children, onFocus, ...rest
}, ref) {
  const key = `button:${useId()}`
  const { toolbar, stop } = useToolbarItem('Button', key, disabled)
  const text = hasContent(children)
  return <button type="button" aria-label={text ? undefined : label} title={title ?? label} aria-pressed={pressed}
    {...rest} ref={ref} className={cx('sl-toolbar-item', 'sl-toolbar-button', className)}
    tabIndex={stop ? 0 : -1} disabled={disabled} data-roving-item={key} data-tone={tone} data-text={text ? '' : undefined}
    onFocus={event => { onFocus?.(event); toolbar.focused(key) }}>
    {icon !== undefined && <span className="sl-toolbar-icon">{icon}</span>}
    {text && <span className="sl-toolbar-text">{children}</span>}
  </button>
})

// A hairline between sets of items, across the toolbar's direction.
const ToolbarSeparator = forwardRef<HTMLDivElement, ToolbarSeparatorProps>(function ToolbarSeparator({ className, ...rest }, ref) {
  const { orientation } = useToolbar('Separator')
  const across = orientation === 'horizontal' ? 'vertical' : 'horizontal'
  return <div {...rest} ref={ref} className={cx('sl-toolbar-separator', className)} role="separator"
    aria-orientation={across} data-orientation={across} />
})

// A toolbar: one tab stop for every tool and action in it, the arrows moving
// focus across them (Home and End jump, disabled items are skipped, the ends
// wrap), and one tool chosen at a time. Pass `tools` for uniform tools, or
// compose Toolbar.Tools, Toolbar.Tool, Toolbar.Button and Toolbar.Separator.
const ToolbarRoot = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar({
  label, orientation = 'horizontal', value: valueProp, defaultValue, onValueChange, tools, size = 'md', variant = 'framed',
  className, children, onKeyDown, ...rest
}, ref) {
  const [value, setValue] = useControllableState<string | undefined>({
    value: valueProp,
    defaultValue: () => defaultValue ?? tools?.find(tool => !tool.disabled)?.value,
    onChange: onValueChange as ((value: string | undefined) => void) | undefined,
  })
  // The last focused item: the tab stop once anything has had focus.
  const [focused, setFocused] = useState<string>()
  const latest = useRef(focused)
  latest.current = focused
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const roving = useRovingFocus({ orientation, selector: '[data-roving-item]' })

  // After every commit: exactly one item is the tab stop, and before anything
  // has had focus it's the chosen tool. The render gets this right on its own
  // when it can (the server's too); this repairs what only the DOM shows: the
  // remembered item gone or disabled, a chosen value that names no enabled
  // tool, an action before the tools when the default choice is implicit.
  const check = useCallback(() => {
    const element = root.current
    if (!element) return
    const items = Array.from(element.querySelectorAll<HTMLButtonElement>('.sl-toolbar-item'))
      .filter(item => item.closest('.sl-toolbar') === element)
    const enabled = items.filter(item => !item.disabled)
    const stops = items.filter(item => item.tabIndex === 0)
    const only = stops.length === 1 ? stops[0] : undefined
    const chosen = enabled.find(item => item.getAttribute('aria-checked') === 'true')
    const want = (latest.current === undefined ? chosen : undefined) ?? only ?? chosen ?? enabled[0]
    if (want && want !== only && want.dataset.rovingItem) setFocused(want.dataset.rovingItem)
  }, [])
  useIsomorphicLayoutEffect(() => { check() })

  const claims: Claims = {}
  // A value naming a disabled tool in `tools` can't hold the tab stop: the
  // first enabled item takes it.
  const usable = value !== undefined && !tools?.find(tool => tool.value === value)?.disabled
  const context: ToolbarContextValue = {
    orientation, value, claims, check,
    stop: focused ?? (usable ? toolKey(value) : undefined),
    // With no value yet, the first enabled tool is the implicit choice:
    // choosing it again isn't a change.
    select: next => { if (next !== (value ?? claims.value)) setValue(next) },
    focused: setFocused,
  }

  return <ToolbarContext.Provider value={context}>
    <div {...rest} ref={rootRef} className={cx('sl-toolbar', className)} role="toolbar" aria-label={label}
      aria-orientation={orientation} data-orientation={orientation} data-size={size} data-variant={variant}
      onKeyDown={event => {
        onKeyDown?.(event)
        // Only keys pressed on an item: a field inside keeps its arrows.
        if ((event.target as Element).closest('.sl-toolbar-item')) roving.onKeyDown(event)
      }}>
      {tools && <ToolbarTools>
        {tools.map(tool => <ToolbarTool key={tool.value} value={tool.value} label={tool.label} icon={tool.icon}
          shortcut={tool.shortcut} disabled={tool.disabled} />)}
      </ToolbarTools>}
      {children}
    </div>
  </ToolbarContext.Provider>
})

export const Toolbar = Object.assign(ToolbarRoot, {
  Tools: ToolbarTools,
  Tool: ToolbarTool,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
})
