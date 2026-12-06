import { forwardRef, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from 'react'
import { cx } from '../cx'
import { clamp, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useMergedRefs, useMotionGate, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives'
import type { Tone } from '../theme'
import { isLand } from './land'

export type PlanetMarker = {
  /** Identifies the marker; the selected marker's id is the globe's `value`. */
  id: string
  /** Latitude in degrees, north positive. */
  lat: number
  /** Longitude in degrees, east positive. */
  lon: number
  /** The marker's accessible name, also shown in its tooltip. */
  label: string
  /**
   * The marker's colour.
   * @default 'accent'
   */
  tone?: Tone
}

type Rotation = { lon: number; lat: number }

export type PlanetProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> & {
  /**
   * Places on the globe, each a button named by its label. A marker on the far
   * side is hidden, so it leaves the tab order until the globe turns it round.
   * @default []
   */
  markers?: readonly PlanetMarker[]
  /**
   * The point at the centre of the globe, in degrees. Pass it to control the
   * globe; leave it out to let the globe keep its own. The idle spin drifts the
   * view without reporting it, so pass `spin={false}` to show exactly this.
   */
  rotation?: { lon: number; lat: number }
  /**
   * Where an uncontrolled globe starts, and where Home turns it back to. It is
   * also the resting frame under reduced motion.
   * @default { lon: 10, lat: 20 }
   */
  defaultRotation?: { lon: number; lat: number }
  /** Called with the new rotation when the arrow keys, Home, a drag or a focused marker turns the globe. */
  onRotationChange?: (rotation: { lon: number; lat: number }) => void
  /** The selected marker's id, or null for none. Pass it to control the selection. */
  value?: string | null
  /**
   * The marker an uncontrolled globe starts with selected.
   * @default null
   */
  defaultValue?: string | null
  /** Called with a marker's id when a click, Enter or Space selects it. */
  onValueChange?: (id: string) => void
  /**
   * Turns the globe slowly (6° a second) while it runs, unless someone is
   * dragging it, hovering a marker or has focus inside it.
   * @default true
   */
  spin?: boolean
  /**
   * Degrees between rows of dots, from 1 to 10. Smaller draws a finer globe.
   * @default 3
   */
  resolution?: number
  /**
   * The diameter in pixels. The globe also shrinks to fit its container.
   * @default 320
   */
  size?: number
  /**
   * The globe's accessible name.
   * @default messages.globe
   */
  label?: string
  /**
   * False holds the spin, and turns jump instead of gliding. Off screen, in a
   * hidden tab or under reduced motion the globe holds anyway.
   * @default true
   */
  running?: boolean
}

const turnLon = 15, turnLat = 10, maxLat = 70
// Degrees of longitude a second.
const spinSpeed = 6
// The dots' sphere as a share of the disc, which keeps the rim clear.
const inset = 0.92
// Depth steps: dots fade and shrink toward the limb, one fill per step.
const bands = 8
const radians = Math.PI / 180
const tilt = Math.tan(9 * radians)
const none: readonly PlanetMarker[] = []

const wrap = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180
// The signed shortest turn from one longitude to another, −180 to 180.
const shortest = (from: number, to: number) => wrap(to - from)
const round = (value: number) => Math.round(value * 100) / 100 || 0
const tidy = ({ lon, lat }: Rotation): Rotation => ({ lon: round(wrap(lon)), lat: round(clamp(lat, -maxLat, maxLat)) })
const same = (a: Rotation, b: Rotation) => Math.abs(shortest(a.lon, b.lon)) < 1e-6 && Math.abs(a.lat - b.lat) < 1e-6
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

// The orthographic projection, centred on `view`: x right and y up, both −1
// to 1 across the disc, and depth (cos c) from 1 at the centre to 0 at the
// limb; below 0 the point is on the far side.
function project(lat: number, lon: number, view: Rotation) {
  const phi = lat * radians, phi0 = view.lat * radians, delta = (lon - view.lon) * radians
  const cosPhi = Math.cos(phi), sinPhi = Math.sin(phi), cosPhi0 = Math.cos(phi0), sinPhi0 = Math.sin(phi0), cosDelta = Math.cos(delta)
  return { x: cosPhi * Math.sin(delta), y: cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDelta, depth: sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDelta }
}

// The dots: rows `step` degrees apart, each row's count in proportion to the
// cosine of its latitude, so they sit evenly over the sphere and the poles
// don't bunch. Built once per resolution.
type Lattice = { step: number; count: number; sinLat: Float64Array; cosLat: Float64Array; lon: Float64Array; land: Uint8Array }
const lattices = new Map<number, Lattice>()
function latticeFor(resolution: number): Lattice {
  const cached = lattices.get(resolution)
  if (cached) return cached
  const rows = Math.max(4, Math.round(180 / resolution)), step = 180 / rows
  const points: [number, number][] = []
  for (let row = 0; row < rows; row++) {
    const lat = -90 + (row + 0.5) * step
    const count = Math.max(1, Math.round((360 / step) * Math.cos(lat * radians)))
    for (let index = 0; index < count; index++) points.push([lat, -180 + ((index + 0.5) / count) * 360])
  }
  const count = points.length
  const lattice: Lattice = { step, count, sinLat: new Float64Array(count), cosLat: new Float64Array(count), lon: new Float64Array(count), land: new Uint8Array(count) }
  points.forEach(([lat, lon], index) => {
    lattice.sinLat[index] = Math.sin(lat * radians)
    lattice.cosLat[index] = Math.cos(lat * radians)
    lattice.lon[index] = lon * radians
    lattice.land[index] = isLand(lat, lon) ? 1 : 0
  })
  lattices.set(resolution, lattice)
  return lattice
}

type Colors = { land: string; sea: string }
function readColors(element: Element): Colors {
  const style = getComputedStyle(element)
  const token = (name: string) => style.getPropertyValue(name).trim() || style.color
  return { land: token('--sl-accent'), sea: token('--sl-line') }
}

// The slowest motion token in milliseconds, for turns.
function slower(element: Element | null) {
  const text = element ? getComputedStyle(element).getPropertyValue('--sl-duration-slower').trim() : ''
  const value = Number.parseFloat(text)
  if (!Number.isFinite(value)) return 600
  return text.endsWith('ms') ? value : value * 1000
}

// Draws the near side's dots as slanted pixels: land in the accent, sea in the
// line colour and smaller, both fading and shrinking toward the limb. The
// whole canvas is skewed 9° once, and each dot's centre is shifted back by
// tan(9°)·y so the skew lands it where the projection put it.
function paint(canvas: HTMLCanvasElement, width: number, view: Rotation, lattice: Lattice, colors: Colors) {
  const ratio = window.devicePixelRatio || 1
  const pixels = Math.max(1, Math.round(width * ratio))
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels
  const context = canvas.getContext('2d')
  if (!context) return
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, pixels, pixels)
  const centre = width / 2, radius = centre * inset
  const spacing = radius * lattice.step * radians
  const phi0 = view.lat * radians, sinPhi0 = Math.sin(phi0), cosPhi0 = Math.cos(phi0), lambda0 = view.lon * radians
  const land = Array.from({ length: bands }, () => new Path2D())
  const sea = Array.from({ length: bands }, () => new Path2D())
  const rounded = 'roundRect' in Path2D.prototype
  for (let index = 0; index < lattice.count; index++) {
    const delta = lattice.lon[index] - lambda0, cosDelta = Math.cos(delta)
    const sinLat = lattice.sinLat[index], cosLat = lattice.cosLat[index]
    const depth = sinPhi0 * sinLat + cosPhi0 * cosLat * cosDelta
    if (depth <= 0.02) continue
    const x = centre + radius * cosLat * Math.sin(delta)
    const y = centre - radius * (cosPhi0 * sinLat - sinPhi0 * cosLat * cosDelta)
    const isGround = lattice.land[index] === 1
    const side = spacing * (isGround ? 0.6 : 0.28) * (0.42 + 0.58 * Math.sqrt(depth))
    const path = (isGround ? land : sea)[Math.min(bands - 1, Math.floor(depth * bands))]
    const left = x - tilt * y - side / 2, top = y - side / 2
    if (rounded) path.roundRect(left, top, side, side, side * 0.26)
    else path.rect(left, top, side, side)
  }
  context.setTransform(ratio, 0, ratio * tilt, ratio, 0, 0)
  for (let band = 0; band < bands; band++) {
    const depth = (band + 0.5) / bands
    context.globalAlpha = 0.4 + 0.6 * depth
    context.fillStyle = colors.sea
    context.fill(sea[band])
    context.globalAlpha = 0.28 + 0.72 * depth ** 0.8
    context.fillStyle = colors.land
    context.fill(land[band])
  }
  context.globalAlpha = 1
}

// The world in slanted-pixel dots on an orthographic globe: a group you turn
// with the arrow keys or a drag, with markers that are buttons. The dots are
// drawn on a canvas; the markers and their tooltip are elements placed over it.
//
// The drawing is physical, like BarChart's: a globe never mirrors, so markers
// sit by `left` and `top`, and only the arrow keys swap under RTL.
export const Planet = forwardRef<HTMLDivElement, PlanetProps>(function Planet({
  markers = none, rotation: rotationProp, defaultRotation = { lon: 10, lat: 20 }, onRotationChange, value: valueProp, defaultValue = null,
  onValueChange, spin = true, resolution = 3, size = 320, label, running = true, className, style,
  onKeyDown, onFocus, onBlur, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture, onClickCapture, ...rest
}, ref) {
  const { messages, theme } = useSlant()
  const root = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(ref, root)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tooltip = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const hintId = safeId('sl-planet', useId(), 'hint')

  const [rotation, setRotation] = useControllableState<Rotation>({ value: rotationProp, defaultValue: defaultRotation, onChange: onRotationChange })
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp, defaultValue, onChange: onValueChange as ((id: string | null) => void) | undefined,
  })
  const gate = useMotionGate(root, { paused: !running })
  const [dragging, setDragging] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const shown = hovered ?? focused ?? value
  const shownMarker = markers.find(marker => marker.id === shown)

  // What the drawing loop reads. The view is the rotation on screen: it
  // glides to each new `rotation`, and the spin drifts it on its own.
  const view = useRef<Rotation>({ lon: rotation.lon, lat: rotation.lat })
  const turn = useRef<{ from: Rotation; to: Rotation; start: number; duration: number } | null>(null)
  const colors = useRef<Colors | null>(null)
  const frame = useRef(0)
  const last = useRef(0)
  const animate = gate.running
  const spinning = spin && animate && !dragging && !focusWithin && hovered === null
  const live = useRef({ animate, spinning, dragging })
  live.current = { animate, spinning, dragging }
  const latest = useRef({ markers, resolution, shown })
  latest.current = { markers, resolution: clamp(Number.isFinite(resolution) ? resolution : 3, 1, 10), shown }

  // One frame: the dots, then each marker's place (hidden on the far side) and the tooltip.
  const draw = useCallback(() => {
    const element = root.current, surface = canvas.current
    if (!element || !surface) return
    const width = element.clientWidth
    if (!width) return
    colors.current ??= readColors(element)
    const { markers: places, resolution: step, shown: showing } = latest.current
    paint(surface, width, view.current, latticeFor(step), colors.current)
    for (const marker of places) {
      const button = buttons.current.get(marker.id)
      if (!button) continue
      const point = project(marker.lat, marker.lon, view.current)
      const visible = point.depth > 0
      // A focused marker that turns away hands focus back to the globe.
      if (!visible && button === document.activeElement) element.focus({ preventScroll: true })
      button.hidden = !visible
      button.style.left = `${(50 + 50 * inset * point.x).toFixed(2)}%`
      button.style.top = `${(50 - 50 * inset * point.y).toFixed(2)}%`
      button.style.setProperty('--sl-planet-depth', clamp(point.depth, 0, 1).toFixed(3))
    }
    const tip = tooltip.current
    if (tip) {
      const button = showing === null ? undefined : buttons.current.get(showing)
      tip.hidden = !button || button.hidden
      if (button && !button.hidden) {
        tip.style.left = button.style.left
        tip.style.top = button.style.top
      }
    }
  }, [])

  // The loop runs only while something moves: a turn gliding, or the spin.
  const tick = useCallback((now: number) => {
    frame.current = 0
    const elapsed = last.current ? Math.min(0.064, (now - last.current) / 1000) : 0
    last.current = now
    let more = false
    const glide = turn.current
    if (glide) {
      // A frame's timestamp can be a little older than the turn's start.
      const progress = clamp((now - glide.start) / glide.duration, 0, 1), eased = easeInOut(progress)
      view.current = progress >= 1 ? { ...glide.to } : {
        lon: wrap(glide.from.lon + shortest(glide.from.lon, glide.to.lon) * eased),
        lat: glide.from.lat + (glide.to.lat - glide.from.lat) * eased,
      }
      if (progress >= 1) turn.current = null
      more = true
    } else if (live.current.spinning) {
      view.current = { lon: wrap(view.current.lon + spinSpeed * elapsed), lat: view.current.lat }
      more = true
    }
    draw()
    if (more && live.current.animate) frame.current = requestAnimationFrame(tick)
  }, [draw])
  const kick = useCallback(() => {
    if (frame.current || !live.current.animate) return
    last.current = 0
    frame.current = requestAnimationFrame(tick)
  }, [tick])

  // A new rotation glides there, or jumps while dragging, paused, or under
  // reduced motion. Nothing happens when the globe is already heading there.
  const glideTo = useCallback((target: Rotation) => {
    if (same(turn.current?.to ?? view.current, target)) return
    if (live.current.animate && !live.current.dragging) {
      const from = { ...view.current }
      const phi1 = from.lat * radians, phi2 = target.lat * radians
      const cosDistance = Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(shortest(from.lon, target.lon) * radians)
      const distance = Math.acos(clamp(cosDistance, -1, 1)) / radians
      // Longer turns take longer: the slowest motion token, up to twice it.
      turn.current = { from, to: target, start: performance.now(), duration: slower(root.current) * (1 + Math.min(1, distance / 120)) }
      kick()
    } else {
      turn.current = null
      view.current = target
      draw()
    }
  }, [draw, kick])
  // Asks for a rotation. When it is already the rotation (the spin drifted
  // away from it, say), the globe just turns back to it.
  const request = (next: Rotation) => {
    if (same(next, rotation)) glideTo(next)
    else setRotation(next)
  }

  // Colours come from the tokens, so they are read again when the theme changes.
  useIsomorphicLayoutEffect(() => {
    colors.current = null
    draw()
  }, [theme, draw])

  // Redrawn at its new size; the loop stops for good on unmount.
  useEffect(() => {
    const element = root.current
    const observer = element && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (!frame.current) draw() }) : undefined
    if (element) observer?.observe(element)
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [draw])

  // The globe follows every new rotation, from the props or its own state.
  useIsomorphicLayoutEffect(() => {
    glideTo({ lon: rotation.lon, lat: clamp(rotation.lat, -90, 90) })
  }, [rotation.lon, rotation.lat, glideTo])

  // Stopped (off screen, hidden tab, paused, reduced motion): no frames at
  // all, and a turn in flight lands at once. Running, the spin starts the loop.
  useEffect(() => {
    if (!animate) {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      if (turn.current) {
        view.current = { ...turn.current.to }
        turn.current = null
        draw()
      }
      return
    }
    if (spinning) kick()
  }, [animate, spinning, draw, kick])

  // Markers, the resolution or the shown marker changed: draw them now.
  useIsomorphicLayoutEffect(() => { draw() }, [markers, resolution, shown, draw])

  // Arrow keys turn by 15° of longitude or 10° of latitude from wherever the
  // globe is heading; Home goes back to the default rotation.
  const turnBy = (event: KeyboardEvent<HTMLDivElement>) => {
    const base = turn.current?.to ?? view.current
    const east = isRtl(event.currentTarget) ? -turnLon : turnLon
    const moves: Record<string, Rotation | undefined> = {
      ArrowRight: { lon: base.lon + east, lat: base.lat },
      ArrowLeft: { lon: base.lon - east, lat: base.lat },
      ArrowUp: { lon: base.lon, lat: base.lat + turnLat },
      ArrowDown: { lon: base.lon, lat: base.lat - turnLat },
      Home: defaultRotation,
    }
    const next = moves[event.key]
    if (!next) return
    event.preventDefault()
    request(tidy(next))
  }

  // A drag turns the globe once the pointer has moved a few pixels, so a
  // click on a marker still selects it; a drag that ends on one does not.
  const drag = useRef<{ id: number; x: number; y: number; from: Rotation; moved: boolean } | null>(null)
  const swallowClick = useRef(false)
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    if (!current.moved) return
    swallowClick.current = true
    window.setTimeout(() => { swallowClick.current = false }, 0)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    live.current.dragging = false
    setDragging(false)
  }

  return <div ref={mergedRef} className={cx('sl-planet', className)}
    role="group" aria-roledescription="globe" aria-label={label ?? messages.globe} aria-describedby={hintId}
    // biome-ignore lint/a11y/noNoninteractiveTabindex: the globe is the tab stop the arrow keys turn
    tabIndex={0} data-running={animate ? '' : undefined} data-dragging={dragging ? '' : undefined}
    style={{ '--sl-planet-size': `${size}px`, ...style } as CSSProperties} {...rest}
    onKeyDown={event => {
      onKeyDown?.(event)
      if (!event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey) turnBy(event)
    }}
    onFocus={event => { onFocus?.(event); setFocusWithin(true) }}
    onBlur={event => {
      onBlur?.(event)
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false)
    }}
    onPointerDown={event => {
      onPointerDown?.(event)
      if (event.defaultPrevented || event.button !== 0 || !event.isPrimary) return
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...(turn.current?.to ?? view.current) }, moved: false }
    }}
    onPointerMove={event => {
      onPointerMove?.(event)
      const current = drag.current
      if (!current || current.id !== event.pointerId) return
      // The button came up somewhere this element never heard about.
      if (!event.buttons) { drag.current = null; return }
      const dx = event.clientX - current.x, dy = event.clientY - current.y
      if (!current.moved) {
        if (Math.hypot(dx, dy) < 4) return
        current.moved = true
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* a synthetic or finished pointer */ }
        live.current.dragging = true
        turn.current = null
        setDragging(true)
        setHovered(null)
      }
      // A drag across the radius turns the globe by one radian.
      const perPixel = 180 / (Math.PI * Math.max(1, (event.currentTarget.clientWidth / 2) * inset))
      request(tidy({ lon: current.from.lon - dx * perPixel, lat: current.from.lat + dy * perPixel }))
    }}
    onPointerUp={event => { onPointerUp?.(event); endDrag(event) }}
    onPointerCancel={event => { onPointerCancel?.(event); endDrag(event) }}
    onLostPointerCapture={event => { onLostPointerCapture?.(event); endDrag(event) }}
    onClickCapture={event => {
      onClickCapture?.(event)
      if (!swallowClick.current) return
      swallowClick.current = false
      event.preventDefault()
      event.stopPropagation()
    }}>
    {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas without tabindex is not focusable */}
    <canvas ref={canvas} className="sl-planet-dots" aria-hidden="true" />
    {/* Markers and the tooltip start hidden; the first frame places and shows them. */}
    {markers.map(marker => <button key={marker.id} type="button" className="sl-planet-marker" data-tone={marker.tone ?? 'accent'}
      aria-label={marker.label} aria-pressed={marker.id === value} hidden
      ref={element => { if (element) buttons.current.set(marker.id, element); else buttons.current.delete(marker.id) }}
      onClick={() => setValue(marker.id)}
      onFocus={() => { setFocused(marker.id); request(tidy({ lon: marker.lon, lat: marker.lat })) }}
      onBlur={() => setFocused(current => (current === marker.id ? null : current))}
      onPointerEnter={() => { if (!drag.current?.moved) setHovered(marker.id) }}
      onPointerLeave={() => setHovered(current => (current === marker.id ? null : current))} />)}
    <div ref={tooltip} className="sl-planet-tooltip" aria-hidden="true" hidden>{shownMarker?.label}</div>
    <VisuallyHidden id={hintId}>{messages.globeHint}</VisuallyHidden>
  </div>
})
