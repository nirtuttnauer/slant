import {
  createContext, forwardRef, useContext, useId, useState,
  type ForwardedRef, type HTMLAttributes, type ReactElement, type ReactNode, type RefAttributes,
} from 'react'
import { cx } from '../cx'
import { ChevronDownIcon } from '../icons'
import { safeId, useControllableState, useSlant } from '../internal'
import { Tabs } from '../navigation/Tabs'

export type InspectorPage<T extends string> = {
  /** The page's value: what `value`, `defaultValue` and `onValueChange` carry. */
  value: T
  /** The page's name: its rail icon's accessible name and tooltip, and its title unless `title` is given. */
  label: string
  /** The rail icon. It is decoration: the tab is named by `label`. */
  icon: ReactNode
  /** What the page shows under its title, usually `Inspector.Section`s of `Inspector.Row`s. */
  content: ReactNode
  /**
   * The heading at the top of the page.
   * @default label
   */
  title?: ReactNode
  /** Takes the page's icon out of clicks and arrow keys. */
  disabled?: boolean
}

export type InspectorProps<T extends string> = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The pages, in rail order. `T` is inferred from their values. */
  pages: readonly InspectorPage<T>[]
  /** The open page, when controlled. A value that names no page opens the first enabled one. */
  value?: T
  /**
   * The page open first, when uncontrolled.
   * @default the first enabled page
   */
  defaultValue?: T
  /** Called with the page's value when the user opens another page. */
  onValueChange?: (value: T) => void
  /**
   * The rail's accessible name.
   * @default messages.inspector ("Inspector")
   */
  label?: string
  /** The page title's heading level; section titles sit one level deeper. */
  headingLevel?: 2 | 3 | 4 | 5
  /** `framed` draws a hairline border and radius around a surface; `plain` has neither, to fill a region such as a Workbench side. */
  variant?: 'framed' | 'plain'
}

export type InspectorSectionProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The section's visible title, a heading one level under the page title (4 outside an Inspector). In a collapsible section it is the toggle's text. */
  title: ReactNode
  /** Controls at the end of the title row: a Switch that turns the section on, or a Reset button. */
  actions?: ReactNode
  /** Lets the title fold the section away: the heading holds a button with `aria-expanded`, and the body is hidden while closed. */
  collapsible?: boolean
  /** Whether a collapsible section is open. Pass it to control the section; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether a collapsible section starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the requested state when the title button is pressed. */
  onOpenChange?: (open: boolean) => void
}

export type InspectorRowProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** The setting's visible name, in the row's first column. */
  title: ReactNode
  /**
   * The id of the control the title names. With it the title is a `<label for>`,
   * which names the control for screen readers and focuses it on a click;
   * without it the title is plain text, so name the control yourself.
   */
  htmlFor?: string
  /** A short note under the control, in muted small text. */
  hint?: ReactNode
}

// A section's heading level: one under the page title inside an Inspector,
// 4 outside one.
const SectionLevel = createContext(4)

// A titled group of settings, with hairlines between sections. Collapsible,
// its title is a button that shows and hides the body.
const InspectorSection = forwardRef<HTMLDivElement, InspectorSectionProps>(function InspectorSection(
  { title, actions, collapsible = false, open: openProp, defaultOpen = true, onOpenChange, className, children, ...rest }, ref,
) {
  const level = useContext(SectionLevel)
  const base = useId()
  const titleId = safeId(base, 'title'), bodyId = safeId(base, 'body')
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  // Only a section the user has opened rises in: a page whose sections start
  // open already rises in as a whole.
  const [toggled, setToggled] = useState(false)
  return <div ref={ref} className={cx('sl-inspector-section', className)} role="group" aria-labelledby={titleId}
    data-collapsible={collapsible ? '' : undefined} data-open={collapsible && open ? '' : undefined} {...rest}>
    <div className="sl-inspector-section-head">
      <div id={titleId} className="sl-inspector-section-title" role="heading" aria-level={level}>
        {collapsible
          ? <button type="button" className="sl-inspector-section-toggle" aria-expanded={open} aria-controls={bodyId}
            onClick={() => { setToggled(true); setOpen(!open) }}>
            <ChevronDownIcon className="sl-inspector-chevron" size={14} />{title}
          </button>
          : title}
      </div>
      {actions !== undefined && <div className="sl-inspector-section-actions">{actions}</div>}
    </div>
    <div id={bodyId} className="sl-inspector-section-body" hidden={collapsible && !open} data-animate={toggled ? '' : undefined}>
      {children}
    </div>
  </div>
})

// One setting: its name in the first column, the control in the second, and
// an optional hint under the control.
const InspectorRow = forwardRef<HTMLDivElement, InspectorRowProps>(function InspectorRow(
  { title, htmlFor, hint, className, children, ...rest }, ref,
) {
  return <div ref={ref} className={cx('sl-inspector-row', className)} {...rest}>
    {htmlFor !== undefined
      ? <label className="sl-inspector-row-label" htmlFor={htmlFor}>{title}</label>
      : <span className="sl-inspector-row-label">{title}</span>}
    <div className="sl-inspector-row-control">{children}</div>
    {hint !== undefined && <div className="sl-inspector-row-hint">{hint}</div>}
  </div>
})

// The settings panel beside an editor's canvas: a rail of icons, each opening
// a page of titled sections. It is vertical Tabs underneath (the compound
// parts, with the inspector's classes), so the rail keeps Tabs' keys: Up and
// Down open the next page, Home and End jump, disabled pages are skipped.
// The ref, className, style and other attributes reach the root.
export const Inspector = Object.assign(forwardRef(function Inspector<T extends string>(
  { pages, value, defaultValue, onValueChange, label, headingLevel = 3, variant = 'framed', className, ...rest }: InspectorProps<T>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { messages } = useSlant()
  // Tabs' compound form learns its tabs from the DOM after the first render.
  // Naming a page that exists here as well means the server HTML already
  // shows one.
  const firstEnabled = pages.find(page => !page.disabled)?.value
  const known = (candidate: T | undefined) => candidate !== undefined && pages.some(page => page.value === candidate)
  return <SectionLevel.Provider value={headingLevel + 1}>
    <Tabs<T> {...rest} ref={ref} className={cx('sl-inspector', className)} orientation="vertical" data-variant={variant}
      value={value === undefined || known(value) ? value : firstEnabled}
      defaultValue={known(defaultValue) ? defaultValue : firstEnabled}
      onValueChange={onValueChange}>
      <Tabs.List label={label ?? messages.inspector} className="sl-inspector-rail">
        {pages.map(page => <Tabs.Tab key={page.value} value={page.value} disabled={page.disabled} className="sl-inspector-tab"
          aria-label={page.label} title={page.label}>{page.icon}</Tabs.Tab>)}
      </Tabs.List>
      {pages.map(page => <Tabs.Panel key={page.value} value={page.value} className="sl-inspector-page">
        <div className="sl-inspector-title" role="heading" aria-level={headingLevel}>{page.title ?? page.label}</div>
        <div className="sl-inspector-body">{page.content}</div>
      </Tabs.Panel>)}
    </Tabs>
  </SectionLevel.Provider>
}) as <T extends string>(props: InspectorProps<T> & RefAttributes<HTMLDivElement>) => ReactElement | null, {
  Section: InspectorSection,
  Row: InspectorRow,
})
