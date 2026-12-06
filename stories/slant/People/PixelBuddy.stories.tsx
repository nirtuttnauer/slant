import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PixelBuddy, Row, buddyAccents, buddyAccessories, buddyFaces, buddyPalette, seededBuddy, type AvatarCustomization } from '@tutn/slant'
import { expect, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// WCAG 2 relative luminance and contrast, worked out here rather than taken
// from the package, so the palette is checked independently.
function luminance(hex: string) {
  const channel = (offset: number) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

// Makes (prefers-reduced-motion: reduce) match for the story; the returned
// cleanup puts the real matchMedia back.
function reduceMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query.includes('prefers-reduced-motion: reduce')
    ? {
      matches: true, media: query, onchange: null, dispatchEvent: () => false,
      addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined,
    } as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}

const buddy = (avatar: Partial<AvatarCustomization>): AvatarCustomization =>
  ({ version: 1, color: { kind: 'palette', id: 'teal' }, face: 'idle', accent: 'none', accessory: 'none', ...avatar })
const part = (svg: Element, selector: string) => svg.querySelector(selector) as SVGElement
const animation = (svg: Element, selector: string) => getComputedStyle(part(svg, selector)).animationName
// The drawing alone: the leaning body and what is on it, with the clip id made generic.
const drawing = (svg: Element) => part(svg, '.sl-buddy-motion').outerHTML.replace(/sl-buddy-[\w-]+-clip/g, 'clip')

const meta = {
  title: 'Slant/People/PixelBuddy',
  component: PixelBuddy,
  tags: ['slant'],
  ...slantStory,
  args: { seed: 'ada@tutn.io', size: 64, motion: 'rest', label: 'Ada' },
} satisfies Meta<typeof PixelBuddy>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Working: Story = { args: { seed: 'session-42', motion: 'working', label: 'Assistant, working' } }

const team = ['Ada K.', 'Milo L.', 'Juno R.', 'Tal S.', 'Omer B.', 'Noa P.', 'session-42', 'x']
export const Crowd: Story = {
  render: () => <Row gap={12}>{team.map(seed => <PixelBuddy key={seed} seed={seed} size={44} />)}</Row>,
}

// The same seed draws the same svg, clip path and all (only its id differs),
// matching seededBuddy; another seed draws another buddy.
export const SameSeed: Story = {
  name: 'Same seed, same buddy',
  render: () => <Row gap={12}>
    <PixelBuddy seed="Milo L." label="First" />
    <PixelBuddy seed="Milo L." label="Second" />
    <PixelBuddy seed="Juno R." label="Other" />
  </Row>,
  play: async ({ canvasElement }) => {
    const svg = (name: string) => within(canvasElement).getByRole('img', { name })
    const markup = (element: Element) => element.outerHTML
      .replace(/ aria-label="[^"]*"/, '').replace(/ data-running=""/, '').replace(/sl-buddy-[\w-]+-clip/g, 'clip')
    await expect(markup(svg('First'))).toBe(markup(svg('Second')))
    await expect(drawing(svg('First'))).not.toBe(drawing(svg('Other')))
    // Two shaded buddies: each clip path has its own id, and each body uses its own.
    const clips = [svg('First'), svg('Second')].map(element => element.querySelector('clipPath')?.id)
    await expect(clips[0]).toBeTruthy()
    await expect(clips[0]).not.toBe(clips[1])
    await expect(part(svg('First'), '[data-accent="shade"] rect')).toHaveAttribute('clip-path', `url(#${clips[0]})`)
    // What is drawn is what seededBuddy says.
    const seeded = seededBuddy('Milo L.')
    const fill = buddyPalette.find(color => seeded.color.kind === 'palette' && color.id === seeded.color.id)?.fill
    await expect(part(svg('First'), '.sl-buddy-body')).toHaveAttribute('fill', fill)
    await expect(part(svg('First'), '.sl-buddy-face')).toHaveAttribute('data-face', seeded.face)
    await expect(part(svg('First'), '.sl-buddy-accent')).toHaveAttribute('data-accent', seeded.accent)
  },
}

// A customization replaces everything the seed would choose: two seeds wearing
// the same customization draw the same buddy.
const dressed = buddy({ color: { kind: 'palette', id: 'night' }, face: 'wink', accent: 'blush', accessory: 'cap' })
export const Customized: Story = {
  render: () => <Row gap={12}>
    <PixelBuddy seed="ada@tutn.io" avatar={dressed} size={64} label="Ada" />
    <PixelBuddy seed="milo@tutn.io" avatar={dressed} size={64} label="Milo" />
  </Row>,
  play: async ({ canvasElement }) => {
    const ada = within(canvasElement).getByRole('img', { name: 'Ada' })
    await expect(part(ada, '.sl-buddy-body')).toHaveAttribute('fill', '#3B3D48')
    await expect(part(ada, '.sl-buddy-face')).toHaveAttribute('data-face', 'wink')
    await expect(part(ada, '.sl-buddy-accent')).toHaveAttribute('data-accent', 'blush')
    await expect(part(ada, '.sl-buddy-accessory')).toHaveAttribute('data-accessory', 'cap')
    await expect(part(ada, '.sl-buddy-eyes')).toHaveAttribute('fill', '#F197AC')
    await expect(drawing(ada)).toBe(drawing(within(canvasElement).getByRole('img', { name: 'Milo' })))
  },
}

// Every palette ink keeps at least 3:1 on its fill, and the buddy draws with exactly those two.
export const PaletteContrast: Story = {
  name: 'Palette contrast',
  render: () => <Row gap={10}>
    {buddyPalette.map(color => <PixelBuddy key={color.id} seed="palette" avatar={buddy({ color: { kind: 'palette', id: color.id } })} label={color.id} />)}
  </Row>,
  play: async ({ canvasElement }) => {
    await expect(buddyPalette).toHaveLength(10)
    for (const color of buddyPalette) {
      await expect(contrast(color.fill, color.ink)).toBeGreaterThanOrEqual(3)
      const svg = within(canvasElement).getByRole('img', { name: color.id })
      await expect(part(svg, '.sl-buddy-body')).toHaveAttribute('fill', color.fill)
      await expect(part(svg, '.sl-buddy-eyes')).toHaveAttribute('fill', color.ink)
    }
  },
}

// A custom fill takes the ink that reads better: the light one on a dark fill,
// the dark one on a light fill. A fill that is not #RRGGBB falls back to the seeded colour.
export const CustomFill: Story = {
  name: 'Custom fill',
  render: () => <Row gap={12}>
    <PixelBuddy seed="ada@tutn.io" avatar={buddy({ color: { kind: 'custom', fill: '#101820' } })} label="Dark" />
    <PixelBuddy seed="ada@tutn.io" avatar={buddy({ color: { kind: 'custom', fill: '#f4f1e8' } })} label="Light" />
    <PixelBuddy seed="ada@tutn.io" avatar={buddy({ color: { kind: 'custom', fill: 'tomato' } })} label="Invalid" />
  </Row>,
  play: async ({ canvasElement }) => {
    const svg = (name: string) => within(canvasElement).getByRole('img', { name })
    await expect(part(svg('Dark'), '.sl-buddy-body')).toHaveAttribute('fill', '#101820')
    await expect(part(svg('Dark'), '.sl-buddy-eyes')).toHaveAttribute('fill', '#FFF1F4')
    await expect(contrast('#101820', '#FFF1F4')).toBeGreaterThanOrEqual(3)
    await expect(part(svg('Light'), '.sl-buddy-body')).toHaveAttribute('fill', '#F4F1E8')
    await expect(part(svg('Light'), '.sl-buddy-eyes')).toHaveAttribute('fill', '#11151B')
    await expect(contrast('#F4F1E8', '#11151B')).toBeGreaterThanOrEqual(3)
    // ada@tutn.io is seeded yellow.
    await expect(part(svg('Invalid'), '.sl-buddy-body')).toHaveAttribute('fill', '#F2C14E')
  },
}

// Each face, accent and accessory draws its own part; `none` draws nothing.
export const Parts: Story = {
  render: () => <div style={{ display: 'grid', gap: 12 }}>
    <Row gap={10}>{buddyFaces.map(face => <PixelBuddy key={face} seed="parts" avatar={buddy({ face })} label={`face ${face}`} />)}</Row>
    <Row gap={10}>{buddyAccents.map(accent => <PixelBuddy key={accent} seed="parts" avatar={buddy({ accent })} label={`accent ${accent}`} />)}</Row>
    <Row gap={10}>{buddyAccessories.map(accessory => <PixelBuddy key={accessory} seed="parts" avatar={buddy({ accessory })} label={`accessory ${accessory}`} />)}</Row>
  </div>,
  play: async ({ canvasElement }) => {
    const svg = (name: string) => within(canvasElement).getByRole('img', { name })
    for (const face of buddyFaces) {
      await expect(part(svg(`face ${face}`), `.sl-buddy-face[data-face="${face}"]`).childElementCount).toBeGreaterThan(0)
    }
    for (const accent of buddyAccents) {
      const drawn = svg(`accent ${accent}`).querySelector(`.sl-buddy-accent[data-accent="${accent}"]`)
      if (accent === 'none') await expect(svg(`accent ${accent}`).querySelector('.sl-buddy-accent')).toBeNull()
      else await expect(drawn?.childElementCount).toBeGreaterThan(0)
    }
    for (const accessory of buddyAccessories) {
      const drawn = svg(`accessory ${accessory}`).querySelector(`.sl-buddy-accessory[data-accessory="${accessory}"]`)
      if (accessory === 'none') await expect(svg(`accessory ${accessory}`).querySelector('.sl-buddy-accessory')).toBeNull()
      else await expect(drawn?.childElementCount).toBeGreaterThan(0)
    }
  },
}

// Working floats and blinks while running; a resting buddy runs but has no
// loop; `running={false}` drops data-running and stands at rest.
export const Motion: Story = {
  render: () => <Row gap={16}>
    <PixelBuddy seed="ada@tutn.io" motion="working" label="Working" />
    <PixelBuddy seed="ada@tutn.io" label="Resting" />
    <PixelBuddy seed="ada@tutn.io" motion="working" running={false} label="Held" />
  </Row>,
  play: async ({ canvasElement }) => {
    const svg = (name: string) => within(canvasElement).getByRole('img', { name })
    await expect(svg('Working')).toHaveAttribute('data-motion', 'working')
    await expect(svg('Resting')).toHaveAttribute('data-motion', 'rest')
    await waitFor(() => expect(svg('Working')).toHaveAttribute('data-running', ''))
    await waitFor(() => expect(animation(svg('Working'), '.sl-buddy-motion')).toBe('sl-buddy-float'))
    await expect(animation(svg('Working'), '.sl-buddy-eyes')).toBe('sl-buddy-blink')
    await expect(svg('Working').querySelector('.sl-buddy-ground')).not.toBeNull()
    await waitFor(() => expect(svg('Resting')).toHaveAttribute('data-running', ''))
    await expect(animation(svg('Resting'), '.sl-buddy-motion')).toBe('none')
    await expect(svg('Resting').querySelector('.sl-buddy-ground')).toBeNull()
    await expect(svg('Held')).not.toHaveAttribute('data-running')
    await expect(animation(svg('Held'), '.sl-buddy-motion')).toBe('none')
    await expect(animation(svg('Held'), '.sl-buddy-eyes')).toBe('none')
  },
}

// Under reduced motion a working buddy never runs: it stands at rest, eyes open.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: reduceMotion,
  render: () => <PixelBuddy seed="ada@tutn.io" motion="working" size={64} label="Working" />,
  play: async ({ canvasElement }) => {
    const svg = within(canvasElement).getByRole('img', { name: 'Working' })
    // Long enough for the motion gate's observer to report the buddy on screen.
    await new Promise(resolve => setTimeout(resolve, 250))
    await expect(svg).not.toHaveAttribute('data-running')
    await expect(animation(svg, '.sl-buddy-motion')).toBe('none')
    await expect(animation(svg, '.sl-buddy-eyes')).toBe('none')
  },
}

// With a label the buddy is a named image; without one it is hidden from assistive technology.
export const Label: Story = {
  render: () => <Row gap={12}>
    <PixelBuddy seed="ada@tutn.io" label="Ada K." />
    <PixelBuddy seed="milo@tutn.io" data-testid="decorative" />
  </Row>,
  play: async ({ canvasElement }) => {
    const named = within(canvasElement).getByRole('img', { name: 'Ada K.' })
    await expect(named).not.toHaveAttribute('aria-hidden')
    const decorative = within(canvasElement).getByTestId('decorative')
    await expect(decorative).toHaveAttribute('aria-hidden', 'true')
    await expect(decorative).not.toHaveAttribute('role')
    await expect(within(canvasElement).getAllByRole('img')).toEqual([named])
  },
}

// The ref is the svg; className, style and other attributes land on it, and `size` sets its box.
const buddyRef = createRef<SVGSVGElement>()
export const Ref: Story = {
  render: () => <PixelBuddy ref={buddyRef} seed="ada@tutn.io" size={48} className="team-buddy" style={{ opacity: 0.9 }} data-testid="buddy" />,
  play: async ({ canvasElement }) => {
    const svg = within(canvasElement).getByTestId('buddy')
    await expect(buddyRef.current).toBe(svg)
    await expect(svg.tagName).toBe('svg')
    await expect(svg).toHaveClass('sl-buddy', 'team-buddy')
    await expect(svg).toHaveAttribute('width', '48')
    await expect(svg).toHaveAttribute('height', '48')
    await expect(svg.style.opacity).toBe('0.9')
    await expect(svg.style.getPropertyValue('--sl-buddy-phase')).not.toBe('')
  },
}

export const DocsDemo = docsDemo('pixel-buddy')
