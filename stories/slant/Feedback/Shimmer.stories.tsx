import type { Meta, StoryObj } from '@storybook/react-vite'
import { Shimmer, Slant, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Feedback/Shimmer',
  component: Shimmer,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Thinking…' },
} satisfies Meta<typeof Shimmer>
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

// WCAG contrast between two rgb() colours.
function contrast(a: string, b: string) {
  const luminance = (color: string) => {
    const [r, g, b] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(value => {
      const channel = Number(value) / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export const Playground: Story = {}

// The words stay real text, coloured --sl-muted, with the fill made
// transparent so the gradient shows through background-clip: text. axe can't
// judge text over a gradient, so the contrast is checked here: the muted base
// holds 4.5:1 on the theme's background and surface, and the band, --sl-text,
// only raises it.
export const RealText: Story = {
  name: 'Real text',
  play: async ({ canvasElement }) => {
    const shimmer = within(canvasElement).getByText('Thinking…')
    await expect(shimmer.tagName).toBe('SPAN')
    await expect(shimmer).toHaveClass('sl-shimmer')
    await expect(shimmer).toHaveAttribute('data-active', '')
    await expect(shimmer).not.toHaveAttribute('aria-hidden')
    const style = getComputedStyle(shimmer)
    const muted = token(canvasElement, '--sl-muted')
    await expect(style.color).toBe(muted)
    await expect(style.webkitTextFillColor).toBe('rgba(0, 0, 0, 0)')
    await expect(style.backgroundClip).toBe('text')
    await expect(style.backgroundImage).toContain('linear-gradient')
    for (const surface of ['--sl-bg', '--sl-surface']) {
      await expect(contrast(muted, token(canvasElement, surface))).toBeGreaterThanOrEqual(4.5)
      await expect(contrast(token(canvasElement, '--sl-text'), token(canvasElement, surface))).toBeGreaterThan(contrast(muted, token(canvasElement, surface)))
    }
  },
}

// One sweep per two seconds by default, from the inline start. The sweep's
// first frame has the band off the text at the start side, so the line
// starts as plain muted text.
export const Motion: Story = {
  play: async ({ canvasElement }) => {
    const shimmer = within(canvasElement).getByText('Thinking…')
    const style = getComputedStyle(shimmer)
    await expect(style.animationName).toBe('sl-shimmer')
    await expect(style.animationDuration).toBe('2s')
    await expect(style.animationDirection).toBe('normal')
    await expect(style.animationIterationCount).toBe('infinite')
    shimmer.style.animation = 'none'
    await expect(getComputedStyle(shimmer).backgroundPosition).toBe('100% 0px')
    await expect(getComputedStyle(shimmer).backgroundSize).toBe('300% 100%')
  },
}

// The style rules under a media query whose condition includes `condition`,
// from every stylesheet the page can read, @layer blocks included.
function rulesUnder(condition: string) {
  const found: CSSStyleRule[] = []
  const walk = (rules: CSSRuleList, inside: boolean) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule && inside) found.push(rule)
      else if (rule instanceof CSSMediaRule) walk(rule.cssRules, inside || rule.media.mediaText.includes(condition))
      else if (rule instanceof CSSGroupingRule) walk(rule.cssRules, inside)
    }
  }
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules, false) } catch { /* another origin's sheet */ }
  }
  return found
}

// With motion reduced there is no sweep, so the gradient goes: the text
// paints in its own --sl-muted, as in forced colours, rather than through a
// gradient with the band parked off it. A play test can't switch the media
// feature, so this reads the rule the stylesheet holds for it.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  play: async () => {
    const rules = rulesUnder('prefers-reduced-motion: reduce').filter(rule => rule.selectorText === '.sl-shimmer[data-active]')
    await expect(rules).toHaveLength(1)
    await expect(rules[0].style.getPropertyValue('background-image')).toBe('none')
    await expect(rules[0].style.getPropertyValue('-webkit-text-fill-color')).toBe('currentcolor')
    await expect(rules[0].parentRule instanceof CSSMediaRule && rules[0].parentRule.media.mediaText).toContain('forced-colors: active')
  },
}

// duration sets the time per sweep, through a CSS variable.
export const Duration: Story = {
  args: { duration: 800, children: 'Generating a summary' },
  play: async ({ canvasElement }) => {
    const shimmer = within(canvasElement).getByText('Generating a summary')
    await expect(shimmer.style.getPropertyValue('--sl-shimmer-duration')).toBe('800ms')
    await expect(getComputedStyle(shimmer).animationDuration).toBe('0.8s')
  },
}

// Inactive, the span adds no style: plain text in the colour around it.
export const Inactive: Story = {
  args: { active: false, children: 'Thought for 4 seconds' },
  render: args => <Text data-testid="line">Done. <Shimmer {...args} /></Text>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const shimmer = canvas.getByText('Thought for 4 seconds')
    await expect(shimmer).not.toHaveAttribute('data-active')
    await expect(shimmer.style.getPropertyValue('--sl-shimmer-duration')).toBe('')
    const style = getComputedStyle(shimmer)
    await expect(style.animationName).toBe('none')
    await expect(style.backgroundImage).toBe('none')
    await expect(style.color).toBe(getComputedStyle(canvas.getByTestId('line')).color)
    await expect(style.webkitTextFillColor).toBe(style.color)
  },
}

// Under RTL the sweep runs from the right: the same keyframes, reversed.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Text><Shimmer {...args} /></Text></Slant>,
  play: async ({ canvasElement }) => {
    const shimmer = within(canvasElement).getByText('Thinking…')
    await expect(getComputedStyle(shimmer).animationName).toBe('sl-shimmer')
    await expect(getComputedStyle(shimmer).animationDirection).toBe('reverse')
  },
}

// The ref reaches the span, and className, style and other attributes land on it.
const shimmerRef = createRef<HTMLSpanElement>()
export const Ref: Story = {
  render: args => <Shimmer {...args} ref={shimmerRef} className="thinking" data-testid="shimmer" style={{ fontWeight: 600 }} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('shimmer')
    await expect(shimmerRef.current).toBe(root)
    await expect(root).toHaveClass('sl-shimmer', 'thinking')
    await expect(root.style.fontWeight).toBe('600')
    await expect(root.style.getPropertyValue('--sl-shimmer-duration')).toBe('2000ms')
  },
}

export const DocsDemo = docsDemo('shimmer')
