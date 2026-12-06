import { forwardRef, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { RefreshIcon } from '../icons'
import { safeId, useControllableState, useRovingFocus, useSlant } from '../internal'
import { Button, Input, Text } from '../primitives'
import { buddyAccents, buddyAccessories, buddyFaces, buddyPalette, buddySpec, seededBuddy, type AvatarCustomization } from './buddy'
import { PixelBuddy } from './PixelBuddy'

export type AvatarEditorProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The seed the buddy is drawn from (a user or session id): it sets the starting buddy and every preview's colours. */
  seed: string
  /** Shown under the preview: the person's or session's name. */
  name?: ReactNode
  /** The customization, controlled. Leave it out to let the editor keep its own. */
  value?: AvatarCustomization
  /**
   * The customization an uncontrolled editor starts from.
   * @default seededBuddy(seed)
   */
  defaultValue?: AvatarCustomization
  /** Called with the whole new customization on every change: a pick, a valid hex colour, the colour picker, Randomize. */
  onValueChange?: (value: AvatarCustomization) => void
  /**
   * The preview's width and height, in pixels.
   * @default 156
   */
  previewSize?: number
}

const hexColor = /^#[0-9a-f]{6}$/i
const pick = <T,>(values: readonly T[]) => values[Math.min(values.length - 1, Math.floor(Math.random() * values.length))]
const colorKey = (color: AvatarCustomization['color']) => color.kind === 'palette' ? color.id : color.fill.toUpperCase()
// Two customizations that draw the same choices; picking the checked option again reports nothing.
const same = (a: AvatarCustomization, b: AvatarCustomization) =>
  a.color.kind === b.color.kind && colorKey(a.color) === colorKey(b.color) && a.face === b.face && a.accent === b.accent && a.accessory === b.accessory

// The hop the preview makes when a pick or Randomize changes it: the hover
// hop from the stylesheet (sl-buddy-hop), played once.
const hop: Keyframe[] = [
  { transform: 'none' },
  { transform: 'translateY(3%) scale(1.12, .86)', offset: 0.18 },
  { transform: 'translateY(-18%) scale(.94, 1.08)', offset: 0.48 },
  { transform: 'translateY(0) scale(1.06, .94)', offset: 0.78 },
  { transform: 'none' },
]

type Choice<T extends string> = { id: T; name: string; avatar: AvatarCustomization }

// One choice group: a radiogroup named by its visible heading, whose options
// are small buddies wearing the choice. The arrows move and select (selection
// follows focus, Left and Right swap under RTL); Tab reaches only the checked
// option, or the first when none is.
function ChoiceGroup<T extends string>({ group, heading, seed, choices, checked, size, named, onPick, children }: {
  group: string
  heading: string
  seed: string
  choices: readonly Choice<T>[]
  checked: T | undefined
  size: number
  named: boolean
  onPick: (id: T) => void
  children?: ReactNode
}) {
  const headingId = safeId('sl-avatar-editor', useId(), group)
  const roving = useRovingFocus({ orientation: 'both', onMove: (_, index) => onPick(choices[index].id) })
  const tabStop = choices.find(choice => choice.id === checked) ?? choices[0]
  return <div className="sl-avatar-editor-group" data-group={group}>
    <Text variant="label" as="div" id={headingId} className="sl-avatar-editor-heading">{heading}</Text>
    <div role="radiogroup" aria-labelledby={headingId} className="sl-avatar-editor-choices" onKeyDown={roving.onKeyDown}>
      {choices.map(choice => <button key={choice.id} type="button" role="radio" data-roving-item="" className="sl-avatar-editor-choice"
        aria-checked={choice.id === checked} tabIndex={choice === tabStop ? 0 : -1}
        aria-label={named ? undefined : choice.name} title={named ? undefined : choice.name} onClick={() => onPick(choice.id)}>
        <PixelBuddy seed={seed} avatar={choice.avatar} size={size} />
        {named && <span className="sl-avatar-editor-choice-label">{choice.name}</span>}
      </button>)}
    </div>
    {children}
  </div>
}

// The pixel buddy editor: a large preview with the name and Randomize, then
// colour (with a custom colour), expression, accent and accessory. Ported
// from Hearth's Mekomi avatar editor. The ref and other attributes go on the root.
export const AvatarEditor = forwardRef<HTMLDivElement, AvatarEditorProps>(function AvatarEditor(
  { seed, name, value: valueProp, defaultValue, onValueChange, previewSize = 156, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  const [value, setValue] = useControllableState<AvatarCustomization>({
    value: valueProp, defaultValue: () => defaultValue ?? seededBuddy(seed), onChange: onValueChange,
  })
  const fill = buddySpec(seed, value).fill

  // The hex field's text while someone types it: kept here until it is a full
  // #RRGGBB, then committed. Null shows the committed fill. A pick, the colour
  // picker or Randomize clears it; so does a new fill from a controlled value
  // that no longer matches it.
  const [draft, setDraft] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const [seenFill, setSeenFill] = useState(fill)
  if (seenFill !== fill) {
    setSeenFill(fill)
    if (draft !== null && draft.toUpperCase() !== fill) setDraft(null)
  }
  const hex = draft ?? fill

  const preview = useRef<SVGSVGElement>(null)
  const jump = useRef<Animation | null>(null)
  // Only a running preview hops: on screen, not held, and motion allowed.
  const bounce = () => {
    const svg = preview.current
    const motion = svg?.querySelector<SVGGElement>('.sl-buddy-motion')
    if (!svg?.hasAttribute('data-running') || !motion || typeof motion.animate !== 'function') return
    const tokens = getComputedStyle(svg)
    jump.current?.cancel()
    jump.current = motion.animate(hop, {
      duration: Number.parseFloat(tokens.getPropertyValue('--sl-duration-slower')) || 600,
      easing: tokens.getPropertyValue('--sl-ease-out').trim() || 'ease-out',
    })
  }
  const change = (next: AvatarCustomization, hopping = true) => {
    setDraft(null)
    if (same(next, value)) return
    setValue(next)
    if (hopping) bounce()
  }
  const randomize = () => change({
    version: 1, color: { kind: 'palette', id: pick(buddyPalette).id }, face: pick(buddyFaces), accent: pick(buddyAccents), accessory: pick(buddyAccessories),
  })

  // Each option is the current buddy wearing that choice. The colour swatches
  // take a different face each, a small crowd; face and accent options leave the
  // accessory off so it hides nothing.
  const colors = buddyPalette.map((color, index): Choice<typeof color.id> => ({
    id: color.id, name: messages.buddyColors[color.id],
    avatar: { ...value, color: { kind: 'palette', id: color.id }, face: buddyFaces[index % buddyFaces.length] },
  }))
  const faces = buddyFaces.map(face => ({ id: face, name: messages.buddyFaces[face], avatar: { ...value, face, accessory: 'none' as const } }))
  const accents = buddyAccents.map(accent => ({ id: accent, name: messages.buddyAccents[accent], avatar: { ...value, accent, accessory: 'none' as const } }))
  const accessories = buddyAccessories.map(accessory => ({ id: accessory, name: messages.buddyAccessories[accessory], avatar: { ...value, accessory } }))
  const custom = value.color.kind === 'custom'

  return <div ref={ref} className={cx('sl-avatar-editor', className)} role="group" aria-label={messages.buddy} {...rest}>
    <div className="sl-avatar-editor-preview">
      <div className="sl-avatar-editor-stage"><PixelBuddy ref={preview} seed={seed} avatar={value} size={previewSize} /></div>
      {name !== undefined && <div className="sl-avatar-editor-name">{name}</div>}
      <Button size="sm" variant="ghost" className="sl-avatar-editor-randomize" onClick={randomize}><RefreshIcon />{messages.buddyRandomize}</Button>
    </div>
    <div className="sl-avatar-editor-controls">
      <ChoiceGroup group="color" heading={messages.buddyColor} seed={seed} choices={colors} size={36} named={false}
        checked={value.color.kind === 'palette' ? value.color.id : undefined} onPick={id => change({ ...value, color: { kind: 'palette', id } })}>
        <div className="sl-avatar-editor-custom" data-active={custom ? '' : undefined}>
          <label className="sl-avatar-editor-custom-label">
            <input type="color" className="sl-avatar-editor-color" value={fill.toLowerCase()}
              onChange={event => change({ ...value, color: { kind: 'custom', fill: event.target.value.toUpperCase() } }, false)} />
            <span>{messages.buddyCustomColor}</span>
          </label>
          <Input className="sl-avatar-editor-hex" mono value={hex} aria-label={messages.buddyHex} maxLength={7} spellCheck={false} autoComplete="off"
            invalid={draft !== null && !hexColor.test(draft) && !typing}
            onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}
            onKeyDown={event => { if (event.key === 'Escape' && draft !== null) { event.preventDefault(); setDraft(null) } }}
            onChange={event => {
              const text = event.target.value
              setDraft(text)
              const next: AvatarCustomization = { ...value, color: { kind: 'custom', fill: text.toUpperCase() } }
              if (hexColor.test(text) && !same(next, value)) setValue(next)
            }} />
        </div>
      </ChoiceGroup>
      <ChoiceGroup group="face" heading={messages.buddyExpression} seed={seed} choices={faces} size={40} named
        checked={value.face} onPick={face => change({ ...value, face })} />
      <ChoiceGroup group="accent" heading={messages.buddyAccent} seed={seed} choices={accents} size={40} named
        checked={value.accent} onPick={accent => change({ ...value, accent })} />
      <ChoiceGroup group="accessory" heading={messages.buddyAccessory} seed={seed} choices={accessories} size={40} named
        checked={value.accessory} onPick={accessory => change({ ...value, accessory })} />
    </div>
  </div>
})
