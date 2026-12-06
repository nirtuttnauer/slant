import { forwardRef, useId, useMemo, useRef, useState, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { clamp, clampPercent, isRtl, safeId, useControllableState, useIsomorphicLayoutEffect, useRovingFocus, useSlant } from '../internal'
import type { Tone } from '../theme'

export type TracksClip = {
  /** The clip's id, unique across every track: what `selectedClip` and `onSelectedClipChange` carry. */
  id: string
  /** Where the clip starts, in seconds (or whatever unit `format` reads). */
  start: number
  /** Where the clip ends, in the same unit as `start`. */
  end: number
  /** The clip's visible text, truncated to fit the clip. */
  label: ReactNode
  /** The clip's name for screen readers when `label` isn't a string. */
  text?: string
  /** The clip's colour: its soft fill, hairline and pixel. Falls back to the track's tone, then neutral. */
  tone?: Tone
  /** Takes the clip out of clicks, selection and the arrow keys. */
  disabled?: boolean
}

export type TracksTrack = {
  /** The track's id, unique among the tracks. */
  id: string
  /** The track's name: shown in the header column, and the name of its group. */
  label: string
  /** The track's clips, in any order; they are laid out, and walked, by start time. */
  clips: readonly TracksClip[]
  /** The track's colour: the pixel by its name, and its clips' unless they set their own. */
  tone?: Tone
  /** A small icon before the track's name. */
  icon?: ReactNode
}

export type TracksProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The tracks, top to bottom, each with its clips. */
  tracks: readonly TracksTrack[]
  /** How long the timeline is, in the clips' unit (seconds by default). The playhead runs from 0 to here. */
  duration: number
  /** Where the playhead is, when controlled. */
  value?: number
  /** Where an uncontrolled playhead starts. */
  defaultValue?: number
  /** Called with the new time when the keys, a press on the ruler or a scrub move the playhead. */
  onValueChange?: (time: number) => void
  /** The selected clip's id, or null for none, when controlled. */
  selectedClip?: string | null
  /** The clip an uncontrolled timeline starts with selected. */
  defaultSelectedClip?: string | null
  /** Called with a clip's id when a click, Enter or Space selects another clip. */
  onSelectedClipChange?: (id: string | null) => void
  /** How far an arrow key moves the playhead. */
  step?: number
  /**
   * How far Shift with an arrow, PageUp and PageDown move the playhead.
   * @default duration / 10
   */
  largeStep?: number
  /**
   * Writes a time for the ruler, the readout, each clip's name and the playhead's value text.
   * @default m:ss
   */
  format?: (time: number) => string
  /**
   * The time between the ruler's labelled marks.
   * @default the first of 1, 2, 5, 10, 15, 30, 60, 120, 300… that gives at most 10 marks, and no more than fit about 48px apart
   */
  ticks?: number
  /**
   * The timeline's accessible name.
   * @default messages.tracks ("Tracks")
   */
  label?: string
  /**
   * The playhead slider's accessible name.
   * @default messages.playhead ("Playhead")
   */
  playheadLabel?: string
  /** `framed` sits in a hairline border with a radius; `plain` fills a Workbench region. */
  variant?: 'framed' | 'plain'
}

// The default format, m:ss: whole seconds, with minutes past an hour kept as minutes.
const minutesAndSeconds = (time: number) => {
  const whole = Math.max(0, Math.floor(time))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

// Steps that land on whole values, without the float noise of 0.1 + 0.2.
const tidy = (time: number) => Math.round(time * 1e9) / 1e9

// The ruler's default spacing: the first of these that gives at most ten
// marks (0 included), and no more than fit the ruler's width with room for
// their labels, doubling past an hour.
const tickSteps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600]
const tickGap = 48
function autoTicks(duration: number, width: number | null) {
  const most = width ? clamp(Math.floor(width / tickGap) + 1, 2, 10) : 10
  const fits = (every: number) => Math.floor(duration / every) + 1 <= most
  let every = tickSteps.find(fits)
  if (every === undefined) {
    every = tickSteps[tickSteps.length - 1]
    while (!fits(every)) every *= 2
  }
  return every
}

// The clip's name for its accessible name: `text`, a string label, or its id.
const nameOf = (clip: TracksClip) =>
  clip.text ?? (typeof clip.label === 'string' || typeof clip.label === 'number' ? String(clip.label) : clip.id)

// Tracks of clips under a ruler, with a playhead. The playhead is a slider
// (arrows step it, Shift and PageUp/PageDown take large steps, Home and End
// jump; Left and Right swap under RTL), and pressing or dragging on the ruler
// scrubs it. Clips are toggle buttons with one tab stop between them; the
// arrows walk them in order and a click, Enter or Space selects one. Every
// position is a percentage on a logical property, so the server's HTML is
// already laid out and the whole timeline mirrors under RTL.
export const Tracks = forwardRef<HTMLDivElement, TracksProps>(function Tracks({
  tracks, duration, value: valueProp, defaultValue = 0, onValueChange, selectedClip, defaultSelectedClip = null, onSelectedClipChange,
  step = 1, largeStep, format = minutesAndSeconds, ticks, label, playheadLabel, variant = 'framed', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const base = useId()
  const total = Number.isFinite(duration) && duration > 0 ? duration : 0
  const [rawTime, setTime] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const within = (time: number) => clamp(Number.isFinite(time) ? time : 0, 0, total)
  const time = within(rawTime)
  const [selected, setSelected] = useControllableState<string | null>({ value: selectedClip, defaultValue: defaultSelectedClip, onChange: onSelectedClipChange })
  // The clip that last had focus while focus is inside the clips: it holds the
  // tab stop then, so Shift+Tab leaves the group. Once focus leaves, the tab
  // stop goes back to the selected clip, else the first enabled one.
  const [active, setActive] = useState<string | null>(null)
  const scale = useRef<HTMLDivElement>(null)
  const playhead = useRef<HTMLDivElement>(null)
  const dragging = useRef<number | null>(null)
  const roving = useRovingFocus({ orientation: 'both' })
  // The scale's width, so the default ruler keeps its labels apart in a narrow
  // column. Unknown on the server, where the ruler allows ten marks.
  const [width, setWidth] = useState<number | null>(null)
  useIsomorphicLayoutEffect(() => {
    const element = scale.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () => setWidth(element.getBoundingClientRect().width || null)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const at = (time: number) => clampPercent(time, 0, total)
  const lanes = useMemo(() => tracks.map(track => ({ track, clips: [...track.clips].sort((a, b) => a.start - b.start) })), [tracks])
  const enabled = lanes.flatMap(lane => lane.clips).filter(clip => !clip.disabled)
  const tabStop = [active, selected].find(id => id != null && enabled.some(clip => clip.id === id)) ?? enabled[0]?.id

  // The ruler: labelled marks every `every`, and unlabelled ones between them.
  const every = ticks !== undefined && ticks > 0 && total / ticks <= 1000 ? ticks : autoTicks(total, width)
  const { marks, minors } = useMemo(() => {
    const marks: number[] = []
    for (let k = 0; k * every <= total + 1e-9; k++) marks.push(tidy(k * every))
    const parts = every % 5 === 0 ? 5 : 2
    const minors = marks.length > 40 ? [] : marks.flatMap(mark =>
      Array.from({ length: parts - 1 }, (_, index) => tidy(mark + (every * (index + 1)) / parts)).filter(minor => minor < total))
    return { marks, minors }
  }, [every, total])
  // A label too close to the end to fit after its mark sits before it instead.
  const atEnd = (mark: number) => mark > 0 && mark > total - every / 2

  const move = (to: (from: number) => number) => setTime(previous => tidy(within(to(within(previous)))))

  const onPlayheadKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const large = largeStep ?? total / 10
    const by = event.shiftKey ? large : step
    const forward = isRtl(event.currentTarget) ? -by : by
    const moves: Record<string, ((from: number) => number) | undefined> = {
      ArrowRight: from => from + forward,
      ArrowLeft: from => from - forward,
      ArrowUp: from => from + by,
      ArrowDown: from => from - by,
      PageUp: from => from + large,
      PageDown: from => from - large,
      Home: () => 0,
      End: () => total,
    }
    const to = moves[event.key]
    if (!to) return
    event.preventDefault()
    move(to)
  }

  // The time under the pointer, measured on the scale (the ruler minus its
  // padding), from the inline-start edge: the left, or the right under RTL.
  const timeAt = (clientX: number) => {
    const element = scale.current
    if (!element) return 0
    const rect = element.getBoundingClientRect()
    if (!rect.width) return 0
    const fraction = isRtl(element) ? (rect.right - clientX) / rect.width : (clientX - rect.left) / rect.width
    return clamp(fraction, 0, 1) * total
  }
  const onRulerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    // No text selection, and no focus from the press: the playhead takes it.
    event.preventDefault()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // A synthetic pointer (a test's) can't be captured; the scrub still works on the ruler.
    }
    dragging.current = event.pointerId
    setTime(timeAt(event.clientX))
    playhead.current?.focus({ preventScroll: true })
  }
  const onRulerPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === event.pointerId) setTime(timeAt(event.clientX))
  }
  const onRulerPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === event.pointerId) dragging.current = null
  }

  const onClipsBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(null)
  }

  return <div {...rest} ref={ref} className={cx('sl-tracks', className)} role="group" aria-label={label ?? messages.tracks} data-variant={variant}>
    {/* Hairlines under each labelled mark, behind the clips. */}
    <div className="sl-tracks-gridlines" aria-hidden="true">
      {marks.map(mark => <span key={mark} className="sl-tracks-gridline" style={{ insetInlineStart: `${at(mark)}%` }} />)}
    </div>
    <div className="sl-tracks-top">
      {/* The readout repeats the slider's value text, so it's hidden from screen readers. */}
      <div className="sl-tracks-time" aria-hidden="true">
        <span className="sl-tracks-now">{format(time)}</span>
        <span className="sl-tracks-total">{format(total)}</span>
      </div>
      <div className="sl-tracks-ruler" onPointerDown={onRulerPointerDown} onPointerMove={onRulerPointerMove}
        onPointerUp={onRulerPointerEnd} onPointerCancel={onRulerPointerEnd} onLostPointerCapture={onRulerPointerEnd}>
        <div ref={scale} className="sl-tracks-scale">
          <div className="sl-tracks-ticks" aria-hidden="true">
            {minors.map(minor => <span key={`minor-${minor}`} className="sl-tracks-tick" data-minor="" style={{ insetInlineStart: `${at(minor)}%` }} />)}
            {marks.map(mark => <span key={`mark-${mark}`} className="sl-tracks-tick" style={{ insetInlineStart: `${at(mark)}%` }} />)}
            {marks.map(mark => <span key={`label-${mark}`} className="sl-tracks-tick-label" data-end={atEnd(mark) ? '' : undefined}
              style={atEnd(mark) ? { insetInlineEnd: `${100 - at(mark)}%` } : { insetInlineStart: `${at(mark)}%` }}>{format(mark)}</span>)}
          </div>
          <div ref={playhead} className="sl-tracks-playhead" role="slider" tabIndex={0}
            aria-label={playheadLabel ?? messages.playhead} aria-orientation="horizontal"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={time}
            aria-valuetext={messages.timeOf(format(time), format(total))}
            style={{ insetInlineStart: `${at(time)}%` }} onKeyDown={onPlayheadKeyDown} />
        </div>
      </div>
    </div>
    {/* biome-ignore lint/a11y/noStaticElementInteractions: the clip buttons' arrow keys and blur bubble here, where one handler walks them all */}
    <div className="sl-tracks-body" onKeyDown={roving.onKeyDown} onBlur={onClipsBlur}>
      {lanes.map(({ track, clips }) => {
        const nameId = safeId(base, 'track', track.id)
        return <div key={track.id} className="sl-tracks-track" role="group" aria-labelledby={nameId}>
          <div className="sl-tracks-head">
            <span className="sl-tracks-pixel" data-tone={track.tone ?? 'neutral'} />
            {track.icon && <span className="sl-tracks-icon">{track.icon}</span>}
            <span id={nameId} className="sl-tracks-name">{track.label}</span>
          </div>
          <div className="sl-tracks-lane">
            <div className="sl-tracks-clips">
              {clips.map(clip => {
                const start = at(clip.start), end = at(clip.end)
                return <button key={clip.id} type="button" className="sl-tracks-clip" data-roving-item="" data-tone={clip.tone ?? track.tone ?? 'neutral'}
                  aria-label={messages.clipSpan(nameOf(clip), format(clip.start), format(clip.end))}
                  aria-pressed={selected === clip.id} tabIndex={clip.id === tabStop ? 0 : -1} disabled={clip.disabled}
                  style={{ insetInlineStart: `${start}%`, inlineSize: `${Math.max(0, end - start)}%` }}
                  onFocus={() => setActive(clip.id)} onClick={() => setSelected(clip.id)}>
                  <span className="sl-tracks-clip-pixel" />
                  <span className="sl-tracks-clip-label">{clip.label}</span>
                </button>
              })}
            </div>
          </div>
        </div>
      })}
    </div>
    {/* The playhead's line, from its handle down through every track. */}
    <div className="sl-tracks-overlay" aria-hidden="true">
      <span className="sl-tracks-line" style={{ insetInlineStart: `${at(time)}%` }} />
    </div>
  </div>
})
