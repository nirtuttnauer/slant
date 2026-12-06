import { forwardRef, useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { UserIcon } from '../icons'
import { safeId, useControllableState, useSlant } from '../internal'
import { VisuallyHidden } from '../primitives'

export type AvatarStatus = 'online' | 'away' | 'offline'
// One of the five tints, each a soft mix of --sl-chart-<n> with the surface.
type AvatarTint = 1 | 2 | 3 | 4 | 5
export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  /**
   * One or two letters shown in the circle.
   * @default the first letters of the first two words of `name`, uppercased
   */
  initials?: string
  /**
   * The person's name: the tooltip, and read by screen readers with the status
   * (`messages.presence`). Without one (or with an empty one) the avatar is the
   * unassigned placeholder: a dashed circle with a person glyph, named
   * `messages.unassigned`.
   */
  name?: string
  /** A photo URL. It covers the initials once it loads; if it fails to load, the initials stay. */
  src?: string
  /** Adds a presence pixel in the matching colour. */
  status?: AvatarStatus
  /** The diameter in pixels. */
  size?: number
  /**
   * A surface, an accent-tinted background, or `tint`: one of five tints picked
   * by the name, the same for that name everywhere (rendered as `data-tint`).
   * @default 'tint' when `tint` is given, else 'neutral'
   */
  tone?: 'neutral' | 'accent' | 'tint'
  /** Picks the tint (1 to 5) instead of the name's own, for `tone="tint"`. */
  tint?: 1 | 2 | 3 | 4 | 5
}

// "Ada Lovelace" gives "AL", "Juno" gives "J": the first letter (a whole code
// point, so an emoji or astral letter survives) of each of the first two words.
const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0] ?? '').join('').toUpperCase()

// A name's tint, 1 to 5: 32-bit FNV-1a over the code points of the trimmed
// name, mod 5, plus 1. Fixed, so a name keeps its tint across pages, reloads
// and releases ("Ada Lovelace" is always 2).
const tintOf = (name: string): AvatarTint => {
  let hash = 0x811c9dc5
  for (const char of name.trim()) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return (hash % 5 + 1) as AvatarTint
}

type ImageState = { src: string; status: 'loaded' | 'failed' }

// An avatar: a photo over its initials, with an optional presence pixel in
// the corner. Without a name, the dashed placeholder for nobody.
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { initials, name: given, src, status, size = 34, tone: toneProp, tint, className, style, ...rest }, ref,
) {
  const { messages } = useSlant()
  const name = given?.trim() ? given : ''
  const unassigned = !name
  const label = unassigned ? messages.unassigned : name
  const tone = toneProp ?? (tint !== undefined ? 'tint' : 'neutral')
  const shade = tone === 'tint' && !unassigned ? (tint ?? tintOf(name)) : undefined
  const image = useRef<HTMLImageElement>(null)
  // How the image settled, tagged with its src, so a new src starts over
  // (unsettled, initials showing) without a reset of its own.
  const [settled, setSettled] = useState<ImageState | null>(null)
  const state = src && settled?.src === src ? settled.status : undefined
  // The image can load, or fail, before hydration attaches onLoad and onError:
  // read where it stands on mount, and whenever the src changes.
  useEffect(() => {
    const element = image.current
    if (!src || !element?.complete) return
    setSettled({ src, status: element.naturalWidth > 0 ? 'loaded' : 'failed' })
  }, [src])
  return <span ref={ref} className={cx('sl-avatar', className)} data-tone={tone} data-tint={shade}
    data-unassigned={unassigned ? '' : undefined} data-loaded={state === 'loaded' ? '' : undefined} title={label}
    style={{ '--sl-avatar-size': `${size}px`, ...style } as CSSProperties} {...rest}>
    {unassigned
      ? <UserIcon className="sl-avatar-glyph" size={Math.max(10, Math.round(size * 0.5))} />
      : <span className="sl-avatar-initials" aria-hidden="true">{initials ?? initialsOf(name)}</span>}
    {src && state !== 'failed' && <img key={src} ref={image} className="sl-avatar-image" src={src} alt=""
      onLoad={() => setSettled({ src, status: 'loaded' })} onError={() => setSettled({ src, status: 'failed' })} />}
    {status && <span className="sl-avatar-status" data-status={status} aria-hidden="true" />}
    <VisuallyHidden>{status ? messages.presence(label, status) : label}</VisuallyHidden>
  </span>
})

export type AvatarPerson = {
  /** A stable key. */
  id: string
  /**
   * One or two letters shown in the circle.
   * @default derived from `name`, as on Avatar
   */
  initials?: string
  /** The person's name, for the tooltip and screen readers. */
  name: string
  /** A photo URL, over the initials once it loads. */
  src?: string
  /** Adds a presence pixel. */
  status?: AvatarStatus
}

export type AvatarStackProps = HTMLAttributes<HTMLUListElement> & {
  /** The people, in order: `{ id, name, initials?, src?, status? }`. Every third one takes the accent tone. */
  people: AvatarPerson[]
  /** The list's accessible name. */
  label: string
  /** How many avatars to show before the rest collapse into a "+N" bubble. All of them when omitted. */
  max?: number
  /**
   * Replaces the bubble's visible "+N". Screen readers hear `messages.more(hidden)` either way.
   * @default hidden => `+${hidden}`
   */
  overflow?: (hidden: number) => ReactNode
  /**
   * Makes the "+N" bubble a button that opens a list of everyone (avatar, name and
   * status) right after the stack. False keeps a static bubble.
   */
  expandable?: boolean
  /** Whether the full list is open. Pass it to control the stack; leave it out and it keeps its own state. */
  open?: boolean
  /** Whether the full list starts open when uncontrolled. */
  defaultOpen?: boolean
  /** Called with the requested state when the bubble is pressed. */
  onOpenChange?: (open: boolean) => void
}

const toneAt = (index: number) => index % 3 === 1 ? 'accent' : 'neutral'

// Overlapping avatars; every third one takes the accent tone. Past `max`, the
// rest collapse into a "+N" bubble, which (expandable) opens the full list as
// an inline disclosure: the stack's next sibling, so the ref, className and
// other attributes stay on the stack's <ul>.
export const AvatarStack = forwardRef<HTMLUListElement, AvatarStackProps>(function AvatarStack(
  { people, label, max, overflow, expandable = true, open: openProp, defaultOpen = false, onOpenChange, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const panelId = safeId(useId(), 'people')
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange })
  const shown = max !== undefined && people.length > max ? people.slice(0, max) : people
  const hidden = people.length - shown.length
  const opens = expandable && hidden > 0
  const bubble = <>
    <span className="sl-avatar-initials" aria-hidden="true">{overflow ? overflow(hidden) : `+${hidden}`}</span>
    <VisuallyHidden>{messages.more(hidden)}</VisuallyHidden>
  </>
  return <>
    <ul ref={ref} className={cx('sl-avatars', className)} aria-label={label} data-open={opens && open ? '' : undefined} {...rest}>
      {shown.map((person, index) => <li key={person.id} className="sl-avatars-item">
        <Avatar initials={person.initials} name={person.name} src={person.src} status={person.status} tone={toneAt(index)} />
      </li>)}
      {hidden > 0 && <li className="sl-avatars-item">
        {opens
          ? <button type="button" className="sl-avatar sl-avatars-more" data-tone="neutral" data-overflow=""
            aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>{bubble}</button>
          : <span className="sl-avatar" data-tone="neutral" data-overflow="">{bubble}</span>}
      </li>}
    </ul>
    {/* Everyone, one row each. Each avatar reads messages.presence; the visible
        name and status word beside it would only repeat that, so they're hidden. */}
    {opens && <ul id={panelId} className="sl-avatars-panel" hidden={!open}>
      {people.map((person, index) => <li key={person.id} className="sl-avatars-panel-item">
        <Avatar initials={person.initials} name={person.name} src={person.src} status={person.status} tone={toneAt(index)} size={26} />
        <span className="sl-avatars-panel-name" aria-hidden="true">{person.name}</span>
        {person.status && <span className="sl-avatars-panel-status" aria-hidden="true">{messages.presenceStatus(person.status)}</span>}
      </li>)}
    </ul>}
  </>
})
