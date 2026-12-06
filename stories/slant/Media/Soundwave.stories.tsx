import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Soundwave } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const variants = ['capsules', 'bars', 'line', 'dots', 'spokes', 'rings'] as const
// A deterministic stretch of speech-like levels.
const speech = Array.from({ length: 48 }, (_, index) => Math.abs(Math.sin(index * 0.37)) * (0.35 + 0.65 * Math.abs(Math.sin(index * 0.11 + 0.6))))

const meta = {
  title: 'Slant/Media/Soundwave',
  component: Soundwave,
  tags: ['slant'],
  ...slantStory,
  args: { levels: speech, variant: 'bars', size: 'md', tone: 'accent', label: 'Microphone level', running: true },
} satisfies Meta<typeof Soundwave>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

const wave = (canvas: HTMLElement, variant: string) => canvas.querySelector(`.sl-soundwave[data-variant="${variant}"]`) as HTMLElement
const marks = (root: Element) => Array.from(root.querySelectorAll('.sl-soundwave-mark'))
const levelsOf = (root: Element) => marks(root).map(mark => Number(mark.getAttribute('data-level')))
const heights = (root: Element) => marks(root).map(mark => Number(mark.getAttribute('height')))
// The line is one path: a move to the first point, then one curve to each next point.
const linePoints = (root: Element) => {
  const path = root.querySelector('.sl-soundwave-line')?.getAttribute('d') ?? ''
  const curves = path.match(/C[^C]*/g) ?? []
  const start = path.match(/^M([\d.-]+) ([\d.-]+)/)
  const ys = curves.map(curve => Number(curve.trim().split(/[ C]+/).filter(Boolean).at(-1)))
  return start ? [Number(start[2]), ...ys] : ys
}

// Every drawing draws `count` marks: 24 by default, 4 for rings; the line is
// one path through `count` points.
export const Variants: Story = {
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    {variants.map(variant => <div key={variant} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Soundwave {...args} variant={variant} label={undefined} data-testid={`${variant}-default`} />
      <Soundwave {...args} variant={variant} label={undefined} count={variant === 'rings' ? 6 : 12} data-testid={`${variant}-custom`} />
    </div>)}
  </div>,
  play: async ({ canvasElement }) => {
    for (const variant of variants) {
      const standard = within(canvasElement).getByTestId(`${variant}-default`)
      const custom = within(canvasElement).getByTestId(`${variant}-custom`)
      await expect(standard).toHaveAttribute('data-variant', variant)
      await expect(standard).toHaveAttribute('data-size', 'md')
      await expect(standard.querySelector('svg')).toBeInTheDocument()
      if (variant === 'line') {
        await expect(linePoints(standard)).toHaveLength(24)
        await expect(linePoints(custom)).toHaveLength(12)
        await expect(standard.querySelector('.sl-soundwave-area')).toBeInTheDocument()
      } else {
        await expect(marks(standard)).toHaveLength(variant === 'rings' ? 4 : 24)
        await expect(marks(custom)).toHaveLength(variant === 'rings' ? 6 : 12)
      }
    }
  },
}

// Strips are 24, 40 or 64px tall; spokes and rings are squares of 40, 64 or 96px.
export const Sizes: Story = {
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    {(['sm', 'md', 'lg'] as const).map(size => <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Soundwave {...args} size={size} variant="bars" label={undefined} data-testid={`bars-${size}`} />
      <Soundwave {...args} size={size} variant="spokes" label={undefined} data-testid={`spokes-${size}`} />
      <Soundwave {...args} size={size} variant="rings" label={undefined} data-testid={`rings-${size}`} />
    </div>)}
  </div>,
  play: async ({ canvasElement }) => {
    const svg = (id: string) => within(canvasElement).getByTestId(id).querySelector('svg') as SVGSVGElement
    for (const [size, strip, square] of [['sm', 24, 40], ['md', 40, 64], ['lg', 64, 96]] as const) {
      await expect(svg(`bars-${size}`).getBoundingClientRect().height).toBeCloseTo(strip, 0)
      await expect(svg(`spokes-${size}`).getBoundingClientRect().height).toBeCloseTo(square, 0)
      await expect(svg(`spokes-${size}`).getBoundingClientRect().width).toBeCloseTo(square, 0)
      await expect(svg(`rings-${size}`).getBoundingClientRect().height).toBeCloseTo(square, 0)
    }
  },
}

// A long array is averaged down to `count` marks; a short one is stretched
// between its values; a share that splits a sample takes part of it.
export const Resampling: Story = {
  render: () => <div style={{ display: 'grid', gap: 16 }}>
    <Soundwave levels={[...Array(120).fill(0.1), ...Array(120).fill(0.9)]} data-testid="long" />
    <Soundwave levels={[0, 1]} count={5} data-testid="short" />
    <Soundwave levels={[0, 1, 0]} count={2} data-testid="split" />
    <Soundwave levels={[]} count={6} data-testid="empty" />
  </div>,
  play: async ({ canvasElement }) => {
    const root = (id: string) => within(canvasElement).getByTestId(id)
    const long = levelsOf(root('long'))
    await expect(long).toHaveLength(24)
    await expect(long.slice(0, 12)).toEqual(Array(12).fill(0.1))
    await expect(long.slice(12)).toEqual(Array(12).fill(0.9))
    await expect(levelsOf(root('short'))).toEqual([0, 0.25, 0.5, 0.75, 1])
    await expect(levelsOf(root('split'))).toEqual([0.333, 0.333])
    await expect(levelsOf(root('empty'))).toEqual(Array(6).fill(0))
  },
}

// Levels are clamped to 0–1 and anything that isn't a number reads as 0.
// Quiet marks keep a minimum size: a silent bar is one 4px pixel.
export const Clamping: Story = {
  render: () => <Soundwave levels={[-1, 2, Number.NaN, 0.5, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]} count={6} data-testid="clamped" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('clamped')
    await expect(levelsOf(root)).toEqual([0, 1, 0, 0.5, 1, 0])
    await expect(heights(root)).toEqual([4, 40, 4, 22, 40, 4])
  },
}

// The tone sets data-tone, and the marks take its colour.
export const Tone: Story = {
  render: () => <>
    <Soundwave levels={speech} tone="danger" data-testid="danger" />
    <span data-testid="probe" style={{ color: 'var(--sl-danger)' }}>Danger</span>
  </>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('danger')
    await expect(root).toHaveAttribute('data-tone', 'danger')
    const expected = getComputedStyle(within(canvasElement).getByTestId('probe')).color
    for (const mark of marks(root)) await expect(getComputedStyle(mark).fill).toBe(expected)
  },
}

const quiet = [0.1, 0.1, 0.1, 0.1, 0.1, 0.1]
const loud = [0.9, 0.8, 0.9, 0.8, 0.9, 0.8]
function Feed({ initiallyRunning }: { initiallyRunning: boolean }) {
  const [levels, setLevels] = useState(quiet)
  const [running, setRunning] = useState(initiallyRunning)
  return <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
    <Soundwave levels={levels} running={running} count={6} label="Microphone level" />
    <Button size="sm" onClick={() => setLevels(loud)}>Louder</Button>
    <Button size="sm" onClick={() => setRunning(true)}>Resume</Button>
  </div>
}

// running={false}: the wave keeps the frame it has and ignores new levels;
// once it runs again it draws the latest.
export const HoldsLastFrame: Story = {
  name: 'Holds the last frame',
  render: () => <Feed initiallyRunning={false} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('img', { name: 'Microphone level' })
    await expect(root).not.toHaveAttribute('data-running')
    await expect(levelsOf(root)).toEqual(quiet)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Louder' }))
    await expect(levelsOf(root)).toEqual(quiet)
    await expect(getComputedStyle(marks(root)[0]).transitionDuration).toBe('0s')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Resume' }))
    await waitFor(() => expect(root).toHaveAttribute('data-running', ''))
    await expect(levelsOf(root)).toEqual(loud)
  },
}

// Running and on screen, each new array is drawn, easing in over the fast duration.
export const FollowsLevels: Story = {
  name: 'Follows the levels',
  render: () => <Feed initiallyRunning />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('img', { name: 'Microphone level' })
    await waitFor(() => expect(root).toHaveAttribute('data-running', ''))
    await expect(getComputedStyle(marks(root)[0]).transitionDuration).toBe('0.15s')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Louder' }))
    await expect(levelsOf(root)).toEqual(loud)
  },
}

// Stubs matchMedia so (prefers-reduced-motion: reduce) matches; returns the cleanup.
function reduceMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => {
    if (!/prefers-reduced-motion:\s*reduce/.test(query)) return original.call(window, query)
    return {
      matches: true, media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    } as MediaQueryList
  }
  return () => { window.matchMedia = original }
}

const ramp = Array.from({ length: 24 }, (_, index) => index / 23)
const symmetric = (values: number[]) => values.every((value, index) => value === values[values.length - 1 - index])

// Under reduced motion the wave stops following each sample: a still,
// symmetric hump (an even ring of spokes) scaled by the mean loudness, with
// no transitions and no data-running. Silence rests flat.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: reduceMotion,
  render: () => <div style={{ display: 'grid', gap: 16 }}>
    <Soundwave levels={ramp} data-testid="ramp" />
    <Soundwave levels={ramp} variant="capsules" data-testid="capsules" />
    <Soundwave levels={ramp} variant="line" data-testid="line" />
    <Soundwave levels={Array(24).fill(0.2)} data-testid="quiet" />
    <Soundwave levels={Array(24).fill(0)} data-testid="silent" />
    <Soundwave levels={ramp} variant="spokes" data-testid="spokes" />
  </div>,
  play: async ({ canvasElement }) => {
    const root = (id: string) => within(canvasElement).getByTestId(id)
    // The ramp rises left to right; the resting frame is symmetric instead.
    await waitFor(() => expect(symmetric(levelsOf(root('ramp')))).toBe(true))
    const resting = levelsOf(root('ramp'))
    await expect(root('ramp')).not.toHaveAttribute('data-running')
    // Highest in the middle, at the mean (0.5); lowest at the ends.
    await expect(resting[11]).toBeCloseTo(0.5, 1)
    await expect(resting[0]).toBeCloseTo(0.1, 1)
    await expect(resting[0]).toBeLessThan(resting[6])
    await expect(resting[6]).toBeLessThan(resting[11])
    await expect(symmetric(levelsOf(root('capsules')))).toBe(true)
    await expect(symmetric(linePoints(root('line')))).toBe(true)
    // A quieter input draws the same shape, smaller; silence draws minimum marks.
    const quieter = levelsOf(root('quiet'))
    await expect(symmetric(quieter)).toBe(true)
    await expect(quieter[11]).toBeCloseTo(0.2, 1)
    await expect(levelsOf(root('silent'))).toEqual(Array(24).fill(0))
    await expect(heights(root('silent'))).toEqual(Array(24).fill(4))
    await expect(new Set(levelsOf(root('spokes')))).toEqual(new Set([0.5]))
    await expect(getComputedStyle(marks(root('ramp'))[0]).transitionDuration).toBe('0s')
  },
}

// A label makes the wave one image with that name; the drawing inside is hidden.
export const Labelled: Story = {
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('img', { name: 'Microphone level' })
    await expect(root).toHaveClass('sl-soundwave')
    await expect(root).not.toHaveAttribute('aria-hidden')
    await expect(root.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  },
}

// Without a label the wave is decorative: hidden, with no role.
export const Decorative: Story = {
  args: { label: undefined },
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('.sl-soundwave')
    await expect(root).toHaveAttribute('aria-hidden', 'true')
    await expect(root).not.toHaveAttribute('role')
  },
}

// The ref reaches the root, and className, style and other attributes land on it.
const waveRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Soundwave {...args} ref={waveRef} className="mic-wave" style={{ opacity: 0.9 }} data-testid="mic" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('img', { name: 'Microphone level' })
    await expect(waveRef.current).toBe(root)
    await expect(root).toHaveClass('sl-soundwave', 'mic-wave')
    await expect(root).toHaveAttribute('data-testid', 'mic')
    await expect(root.style.opacity).toBe('0.9')
    await expect(wave(canvasElement, 'bars')).toBe(root)
  },
}

export const DocsDemo = docsDemo('soundwave')
