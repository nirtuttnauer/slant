import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Gradient, Stack, Text } from '@tutn/slant'
import { createRef, useState, type CSSProperties } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function motionPreference(reduced: boolean) {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query.includes('prefers-reduced-motion')
    ? { matches: query.includes(': reduce)') ? reduced : !reduced, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false } as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}

const variants = ['columns', 'glow', 'horizon', 'ribbon'] as const
const frames = (count = 4) => new Promise<void>(resolve => {
  const step = (left: number) => left ? requestAnimationFrame(() => step(left - 1)) : resolve()
  step(count)
})
const animations = (field: HTMLElement) => field.getAnimations({ subtree: true })
const ribbonPhase = (field: HTMLElement) => {
  const canvas = field.querySelector<HTMLCanvasElement>('.sl-gradient-canvas')
  const gl = canvas?.getContext('webgl')
  const program = gl?.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null
  const location = gl && program ? gl.getUniformLocation(program, 'u_phase') : null
  return gl && program && location ? Number(gl.getUniform(program, location)) : null
}
const started = (field: HTMLElement) => waitFor(() => {
  expect(field).toHaveAttribute('data-running', '')
  if (field.dataset.variant === 'ribbon') {
    expect(field).toHaveAttribute('data-ribbon-renderer', 'webgl')
    expect(ribbonPhase(field)).not.toBeNull()
  } else expect(animations(field).some(animation => animation.playState === 'running')).toBe(true)
})
const paused = (field: HTMLElement) => waitFor(() => {
  expect(field).not.toHaveAttribute('data-running')
  expect(animations(field).every(animation => animation.playState !== 'running')).toBe(true)
})

const meta = {
  title: 'Slant/Media/Gradient',
  component: Gradient,
  tags: ['slant'],
  ...slantStory,
  beforeEach: () => motionPreference(false),
  args: { variant: 'columns', grain: true, guides: true, running: true },
} satisfies Meta<typeof Gradient>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector('.sl-gradient-field') as HTMLElement
    // Invalid embedded SVGs fail silently in CSS, leaving a smooth gradient.
    const texture = getComputedStyle(field, '::after').backgroundImage
    const image = new Image()
    image.src = texture.slice(5, -2)
    await image.decode()
    await expect(image.naturalWidth).toBeGreaterThan(0)
  },
}

export const Variants: Story = {
  render: () => <Stack gap={24}>
    {variants.map(variant => <Stack key={variant} gap={8}>
      <Text>{variant}</Text>
      <Gradient variant={variant} running={false} label={`${variant} gradient`} />
    </Stack>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const variant of variants) {
      const gradient = within(canvasElement).getByRole('img', { name: `${variant} gradient` })
      await expect(gradient).not.toHaveAttribute('aria-hidden')
      await expect(gradient.getBoundingClientRect().height).toBeGreaterThan(0)
      // The moving light can exceed its clipped field without widening the layout.
      const layout = gradient.parentElement as HTMLElement
      await expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth)
      await paused(gradient)
    }
  },
}

export const Smooth: Story = { args: { grain: false, guides: false } }

export const BlueColumns: Story = {
  name: 'Blue Hour',
  args: {
    style: {
      '--sl-gradient-color': '#2589ff',
      '--sl-gradient-highlight': '#d3e8ff',
      background: '#05080d',
    } as CSSProperties,
  },
}

export const WarmRibbon: Story = {
  name: 'Dusk',
  args: {
    variant: 'ribbon',
    style: {
      '--sl-gradient-color': '#d17e74',
      '--sl-gradient-secondary': '#5f4f6d',
      '--sl-gradient-highlight': '#ffeadf',
      '--sl-bg': '#19181a',
    } as CSSProperties,
  },
}

export const Decorative: Story = {
  render: args => <Gradient {...args} data-testid="decoration" />,
  play: async ({ canvasElement }) => {
    const gradient = within(canvasElement).getByTestId('decoration')
    await expect(gradient).toHaveAttribute('aria-hidden', 'true')
    await expect(within(canvasElement).queryByRole('img')).toBeNull()
    await expect(gradient.querySelector('a, button, input, [tabindex]')).toBeNull()
  },
}

const gradientRef = createRef<HTMLDivElement>()
export const RefAndSizing: Story = {
  name: 'Ref and sizing',
  render: args => <div style={{ width: 240 }}>
    <Gradient {...args} ref={gradientRef} className="footer-gradient" data-testid="gradient"
      style={{ '--sl-gradient-height': '160px' } as CSSProperties} />
  </div>,
  play: async ({ canvasElement }) => {
    const gradient = within(canvasElement).getByTestId('gradient')
    await expect(gradientRef.current).toBe(gradient)
    await expect(gradient).toHaveClass('sl-gradient', 'footer-gradient')
    await expect(gradient.getBoundingClientRect().height).toBe(160)
    await expect(gradient.getBoundingClientRect().width).toBe(240)
    const layout = gradient.parentElement as HTMLElement
    await expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth)
  },
}

function MotionDemo() {
  const [running, setRunning] = useState(true)
  return <Stack gap={12}>
    <Button onClick={() => setRunning(value => !value)}>{running ? 'Pause animation' : 'Play animation'}</Button>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
      {variants.map(variant => <Gradient key={variant} variant={variant} running={running} data-testid={variant} style={{ height: 140 }} />)}
    </div>
  </Stack>
}

export const PauseAndResume: Story = {
  name: 'Pause and resume',
  render: () => <MotionDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const fields = variants.map(variant => canvas.getByTestId(variant))
    for (const field of fields) await started(field)
    await frames()
    await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }))
    for (const field of fields) await paused(field)
    await frames(2)
    const held = fields.map(field => animations(field).map(animation => ({ animation, time: Number(animation.currentTime) })))
    const ribbon = canvas.getByTestId('ribbon')
    const heldPhase = ribbonPhase(ribbon)
    await frames()
    for (const group of held) for (const { animation, time } of group) await expect(Number(animation.currentTime)).toBe(time)
    await expect(ribbonPhase(ribbon)).toBe(heldPhase)
    await userEvent.click(canvas.getByRole('button', { name: 'Play animation' }))
    for (const field of fields) await started(field)
    await frames()
    for (const group of held) for (const { animation, time } of group) await expect(Number(animation.currentTime)).toBeGreaterThan(time)
    await expect(ribbonPhase(ribbon)).toBeGreaterThan(heldPhase ?? 0)
  },
}

export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: () => motionPreference(true),
  render: () => <MotionDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const fields = variants.map(variant => canvas.getByTestId(variant))
    await frames()
    for (const field of fields) await paused(field)
    await expect(canvas.getByTestId('ribbon')).not.toHaveAttribute('data-ribbon-renderer')
    // Asking to play cannot override the visitor's motion preference.
    await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Play animation' }))
    await frames()
    for (const field of fields) await paused(field)
  },
}

export const Offscreen: Story = {
  render: args => <div data-testid="viewport" style={{ height: 180, overflow: 'auto' }}>
    <Gradient {...args} variant="ribbon" data-testid="field" style={{ height: 160 }} />
    <div style={{ height: 400 }} aria-hidden="true" />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByTestId('field')
    const viewport = canvas.getByTestId('viewport')
    await started(field)
    viewport.scrollTop = 350
    await paused(field)
    viewport.scrollTop = 0
    await started(field)
  },
}

export const HiddenTab: Story = {
  name: 'Hidden tab',
  render: args => <Gradient {...args} variant="ribbon" data-testid="field" />,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByTestId('field')
    await started(field)
    const original = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    try {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
      document.dispatchEvent(new Event('visibilitychange'))
      await paused(field)
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
      document.dispatchEvent(new Event('visibilitychange'))
      await started(field)
    } finally {
      if (original) Object.defineProperty(document, 'visibilityState', original)
      else Reflect.deleteProperty(document, 'visibilityState')
      document.dispatchEvent(new Event('visibilitychange'))
    }
  },
}

export const RibbonFallback: Story = {
  name: 'Ribbon without WebGL',
  args: { variant: 'ribbon' },
  beforeEach: () => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
      if (type === 'webgl') return null
      return original.call(this, type as '2d', options as CanvasRenderingContext2DSettings)
    } as typeof original
    return () => { HTMLCanvasElement.prototype.getContext = original }
  },
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector<HTMLElement>('.sl-gradient')
    const fallback = field?.querySelector('.sl-gradient-field')
    if (!field || !fallback) throw new Error('No ribbon rendered')
    await frames()
    await expect(field).not.toHaveAttribute('data-ribbon-renderer')
    await expect(getComputedStyle(fallback).visibility).toBe('visible')
    await expect(animations(field)).toHaveLength(0)
  },
}

export const RibbonContextRecovery: Story = {
  name: 'Ribbon context recovery',
  args: { variant: 'ribbon' },
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector<HTMLElement>('.sl-gradient')
    const fallback = field?.querySelector('.sl-gradient-field')
    const canvas = field?.querySelector<HTMLCanvasElement>('canvas')
    if (!field || !fallback || !canvas) throw new Error('No ribbon rendered')
    await started(field)
    const gl = canvas.getContext('webgl')
    if (!gl) throw new Error('WebGL unavailable in the test browser')
    const extension = gl.getExtension('WEBGL_lose_context')
    await expect(extension).not.toBeNull()
    extension?.loseContext()
    await waitFor(() => expect(field).not.toHaveAttribute('data-ribbon-renderer'))
    await expect(getComputedStyle(fallback).visibility).toBe('visible')
    await frames(8)
    extension?.restoreContext()
    await started(field)
  },
}

function PaletteDemo() {
  const [warm, setWarm] = useState(true)
  return <Stack gap={12}>
    <style>{'.gradient-test-warm { --sl-gradient-color: #d17e74; } .gradient-test-cool { --sl-gradient-color: #2589ff; }'}</style>
    <Button onClick={() => setWarm(value => !value)}>Switch palette</Button>
    <Gradient variant="ribbon" className={warm ? 'gradient-test-warm' : 'gradient-test-cool'} data-testid="ribbon" />
  </Stack>
}

export const RibbonPalette: Story = {
  name: 'Ribbon palette change',
  render: () => <PaletteDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByTestId('ribbon')
    await started(field)
    const gl = field.querySelector('canvas')?.getContext('webgl')
    const program = gl?.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null
    const location = gl && program ? gl.getUniformLocation(program, 'u_color') : null
    if (!gl || !program || !location) throw new Error('No shader palette')
    const warm = Array.from(gl.getUniform(program, location) as Float32Array)
    await userEvent.click(canvas.getByRole('button', { name: 'Switch palette' }))
    await waitFor(() => expect(Array.from(gl.getUniform(program, location) as Float32Array)).not.toEqual(warm))
  },
}

export const DocsDemo: Story = {
  ...docsDemo('gradient'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Pause animation' }))
    for (const field of canvasElement.querySelectorAll<HTMLElement>('.sl-gradient')) await paused(field)
    await expect(canvas.getByRole('button', { name: 'Play animation' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Play animation' }))
    await expect(canvas.getByRole('button', { name: 'Pause animation' })).toBeVisible()
  },
}
