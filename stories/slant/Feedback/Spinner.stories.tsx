import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Row, Slant, Spinner } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Feedback/Spinner',
  component: Spinner,
  tags: ['slant'],
  ...slantStory,
  args: { size: 'md', label: 'Loading the preview' },
} satisfies Meta<typeof Spinner>
export default meta
type Story = StoryObj<typeof meta>

// A token's colour as the browser resolves it on the story's Slant root.
function token(canvasElement: HTMLElement, name: string) {
  const root = canvasElement.querySelector('.slant')
  if (!root) throw new Error('No Slant root')
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  root.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

const pixels = (element: Element) => Array.from(element.querySelectorAll<HTMLElement>('.sl-spinner-pixel'))

export const Playground: Story = {}

// With a label the spinner is an image with that name.
export const Labelled: Story = {
  play: async ({ canvasElement }) => {
    const spinner = within(canvasElement).getByRole('img', { name: 'Loading the preview' })
    await expect(spinner).toHaveClass('sl-spinner')
    await expect(spinner).toHaveAttribute('data-size', 'md')
    await expect(spinner).not.toHaveAttribute('aria-hidden')
    await expect(pixels(spinner)).toHaveLength(4)
  },
}

// Without one it is decorative: hidden, with no role.
export const Decorative: Story = {
  args: { label: undefined },
  play: async ({ canvasElement }) => {
    const spinner = canvasElement.querySelector('.sl-spinner')
    await expect(spinner).toHaveAttribute('aria-hidden', 'true')
    await expect(spinner).not.toHaveAttribute('role')
    await expect(within(canvasElement).queryByRole('img')).toBeNull()
  },
}

// About 12, 16 and 22px square.
export const Sizes: Story = {
  args: { label: undefined },
  render: args => <Row align="center" gap={16}>
    <Spinner {...args} size="sm" data-testid="sm" />
    <Spinner {...args} size="md" data-testid="md" />
    <Spinner {...args} size="lg" data-testid="lg" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const box = (id: string) => {
      const rect = canvas.getByTestId(id).getBoundingClientRect()
      return [rect.width, rect.height]
    }
    await expect(box('sm')).toEqual([12, 12])
    await expect(box('md')).toEqual([16, 16])
    await expect(box('lg')).toEqual([22, 22])
  },
}

// Without a tone the pixels take the text colour around them, so a spinner in
// a primary button paints in the button's text colour, never its fill (the
// button's inherited --sl-tone is not read). A tone sets its own colour.
export const Colour: Story = {
  args: { label: undefined },
  render: args => <Row align="center" gap={16}>
    <span style={{ color: 'var(--sl-danger)' }} data-testid="text"><Spinner {...args} data-testid="current" /></span>
    <Button variant="primary" data-testid="button"><Spinner {...args} size="sm" data-testid="in-button" />Deploy</Button>
    <Spinner {...args} tone="success" data-testid="tone" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const fill = (id: string) => getComputedStyle(pixels(canvas.getByTestId(id))[0]).backgroundColor
    await expect(canvas.getByTestId('current')).not.toHaveAttribute('data-tone')
    await expect(fill('current')).toBe(getComputedStyle(canvas.getByTestId('text')).color)
    const button = getComputedStyle(canvas.getByTestId('button'))
    await expect(fill('in-button')).toBe(button.color)
    await expect(fill('in-button')).not.toBe(button.backgroundColor)
    await expect(canvas.getByTestId('tone')).toHaveAttribute('data-tone', 'success')
    await expect(fill('tone')).toBe(token(canvasElement, '--sl-success'))
  },
}

// The pixels light in turn, one cycle a second: start-top, end-top,
// end-bottom, start-bottom. With the animation removed, as reduced motion
// removes it, each pixel rests at its frame of the trail (the lit one full,
// the rest fading), which is also the frame the animation starts on.
export const Motion: Story = {
  args: { label: undefined },
  play: async ({ canvasElement }) => {
    const all = pixels(canvasElement)
    const styles = all.map(pixel => getComputedStyle(pixel))
    await expect(styles.map(style => style.animationName)).toEqual(['sl-spinner', 'sl-spinner', 'sl-spinner', 'sl-spinner'])
    await expect(styles.map(style => style.animationDuration)).toEqual(['1s', '1s', '1s', '1s'])
    await expect(styles.map(style => style.animationDelay)).toEqual(['0s', '-0.75s', '-0.25s', '-0.5s'])
    await expect(styles.map(style => style.transform)).not.toContain('none')
    for (const pixel of all) pixel.style.animation = 'none'
    await expect(all.map(pixel => Number(getComputedStyle(pixel).opacity))).toEqual([1, 0.25, 0.75, 0.5])
  },
}

// The grid is logical: under RTL the first pixel, where the light starts,
// sits at the inline start on the right, so the light turns the other way.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { label: undefined, size: 'lg' },
  render: args => <Row gap={24}>
    <Spinner {...args} data-testid="ltr" />
    <Slant dir="rtl"><Spinner {...args} data-testid="rtl" /></Slant>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const rects = (id: string) => pixels(canvas.getByTestId(id)).map(pixel => pixel.getBoundingClientRect())
    const [ltrFirst, ltrSecond] = rects('ltr')
    await expect(ltrFirst.left).toBeLessThan(ltrSecond.left)
    const [first, second, third] = rects('rtl')
    await expect(first.left).toBeGreaterThan(second.left)
    await expect(first.top).toBeCloseTo(second.top)
    await expect(third.top).toBeGreaterThan(first.top)
    await expect(third.right).toBeCloseTo(first.right)
  },
}

// The ref reaches the root span, and className, style and other attributes land on it.
const spinnerRef = createRef<HTMLSpanElement>()
export const Ref: Story = {
  render: args => <Spinner {...args} ref={spinnerRef} className="preview-spinner" data-testid="spinner" style={{ marginInlineStart: 4 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('spinner')
    await expect(spinnerRef.current).toBe(root)
    await expect(root.tagName).toBe('SPAN')
    await expect(root).toHaveClass('sl-spinner', 'preview-spinner')
    await expect(root.style.marginInlineStart).toBe('4px')
  },
}

export const DocsDemo = docsDemo('spinner')
