import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, PlusIcon, Row, Slant, Stack, Text, themes, TrashIcon } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const tones = ['accent', 'neutral', 'success', 'warning', 'danger'] as const
const variants = ['primary', 'secondary', 'ghost'] as const

const meta = {
  title: 'Slant/Primitives/Button',
  component: Button,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Save changes', variant: 'secondary', tone: 'accent', size: 'md', onClick: fn() },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// The default accent tone keeps each variant's look: primary on the accent
// fill, secondary on the raised surface, ghost on nothing.
export const Variants: Story = {
  render: args => <Row>
    <Button {...args} variant="primary">Primary</Button>
    <Button {...args} variant="secondary">Secondary</Button>
    <Button {...args} variant="ghost">Ghost</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('.slant')
    if (!root) throw new Error('No Slant root')
    // A token's colour as the browser resolves it on this root.
    const token = (name: string) => {
      const probe = document.createElement('span')
      probe.style.color = `var(${name})`
      root.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    }
    const look = (name: string) => {
      const style = getComputedStyle(within(canvasElement).getByRole('button', { name }))
      return { background: style.backgroundColor, border: style.borderTopColor, color: style.color }
    }
    await expect(look('Primary')).toEqual({ background: token('--sl-accent'), border: token('--sl-accent'), color: token('--sl-accent-text') })
    await expect(look('Secondary')).toEqual({ background: token('--sl-surface-2'), border: token('--sl-line-strong'), color: token('--sl-text') })
    await expect(look('Ghost')).toEqual({ background: 'rgba(0, 0, 0, 0)', border: 'rgba(0, 0, 0, 0)', color: token('--sl-text') })
  },
}

export const Sizes: Story = {
  render: args => <Row align="center">
    <Button {...args} size="sm">Small</Button>
    <Button {...args} size="md">Medium</Button>
    <Button {...args} size="lg">Large</Button>
    <Button {...args} size="lg" icon aria-label="Add"><PlusIcon size={16} /></Button>
  </Row>,
}

export const States: Story = {
  render: args => <Row>
    <Button {...args} loading>Saving</Button>
    <Button {...args} disabled>Disabled</Button>
    <Button {...args} icon aria-label="Add"><PlusIcon size={15} /></Button>
  </Row>,
}

// Every tone in every variant, in all four themes, so axe checks the status
// tones' contrast on Paper as well as the dark themes.
export const Tones: Story = {
  render: args => <Stack gap={12}>
    {themes.map(theme => <Slant key={theme.id} theme={theme.id} style={{ background: 'var(--sl-bg)', padding: 12, borderRadius: 8 }}>
      <Stack gap={8}>
        <Text variant="label">{theme.name}</Text>
        {variants.map(variant => <Row key={variant}>
          {tones.map(tone => <Button key={tone} {...args} variant={variant} tone={tone}>{tone}</Button>)}
        </Row>)}
      </Stack>
    </Slant>)}
  </Stack>,
}

// A destructive action: a danger fill, with the danger tone's secondary and
// ghost beside it. axe runs on it as on every story.
export const Danger: Story = {
  args: { tone: 'danger' },
  render: args => <Row>
    <Button {...args} variant="primary"><TrashIcon size={14} />Delete project</Button>
    <Button {...args} variant="secondary">Discard draft</Button>
    <Button {...args} variant="ghost">Remove</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Delete project' })
    await expect(button).toHaveAttribute('data-tone', 'danger')
    await expect(button).toHaveAttribute('data-variant', 'primary')
  },
}

// Loading sets aria-busy and aria-disabled but not `disabled`: the button keeps
// focus, and neither a click nor Enter or Space reaches onClick. A small,
// decorative Spinner leads the label, in the button's own text colour.
export const LoadingKeepsFocus: Story = {
  name: 'Loading keeps focus',
  args: { loading: true, children: 'Saving', variant: 'primary' },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Saving' })
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toHaveAttribute('aria-disabled', 'true')
    await expect(button).not.toHaveAttribute('disabled')
    const spinner = button.querySelector('.sl-spinner')
    if (!spinner) throw new Error('No spinner in the loading button')
    await expect(button.firstElementChild).toBe(spinner)
    await expect(spinner).toHaveAttribute('aria-hidden', 'true')
    await expect(spinner).toHaveAttribute('data-size', 'sm')
    await expect(spinner).not.toHaveAttribute('data-tone')
    const pixel = spinner.querySelector('.sl-spinner-pixel')
    if (!pixel) throw new Error('No spinner pixel')
    await expect(getComputedStyle(pixel).backgroundColor).toBe(getComputedStyle(button).color)
    await expect(canvasElement.querySelector('.sl-dots')).toBeNull()
    button.focus()
    await userEvent.click(button)
    await expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await expect(button).toHaveFocus()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Once loading ends the same button clicks as usual.
export const Clicks: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Save changes' })
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).toHaveAttribute('data-tone', 'accent')
    await expect(button).not.toHaveAttribute('aria-disabled')
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

// asChild renders the child, here a link, with the button's class and data
// attributes merged onto it, and adds no `type`.
export const AsChild: Story = {
  name: 'As child',
  args: { asChild: true, variant: 'primary', size: 'lg' },
  render: args => <Button {...args}><a href="#docs" className="docs-link">Read the docs</a></Button>,
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Read the docs' })
    await expect(link.tagName).toBe('A')
    await expect(link).toHaveClass('sl-btn', 'docs-link')
    await expect(link).toHaveAttribute('href', '#docs')
    await expect(link).toHaveAttribute('data-variant', 'primary')
    await expect(link).toHaveAttribute('data-tone', 'accent')
    await expect(link).toHaveAttribute('data-size', 'lg')
    await expect(link).not.toHaveAttribute('type')
    await expect(canvasElement.querySelector('button')).toBeNull()
  },
}

// A loading link shows the spinner inside itself and goes nowhere when clicked.
export const AsChildLoading: Story = {
  name: 'As child, loading',
  args: { asChild: true, loading: true },
  render: args => <Button {...args}><a href="#elsewhere">Opening</a></Button>,
  play: async ({ canvasElement, args }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Opening' })
    await expect(link).toHaveAttribute('aria-disabled', 'true')
    const spinner = link.querySelector('.sl-spinner')
    await expect(spinner).not.toBeNull()
    await expect(link.firstElementChild).toBe(spinner)
    await expect(spinner).toHaveAttribute('aria-hidden', 'true')
    await expect(spinner).toHaveAttribute('data-size', 'sm')
    const before = window.location.hash
    await userEvent.click(link)
    await expect(window.location.hash).toBe(before)
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

export const DocsDemo = docsDemo('button')
