import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Planet, Slant, type PlanetMarker } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { isLand, landCells } from '../../../react/src/media/land'
import { docsDemo, slantStory } from '../../support/slant'

// Facing the default rotation (10° E, 20° N), Paris, Nairobi and New York are
// on the near side and Sydney is on the far side.
const cities: PlanetMarker[] = [
  { id: 'paris', label: 'Paris', lat: 48.86, lon: 2.35 },
  { id: 'nairobi', label: 'Nairobi', lat: -1.29, lon: 36.82, tone: 'success' },
  { id: 'new-york', label: 'New York', lat: 40.71, lon: -74.01, tone: 'warning' },
  { id: 'sydney', label: 'Sydney', lat: -33.87, lon: 151.21 },
]

// Called with every rotation and selection the globes report.
const onRotationChange = fn()
const onValueChange = fn()

const globe = (canvasElement: HTMLElement, name = 'Globe') => within(canvasElement).getByRole('group', { name })
const marker = (root: HTMLElement, name: string) => within(root).getByRole('button', { name })
const percent = (value: string) => Number.parseFloat(value)
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Where the orthographic projection centred on `view` puts a point, as the
// marker's left and top percentages (the dots fill 92% of the disc).
function placed(lat: number, lon: number, view: { lon: number; lat: number }) {
  const r = Math.PI / 180, phi = lat * r, phi0 = view.lat * r, delta = (lon - view.lon) * r
  const x = Math.cos(phi) * Math.sin(delta), y = Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(delta)
  return { left: 50 + 46 * x, top: 50 - 46 * y }
}

// Makes `(prefers-reduced-motion: reduce)` match; the returned cleanup restores matchMedia.
function reducedMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => {
    if (!query.includes('prefers-reduced-motion')) return original.call(window, query)
    return {
      matches: true, media: query, onchange: null, dispatchEvent: () => false,
      addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined,
    } as unknown as MediaQueryList
  }
  return () => { window.matchMedia = original }
}

const meta = {
  title: 'Slant/Media/Planet',
  component: Planet,
  tags: ['slant'],
  ...slantStory,
  args: { markers: cities },
} satisfies Meta<typeof Planet>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// The arrows turn the globe from where it stands: Right 15° east, Left 15°
// west, Up and Down 10° of latitude, each reported through onRotationChange.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  args: { spin: false, onRotationChange },
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    globe(canvasElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 25, lat: 20 })
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -5, lat: 20 })
    await userEvent.keyboard('{ArrowUp}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -5, lat: 30 })
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -5, lat: 10 })
    await expect(onRotationChange).toHaveBeenCalledTimes(6)
  },
}

function ControlledGlobe() {
  const [rotation, setRotation] = useState({ lon: 170, lat: 0 })
  return <>
    <Planet markers={cities} label="Controlled" spin={false} rotation={rotation} onRotationChange={next => { setRotation(next); onRotationChange(next) }} />
    <output data-testid="rotation">{`${rotation.lon},${rotation.lat}`}</output>
    <Planet label="Fixed" size={160} spin={false} rotation={{ lon: 10, lat: 20 }} onRotationChange={onRotationChange} />
  </>
}

// Controlled, the globe shows the rotation it is given: longitude wraps past
// 180°, and Home asks for defaultRotation. A parent that keeps the rotation
// fixed hears the same request again, and the globe stays put.
export const Controlled: Story = {
  render: () => <ControlledGlobe />,
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    const output = within(canvasElement).getByTestId('rotation')
    globe(canvasElement, 'Controlled').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(output).toHaveTextContent('-175,0')
    await userEvent.keyboard('{ArrowDown}')
    await expect(output).toHaveTextContent('-175,-10')
    await userEvent.keyboard('{Home}')
    await expect(output).toHaveTextContent('10,20')
    onRotationChange.mockClear()
    globe(canvasElement, 'Fixed').focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(onRotationChange).toHaveBeenCalledTimes(2)
    await expect(onRotationChange).toHaveBeenNthCalledWith(1, { lon: 25, lat: 20 })
    await expect(onRotationChange).toHaveBeenNthCalledWith(2, { lon: 25, lat: 20 })
  },
}

// Home turns back to defaultRotation, the built-in one or yours.
export const Home: Story = {
  render: () => <>
    <Planet label="Default" spin={false} onRotationChange={onRotationChange} />
    <Planet label="Americas" size={200} spin={false} defaultRotation={{ lon: -60, lat: -10 }} onRotationChange={onRotationChange} />
  </>,
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    globe(canvasElement, 'Default').focus()
    await userEvent.keyboard('{ArrowRight}{ArrowUp}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 25, lat: 30 })
    await userEvent.keyboard('{Home}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 10, lat: 20 })
    globe(canvasElement, 'Americas').focus()
    await userEvent.keyboard('{ArrowLeft}{Home}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -60, lat: -10 })
  },
}

// Latitude stops 70° from the equator either way; a key past the stop asks for nothing.
export const LatitudeClamp: Story = {
  name: 'Latitude clamp',
  args: { spin: false, onRotationChange },
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    globe(canvasElement).focus()
    await userEvent.keyboard('{ArrowUp>7/}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 10, lat: 70 })
    await expect(onRotationChange).toHaveBeenCalledTimes(5)
    await userEvent.keyboard('{ArrowDown>16/}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 10, lat: -70 })
    await expect(onRotationChange).toHaveBeenCalledTimes(19)
  },
}

// Under RTL, Left and Right swap; Up and Down don't.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Planet markers={cities} spin={false} onRotationChange={onRotationChange} /></Slant>,
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    globe(canvasElement).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -5, lat: 20 })
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 25, lat: 20 })
    await userEvent.keyboard('{ArrowUp}')
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: 25, lat: 30 })
  },
}

// A marker on the near side is a named button in the tab order; one on the
// far side is hidden, so it is neither.
export const FarSide: Story = {
  name: 'Far side',
  args: { spin: false },
  play: async ({ canvasElement }) => {
    const root = globe(canvasElement)
    await waitFor(() => expect(marker(root, 'Paris')).toBeVisible())
    // A hidden element has no accessible name, so find it by its label.
    const sydney = root.querySelector('[aria-label="Sydney"]')
    await expect(sydney).toHaveAttribute('hidden')
    await expect(sydney).not.toBeVisible()
    await expect(within(root).queryByRole('button', { name: 'Sydney' })).toBeNull()
    root.focus()
    await userEvent.tab()
    await expect(marker(root, 'Paris')).toHaveFocus()
  },
}

function ControlledSelection() {
  const [value, setValue] = useState<string | null>('nairobi')
  return <Planet markers={cities} label="Controlled" spin={false} size={240} value={value} onValueChange={setValue} />
}

// A click, Enter or Space selects a marker: aria-pressed moves to it, the
// tooltip shows its label, and onValueChange reports its id.
export const Select: Story = {
  render: () => <>
    <Planet markers={cities} label="Uncontrolled" spin={false} onValueChange={onValueChange} />
    <ControlledSelection />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const root = globe(canvasElement, 'Uncontrolled')
    await waitFor(() => expect(marker(root, 'Paris')).toBeVisible())
    await userEvent.click(marker(root, 'Paris'))
    await expect(marker(root, 'Paris')).toHaveAttribute('aria-pressed', 'true')
    await expect(onValueChange).toHaveBeenLastCalledWith('paris')
    const tooltip = root.querySelector('.sl-planet-tooltip') as HTMLElement
    await expect(tooltip).toHaveTextContent('Paris')
    await expect(tooltip).toBeVisible()
    marker(root, 'Nairobi').focus()
    await userEvent.keyboard('{Enter}')
    await expect(marker(root, 'Nairobi')).toHaveAttribute('aria-pressed', 'true')
    await expect(marker(root, 'Paris')).toHaveAttribute('aria-pressed', 'false')
    await expect(onValueChange).toHaveBeenLastCalledWith('nairobi')
    const controlled = globe(canvasElement, 'Controlled')
    await expect(marker(controlled, 'Nairobi')).toHaveAttribute('aria-pressed', 'true')
    marker(controlled, 'Paris').focus()
    await userEvent.keyboard(' ')
    await expect(marker(controlled, 'Paris')).toHaveAttribute('aria-pressed', 'true')
    await expect(marker(controlled, 'Nairobi')).toHaveAttribute('aria-pressed', 'false')
  },
}

// Focusing a marker asks for its rotation, and the globe glides to face it.
export const FocusTurns: Story = {
  name: 'Focus turns the globe',
  args: { spin: false, onRotationChange },
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    const root = globe(canvasElement)
    await waitFor(() => expect(marker(root, 'New York')).toBeVisible())
    const newYork = marker(root, 'New York')
    await expect(percent(newYork.style.left)).toBeLessThan(25)
    newYork.focus()
    await expect(onRotationChange).toHaveBeenLastCalledWith({ lon: -74.01, lat: 40.71 })
    await waitFor(() => {
      expect(percent(newYork.style.left)).toBeCloseTo(50, 0)
      expect(percent(newYork.style.top)).toBeCloseTo(50, 0)
    }, { timeout: 3000 })
  },
}

// A drag turns the globe (dragging right brings the west into view), and a
// drag that ends on a marker does not select it.
export const Drag: Story = {
  args: { spin: false, onRotationChange, onValueChange },
  play: async ({ canvasElement }) => {
    onRotationChange.mockClear()
    onValueChange.mockClear()
    const root = globe(canvasElement)
    await waitFor(() => expect(marker(root, 'Paris')).toBeVisible())
    const paris = marker(root, 'Paris')
    const box = paris.getBoundingClientRect()
    const x = box.left + box.width / 2, y = box.top + box.height / 2
    fireEvent.pointerDown(paris, { pointerId: 7, isPrimary: true, button: 0, buttons: 1, clientX: x, clientY: y })
    fireEvent.pointerMove(paris, { pointerId: 7, isPrimary: true, buttons: 1, clientX: x + 60, clientY: y })
    await waitFor(() => expect(root).toHaveAttribute('data-dragging'))
    const [rotation] = onRotationChange.mock.lastCall ?? []
    await expect(rotation.lat).toBe(20)
    await expect(rotation.lon).toBeLessThan(0)
    fireEvent.pointerUp(paris, { pointerId: 7, isPrimary: true, button: 0, clientX: x + 60, clientY: y })
    fireEvent.click(paris)
    await expect(onValueChange).not.toHaveBeenCalled()
    await waitFor(() => expect(root).not.toHaveAttribute('data-dragging'))
  },
}

// The canvas is decorative, and has dots drawn on it.
export const CanvasDrawn: Story = {
  name: 'Canvas drawn',
  args: { spin: false },
  play: async ({ canvasElement }) => {
    const dots = canvasElement.querySelector('canvas.sl-planet-dots') as HTMLCanvasElement
    await expect(dots).toHaveAttribute('aria-hidden', 'true')
    const painted = () => {
      const { data } = (dots.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, dots.width, dots.height)
      let count = 0
      for (let index = 3; index < data.length; index += 4) if (data[index] > 0) count++
      return count
    }
    await waitFor(() => expect(painted()).toBeGreaterThan(1000))
  },
}

// The land mask decodes to about the share of the Earth that is land, and
// knows land from sea.
export const LandMask: Story = {
  name: 'Land mask',
  args: { spin: false },
  play: async () => {
    const cells = landCells()
    const land = cells.reduce((sum, cell) => sum + cell, 0)
    await expect(land / cells.length).toBeGreaterThan(0.25)
    await expect(land / cells.length).toBeLessThan(0.35)
    await expect(isLand(48.86, 2.35)).toBe(true)
    await expect(isLand(-1.29, 36.82)).toBe(true)
    await expect(isLand(0, -30)).toBe(false)
    await expect(isLand(30, -150)).toBe(false)
  },
}

// Running and on screen, the globe spins on its own.
export const Spins: Story = {
  play: async ({ canvasElement }) => {
    const root = globe(canvasElement)
    await waitFor(() => expect(root).toHaveAttribute('data-running', ''))
    const paris = marker(root, 'Paris')
    const before = paris.style.left
    await waitFor(() => expect(paris.style.left).not.toBe(before), { timeout: 2000 })
  },
}

// running={false} holds it: no frames, no spin. Turns still land, in one step.
export const Paused: Story = {
  args: { running: false, onRotationChange },
  play: async ({ canvasElement }) => {
    const root = globe(canvasElement)
    await waitFor(() => expect(marker(root, 'Paris')).toBeVisible())
    await expect(root).not.toHaveAttribute('data-running')
    const paris = marker(root, 'Paris')
    const before = paris.style.left
    await pause(400)
    await expect(paris.style.left).toBe(before)
    root.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(percent(paris.style.left)).toBeCloseTo(placed(48.86, 2.35, { lon: 25, lat: 20 }).left, 1)
  },
}

// Under reduced motion: no spin, a resting frame at defaultRotation, and
// turns that land at once instead of gliding.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: reducedMotion,
  play: async ({ canvasElement }) => {
    const root = globe(canvasElement)
    await waitFor(() => expect(marker(root, 'Paris')).toBeVisible())
    const paris = marker(root, 'Paris')
    const rest = placed(48.86, 2.35, { lon: 10, lat: 20 })
    await expect(percent(paris.style.left)).toBeCloseTo(rest.left, 1)
    await expect(percent(paris.style.top)).toBeCloseTo(rest.top, 1)
    const before = paris.style.left
    await pause(500)
    await expect(root).not.toHaveAttribute('data-running')
    await expect(paris.style.left).toBe(before)
    root.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(percent(paris.style.top)).toBeCloseTo(placed(48.86, 2.35, { lon: 10, lat: 30 }).top, 1)
  },
}

// The ref reaches the root, the globe group: named by `label`, described by
// the hint, one tab stop; className and other attributes land on it too.
const planetRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Planet {...args} ref={planetRef} label="Edge regions" className="regions" data-testid="regions" />,
  play: async ({ canvasElement }) => {
    const root = globe(canvasElement, 'Edge regions')
    await expect(planetRef.current).toBe(root)
    await expect(root).toHaveClass('sl-planet', 'regions')
    await expect(root).toHaveAttribute('data-testid', 'regions')
    await expect(root).toHaveAttribute('aria-roledescription', 'globe')
    await expect(root).toHaveAttribute('tabindex', '0')
    await expect(root).toHaveAccessibleDescription('Drag, or use the arrow keys, to turn the globe.')
  },
}

export const DocsDemo = docsDemo('planet')
