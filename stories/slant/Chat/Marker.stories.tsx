import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Marker, Message, Slant, SparklesIcon, Stack, Thread } from '@tutn/slant'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Chat/Marker',
  component: Marker,
  tags: ['slant'],
  ...slantStory,
  args: { children: 'Switched to a faster model', time: '14:02' },
} satisfies Meta<typeof Marker>
export default meta
type Story = StoryObj<typeof meta>

const tones = ['neutral', 'accent', 'success', 'warning', 'danger'] as const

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

// A note: the slanted pixel, the text and the time, centred between two hairlines.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const note = within(canvasElement).getByRole('note')
    await expect(note).toHaveClass('sl-marker')
    await expect(note).toHaveAttribute('data-tone', 'accent')
    await expect(note).toHaveTextContent('Switched to a faster model, 14:02')
    // The mark is the slanted pixel, hidden from screen readers.
    const icon = note.querySelector('.sl-marker-icon')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    await expect(icon?.querySelector('.sl-pixel')).not.toBeNull()
    // The text and time are muted; the time is in the mono face.
    const muted = token(canvasElement, '--sl-muted')
    await expect(getComputedStyle(note).color).toBe(muted)
    const time = note.querySelector('.sl-marker-time')
    if (!time) throw new Error('No time')
    await expect(getComputedStyle(time).fontFamily).toContain('monospace')
    await expect(getComputedStyle(time).color).toBe(muted)
    // Hairlines on both sides, of equal length, with the row centred between them.
    const before = getComputedStyle(note, '::before'), after = getComputedStyle(note, '::after')
    await expect(before.borderTopStyle).toBe('solid')
    await expect(after.borderTopStyle).toBe('solid')
    await expect(Math.abs(Number.parseFloat(before.width) - Number.parseFloat(after.width))).toBeLessThan(0.5)
    await expect(Number.parseFloat(before.width)).toBeGreaterThan(16)
  },
}

// tone colours the mark only; the text stays muted in every tone.
export const Tones: Story = {
  render: args => <Stack gap={8}>
    {tones.map(tone => <Marker key={tone} {...args} tone={tone}>{tone}</Marker>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const notes = within(canvasElement).getAllByRole('note')
    await expect(notes).toHaveLength(tones.length)
    const muted = token(canvasElement, '--sl-muted')
    for (const [index, tone] of tones.entries()) {
      const note = notes[index]
      await expect(note).toHaveAttribute('data-tone', tone)
      await expect(getComputedStyle(note).color).toBe(muted)
      const icon = note.querySelector('.sl-marker-icon')
      if (!icon) throw new Error('No icon')
      const expected = token(canvasElement, tone === 'neutral' ? '--sl-muted' : `--sl-${tone}`)
      await expect(getComputedStyle(icon).color).toBe(expected)
    }
  },
}

// A custom icon takes the tone's colour and stays hidden; without a time
// there is no time element.
export const CustomIcon: Story = {
  name: 'Custom icon, no time',
  args: { icon: <SparklesIcon size={13} />, tone: 'success', time: undefined, children: 'Context compacted' },
  play: async ({ canvasElement }) => {
    const note = within(canvasElement).getByRole('note')
    const icon = note.querySelector('.sl-marker-icon')
    await expect(icon?.querySelector('svg')).not.toBeNull()
    await expect(icon?.querySelector('.sl-pixel')).toBeNull()
    await expect(getComputedStyle(icon as Element).color).toBe(token(canvasElement, '--sl-success'))
    await expect(note.querySelector('.sl-marker-time')).toBeNull()
    await expect(note).toHaveTextContent(/^Context compacted$/)
  },
}

// Between messages in a Thread it stretches across the log, and one added
// later lands in the log's polite live region.
function Conversation() {
  const [switched, setSwitched] = useState(false)
  return <Stack gap={12}>
    <Thread label="Conversation" maxHeight={260}>
      <Message author="user">Go deeper on the migration.</Message>
      <Marker tone="neutral" time="14:01">Conversation resumed</Marker>
      <Message author="assistant">Here is the full plan.</Message>
      {switched && <Marker icon={<SparklesIcon size={13} />} time="14:02">Switched to Deep</Marker>}
    </Thread>
    <Button onClick={() => setSwitched(true)}>Switch model</Button>
  </Stack>
}

export const InsideAThread: Story = {
  name: 'Inside a thread',
  render: () => <Conversation />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const log = canvas.getByRole('log', { name: 'Conversation' })
    const resumed = within(log).getByRole('note')
    // Full width: the log's content box, edge to edge.
    const box = log.getBoundingClientRect(), note = resumed.getBoundingClientRect()
    await expect(Math.abs(note.left - box.left)).toBeLessThan(1)
    await expect(note.width).toBeGreaterThan(box.width - 20)
    // The text sits centred between the hairlines.
    const text = resumed.querySelector('.sl-marker-text')?.getBoundingClientRect()
    if (!text) throw new Error('No text')
    const row = [resumed.querySelector('.sl-marker-icon'), resumed.querySelector('.sl-marker-time')].map(element => element?.getBoundingClientRect())
    const start = row[0]?.left ?? text.left, end = row[1]?.right ?? text.right
    await expect(Math.abs((start + end) / 2 - (note.left + note.right) / 2)).toBeLessThan(2)

    await userEvent.click(canvas.getByRole('button', { name: 'Switch model' }))
    await waitFor(() => expect(within(log).getAllByRole('note')).toHaveLength(2))
    await expect(log).toHaveAttribute('aria-live', 'polite')
    await expect(within(log).getAllByRole('note')[1]).toHaveTextContent('Switched to Deep, 14:02')
  },
}

// Under RTL the row mirrors: the mark leads from the right, the time ends on the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Marker {...args}>עברנו למודל מהיר</Marker></Slant>,
  play: async ({ canvasElement }) => {
    const note = within(canvasElement).getByRole('note')
    const icon = note.querySelector('.sl-marker-icon')?.getBoundingClientRect()
    const text = note.querySelector('.sl-marker-text')?.getBoundingClientRect()
    const time = note.querySelector('.sl-marker-time')?.getBoundingClientRect()
    if (!icon || !text || !time) throw new Error('Missing parts')
    await expect(icon.left).toBeGreaterThan(text.right - 1)
    await expect(text.left).toBeGreaterThan(time.right - 1)
  },
}

// The ref reaches the root, and className, style and other attributes land on it.
const markerRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Marker {...args} ref={markerRef} className="model-switch" style={{ marginBlock: 6 }} data-testid="marker" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('marker')
    await expect(markerRef.current).toBe(root)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveAttribute('role', 'note')
    await expect(root).toHaveClass('sl-marker', 'model-switch')
    await expect(root.style.marginBlock).toBe('6px')
  },
}

export const DocsDemo = docsDemo('marker')
