import {
  Children, createContext, forwardRef, isValidElement, useContext, useEffect, useId, useRef, useState,
  type CSSProperties, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode,
  type RefObject,
} from 'react'
import { cx } from '../cx'
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from '../icons'
import { clamp, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useMotionGate, useSlant } from '../internal'
import { Button } from '../primitives'

export type CarouselProps = Omit<HTMLAttributes<HTMLElement>, 'defaultValue' | 'onChange'> & {
  /**
   * The carousel's accessible name.
   * @default messages.carousel ("Carousel")
   */
  label?: string
  /** The first slide fully in view (0-based), when controlled. Changing it scrolls the track to that slide. */
  value?: number
  /** The first slide in view when uncontrolled (0-based). */
  defaultValue?: number
  /**
   * Called with the new index (0-based) when previous, next, an indicator, an
   * arrow key, the reader's own scrolling or autoplay brings another slide to the front.
   */
  onValueChange?: (index: number) => void
  /**
   * Moves on to the next position by itself, wrapping from the last to the
   * first: `true` every 5000 ms, or a number of milliseconds (0 or less is off).
   * It pauses while the pointer is over the carousel, while focus is inside it,
   * and while the page is hidden or the carousel off screen, and adds a
   * play/pause button as the carousel's first control.
   */
  autoplay?: boolean | number
  /** Whether autoplay is on, when controlled. A pause for the pointer, focus or a hidden page leaves it as it is. */
  playing?: boolean
  /**
   * Whether autoplay starts on, when uncontrolled. While the reader prefers
   * reduced motion it starts off, until they press play.
   * @default true
   */
  defaultPlaying?: boolean
  /** Called with the requested state when the play/pause button is pressed. */
  onPlayingChange?: (playing: boolean) => void
  /** How many slides are visible at once. A fraction, such as 1.2, lets the next slide peek in. */
  perView?: number
  /** Shows a row of buttons, one per position, that jump to a slide. */
  indicators?: boolean
  /** Next wraps from the last position to the first, and previous from the first to the last. */
  loop?: boolean
  /** The `Carousel.Slide`s. */
  children?: ReactNode
}

export type CarouselSlideProps = HTMLAttributes<HTMLDivElement>

type SlideContextValue = { index: number; count: number; inView: boolean }
const SlideContext = createContext<SlideContextValue | null>(null)

const slidesOf = (track: HTMLElement) => Array.from(track.querySelectorAll<HTMLElement>(':scope > .sl-carousel-slide'))

// Where a slide's start edge sits from the start of the track's scroll range,
// in px. offsetLeft is a layout value, so a transformed ancestor doesn't skew
// it; under RTL the start is the right edge, and the range runs leftward.
const startOf = (track: HTMLElement, slide: HTMLElement, rtl: boolean) =>
  rtl ? track.clientWidth - slide.offsetLeft - slide.offsetWidth : slide.offsetLeft

const reducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The interval autoplay waits between moves, in ms, or 0 for none.
const intervalOf = (autoplay: boolean | number) =>
  autoplay === true ? 5000 : typeof autoplay === 'number' && Number.isFinite(autoplay) && autoplay > 0 ? autoplay : 0

// What the motion gate watches when there's no autoplay: nothing, so a still
// carousel sets up no IntersectionObserver.
const unwatched: RefObject<Element | null> = { current: null }

// One slide: a named group ("2 of 5" unless the caller names it). Slides out
// of view are inert, so Tab, the virtual cursor and the live region only meet
// what can be seen. Its ref, className, style and other attributes go on the
// slide's div.
const CarouselSlide = forwardRef<HTMLDivElement, CarouselSlideProps>(function CarouselSlide({ className, ...rest }, ref) {
  const { messages } = useSlant()
  const slide = useContext(SlideContext)
  const element = useRef<HTMLDivElement>(null)
  const slideRef = useMergedRefs(ref, element)
  const hidden = slide ? !slide.inView : false
  // React 18 has no `inert` prop, so it's set on the element.
  useIsomorphicLayoutEffect(() => { if (element.current) element.current.inert = hidden }, [hidden])
  const named = rest['aria-label'] !== undefined || rest['aria-labelledby'] !== undefined
  return <div role="group" aria-roledescription={messages.slideRole}
    aria-label={slide && !named ? messages.slideOf(slide.index + 1, slide.count) : undefined}
    {...rest} ref={slideRef} className={cx('sl-carousel-slide', className)} />
})

// The APG carousel: a scroll-snap track of slides, previous and next buttons,
// indicators and, with autoplay, a play/pause button. The index follows the
// reader's own scrolling, and moving scrolls the track itself, never the page.
export const Carousel = Object.assign(forwardRef<HTMLElement, CarouselProps>(function Carousel({
  label, value, defaultValue = 0, onValueChange, perView = 1, indicators = true, loop = false,
  autoplay = false, playing, defaultPlaying = true, onPlayingChange,
  onPointerOver, onPointerLeave, onFocus, onBlur, className, style, children, ...rest
}, ref) {
  const { messages } = useSlant()
  const trackId = safeId(useId(), 'track')
  const root = useRef<HTMLElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const track = useRef<HTMLDivElement>(null)
  const previous = useRef<HTMLButtonElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const [state, setState] = useControllableState({ value, defaultValue, onChange: onValueChange })

  const slides = Children.toArray(children).filter(isValidElement)
  const count = slides.length
  const span = Number.isFinite(perView) ? Math.max(1, perView) : 1
  // The last index that can be first in view: with three per view, the third from the end.
  const maxIndex = Math.max(0, count - Math.floor(span))
  const index = clamp(Number.isFinite(state) ? Math.round(state) : 0, 0, maxIndex)
  const lastInView = index + Math.ceil(span) - 1
  const canGoBack = loop ? maxIndex > 0 : index > 0
  const canGoOn = loop ? maxIndex > 0 : index < maxIndex

  // The index the track shows, or is on its way to.
  const shown = useRef<number | null>(null)
  // True while a scroll we started runs, so its in-between positions aren't
  // reported; it clears once the track has been still for a moment.
  const settling = useRef(false)
  const idle = useRef(0)
  const still = useRef(0)
  const frame = useRef(0)
  // Where that scroll is headed, whether the track has moved since, when it
  // began, and whether it's the jump that finishes one cut short. It clears
  // when the track arrives, or when the reader scrolls it themselves: the
  // track then settles wherever they leave it.
  const aim = useRef<{ left: number; moved: boolean; since: number; finishing?: boolean } | null>(null)

  // The slide nearest the track's scroll position, among those that can be first.
  const nearest = (element: HTMLElement) => {
    const rtl = isRtl(element)
    const limit = Math.max(0, element.scrollWidth - element.clientWidth)
    const position = Math.abs(element.scrollLeft)
    let best = 0, distance = Number.POSITIVE_INFINITY
    slidesOf(element).slice(0, maxIndex + 1).forEach((slide, i) => {
      const gap = Math.abs(clamp(startOf(element, slide, rtl), 0, limit) - position)
      if (gap < distance) { best = i; distance = gap }
    })
    return best
  }

  const sync = () => {
    frame.current = 0
    const element = track.current
    if (!element || settling.current) return
    const found = nearest(element)
    shown.current = found
    setState(found)
  }

  const settle = () => {
    window.clearTimeout(idle.current)
    cancelAnimationFrame(still.current)
    idle.current = window.setTimeout(() => {
      // 150 ms without a scroll event doesn't prove the track is still: a
      // main thread held up by other work draws no frames, so it hears
      // nothing of a smooth scroll the compositor carries on with, and the
      // timer can fire the moment it's free. The next two frames bring in any
      // movement (their scroll event starts the wait again).
      still.current = requestAnimationFrame(() => { still.current = requestAnimationFrame(() => {
        const element = track.current, pending = aim.current
        if (element && pending && Math.abs(element.scrollLeft - pending.left) >= 1) {
          // A smooth scroll whose first frame a busy main thread holds back is
          // waited for (up to a second), not settled where the track still is:
          // that would undo the move, and the re-render can make scroll
          // snapping cancel the scroll altogether.
          if (!pending.moved && performance.now() - pending.since < 1000) {
            settle()
            return
          }
          // One that stopped short of its slide, or never began, jumps the rest
          // of the way, once. Stopping a scroll can leave the track a pixel or
          // two along, where the compositor had taken it before the main thread
          // heard.
          if (!pending.finishing) {
            aim.current = { left: pending.left, moved: false, since: performance.now(), finishing: true }
            settle()
            element.scrollTo({ left: pending.left, behavior: 'auto' })
            return
          }
        }
        aim.current = null
        settling.current = false
        sync()
      }) })
    }, 150)
  }

  // The latest handler, for the listener the effect below adds once.
  const onScroll = useRef(() => {})
  onScroll.current = () => {
    if (settling.current) {
      const element = track.current, pending = aim.current
      if (pending) {
        pending.moved = true
        // Arrived: whatever moves the track from here on isn't this scroll.
        if (element && Math.abs(element.scrollLeft - pending.left) < 1) aim.current = null
      }
      settle()
    }
    else if (!frame.current) frame.current = requestAnimationFrame(sync)
  }
  useEffect(() => {
    const element = track.current
    if (!element) return
    const listener = () => onScroll.current()
    const readerScrolls = () => { aim.current = null }
    const input = ['pointerdown', 'touchstart', 'wheel'] as const
    element.addEventListener('scroll', listener, { passive: true })
    for (const type of input) element.addEventListener(type, readerScrolls, { passive: true })
    return () => {
      element.removeEventListener('scroll', listener)
      for (const type of input) element.removeEventListener(type, readerScrolls)
      cancelAnimationFrame(frame.current)
      cancelAnimationFrame(still.current)
      window.clearTimeout(idle.current)
    }
  }, [])

  // Scrolls the track (only the track: scrollIntoView could move the page) so
  // the slide's start meets the track's. Smooth unless the reader asked for
  // reduced motion, checked now rather than once.
  const scrollTo = (target: number, smooth: boolean) => {
    shown.current = target
    const element = track.current
    const slide = element && slidesOf(element)[target]
    if (!element || !slide) return
    const rtl = isRtl(element)
    const start = clamp(startOf(element, slide, rtl), 0, Math.max(0, element.scrollWidth - element.clientWidth))
    const left = rtl ? -start : start
    // Already there needs no scroll, unless one of ours is still headed
    // elsewhere (a move undone before its first frame): scrolling to where
    // the track stands stops it.
    if (Math.abs(element.scrollLeft - left) < 1 && !(aim.current && Math.abs(aim.current.left - left) >= 1)) return
    settling.current = true
    aim.current = { left, moved: false, since: performance.now() }
    settle()
    element.scrollTo({ left, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' })
  }

  // The value scrolls the track: at once on mount, smoothly afterwards. A
  // value that came from the reader's own scrolling is already in view.
  const mounted = useRef(false)
  useIsomorphicLayoutEffect(() => {
    const smooth = mounted.current
    mounted.current = true
    if (shown.current !== index) scrollTo(index, smooth)
  }, [index])

  // A move from a focused slide keeps focus on the slide brought into view; a
  // focused arrow that reaches an end, and so disables itself, hands focus to
  // the other arrow rather than dropping it on the body.
  const refocus = useRef<'slide' | 'previous' | 'next' | null>(null)
  useIsomorphicLayoutEffect(() => {
    const target = refocus.current
    if (!target) return
    refocus.current = null
    if (target === 'slide') {
      if (track.current) slidesOf(track.current)[index]?.focus({ preventScroll: true })
      return
    }
    const active = document.activeElement
    if (active && active !== document.body && !(active as HTMLButtonElement).disabled) return
    ;(target === 'previous' ? previous : next).current?.focus()
  })

  // The index a move lands on: wrapped with `loop`, else held at the ends.
  const resolve = (target: number) =>
    loop && maxIndex > 0 ? (target > maxIndex ? 0 : target < 0 ? maxIndex : target) : clamp(target, 0, maxIndex)
  const go = (target: number) => { if (count) setState(resolve(target)) }
  const press = (step: -1 | 1) => (event: MouseEvent<HTMLButtonElement>) => {
    const target = resolve(index + step)
    const end = step < 0 ? target === 0 : target === maxIndex
    if (!loop && end && event.currentTarget === document.activeElement) refocus.current = step < 0 ? 'next' : 'previous'
    go(target)
  }

  // Left and Right on the track, or on a slide itself (not on a control
  // inside one), step through the slides; under RTL they swap.
  const onTrackKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const focused = event.target as HTMLElement
    const onSlide = focused.parentElement === event.currentTarget && focused.classList.contains('sl-carousel-slide')
    if (focused !== event.currentTarget && !onSlide) return
    event.preventDefault()
    const forward = (event.key === 'ArrowRight') !== isRtl(event.currentTarget)
    const target = resolve(index + (forward ? 1 : -1))
    if (onSlide && target !== index) refocus.current = 'slide'
    go(target)
  }

  // Autoplay. `on` is the reader's (or the parent's) choice; reduced motion
  // holds an uncontrolled carousel stopped until the reader presses play.
  const interval = intervalOf(autoplay)
  const rotation = useRef<HTMLButtonElement>(null)
  const controlled = playing !== undefined
  const [on, setOn] = useControllableState({ value: playing, defaultValue: defaultPlaying, onChange: onPlayingChange })
  const [held, setHeld] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const gate = useMotionGate(interval ? root : unwatched)
  const isPlaying = interval > 0 && (controlled ? on : on && !(gate.reduced && held))
  // Paused, without changing `on`, while the pointer is over it, focus is in
  // it, or it can't be seen. The first render (server and client) never rotates.
  const rotating = isPlaying && !hovered && !focused && gate.visible && gate.inView && maxIndex > 0

  // The next position after each interval, wrapping from the last to the
  // first. Every move (the reader's or its own) starts the wait over, and a
  // parent that holds a controlled value is asked again an interval later.
  useEffect(() => {
    if (!rotating) return
    let timer = 0
    const arm = () => {
      timer = window.setTimeout(() => { setState(index >= maxIndex ? 0 : index + 1); arm() }, interval)
    }
    arm()
    return () => window.clearTimeout(timer)
  }, [rotating, interval, index, maxIndex, setState])

  const toggle = () => {
    const next = !isPlaying
    setHeld(false)
    // Held by reduced motion, the state already says on: the press is still reported.
    if (!controlled && next === on) onPlayingChange?.(next)
    else setOn(next)
  }

  // The play/pause button neither hovers nor focuses the carousel into a
  // pause, so pressing play starts the rotation at once.
  const pointerOver = (event: PointerEvent<HTMLElement>) => {
    onPointerOver?.(event)
    setHovered(!rotation.current?.contains(event.target as Node))
  }
  const pointerLeave = (event: PointerEvent<HTMLElement>) => {
    onPointerLeave?.(event)
    setHovered(false)
  }
  const focus = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event)
    setFocused(event.target !== rotation.current)
  }
  const blur = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event)
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
  }

  const positions = Array.from({ length: maxIndex + 1 }, (_, i) => i)

  return <section aria-roledescription={messages.carouselRole} aria-label={label ?? messages.carousel} {...rest} ref={rootRef}
    className={cx('sl-carousel', className)} style={{ ...style, '--sl-carousel-per-view': span } as CSSProperties}
    data-autoplay={interval > 0 ? '' : undefined}
    onPointerOver={pointerOver} onPointerLeave={pointerLeave} onFocus={focus} onBlur={blur}>
    {/* With autoplay, the play/pause button is the first control in the tab
        order, as the APG asks; CSS draws it at the start of the controls row. */}
    {interval > 0 && <Button ref={rotation} variant="ghost" size="sm" icon className="sl-carousel-rotation"
      aria-label={isPlaying ? messages.stopRotation : messages.startRotation} aria-controls={trackId} onClick={toggle}>
      {isPlaying ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
    </Button>}
    {/* The live region announces a slide as it comes into view (and stops
        being inert); it's off while the carousel rotates by itself. */}
    <div ref={track} id={trackId} className="sl-carousel-track" tabIndex={0} aria-live={rotating ? 'off' : 'polite'} onKeyDown={onTrackKeyDown}>
      {slides.map((slide, i) => <SlideContext.Provider key={slide.key ?? i} value={{ index: i, count, inView: i >= index && i <= lastInView }}>
        {slide}
      </SlideContext.Provider>)}
    </div>
    <div className="sl-carousel-controls">
      {indicators && <div className="sl-carousel-indicators">
        {positions.map(i => <button key={i} type="button" className="sl-carousel-indicator" aria-label={messages.goToSlide(i + 1)}
          aria-controls={trackId} aria-current={i === index ? 'true' : undefined} onClick={() => go(i)} />)}
      </div>}
      {/* The chevrons point the reading direction's way: CSS mirrors them under RTL. */}
      <Button ref={previous} variant="secondary" size="sm" icon className="sl-carousel-arrow" data-direction="previous"
        aria-label={messages.previousSlide} aria-controls={trackId} disabled={!canGoBack} onClick={press(-1)}>
        <ChevronLeftIcon size={15} className="sl-carousel-chevron" />
      </Button>
      <Button ref={next} variant="secondary" size="sm" icon className="sl-carousel-arrow" data-direction="next"
        aria-label={messages.nextSlide} aria-controls={trackId} disabled={!canGoOn} onClick={press(1)}>
        <ChevronRightIcon size={15} className="sl-carousel-chevron" />
      </Button>
    </div>
  </section>
}), { Slide: CarouselSlide })
