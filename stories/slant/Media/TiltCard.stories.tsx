import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Button, Text, TiltCard } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Answers the given media queries with fixed values and every other one as the
// browser does; returns the cleanup that puts the real matchMedia back.
function stubMedia(answers: Record<string, boolean>) {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query in answers
    ? { matches: answers[query], media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false } as unknown as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}
const finePointer = '(hover: hover) and (pointer: fine)'
const reducedMotion = '(prefers-reduced-motion: reduce)'

const meta = {
  title: 'Slant/Media/TiltCard',
  component: TiltCard,
  subcomponents: { 'TiltCard.Layer': TiltCard.Layer },
  tags: ['slant'],
  ...slantStory,
  // A mouse, and motion on, whatever the machine running the tests has.
  beforeEach: () => stubMedia({ [finePointer]: true, [reducedMotion]: false }),
  args: { max: 8, glare: true, scale: 1.02 },
  render: args => <TiltCard {...args} data-testid="card" style={{ maxWidth: 300 }}>
    <TiltCard.Layer depth={30} data-testid="mark"><Text variant="title">Slant 0.5</Text></TiltCard.Layer>
    <Text muted>Pixel and motion: pieces that pause off screen.</Text>
    <TiltCard.Layer data-testid="badge"><Badge tone="accent" pixel>New</Badge></TiltCard.Layer>
    <Button size="sm">Read the notes</Button>
  </TiltCard>,
} satisfies Meta<typeof TiltCard>
export default meta
type Story = StoryObj<typeof meta>

const card = (canvas: HTMLElement) => within(canvas).getByTestId('card')
const property = (element: HTMLElement, name: string) => element.style.getPropertyValue(name)
const tiltOf = (element: HTMLElement) => ['--sl-tilt-x', '--sl-tilt-y'].map(name => Number.parseFloat(property(element, name)))
const glareOf = (element: HTMLElement) => ['--sl-glare-x', '--sl-glare-y'].map(name => Number.parseFloat(property(element, name)))
// A pointer move at a fraction of the card's box (0,0 top left; 1,1 bottom right; outside is fine).
const pointAt = (element: HTMLElement, x: number, y: number, pointerType = 'mouse') => {
  const box = element.getBoundingClientRect()
  fireEvent.pointerMove(element, { clientX: box.left + box.width * x, clientY: box.top + box.height * y, pointerType })
}
// Moves until the card answers (its listeners attach once the pointer is known).
const lean = (element: HTMLElement, x: number, y: number) => waitFor(() => {
  pointAt(element, x, y)
  expect(element).toHaveAttribute('data-active')
})
// Gives a would-be frame time to land.
const settle = () => new Promise(resolve => setTimeout(resolve, 120))
const finishTransitions = (element: HTMLElement) => { for (const animation of element.getAnimations({ subtree: true })) animation.finish() }
// Moves the pointer about and checks the card stays flat and untouched.
async function staysFlat(element: HTMLElement) {
  for (const [x, y] of [[0.95, 0.05], [0.1, 0.9], [0.5, 0.5]]) pointAt(element, x, y)
  await settle()
  pointAt(element, 0.95, 0.05)
  await settle()
  await expect(element).not.toHaveAttribute('data-active')
  for (const name of ['--sl-tilt-x', '--sl-tilt-y', '--sl-glare-x', '--sl-glare-y']) await expect(property(element, name)).toBe('')
}

export const Playground: Story = {}

// The side under the pointer lifts: near the top right the card turns up about
// both axes (negative degrees), within ±max, and the light sits under the pointer.
export const PointerMove: Story = {
  name: 'Pointer move',
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    await expect(root).not.toHaveAttribute('data-active')
    await lean(root, 0.95, 0.05)
    await waitFor(() => expect(tiltOf(root)[0]).toBeLessThan(-6))
    const [tiltX, tiltY] = tiltOf(root)
    await expect(tiltX).toBeGreaterThanOrEqual(-8)
    await expect(tiltY).toBeLessThan(-6)
    await expect(tiltY).toBeGreaterThanOrEqual(-8)
    const [glareX, glareY] = glareOf(root)
    await expect(glareX).toBeGreaterThan(90)
    await expect(glareY).toBeLessThan(10)
    // Bottom left: the other way.
    pointAt(root, 0.05, 0.95)
    await waitFor(() => expect(tiltOf(root)[0]).toBeGreaterThan(6))
    await expect(tiltOf(root)[1]).toBeGreaterThan(6)
    // The centre is level (to within the card's own movement under the pointer).
    pointAt(root, 0.5, 0.5)
    await waitFor(() => expect(Math.max(...tiltOf(root).map(Math.abs))).toBeLessThan(1))
  },
}

// However far the pointer goes, the lean stops at max.
export const Limits: Story = {
  args: { max: 4 },
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    await lean(root, 0.5, 0.5)
    pointAt(root, 3, -2)
    await waitFor(() => expect(tiltOf(root)).toEqual([-4, -4]))
    pointAt(root, -2, 3)
    await waitFor(() => expect(tiltOf(root)).toEqual([4, 4]))
    await expect(glareOf(root)).toEqual([0, 100])
  },
}

// When the pointer leaves, the card lets go and eases back flat.
export const Leave: Story = {
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    await lean(root, 0.9, 0.2)
    fireEvent.pointerLeave(root)
    await waitFor(() => expect(root).not.toHaveAttribute('data-active'))
    await expect(property(root, '--sl-tilt-x')).toBe('')
    await expect(property(root, '--sl-tilt-y')).toBe('')
    finishTransitions(root)
    await expect(getComputedStyle(root).transform).toBe('none')
  },
}

// Layers carry their depth, and rise by it while the card leans; at rest they sit flat.
export const Layers: Story = {
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    const mark = within(canvasElement).getByTestId('mark')
    const badge = within(canvasElement).getByTestId('badge')
    await expect(mark).toHaveClass('sl-tilt-card-layer')
    await expect(property(mark, '--sl-tilt-depth')).toBe('30px')
    await expect(property(badge, '--sl-tilt-depth')).toBe('20px')
    await expect(getComputedStyle(mark).transform).toBe('none')
    await lean(root, 0.5, 0.5)
    finishTransitions(root)
    await expect(new DOMMatrixReadOnly(getComputedStyle(mark).transform).m43).toBeCloseTo(30)
    await expect(new DOMMatrixReadOnly(getComputedStyle(badge).transform).m43).toBeCloseTo(20)
    fireEvent.pointerLeave(root)
    await waitFor(() => expect(root).not.toHaveAttribute('data-active'))
    finishTransitions(root)
    await expect(getComputedStyle(mark).transform).toBe('none')
  },
}

// The light is a decorative layer of the card; glare={false} leaves it out.
export const Glare: Story = {
  render: args => <>
    <TiltCard {...args} data-testid="lit"><Text>With the light</Text></TiltCard>
    <TiltCard {...args} glare={false} data-testid="plain" style={{ marginBlockStart: 16 }}><Text>Without</Text></TiltCard>
  </>,
  play: async ({ canvasElement }) => {
    const lit = within(canvasElement).getByTestId('lit')
    await expect(lit.querySelector('.sl-tilt-card-glare')).toHaveAttribute('aria-hidden', 'true')
    await expect(within(canvasElement).getByTestId('plain').querySelector('.sl-tilt-card-glare')).toBeNull()
  },
}

// Disabled, the card ignores the pointer: no properties, no data-active.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => staysFlat(card(canvasElement)),
}

// Under reduced motion the card stays flat.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: () => stubMedia({ [reducedMotion]: true }),
  play: async ({ canvasElement }) => staysFlat(card(canvasElement)),
}

// On a coarse pointer (a touch screen) the card stays flat, and so does a
// touch on a device that also has a mouse.
export const CoarsePointer: Story = {
  name: 'Coarse pointer',
  beforeEach: () => stubMedia({ [finePointer]: false }),
  play: async ({ canvasElement }) => staysFlat(card(canvasElement)),
}
export const Touch: Story = {
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    // The card answers a mouse, then a touch does nothing.
    await lean(root, 0.9, 0.1)
    fireEvent.pointerLeave(root)
    await waitFor(() => expect(root).not.toHaveAttribute('data-active'))
    pointAt(root, 0.9, 0.1, 'touch')
    await settle()
    await expect(root).not.toHaveAttribute('data-active')
    await expect(property(root, '--sl-tilt-x')).toBe('')
  },
}

// Keyboard focus inside never moves the card.
export const KeyboardFocus: Story = {
  name: 'Keyboard focus',
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    await userEvent.tab()
    await expect(within(canvasElement).getByRole('button', { name: 'Read the notes' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await settle()
    await expect(root).not.toHaveAttribute('data-active')
    await expect(property(root, '--sl-tilt-x')).toBe('')
  },
}

// The refs reach the card's div and each layer's div, with className and other attributes.
const cardRef = createRef<HTMLDivElement>()
const layerRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <TiltCard {...args} ref={cardRef} className="feature" data-testid="card">
    <TiltCard.Layer ref={layerRef} depth={12} className="feature-title" data-testid="layer"><Text variant="title">Slant</Text></TiltCard.Layer>
  </TiltCard>,
  play: async ({ canvasElement }) => {
    const root = card(canvasElement)
    await expect(cardRef.current).toBe(root)
    await expect(root).toHaveClass('sl-tilt-card', 'feature')
    const layer = within(canvasElement).getByTestId('layer')
    await expect(layerRef.current).toBe(layer)
    await expect(layer).toHaveClass('sl-tilt-card-layer', 'feature-title')
    await expect(property(layer, '--sl-tilt-depth')).toBe('12px')
  },
}

export const DocsDemo = docsDemo('tilt-card')
