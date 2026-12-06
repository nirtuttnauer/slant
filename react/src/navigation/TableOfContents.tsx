import { forwardRef, useEffect, useId, useRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useSlant } from '../internal'

export type TableOfContentsEntry = {
  /** The id of the element the entry links to (`#id`) and watches. */
  id: string
  /** The link's text. */
  label: ReactNode
  /**
   * The entry's depth: 2 and 3 indent under the entry before them.
   * @default 1
   */
  level?: 1 | 2 | 3
}

export type TableOfContentsProps = Omit<HTMLAttributes<HTMLElement>, 'defaultValue'> & {
  /** The sections, in page order. Each links to the element whose id it carries. */
  items: readonly TableOfContentsEntry[]
  /** The current section's id, when controlled. */
  value?: string
  /**
   * The section marked current at first, when uncontrolled, until the page has been measured.
   * @default the first item's id
   */
  defaultValue?: string
  /** Called with a section's id when it becomes current, by scrolling or by a click on its link. */
  onValueChange?: (id: string) => void
  /**
   * The navigation's accessible name, also shown as a small heading over the links.
   * @default messages.onThisPage ("On this page")
   */
  label?: string
  /** Keeps `label` as the accessible name only, without the visible heading. */
  hideLabel?: boolean
  /**
   * The px a sticky header covers at the top of the scroll container. A section
   * is current once its top passes this line, plus a small margin. Where the page
   * lands a linked section lower (its `scroll-margin-top` plus the container's
   * `scroll-padding-top`), that lower line counts, so a clicked section stays current.
   */
  offset?: number
  /**
   * The scroll container the sections are in. Leave it out for the window;
   * `null` (a ref that isn't attached yet) waits for the element.
   */
  root?: HTMLElement | null
}

// How far past the line a section's top may sit and still count, for subpixel
// landings and zoom.
const slack = 8
// How long the scroll a click starts may keep the clicked section current while
// the page disagrees (a short last section the browser can't bring to the line).
// Each scroll event inside the window extends it, so a smooth scroll holds too.
const settle = 150

// The section the reader is in: the last one whose top is at or above the line,
// the last one at the very bottom of the scroll range, the first one before any.
// Undefined when none of the targets is in the document yet.
function currentSection(items: readonly TableOfContentsEntry[], doc: Document, root: HTMLElement | undefined, offset: number) {
  const view = doc.defaultView
  if (!view) return undefined
  const sections = items.flatMap(item => {
    const element = doc.getElementById(item.id)
    return element ? [{ id: item.id, element }] : []
  })
  if (!sections.length) return undefined
  const scroller = root ?? doc.scrollingElement ?? doc.documentElement
  const range = scroller.scrollHeight - scroller.clientHeight
  if (range > 1 && Math.ceil(scroller.scrollTop) >= range - 1) return sections[sections.length - 1].id
  // The top of the visible area: the viewport's, or the container's padding box.
  const top = root ? root.getBoundingClientRect().top + root.clientTop : 0
  const padding = Number.parseFloat(view.getComputedStyle(root ?? doc.documentElement).scrollPaddingTop) || 0
  let current = sections[0].id
  for (const { id, element } of sections) {
    const margin = Number.parseFloat(view.getComputedStyle(element).scrollMarginTop) || 0
    if (element.getBoundingClientRect().top - top <= Math.max(offset, padding + margin) + slack) current = id
  }
  return current
}

// A scroll-spy table of contents: links to the page's sections, with the one
// the reader is in marked `aria-current="location"` and a marker that slides
// along the rail to it. It follows the window, or `root`, on scroll and resize;
// a click marks its section at once and the browser does the scrolling. All the
// measuring happens in effects, so it renders on the server.
export const TableOfContents = forwardRef<HTMLElement, TableOfContentsProps>(function TableOfContents(
  { items, value, defaultValue, onValueChange, label, hideLabel = false, offset = 0, root, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const name = label ?? messages.onThisPage
  const labelId = safeId(useId(), 'toc-label')
  const nav = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const navRef = useMergedRefs(ref, nav)
  const [current, setCurrent] = useControllableState<string | undefined>({
    value, defaultValue: defaultValue ?? items[0]?.id, onChange: onValueChange as ((id: string | undefined) => void) | undefined,
  })
  // A click's section, held through the scroll it starts.
  const pin = useRef<{ id: string; time: number } | null>(null)
  const latest = useRef({ items, offset, setCurrent })
  latest.current = { items, offset, setCurrent }
  const ids = items.map(item => item.id).join('\n')

  // The spy: a passive scroll and resize listener, throttled to one measure a
  // frame, and a ResizeObserver for content that grows without a scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the items and offset are read through `latest`; a change to either measures again
  useEffect(() => {
    if (root === null) return
    const doc = nav.current?.ownerDocument ?? document
    const view = doc.defaultView ?? window
    let frame = 0
    const update = () => {
      frame = 0
      const { items: entries, offset: line, setCurrent: set } = latest.current
      const next = currentSection(entries, doc, root, line)
      if (next === undefined) return
      const held = pin.current
      if (held) {
        const now = performance.now()
        if (next !== held.id && now - held.time < settle) { held.time = now; return }
        pin.current = null
      }
      set(next)
    }
    const schedule = () => { if (!frame) frame = view.requestAnimationFrame(update) }
    const target: HTMLElement | Window = root ?? view
    target.addEventListener('scroll', schedule, { passive: true })
    view.addEventListener('resize', schedule, { passive: true })
    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule)
      observer.observe(doc.documentElement)
      if (root) {
        observer.observe(root)
        for (const child of Array.from(root.children)) observer.observe(child)
      }
    }
    update()
    return () => {
      target.removeEventListener('scroll', schedule)
      view.removeEventListener('resize', schedule)
      observer?.disconnect()
      if (frame) view.cancelAnimationFrame(frame)
    }
  }, [root, ids, offset])

  // The marker follows the current link, measured with offsetTop (a layout
  // value, so a transformed ancestor doesn't skew it), and again whenever the
  // list or a link changes size: a font landing, a label wrapping, the column
  // coming back from display: none.
  useIsomorphicLayoutEffect(() => {
    const element = nav.current
    if (!element) return
    const measure = () => {
      const bar = marker.current
      if (!bar) return
      const link = element.querySelector<HTMLElement>('.sl-toc-link[aria-current="location"]')
      bar.style.setProperty('--sl-toc-y', `${link?.offsetTop ?? 0}px`)
      bar.style.setProperty('--sl-toc-h', `${link?.offsetHeight ?? 0}px`)
      // The first position lands without sliding in from the top: flush it,
      // then let [data-ready] turn the transition on.
      if (link?.offsetHeight && !bar.hasAttribute('data-ready')) {
        bar.getBoundingClientRect()
        bar.setAttribute('data-ready', '')
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const link of Array.from(element.querySelectorAll('.sl-toc-link'))) observer.observe(link)
    return () => observer.disconnect()
  })

  const select = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    // A modified click opens the link elsewhere and leaves this page where it is.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    pin.current = { id, time: performance.now() }
    setCurrent(id)
  }

  return <nav aria-labelledby={hideLabel ? undefined : labelId} aria-label={hideLabel ? name : undefined} {...rest}
    ref={navRef} className={cx('sl-toc', className)}>
    {!hideLabel && <p id={labelId} className="sl-toc-label">{name}</p>}
    <ul className="sl-toc-list">
      {/* target="_self" keeps an in-page link in this document under a <base target>, as in Storybook's preview. */}
      {items.map(item => <li key={item.id} className="sl-toc-item">
        <a className="sl-toc-link" href={`#${item.id}`} target="_self" data-level={item.level ?? 1}
          aria-current={item.id === current ? 'location' : undefined} onClick={event => select(event, item.id)}>
          {item.label}
        </a>
      </li>)}
    </ul>
    <span ref={marker} className="sl-toc-marker" aria-hidden="true" />
  </nav>
})
