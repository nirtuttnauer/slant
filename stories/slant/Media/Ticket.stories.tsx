import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Pixel, Slant, Stack, Text, Ticket } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const artwork = <div style={{ display: 'grid', placeItems: 'center', minHeight: 160, background: 'var(--sl-accent-soft)' }}><Pixel size={48} /></div>

function SaveTicket() {
  const [saved, setSaved] = useState(false)
  return <Ticket media={artwork} footer={<Button onClick={() => setSaved(true)}>Save ticket</Button>}>
    <Stack><Text as="h3" variant="title">Field notes</Text><Text role="status">{saved ? 'Saved for later' : 'Ready to save'}</Text></Stack>
  </Ticket>
}

const meta = {
  title: 'Slant/Media/Ticket',
  component: Ticket,
  tags: ['slant'],
  ...slantStory,
  args: { media: artwork },
  render: args => <Ticket {...args} data-testid="ticket"><Text as="h3" variant="title">Field notes</Text><Text muted>A place for the next idea.</Text></Ticket>,
} satisfies Meta<typeof Ticket>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const LiveAction: Story = {
  render: () => <SaveTicket />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Save ticket' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('status')).toHaveTextContent('Saved for later')
    await expect(canvas.getByRole('heading', { name: 'Field notes' })).toBeVisible()
  },
}

export const TransparentCutouts: Story = {
  render: args => <div style={{ padding: 24, background: 'linear-gradient(110deg, var(--sl-accent-soft), var(--sl-bg))' }}>
    <Ticket {...args} data-testid="ticket"><Text as="h3" variant="title">The backdrop shows through</Text><Text>Both panels use masks for the circular cutouts.</Text></Ticket>
  </div>,
  play: async ({ canvasElement }) => {
    const ticket = within(canvasElement).getByTestId('ticket')
    await expect(getComputedStyle(ticket).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    for (const panel of ticket.querySelectorAll('.sl-ticket-media, .sl-ticket-body')) {
      await expect(getComputedStyle(panel).maskImage).toContain('radial-gradient')
      await expect(getComputedStyle(panel).maskComposite).toMatch(/^intersect(?:, intersect)*$/)
    }
  },
}

export const NarrowContainer: Story = {
  render: args => <div style={{ width: 260, maxWidth: '100%' }}>
    <Ticket {...args} data-testid="ticket" footer={<Text variant="mono">A-LONG-REFERENCE-THAT-MUST-WRAP-WITHOUT-OVERFLOW</Text>}>
      <Text as="h3" variant="title">An unusually long title that belongs in a narrow column</Text>
    </Ticket>
  </div>,
  play: async ({ canvasElement }) => {
    const ticket = within(canvasElement).getByTestId('ticket')
    const media = ticket.querySelector('.sl-ticket-media')?.getBoundingClientRect()
    const body = ticket.querySelector('.sl-ticket-body')?.getBoundingClientRect()
    if (!media || !body) throw new Error('Ticket must have both panels')
    await expect(body.top).toBeCloseTo(media.bottom, 0)
    await expect(body.left).toBeCloseTo(media.left, 0)
    await expect(ticket.scrollWidth).toBeLessThanOrEqual(ticket.clientWidth)
  },
}

export const ContentOnly: Story = {
  args: { media: undefined },
  play: async ({ canvasElement }) => {
    const ticket = within(canvasElement).getByTestId('ticket')
    await expect(ticket).not.toHaveAttribute('data-media')
    await expect(ticket.querySelector('.sl-ticket-media')).toBeNull()
    await expect(ticket.querySelector('.sl-ticket-footer')).toBeNull()
    const body = ticket.querySelector('.sl-ticket-body')
    if (!body) throw new Error('Ticket must have a content panel')
    await expect(getComputedStyle(body).maskImage).toBe('none')
  },
}

const ticketRef = createRef<HTMLDivElement>()
export const RefAndDirection: Story = {
  render: args => <Slant dir="rtl"><Ticket {...args} ref={ticketRef} data-testid="ticket" className="project-ticket" role="group" aria-label="Project ticket">
    <Text as="h3" variant="title">Field notes</Text>
  </Ticket></Slant>,
  play: async ({ canvasElement }) => {
    const ticket = within(canvasElement).getByRole('group', { name: 'Project ticket' })
    await expect(ticketRef.current).toBe(ticket)
    await expect(ticket).toHaveClass('sl-ticket', 'project-ticket')
    await expect(getComputedStyle(ticket).getPropertyValue('--sl-ticket-media-edge').trim()).toBe('left')
  },
}

export const DocsDemo = docsDemo('ticket')
