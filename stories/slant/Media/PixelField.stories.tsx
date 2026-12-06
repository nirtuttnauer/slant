import type { Meta, StoryObj } from '@storybook/react-vite'
import { PixelField } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fireEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Media/PixelField',
  component: PixelField,
  tags: ['slant'],
  ...slantStory,
  args: { columns: 12, rows: 12, shape: 'pixel', variant: 'plane', reach: 0.22, ripple: true, running: true },
  render: args => <PixelField {...args} style={{ maxWidth: 420, marginInline: 'auto' }} />,
} satisfies Meta<typeof PixelField>
export default meta
type Story = StoryObj<typeof meta>

const fields = (canvas: HTMLElement) => Array.from(canvas.querySelectorAll<HTMLElement>('.sl-pixel-field'))
const cellsOf = (field: HTMLElement) => Array.from(field.querySelectorAll<HTMLElement>('.sl-pixel-field-cell'))
const liftOf = (cell: HTMLElement) => Number(cell.style.getPropertyValue('--sl-lift') || 0)
const centreOf = (element: HTMLElement) => {
  const box = element.getBoundingClientRect()
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }
}
// A few frames, for the rAF-throttled painter (and anything it would do) to run.
const frames = (count = 4) => new Promise<void>(resolve => {
  const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : resolve())
  step(count)
})
// The field animates only once the motion gate opens (on screen, tab visible, not paused).
const started = (field: HTMLElement) => waitFor(() => expect(field).toHaveAttribute('data-running', ''))

// Makes (prefers-reduced-motion: reduce) match for the story; the returned
// cleanup puts the real matchMedia back.
function preferReducedMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query.includes('prefers-reduced-motion: reduce')
    ? { matches: true, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false } as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}

export const Playground: Story = {}

// One cell per column and row; each cell's wave phase is its column plus its row.
export const CellCount: Story = {
  name: 'Cell count',
  render: () => <>
    <PixelField data-testid="default" />
    <PixelField data-testid="strip" columns={8} rows={5} variant="flat" />
    <PixelField data-testid="odd" columns={2.6} rows={0} variant="flat" />
  </>,
  play: async ({ canvasElement }) => {
    const field = (id: string) => within(canvasElement).getByTestId(id)
    await expect(cellsOf(field('default'))).toHaveLength(144)
    await expect(cellsOf(field('strip'))).toHaveLength(40)
    await expect(field('strip').style.getPropertyValue('--sl-pixel-field-columns')).toBe('8')
    await expect(cellsOf(field('strip')).at(-1)?.style.getPropertyValue('--sl-wave')).toBe(String(7 + 4))
    // Counts are whole and at least one: 2.6 columns round to 3, 0 rows to 1.
    await expect(cellsOf(field('odd'))).toHaveLength(3)
  },
}

// Three shapes on two variants. The cross draws its second stroke with ::after.
export const ShapesAndVariants: Story = {
  name: 'Shapes and variants',
  render: () => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
    {(['plane', 'flat'] as const).flatMap(variant => (['pixel', 'line', 'cross'] as const).map(shape =>
      <PixelField key={`${variant}-${shape}`} variant={variant} shape={shape} columns={8} rows={8} label={`${shape} on ${variant}`} />))}
  </div>,
  play: async ({ canvasElement }) => {
    for (const variant of ['plane', 'flat']) for (const shape of ['pixel', 'line', 'cross']) {
      const field = within(canvasElement).getByRole('img', { name: `${shape} on ${variant}` })
      await expect(field).toHaveAttribute('data-variant', variant)
      await expect(field).toHaveAttribute('data-shape', shape)
      const cell = cellsOf(field)[0]
      await expect(Number.parseFloat(getComputedStyle(cell, '::before').width)).toBeGreaterThan(0)
      await expect(getComputedStyle(cell, '::after').content === 'none').toBe(shape !== 'cross')
    }
  },
}

// Cells near the pointer lift and the nearest lifts most; far cells stay at
// rest; when the pointer leaves, every cell settles back to 0.
export const PointerLift: Story = {
  name: 'Pointer lift',
  play: async ({ canvasElement }) => {
    const [field] = fields(canvasElement)
    const cells = cellsOf(field)
    await started(field)
    const middle = cells[6 * 12 + 6], corner = cells[0]
    fireEvent.pointerMove(middle, centreOf(middle))
    await waitFor(() => expect(liftOf(middle)).toBeGreaterThan(0.5))
    await expect(Math.max(...cells.map(liftOf))).toBe(liftOf(middle))
    await expect(cells.filter(cell => liftOf(cell) > 0).length).toBeGreaterThan(1)
    await expect(liftOf(corner)).toBe(0)
    fireEvent.pointerLeave(field)
    await waitFor(() => expect(cells.every(cell => liftOf(cell) === 0)).toBe(true))
  },
}

// reach={0} switches the light off.
export const NoReach: Story = {
  name: 'No reach',
  args: { reach: 0 },
  play: async ({ canvasElement }) => {
    const [field] = fields(canvasElement)
    await started(field)
    const middle = cellsOf(field)[78]
    fireEvent.pointerMove(middle, centreOf(middle))
    await frames()
    await expect(cellsOf(field).every(cell => liftOf(cell) === 0)).toBe(true)
  },
}

// A press marks every cell for the ripple, delayed by its distance from the
// press; ripple={false} leaves the cells alone.
export const Ripple: Story = {
  render: () => <>
    <PixelField data-testid="ripple" columns={10} rows={10} style={{ maxWidth: 360 }} />
    <PixelField data-testid="still" columns={10} rows={10} ripple={false} style={{ maxWidth: 360 }} />
  </>,
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByTestId('ripple')
    const cells = cellsOf(field)
    await started(field)
    const pressed = cells[0], far = cells[99]
    fireEvent.pointerDown(pressed, { ...centreOf(pressed), button: 0 })
    await expect(cells.every(cell => cell.hasAttribute('data-ripple'))).toBe(true)
    const delay = (cell: HTMLElement) => Number.parseFloat(cell.style.getPropertyValue('--sl-ripple-delay'))
    await expect(delay(pressed)).toBeLessThan(delay(far))
    const still = within(canvasElement).getByTestId('still')
    await started(still)
    const cell = cellsOf(still)[0]
    fireEvent.pointerDown(cell, { ...centreOf(cell), button: 0 })
    await expect(cellsOf(still).some(item => item.hasAttribute('data-ripple'))).toBe(false)
  },
}

// running={false}: no data-running, the wave is paused, and the pointer lights nothing.
export const Paused: Story = {
  args: { running: false },
  play: async ({ canvasElement }) => {
    const [field] = fields(canvasElement)
    const cells = cellsOf(field)
    await frames()
    await expect(field).not.toHaveAttribute('data-running')
    await expect(getComputedStyle(cells[0], '::before').animationPlayState).toBe('paused')
    fireEvent.pointerMove(cells[78], centreOf(cells[78]))
    fireEvent.pointerDown(cells[78], { ...centreOf(cells[78]), button: 0 })
    await frames()
    await expect(cells.every(cell => liftOf(cell) === 0 && !cell.hasAttribute('data-ripple'))).toBe(true)
  },
}

// Reduced motion: the field never starts, and neither the pointer nor a press
// moves anything. (The stylesheet's resting frame follows the real media
// query, which a matchMedia stub can't reach.)
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const [field] = fields(canvasElement)
    const cells = cellsOf(field)
    await frames(8)
    await expect(field).not.toHaveAttribute('data-running')
    fireEvent.pointerMove(cells[78], centreOf(cells[78]))
    fireEvent.pointerDown(cells[78], { ...centreOf(cells[78]), button: 0 })
    await frames(8)
    await expect(cells.every(cell => liftOf(cell) === 0 && !cell.hasAttribute('data-ripple'))).toBe(true)
  },
}

// A label names the field as an image; without one it is hidden decoration.
export const Labelled: Story = {
  args: { label: 'A field of slanted pixels' },
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('img', { name: 'A field of slanted pixels' })
    await expect(field).toHaveClass('sl-pixel-field')
    await expect(field).not.toHaveAttribute('aria-hidden')
  },
}
export const Decorative: Story = {
  play: async ({ canvasElement }) => {
    const [field] = fields(canvasElement)
    await expect(field).toHaveAttribute('aria-hidden', 'true')
    await expect(field).not.toHaveAttribute('role')
  },
}

// The ref reaches the root, and className, style and other attributes land on it.
const fieldRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <PixelField {...args} ref={fieldRef} className="hero-pixels" data-testid="hero" style={{ maxWidth: 320 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('hero')
    await expect(fieldRef.current).toBe(root)
    await expect(root).toHaveClass('sl-pixel-field', 'hero-pixels')
    await expect(root.style.maxWidth).toBe('320px')
    await expect(root.style.getPropertyValue('--sl-pixel-field-columns')).toBe('12')
  },
}

export const DocsDemo = docsDemo('pixel-field')
