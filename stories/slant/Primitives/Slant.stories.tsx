import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert, Badge, Button, Row, Slant, Text, themes, type SlantProps } from '@tutn/slant'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Slant',
  component: Slant,
  tags: ['slant'],
  ...slantStory,
  args: { theme: 'moon' },
  render: args => <Slant {...args} style={{ background: 'var(--sl-bg)', padding: 16, borderRadius: 10 }}>
    <Row><Button variant="primary">Deploy</Button><Badge tone="success" pixel>Live</Badge><Text variant="hint">Tokens from the {args.theme} theme</Text></Row>
  </Slant>,
} satisfies Meta<typeof Slant>
export default meta
type Story = StoryObj<typeof meta>

export const Root: Story = {}

// Each theme as a nested root, so one story shows all four at once.
export const EveryTheme: Story = {
  name: 'Every theme',
  render: () => <Row>{themes.map(theme => <Slant key={theme.id} theme={theme.id} style={{ background: 'var(--sl-bg)', padding: 16, borderRadius: 10 }}>
    <Button variant="primary">{theme.name}</Button>
  </Slant>)}</Row>,
}

const token = (element: Element, name: string) => getComputedStyle(element).getPropertyValue(name).trim()

// A nested root without a theme keeps its parent's instead of falling back to
// Sage, and color-scheme follows the theme.
export const NestedInherits: Story = {
  name: 'Nested root inherits',
  render: () => <Slant theme="paper" data-testid="outer" style={{ background: 'var(--sl-bg)', padding: 16, borderRadius: 10 }}>
    <Slant data-testid="inner"><Text>Paper all the way down</Text></Slant>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const outer = canvas.getByTestId('outer'), inner = canvas.getByTestId('inner')
    await expect(token(outer, '--sl-bg')).toBe('#f4f4ef')
    await expect(token(inner, '--sl-bg')).toBe('#f4f4ef')
    await expect(token(inner, '--sl-accent')).toBe('#4f6443')
    await expect(getComputedStyle(inner).colorScheme).toBe('light')
    await expect(inner).not.toHaveAttribute('data-theme')
  },
}

// Density moves the control scale for the subtree, and a nested root keeps it;
// dir is written on the root it was given to.
export const DensityAndDirection: Story = {
  name: 'Density and direction',
  render: () => <Slant density="comfortable" dir="rtl" data-testid="outer">
    <Slant data-testid="inner"><Button>Save</Button></Slant>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const outer = canvas.getByTestId('outer'), inner = canvas.getByTestId('inner')
    await expect(token(outer, '--sl-control-md')).toBe('40px')
    await expect(token(inner, '--sl-control-md')).toBe('40px')
    await expect(outer).toHaveAttribute('dir', 'rtl')
    await expect(getComputedStyle(inner).direction).toBe('rtl')
  },
}

// Only the outermost root renders the announcer's live regions; the story's
// decorator is that root here, so the story's own root adds none.
export const Announcer: Story = {
  render: () => <Slant theme="ember" data-testid="nested" style={{ background: 'var(--sl-bg)', padding: 16, borderRadius: 10 }}><Text>Nested</Text></Slant>,
  play: async ({ canvasElement }) => {
    const nested = within(canvasElement).getByTestId('nested')
    await expect(nested.querySelectorAll('[data-sl-announcer]')).toHaveLength(0)
    const outermost = nested.parentElement?.closest('.slant')
    await expect(outermost?.querySelector(':scope > [data-sl-announcer="polite"]')).toHaveAttribute('aria-live', 'polite')
    await expect(outermost?.querySelector(':scope > [data-sl-announcer="assertive"]')).toHaveAttribute('aria-live', 'assertive')
  },
}

// Overrides can arrive after mounting, change keys, and return to inheritance.
export const DynamicMessages: Story = {
  name: 'Dynamic messages',
  render: function Render() {
    const [messages, setMessages] = useState<SlantProps['messages']>()
    return <Slant messages={{ dismiss: 'Parent dismiss' }}>
      <Row>
        <Button onClick={() => setMessages({ dismiss: 'Cerrar' })}>Translate</Button>
        <Button onClick={() => setMessages({ dismiss: 'Fermer' })}>Change translation</Button>
        <Button onClick={() => setMessages({ close: 'Fermer' })}>Change key</Button>
        <Button onClick={() => setMessages(undefined)}>Reset translation</Button>
      </Row>
      <Slant messages={messages}><Alert title="Message preview" onDismiss={() => {}} /></Slant>
    </Slant>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('button', { name: 'Parent dismiss' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Translate' }))
    await expect(canvas.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Change translation' }))
    await expect(canvas.getByRole('button', { name: 'Fermer' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Change key' }))
    await expect(canvas.getByRole('button', { name: 'Parent dismiss' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Translate' }))
    await expect(canvas.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Reset translation' }))
    await expect(canvas.getByRole('button', { name: 'Parent dismiss' })).toBeInTheDocument()
  },
}

export const DocsDemo = docsDemo('theming')
