import type { Meta, StoryObj } from '@storybook/react-vite'
import { Helix, Loader, loaderVariants, PixelCube, PixelOrbit, PixelRing, ScanGrid, SquashBounce, StackDrop, StackFlip, WaveGrid } from '@tutn/slant'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// The nine 0.1 names, deprecated aliases of <Loader variant>, in variant order.
const figures = { PixelCube, WaveGrid, PixelOrbit, Helix, StackFlip, PixelRing, StackDrop, ScanGrid, SquashBounce }

// Loaders fill their parent, so each sits in a sized box.
const box = { width: 200, height: 180 }
const grid = { display: 'grid', gridTemplateColumns: 'repeat(3, 200px)', gap: 12 }

const meta = {
  title: 'Slant/Loaders/Loader',
  component: Loader,
  subcomponents: figures,
  tags: ['slant'],
  ...slantStory,
  args: { variant: 'pixel-cube', running: true, label: 'Loading your workspace' },
  argTypes: { variant: { control: 'select', options: loaderVariants } },
  render: args => <div style={box}><Loader {...args} /></div>,
} satisfies Meta<typeof Loader>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// A label names the stage as an image; running, it carries no pause marker.
// The variant is on the stage and its figure inside.
export const Labelled: Story = {
  play: async ({ canvasElement }) => {
    const stage = within(canvasElement).getByRole('img', { name: 'Loading your workspace' })
    await expect(stage).toHaveClass('sl-loader')
    await expect(stage).toHaveAttribute('data-variant', 'pixel-cube')
    await expect(stage.querySelectorAll('.sl-ld-cube-pixel')).toHaveLength(54)
    await expect(stage).not.toHaveAttribute('data-paused')
    await expect(stage).not.toHaveAttribute('aria-hidden')
  },
}

// Without a label the loader is decorative: hidden, with no role.
export const Decorative: Story = {
  args: { label: undefined },
  play: async ({ canvasElement }) => {
    const stage = canvasElement.querySelector('.sl-loader')
    await expect(stage).toHaveAttribute('aria-hidden', 'true')
    await expect(stage).not.toHaveAttribute('role')
  },
}

// running={false} marks the stage with data-paused (present, no value), which
// pauses every animation inside.
export const Paused: Story = {
  args: { running: false },
  play: async ({ canvasElement }) => {
    const stage = within(canvasElement).getByRole('img', { name: 'Loading your workspace' })
    await expect(stage).toHaveAttribute('data-paused', '')
    const pixel = stage.querySelector('.sl-ld-cube-pixel')
    await expect(pixel && getComputedStyle(pixel).animationPlayState).toBe('paused')
  },
}

// Each variant draws its own figure, and the ref and className reach the stage.
const stages: Record<string, HTMLDivElement | null> = {}
export const EveryVariant: Story = {
  name: 'Every variant',
  render: () => <div style={grid}>
    {loaderVariants.map(variant => <div key={variant} style={box}>
      <Loader ref={element => { stages[variant] = element }} variant={variant} className="story-stage" label={variant} />
    </div>)}
  </div>,
  play: async ({ canvasElement }) => {
    await expect(loaderVariants).toEqual(['pixel-cube', 'wave-grid', 'pixel-orbit', 'helix', 'stack-flip', 'pixel-ring', 'stack-drop', 'scan-grid', 'squash-bounce'])
    const figures = new Set<string>()
    for (const variant of loaderVariants) {
      const stage = within(canvasElement).getByRole('img', { name: variant })
      await expect(stages[variant]).toBe(stage)
      await expect(stage).toHaveClass('sl-loader', 'story-stage')
      await expect(stage).toHaveAttribute('data-variant', variant)
      await expect(stage.childElementCount).toBe(1)
      figures.add(stage.firstElementChild?.className ?? '')
    }
    await expect(figures.size).toBe(loaderVariants.length)
  },
}

// Without a variant the stage is bare and wraps its children.
export const BareStage: Story = {
  name: 'Bare stage',
  args: { variant: undefined, label: 'Custom figure' },
  render: args => <div style={box}><Loader {...args}><span className="story-figure">Custom</span></Loader></div>,
  play: async ({ canvasElement }) => {
    const stage = within(canvasElement).getByRole('img', { name: 'Custom figure' })
    await expect(stage).not.toHaveAttribute('data-variant')
    await expect(stage.children).toHaveLength(1)
    await expect(stage.firstElementChild).toHaveClass('story-figure')
  },
}

// The deprecated names render <Loader variant> and forward their ref to the stage.
const aliases: Record<string, HTMLDivElement | null> = {}
export const DeprecatedNames: Story = {
  name: 'Deprecated names',
  render: () => <div style={grid}>
    {Object.entries(figures).map(([name, Figure]) => <div key={name} style={box}>
      <Figure ref={element => { aliases[name] = element }} className="story-stage" label={name} />
    </div>)}
  </div>,
  play: async ({ canvasElement }) => {
    for (const [index, name] of Object.keys(figures).entries()) {
      const stage = within(canvasElement).getByRole('img', { name })
      await expect(aliases[name]).toBe(stage)
      await expect(stage).toHaveClass('sl-loader', 'story-stage')
      await expect(stage).toHaveAttribute('data-variant', loaderVariants[index])
    }
  },
}

export const DocsDemo = docsDemo('loaders')
