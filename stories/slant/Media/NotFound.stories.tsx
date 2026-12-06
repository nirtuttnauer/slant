import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, NotFound, Slant } from '@tutn/slant'
import { expect, fireEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Media/NotFound',
  component: NotFound,
  tags: ['slant'],
  ...slantStory,
  args: { description: 'The page may have moved, or the link may be old.' },
} satisfies Meta<typeof NotFound>
export default meta
type Story = StoryObj<typeof meta>

// The two media queries NotFound reads, answered as a story needs; every
// other query is answered truthfully. Returns the cleanup that restores them.
const reduced = '(prefers-reduced-motion: reduce)', fine = '(hover: hover) and (pointer: fine)'
function stubMedia(answers: Record<string, boolean>) {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query in answers
    ? {
      matches: answers[query], media: query, onchange: null, dispatchEvent: () => false,
      addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined,
    } as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}

const section = (canvas: HTMLElement, name: string) => within(canvas).getByRole('region', { name })
const lit = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('.sl-not-found-pixel[data-lit]'))
const push = (pixel: HTMLElement) => ({
  x: Number.parseFloat(pixel.style.getPropertyValue('--sl-push-x')) || 0,
  y: Number.parseFloat(pixel.style.getPropertyValue('--sl-push-y')) || 0,
})
const centre = (pixel: HTMLElement) => {
  const box = pixel.getBoundingClientRect()
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }
}
// Two animation frames: long enough for a scheduled paint to have happened.
const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

export const Playground: Story = {}

// The section is named by its heading, whose text starts with the code; the
// pixels are hidden from assistive technology. The default heading is an h1,
// and the default action a link home.
export const Named: Story = {
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    const heading = within(root).getByRole('heading', { level: 1, name: '404: Page not found' })
    await expect(heading).toHaveClass('sl-not-found-title')
    await expect(heading.textContent).toBe('404: Page not found')
    await expect(root).toHaveAttribute('aria-labelledby', heading.id)
    await expect(root.querySelector('.sl-not-found-code')).toHaveAttribute('aria-hidden', 'true')
    await expect(within(root).getByText('The page may have moved, or the link may be old.')).toHaveClass('sl-not-found-description')
    await expect(lit(root)).toHaveLength(44)
    await expect(root.querySelectorAll('.sl-not-found-pixel')).toHaveLength(17 * 7)
    await expect(within(root).getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  },
}

// A custom code draws its own glyphs: 5 × 7 cells each, one empty column
// between them. Lowercase draws as capitals; other characters leave a gap.
export const CustomCodes: Story = {
  name: 'Custom codes',
  render: () => <>
    <NotFound code="500" title="Server error" headingLevel={2} />
    <NotFound code="OOPS" title="Something went wrong" headingLevel={2} />
    <NotFound code="oops" title="Lowercase" headingLevel={2} />
    <NotFound code="4 4" title="A gap" headingLevel={2} />
  </>,
  play: async ({ canvasElement }) => {
    const server = section(canvasElement, '500: Server error')
    await expect(lit(server)).toHaveLength(49)
    await expect(server.querySelectorAll('.sl-not-found-pixel')).toHaveLength(17 * 7)
    const oops = section(canvasElement, 'OOPS: Something went wrong')
    await expect(lit(oops)).toHaveLength(62)
    await expect(oops.querySelectorAll('.sl-not-found-pixel')).toHaveLength(23 * 7)
    await expect(lit(section(canvasElement, 'oops: Lowercase'))).toHaveLength(62)
    // Two 4s (14 lit cells each) around a glyph-wide gap.
    const gap = section(canvasElement, '4 4: A gap')
    await expect(lit(gap)).toHaveLength(28)
    await expect(gap.querySelectorAll('.sl-not-found-pixel')).toHaveLength(17 * 7)
  },
}

// The default action is a primary Button rendered as a link to `href`,
// named by `actionLabel`.
export const DefaultAction: Story = {
  name: 'Default action',
  args: { href: '/projects', actionLabel: 'Back to projects' },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Back to projects' })
    await expect(link).toHaveAttribute('href', '/projects')
    await expect(link).toHaveClass('sl-btn')
    await expect(link).toHaveAttribute('data-variant', 'primary')
    await expect(link.parentElement).toHaveClass('sl-not-found-action')
  },
}

// A given action replaces the link; null leaves no action at all.
export const CustomAction: Story = {
  name: 'Custom action',
  render: () => <>
    <NotFound code="500" title="Server error" headingLevel={2} action={<Button variant="primary">Try again</Button>} />
    <NotFound code="410" title="Gone" headingLevel={2} action={null} />
  </>,
  play: async ({ canvasElement }) => {
    const server = section(canvasElement, '500: Server error')
    await expect(within(server).getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(within(server).queryByRole('link')).toBeNull()
    const gone = section(canvasElement, '410: Gone')
    await expect(within(gone).queryByRole('link')).toBeNull()
    await expect(gone.querySelector('.sl-not-found-action')).toBeNull()
  },
}

// headingLevel sets the heading's element, to fit the page around it.
export const HeadingLevel: Story = {
  name: 'Heading level',
  render: () => <>
    <NotFound code="404" title="Level two" headingLevel={2} />
    <NotFound code="410" title="Level three" headingLevel={3} />
  </>,
  play: async ({ canvasElement }) => {
    const two = within(canvasElement).getByRole('heading', { level: 2, name: '404: Level two' })
    await expect(two.tagName).toBe('H2')
    const three = within(canvasElement).getByRole('heading', { level: 3, name: '410: Level three' })
    await expect(three.tagName).toBe('H3')
    await expect(section(canvasElement, '410: Level three')).toContainElement(three)
  },
}

// With a fine pointer, pixels near it move away (further the closer they
// are) and go home when it leaves; pixels out of reach stay put.
export const PointerPush: Story = {
  name: 'Pointer push',
  beforeEach: () => stubMedia({ [fine]: true, [reduced]: false }),
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    await waitFor(() => expect(root).toHaveAttribute('data-running', ''))
    const pixels = lit(root)
    // The first lit pixel is the top of the first 4's stem; the pointer sits
    // just to its right, so it is pushed left. `further` is its closest lit
    // neighbour, and the last lit pixel (the second 4's foot) is far away.
    const near = pixels[0], far = pixels[pixels.length - 1]
    const at = centre(near)
    const gap = (pixel: HTMLElement) => Math.hypot(centre(pixel).clientX - at.clientX, centre(pixel).clientY - at.clientY)
    const further = pixels.slice(1).reduce((best, pixel) => (gap(pixel) < gap(best) ? pixel : best))
    fireEvent.pointerMove(root, { clientX: at.clientX + 2, clientY: at.clientY })
    await waitFor(() => expect(push(near).x).toBeLessThan(0))
    const nearest = Math.hypot(push(near).x, push(near).y), next = Math.hypot(push(further).x, push(further).y)
    await expect(next).toBeGreaterThan(0)
    await expect(nearest).toBeGreaterThan(next)
    await expect(push(far)).toEqual({ x: 0, y: 0 })
    fireEvent.pointerLeave(root)
    await waitFor(() => expect(push(near)).toEqual({ x: 0, y: 0 }))
    await expect(push(further)).toEqual({ x: 0, y: 0 })
  },
}

// Under reduced motion nothing runs and the pointer moves nothing: the code
// stands still and whole.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: () => stubMedia({ [fine]: true, [reduced]: true }),
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    await frames()
    await expect(root).not.toHaveAttribute('data-running')
    const pixel = lit(root)[0]
    fireEvent.pointerMove(root, centre(pixel))
    await frames()
    await expect(push(pixel)).toEqual({ x: 0, y: 0 })
    await expect(lit(root)).toHaveLength(44)
  },
}

// A touch screen (no fine pointer) gets the still code too, though the
// shimmer still runs.
export const CoarsePointer: Story = {
  name: 'Coarse pointer',
  beforeEach: () => stubMedia({ [fine]: false, [reduced]: false }),
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    await waitFor(() => expect(root).toHaveAttribute('data-running', ''))
    const pixel = lit(root)[0]
    fireEvent.pointerMove(root, centre(pixel))
    await frames()
    await expect(push(pixel)).toEqual({ x: 0, y: 0 })
  },
}

// running={false} holds the shimmer (paused, not removed) and stops the push.
export const Paused: Story = {
  args: { running: false },
  beforeEach: () => stubMedia({ [fine]: true, [reduced]: false }),
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    await frames()
    await expect(root).not.toHaveAttribute('data-running')
    const pixel = lit(root)[0]
    await expect(getComputedStyle(pixel, '::after').animationPlayState).toBe('paused')
    fireEvent.pointerMove(root, centre(pixel))
    await frames()
    await expect(push(pixel)).toEqual({ x: 0, y: 0 })
  },
}

// The heading and the link read the root's messages when no prop is given.
export const Messages: Story = {
  render: () => <Slant messages={{ notFound: 'Page introuvable', goHome: 'Retour à l’accueil' }}><NotFound /></Slant>,
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page introuvable')
    await expect(within(root).getByRole('link', { name: 'Retour à l’accueil' })).toHaveAttribute('href', '/')
  },
}

// Under RTL the page mirrors, but the code still reads left to right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><NotFound code="500" title="Server error" /></Slant>,
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '500: Server error')
    await expect(getComputedStyle(root).direction).toBe('rtl')
    const code = root.querySelector('.sl-not-found-code') as HTMLElement
    await expect(getComputedStyle(code).direction).toBe('ltr')
    // The 5's top bar starts at the far left of the code.
    const first = lit(root)[0].getBoundingClientRect(), box = code.querySelector('.sl-not-found-grid')?.getBoundingClientRect()
    await expect(Math.round(first.left)).toBe(Math.round(box?.left ?? Number.NaN))
  },
}

// The ref reaches the section, and className and other attributes land on it.
const notFoundRef = createRef<HTMLElement>()
export const Ref: Story = {
  render: args => <NotFound {...args} ref={notFoundRef} className="lost" data-testid="lost" />,
  play: async ({ canvasElement }) => {
    const root = section(canvasElement, '404: Page not found')
    await expect(notFoundRef.current).toBe(root)
    await expect(root.tagName).toBe('SECTION')
    await expect(root).toHaveClass('sl-not-found', 'lost')
    await expect(root).toHaveAttribute('data-testid', 'lost')
  },
}

export const DocsDemo = docsDemo('not-found')
