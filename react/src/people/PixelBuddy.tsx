import { forwardRef, useId, useRef, type CSSProperties, type SVGAttributes } from 'react'
import { cx } from '../cx'
import { safeId, useMergedRefs, useMotionGate } from '../internal'
import { buddySpec, type AvatarCustomization, type BuddyAccent, type BuddyAccessory, type BuddyFace } from './buddy'

export type PixelBuddyProps = Omit<SVGAttributes<SVGSVGElement>, 'width' | 'height'> & {
  /** What the buddy is drawn from: a user or session id, an email, any stable string. The same seed always draws the same buddy. */
  seed: string
  /** A saved customization (from AvatarEditor), which replaces the seeded colour, face, accent and accessory. */
  avatar?: AvatarCustomization
  /**
   * Width and height, in pixels.
   * @default 40
   */
  size?: number
  /**
   * `rest` stands still and hops when a mouse passes over it; `working` floats
   * and blinks, for someone busy: an agent thinking, a person typing.
   * @default 'rest'
   */
  motion?: 'rest' | 'working'
  /** Names the buddy for screen readers (`role="img"`). Omitted, it is decorative and `aria-hidden`. */
  label?: string
  /**
   * False holds the buddy still in its resting pose. It also rests off screen,
   * in a hidden tab and under reduced motion.
   * @default true
   */
  running?: boolean
}

// The body is a 100-unit rounded square leaning back 9°, which spans
// 100 + tan(9°)·100 ≈ 116 units across; the view box centres it in a square
// with 8 units of headroom (a beanie's pom-pom pokes above it; the svg lets it).
const edge = 116
const body = 'translate(0 8) skewX(9)'

// The accents' own colours: like the body fills, part of the buddy's identity
// palette rather than the theme, so a blushing buddy blushes the same in
// every theme. The ink-coloured parts read the palette's ink.
const blush = '#FF6F91', shine = '#FFFFFF', shade = '#000000'

// Where in its loops a buddy starts, 0–1, from its seed: a row of working
// buddies floats and blinks out of step. Deterministic, so the server's
// markup matches the client's.
function phase(seed: string) {
  let hash = 7
  for (let index = 0; index < seed.length; index++) hash = (Math.imul(hash, 31) + seed.charCodeAt(index)) >>> 0
  return (hash % 1000) / 1000
}

// The face, in body coordinates, so it leans with the body. Eyes that blink
// share the sl-buddy-eyes group; closed and curved eyes don't blink.
function Face({ face, ink }: { face: BuddyFace; ink: string }) {
  const line = { fill: 'none', stroke: ink, strokeWidth: 7, strokeLinecap: 'round' } as const
  switch (face) {
    case 'idle':
      return <g fill={ink} className="sl-buddy-eyes"><rect x="32" y="32" width="12" height="22" rx="6" /><rect x="58" y="32" width="12" height="22" rx="6" /></g>
    case 'happy':
      return <path d="M30 50q8-12 16 0M56 50q8-12 16 0" {...line} />
    case 'sleepy':
      return <path d="M31 47h14M57 47h14" {...line} />
    case 'glance':
      return <g fill={ink} className="sl-buddy-eyes"><rect x="40" y="26" width="12" height="20" rx="6" /><rect x="64" y="26" width="12" height="20" rx="6" /></g>
    case 'wink':
      return <><rect x="32" y="32" width="12" height="22" rx="6" fill={ink} className="sl-buddy-eyes" /><path d="M56 47q8-10 16 0" {...line} /></>
    case 'dots':
      return <><g fill={ink} className="sl-buddy-eyes"><circle cx="38" cy="42" r="7" /><circle cx="64" cy="42" r="7" /></g><path d="M41 63q10 8 20 0" {...line} strokeWidth={6} /></>
    case 'pixel':
      return <g fill={ink} className="sl-buddy-eyes"><rect x="29" y="34" width="17" height="17" rx="4" /><rect x="56" y="34" width="17" height="17" rx="4" /></g>
    case 'surprised':
      return <g fill={ink}><g className="sl-buddy-eyes"><rect x="32" y="28" width="12" height="20" rx="6" /><rect x="58" y="28" width="12" height="20" rx="6" /></g><circle cx="51" cy="67" r="6" /></g>
  }
}

// The accent under the face; `shade` is clipped to the body.
function Accent({ accent, ink, clip }: { accent: BuddyAccent; ink: string; clip: string }) {
  switch (accent) {
    case 'none':
      return null
    case 'blush':
      return <g fill={blush} fillOpacity={0.5}><rect x="18" y="58" width="16" height="9" rx="4.5" /><rect x="68" y="58" width="16" height="9" rx="4.5" /></g>
    case 'shine':
      return <rect x="72" y="12" width="13" height="13" rx="4" fill={shine} fillOpacity={0.45} />
    case 'freckles':
      return <g fill={ink} fillOpacity={0.35}>
        <circle cx="29" cy="63" r="2.6" /><circle cx="36" cy="67" r="2.6" /><circle cx="43" cy="63" r="2.6" />
        <circle cx="59" cy="63" r="2.6" /><circle cx="66" cy="67" r="2.6" /><circle cx="73" cy="63" r="2.6" />
      </g>
    case 'shade':
      return <rect y="74" width="100" height="26" fill={shade} fillOpacity={0.14} clipPath={`url(#${clip})`} />
  }
}

// What the buddy wears, drawn over the face in the body's lean.
function Accessory({ accessory, ink }: { accessory: BuddyAccessory; ink: string }) {
  switch (accessory) {
    case 'none':
      return null
    case 'glasses':
      return <g fill="none" stroke={ink} strokeWidth="4"><rect x="23" y="29" width="25" height="28" rx="9" /><rect x="54" y="29" width="25" height="28" rx="9" /><path d="M48 38h6M16 35h7M79 35h7" /></g>
    case 'headphones':
      return <g fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round"><path d="M15 44V34a36 36 0 0 1 72 0v10" /><path d="M15 40v22M87 40v22" strokeWidth="12" /></g>
    case 'cap':
      return <g fill={ink}><path d="M18 22a33 25 0 0 1 66 0z" /><rect x="13" y="20" width="78" height="9" rx="4" /></g>
    case 'beanie':
      return <g fill={ink}><path d="M20 17a31 24 0 0 1 62 0z" /><rect x="15" y="15" width="72" height="13" rx="6" /><circle cx="51" cy="-6" r="8" /></g>
  }
}

// A pixel buddy: the slanted pixel as a small character, one per seed, in an
// identity colour with a face, an accent and an accessory. Ported from
// Hearth's Mekomi avatars. The ref is the svg.
export const PixelBuddy = forwardRef<SVGSVGElement, PixelBuddyProps>(function PixelBuddy(
  { seed, avatar, size = 40, motion = 'rest', label, running: runningProp = true, className, style, ...rest }, ref,
) {
  const spec = buddySpec(seed, avatar)
  const own = useRef<SVGSVGElement>(null)
  const refs = useMergedRefs(ref, own)
  const { running } = useMotionGate(own, { paused: !runningProp })
  // Many buddies share a page (a list, the editor's options); each clip path needs its own id.
  const clip = safeId('sl-buddy', useId(), 'clip')
  // An image named by `label`, or hidden when decorative (written out rather
  // than spread from a11yLabel, so the linter can see the svg's name).
  return <svg ref={refs} className={cx('sl-buddy', className)} width={size} height={size} viewBox={`0 0 ${edge} ${edge}`}
    focusable="false" data-motion={motion} data-running={running ? '' : undefined}
    role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}
    style={{ '--sl-buddy-phase': phase(seed), ...style } as CSSProperties} {...rest}>
    {/* The ground under a working buddy: it shrinks as the buddy floats up. */}
    {motion === 'working' && <ellipse className="sl-buddy-ground" cx="66" cy="112" rx="32" ry="3.5" />}
    {/* CSS motion replaces an element's transform, so it moves a wrapper around the leaning body. */}
    <g className="sl-buddy-motion">
      <g transform={body}>
        {spec.accent === 'shade' && <defs><clipPath id={clip}><rect width="100" height="100" rx="26" /></clipPath></defs>}
        <rect className="sl-buddy-body" width="100" height="100" rx="26" fill={spec.fill} />
        {spec.accent !== 'none' && <g className="sl-buddy-accent" data-accent={spec.accent}><Accent accent={spec.accent} ink={spec.ink} clip={clip} /></g>}
        <g className="sl-buddy-face" data-face={spec.face}><Face face={spec.face} ink={spec.ink} /></g>
        {spec.accessory !== 'none' && <g className="sl-buddy-accessory" data-accessory={spec.accessory}><Accessory accessory={spec.accessory} ink={spec.ink} /></g>}
      </g>
    </g>
  </svg>
})
