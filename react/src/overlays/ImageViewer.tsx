import { forwardRef, useCallback, useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { ChevronLeftIcon, ChevronRightIcon, ImageIcon, MinusIcon, PlusIcon, XIcon } from '../icons'
import { clamp, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useSlant } from '../internal'
import { Button, VisuallyHidden } from '../primitives'
import { Dialog } from './Dialog'

export type ImageViewerImage = {
  /** The full-size image the viewer shows. */
  src: string
  /** What the image shows, read in its place: the thumbnail's name and the viewer image's alt text. */
  alt: string
  /** Shown under the image in the viewer, and the name of its figure. */
  caption?: ReactNode
  /** A smaller file for the gallery's thumbnail. Without it the thumbnail loads `src`. */
  thumbnail?: string
  /** The image's width in pixels, so the viewer can lay it out before it loads. */
  width?: number
  /** The image's height in pixels, with `width`. */
  height?: number
}

export type ImageViewerProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The images, in order. */
  images: readonly ImageViewerImage[]
  /** The index of the image the viewer shows. Pass it with onIndexChange to control it. */
  index?: number
  /** The image it starts on, when uncontrolled. */
  defaultIndex?: number
  /** Called with the new index when the viewer steps, or a thumbnail opens it at another image. */
  onIndexChange?: (index: number) => void
  /** Whether the viewer is open. Pass it with onOpenChange to control it; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the viewer starts open, when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the new state when a thumbnail opens the viewer, or Escape, the backdrop or the close button closes it. */
  onOpenChange?: (open: boolean) => void
  /** Shows the grid of thumbnails that open the viewer. Turn it off to open the viewer from your own trigger through `open`. */
  gallery?: boolean
  /**
   * The accessible name of the gallery and of the viewer.
   * @default messages.images ('Images')
   */
  label?: string
  /** The largest zoom, as a multiple of the size that fits the screen. */
  maxZoom?: number
}

type View = { index: number; zoom: number; x: number; y: number; gesture: boolean }
type Point = { x: number; y: number }
type Placement = { box: { left: number; top: number; width: number; height: number }; width: number; height: number }

// Fit: the whole image in the stage, unmoved. `index` ties a view to its
// image, so stepping to another one starts it at fit.
const fitted = (index: number): View => ({ index, zoom: 1, x: 0, y: 0, gesture: false })
const transformOf = ({ zoom, x, y }: { zoom: number; x: number; y: number }) => `translate(${x}px, ${y}px) scale(${zoom})`
const unclipped = 'inset(0px 0px round 0px)'

// The zoom steps the buttons and keys move through: fit, 1.5×, 2×, then
// whole steps up to the limit, which is always the last.
function zoomSteps(max: number) {
  const steps = [1, 1.5, 2]
  for (let step = 3; step < max; step++) steps.push(step)
  return [...steps.filter(step => step < max), max]
}

// Where the picture sits in the stage before any zoom: the img's layout box
// (offsets leave its transform out), and the size it is drawn at inside that
// box under object-fit: contain, centred.
function placement(img: HTMLImageElement, stage: HTMLElement, image: ImageViewerImage): Placement {
  const rect = stage.getBoundingClientRect()
  const box = { left: rect.left + stage.clientLeft + img.offsetLeft, top: rect.top + stage.clientTop + img.offsetTop, width: img.offsetWidth, height: img.offsetHeight }
  const naturalWidth = img.naturalWidth || image.width || 0, naturalHeight = img.naturalHeight || image.height || 0
  if (!naturalWidth || !naturalHeight) return { box, width: box.width, height: box.height }
  const scale = Math.min(box.width / naturalWidth, box.height / naturalHeight)
  return { box, width: naturalWidth * scale, height: naturalHeight * scale }
}

// The keyframe that lays the picture over a thumbnail: scaled to cover it,
// moved onto its centre, and clipped to its rounded square. The clip is in the
// img's own (unscaled) units, so the radius is divided by the scale.
function overThumbnail(place: Placement, thumb: DOMRect, radius: number) {
  const scale = Math.max(thumb.width / place.width, thumb.height / place.height)
  const x = thumb.left + thumb.width / 2 - (place.box.left + place.box.width / 2)
  const y = thumb.top + thumb.height / 2 - (place.box.top + place.box.height / 2)
  const insetX = (place.box.width - thumb.width / scale) / 2, insetY = (place.box.height - thumb.height / scale) / 2
  return { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${insetY}px ${insetX}px round ${radius / scale}px)` }
}

// The root's motion tokens, and whether the reader asked for less motion.
function motion(element: Element) {
  const style = getComputedStyle(element)
  const ms = (name: string, fallback: number) => {
    const value = style.getPropertyValue(name).trim(), number = Number.parseFloat(value)
    if (!Number.isFinite(number)) return fallback
    return value.endsWith('ms') || !value.endsWith('s') ? number : number * 1000
  }
  return {
    reduced: element.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    slow: ms('--sl-duration-slow', 300),
    base: ms('--sl-duration-base', 200),
    easing: style.getPropertyValue('--sl-ease-out').trim() || 'ease-out',
  }
}

// Runs a Web Animation on the img alone, never the dialog: a transform there
// would misplace the layers opened inside it. A browser without the API, or an
// easing it can't parse, gets no animation.
function play(img: HTMLImageElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
  if (typeof img.animate !== 'function') return null
  try { return img.animate(keyframes, options) } catch { return null }
}

// A gallery of thumbnails that opens a lightbox on Slant's Dialog: the image
// grows out of its thumbnail into the viewer, which steps through the images,
// zooms at the pointer and pans while zoomed, and shrinks back on closing. The
// ref and other attributes go on the root div, which holds the gallery and the
// viewer's <dialog>.
export const ImageViewer = forwardRef<HTMLDivElement, ImageViewerProps>(function ImageViewer({
  images, index: indexProp, defaultIndex = 0, onIndexChange, open: openProp, defaultOpen = false, onOpenChange,
  gallery = true, label, maxZoom = 4, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const [indexValue, setIndex] = useControllableState({ value: indexProp, defaultValue: defaultIndex, onChange: onIndexChange })
  const count = images.length
  const index = count ? clamp(Math.round(indexValue) || 0, 0, count - 1) : 0
  const image = images[index] as ImageViewerImage | undefined
  const name = label ?? messages.images
  // The caption names the figure (explicitly: not every tool reads a figcaption as its name).
  const captionId = safeId(useId(), 'caption')
  const limit = Math.max(1, maxZoom)
  const steps = zoomSteps(limit)

  // `shown` lags `open` while the image shrinks back on closing: the dialog
  // stays up until the animation ends, then closes and returns focus.
  const [shown, setShown] = useState(open)
  const visible = open || shown
  const closing = !open && shown

  const [stored, setStored] = useState<View>(() => fitted(-1))
  const view = stored.index === index ? stored : fitted(index)
  const zoomed = view.zoom > 1

  const dialogRef = useRef<HTMLDialogElement>(null)
  const figureRef = useRef<HTMLElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  // The stage in a ref for reading at once (it mounts in the same commit the
  // dialog opens in), and in state to bind its gesture listeners.
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [stageElement, setStageElement] = useState<HTMLDivElement | null>(null)
  const bindStage = useCallback((element: HTMLDivElement | null) => {
    stageRef.current = element
    setStageElement(element)
  }, [])
  const thumbs = useRef<(HTMLImageElement | null)[]>([])
  const flying = useRef<Animation | null>(null)

  // The thumbnail showing image `i`, with its corner radius, while it is on screen.
  const thumbnail = (i: number) => {
    const picture = thumbs.current[i]
    const win = picture?.ownerDocument.defaultView
    if (!gallery || !picture?.isConnected || !win) return null
    const rect = picture.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.right <= 0 || rect.top >= win.innerHeight || rect.left >= win.innerWidth) return null
    const frame = picture.parentElement
    return { rect, radius: frame ? Number.parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0 : 0 }
  }

  // Opening: the image grows from its thumbnail to its place in the stage, or
  // fades in when there is none on screen, or under reduced motion.
  const enter = () => {
    const img = imageRef.current, stage = stageRef.current, dialog = dialogRef.current
    if (!img || !stage || !dialog || !image) return null
    const { reduced, slow, base, easing } = motion(dialog)
    const end = { transform: transformOf(view), opacity: 1 }
    const thumb = reduced ? null : thumbnail(index)
    const place = placement(img, stage, image)
    if (thumb && place.width && place.height) {
      const animation = play(img, [{ ...overThumbnail(place, thumb.rect, thumb.radius), opacity: 1 }, { ...end, clipPath: unclipped }], { duration: slow, easing })
      // The stage stops clipping while the picture flies in from outside it.
      if (animation) {
        flying.current = animation
        dialog.dataset.entering = ''
        const landed = () => {
          if (flying.current !== animation) return
          flying.current = null
          delete dialog.dataset.entering
        }
        animation.finished.then(landed, landed)
      }
      return animation
    }
    return play(img, [{ opacity: 0, transform: reduced ? end.transform : 'translate(0px, 0px) scale(0.96)' }, end], { duration: base, easing })
  }

  // Closing: it shrinks from where it is (zoomed or not) back into its
  // thumbnail, or fades out. The stage stops clipping while it closes
  // (data-closing), so the picture can leave it.
  const exit = () => {
    const img = imageRef.current, stage = stageRef.current, dialog = dialogRef.current
    if (!img || !stage || !dialog || !image) return null
    const { reduced, base, easing } = motion(dialog)
    const start = { transform: transformOf(view), opacity: 1 }
    const thumb = reduced ? null : thumbnail(index)
    const place = placement(img, stage, image)
    if (thumb && place.width && place.height) {
      return play(img, [{ ...start, clipPath: unclipped }, { ...overThumbnail(place, thumb.rect, thumb.radius), opacity: 1 }], { duration: base, easing, fill: 'forwards' })
    }
    const end = reduced ? start.transform : transformOf({ ...view, zoom: view.zoom * 0.96 })
    return play(img, [start, { opacity: 0, transform: end }], { duration: base, easing, fill: 'forwards' })
  }
  const motions = useRef({ enter, exit })
  motions.current = { enter, exit }

  useIsomorphicLayoutEffect(() => {
    if (!open || !count) return
    // The dialog has just been shown (its own effect runs first), so the stage is laid out.
    setShown(true)
    const animation = motions.current.enter()
    return () => animation?.cancel()
  }, [open, count])

  useIsomorphicLayoutEffect(() => {
    if (open || !shown) return
    let done = false
    const finish = () => {
      if (done) return
      done = true
      setShown(false)
      setStored(fitted(-1))
    }
    const animation = motions.current.exit()
    if (!animation) { finish(); return }
    animation.finished.then(finish, () => {})
    // A hidden tab may hold the animation back; the dialog closes on time regardless.
    const timer = window.setTimeout(finish, (Number(animation.effect?.getTiming().duration) || 0) + 100)
    return () => {
      done = true
      window.clearTimeout(timer)
      animation.cancel()
    }
  }, [open, shown])

  // The neighbours load while this one is shown, so stepping finds them ready.
  const before = visible ? images[index - 1]?.src : undefined, after = visible ? images[index + 1]?.src : undefined
  useEffect(() => {
    for (const src of [before, after]) {
      if (!src) continue
      const preload = new Image()
      preload.decoding = 'async'
      preload.src = src
    }
  }, [before, after])

  const go = (next: number) => {
    if (next < 0 || next >= count || next === index) return
    setIndex(next)
  }

  // The picture's size at fit and the stage's, which bound the pan.
  const measure = () => {
    const img = imageRef.current, stage = stageRef.current
    if (!img || !stage || !image) return null
    const { width, height } = placement(img, stage, image)
    return { width, height, stageWidth: stage.clientWidth, stageHeight: stage.clientHeight }
  }
  type Size = NonNullable<ReturnType<typeof measure>>
  // Panned no further than keeps the stage covered: a picture narrower than the stage stays centred.
  const bounded = (next: View, size: Size): View => {
    const maxX = Math.max(0, (size.width * next.zoom - size.stageWidth) / 2), maxY = Math.max(0, (size.height * next.zoom - size.stageHeight) / 2)
    return { ...next, x: clamp(next.x, -maxX, maxX), y: clamp(next.y, -maxY, maxY) }
  }
  // Zooms keeping the point `at` (from the stage's centre) where it is on screen.
  const zoomTo = (target: (zoom: number) => number, at: Point = { x: 0, y: 0 }, gesture = false) => {
    const size = measure()
    if (!size) return
    setStored(previous => {
      const from = previous.index === index ? previous : fitted(index)
      const zoom = clamp(target(from.zoom), 1, limit)
      if (zoom === 1) return { ...fitted(index), gesture }
      const ratio = zoom / from.zoom
      return bounded({ index, zoom, x: at.x - (at.x - from.x) * ratio, y: at.y - (at.y - from.y) * ratio, gesture }, size)
    })
  }
  const panBy = (dx: number, dy: number, gesture: boolean) => {
    const size = measure()
    if (!size) return
    setStored(previous => {
      const from = previous.index === index ? previous : fitted(index)
      return from.zoom > 1 ? bounded({ ...from, x: from.x + dx, y: from.y + dy, gesture }, size) : from
    })
  }
  const zoomIn = () => zoomTo(zoom => steps.find(step => step > zoom + 0.001) ?? limit)
  const zoomOut = () => zoomTo(zoom => [...steps].reverse().find(step => step < zoom - 0.001) ?? 1)
  const fit = () => setStored(fitted(index))
  // A point from the stage's centre, where the picture's own centre sits.
  const pointer = (event: { clientX: number; clientY: number }): Point => {
    const rect = stageRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - (rect.left + rect.width / 2), y: event.clientY - (rect.top + rect.height / 2) } : { x: 0, y: 0 }
  }

  // The pointer on the stage: a double-click toggles fit and 2× there,
  // Ctrl/⌘+wheel (a trackpad pinch arrives as one) zooms there, and while
  // zoomed a drag or a plain wheel pans. Native listeners, as the wheel's
  // default (the page's own zoom) can only be refused by a non-passive one.
  const handlers = { zoomed, zoomTo, panBy, pointer, toggle: (at: Point) => zoomed ? fit() : zoomTo(() => Math.min(2, limit), at) }
  const gestures = useRef(handlers)
  gestures.current = handlers
  useEffect(() => {
    const stage = stageElement
    if (!stage) return
    let drag: { id: number; x: number; y: number } | null = null
    const wheel = (event: WheelEvent) => {
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        // A wheel notch is a fixed step; a pinch's small deltas follow the fingers.
        const delta = clamp(event.deltaY * unit, -25, 25)
        gestures.current.zoomTo(zoom => zoom * Math.exp(-delta / 100), gestures.current.pointer(event), true)
      } else if (gestures.current.zoomed) {
        event.preventDefault()
        gestures.current.panBy(-event.deltaX * unit, -event.deltaY * unit, true)
      }
    }
    const down = (event: PointerEvent) => {
      if (!gestures.current.zoomed || !event.isPrimary || event.button !== 0) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      stage.dataset.panning = ''
      // Throws for a pointer the browser doesn't track; the drag works without capture too.
      try { stage.setPointerCapture(event.pointerId) } catch { /* not capturable */ }
    }
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y
      drag.x = event.clientX
      drag.y = event.clientY
      gestures.current.panBy(dx, dy, true)
    }
    const up = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return
      drag = null
      delete stage.dataset.panning
    }
    const dblclick = (event: MouseEvent) => gestures.current.toggle(gestures.current.pointer(event))
    stage.addEventListener('wheel', wheel, { passive: false })
    stage.addEventListener('pointerdown', down)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerup', up)
    stage.addEventListener('pointercancel', up)
    stage.addEventListener('dblclick', dblclick)
    return () => {
      stage.removeEventListener('wheel', wheel)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', up)
      stage.removeEventListener('dblclick', dblclick)
      delete stage.dataset.panning
    }
  }, [stageElement])

  // Keys anywhere in the viewer. Escape is the Dialog's.
  const keydown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || closing) return
    const rtl = isRtl(event.currentTarget), stage = stageRef.current
    const step = stage ? Math.max(40, Math.round(Math.min(stage.clientWidth, stage.clientHeight) / 8)) : 40
    let handled = true
    switch (event.key) {
      // At fit the arrows step, in reading order; zoomed, they move the view that way.
      case 'ArrowLeft': if (zoomed) panBy(step, 0, false); else go(index + (rtl ? 1 : -1)); break
      case 'ArrowRight': if (zoomed) panBy(-step, 0, false); else go(index + (rtl ? -1 : 1)); break
      case 'ArrowUp': if (zoomed) panBy(0, step, false); else handled = false; break
      case 'ArrowDown': if (zoomed) panBy(0, -step, false); else handled = false; break
      case 'PageUp': go(index - 1); break
      case 'PageDown': go(index + 1); break
      case 'Home': go(0); break
      case 'End': go(count - 1); break
      case '+':
      case '=': zoomIn(); break
      case '-': zoomOut(); break
      case '0': fit(); break
      default: handled = false
    }
    if (handled) event.preventDefault()
  }

  // A thumbnail takes focus before opening (Safari doesn't focus a clicked
  // button), so the dialog returns focus to it on closing.
  const openAt = (next: number, thumb: HTMLButtonElement) => {
    thumb.focus()
    setIndex(next)
    setOpen(true)
  }

  // A ghost icon button that stays focusable while unavailable (aria-disabled),
  // so stepping to the last image doesn't drop focus out of the dialog.
  const tool = (name: string, icon: ReactNode, action: () => void, unavailable: boolean, extra?: string) =>
    <Button variant="ghost" icon aria-label={name} aria-disabled={unavailable || undefined} className={cx('sl-image-viewer-tool', extra)}
      onClick={() => { if (!unavailable) action() }}>{icon}</Button>

  const caption = image?.caption
  const hasCaption = caption != null && caption !== '' && caption !== false
  return <div ref={ref} className={cx('sl-image-viewer', className)} {...rest}>
    {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops the list role from a ul without list markers */}
    {gallery && <ul role="list" className="sl-image-viewer-gallery" aria-label={name}>
      {images.map((item, i) =>
        // biome-ignore lint/suspicious/noArrayIndexKey: a thumbnail is its position in the list
        <li key={i} className="sl-image-viewer-item">
          <button type="button" className="sl-image-viewer-thumb" aria-haspopup="dialog" data-viewing={visible && i === index ? '' : undefined}
            onClick={event => openAt(i, event.currentTarget)}>
            <img ref={element => { thumbs.current[i] = element }} className="sl-image-viewer-thumb-image" src={item.thumbnail ?? item.src} alt={item.alt}
              loading="lazy" decoding="async" draggable={false} />
          </button>
        </li>)}
    </ul>}
    <Dialog ref={dialogRef} className="sl-image-viewer-dialog" label={name} open={visible && count > 0} onOpenChange={setOpen}
      initialFocus={figureRef} onKeyDown={keydown} data-closing={closing ? '' : undefined}>
      {visible && image && <>
        <div className="sl-image-viewer-bar">
          <div className="sl-image-viewer-group">
            {count > 1 && <>
              {tool(messages.previousImage, <ChevronLeftIcon />, () => go(index - 1), index === 0, 'sl-image-viewer-step')}
              {tool(messages.nextImage, <ChevronRightIcon />, () => go(index + 1), index === count - 1, 'sl-image-viewer-step')}
              <p className="sl-image-viewer-position" aria-live="polite" aria-atomic="true">
                {messages.imagePosition(index, count)}{' '}<VisuallyHidden>{image.alt}</VisuallyHidden>
              </p>
            </>}
          </div>
          <div className="sl-image-viewer-group">
            {tool(messages.zoomOut, <MinusIcon />, zoomOut, !zoomed)}
            {tool(messages.zoomIn, <PlusIcon />, zoomIn, view.zoom >= limit)}
            {tool(messages.resetZoom, <ImageIcon />, fit, !zoomed)}
            <Dialog.Close variant="ghost" icon aria-label={messages.close} className="sl-image-viewer-tool"><XIcon /></Dialog.Close>
          </div>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the viewer's keys act on the image, so its figure takes focus on opening and keeps a tab stop */}
        <figure ref={figureRef} className="sl-image-viewer-figure" tabIndex={0} aria-labelledby={hasCaption ? captionId : undefined}>
          <div ref={bindStage} className="sl-image-viewer-stage" data-zoomed={zoomed ? '' : undefined} data-gesture={view.gesture ? '' : undefined}>
            <img key={image.src} ref={imageRef} className="sl-image-viewer-image" src={image.src} alt={image.alt} width={image.width} height={image.height}
              decoding="async" draggable={false} style={view.zoom !== 1 || view.x || view.y ? { transform: transformOf(view) } : undefined} />
          </div>
          {hasCaption && <figcaption id={captionId} className="sl-image-viewer-caption">{caption}</figcaption>}
        </figure>
      </>}
    </Dialog>
  </div>
})
