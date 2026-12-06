import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { HoldButton, Row, Slant, Stack, Text, themes, TrashIcon } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { expectAnnounced } from '../../support/charts'
import { docsDemo, slantStory } from '../../support/slant'

const tones = ['accent', 'neutral', 'success', 'warning', 'danger'] as const
const variants = ['primary', 'secondary', 'ghost'] as const

const meta = {
  title: 'Slant/Controls/HoldButton',
  component: HoldButton,
  tags: ['slant'],
  ...slantStory,
  // A short hold keeps the tests quick; the component's default is 1200ms.
  args: { children: 'Delete project', duration: 300, onConfirm: fn(), onClick: fn() },
} satisfies Meta<typeof HoldButton>
export default meta
type Story = StoryObj<typeof meta>

// One user-event session per play function: a press and its release have to
// share the session's pointer and key state, which the direct APIs reset on
// every call.
type User = ReturnType<typeof userEvent.setup>
const holdButton = (canvasElement: HTMLElement, name = 'Delete project') => within(canvasElement).getByRole('button', { name })
// The fill's progress, 0–1, as the component last wrote it ('' before the first hold).
const progress = (button: HTMLElement) => button.style.getPropertyValue('--sl-hold-progress')
const pressPointer = (user: User, target: Element) => user.pointer({ keys: '[MouseLeft>]', target })
const releasePointer = (user: User, target: Element) => user.pointer({ keys: '[/MouseLeft]', target })

export const Playground: Story = {
  render: args => <HoldButton {...args}><TrashIcon size={14} />{args.children}</HoldButton>,
}

export const Variants: Story = {
  render: args => <Row>
    {variants.map(variant => <HoldButton key={variant} {...args} variant={variant}>{variant}</HoldButton>)}
    <HoldButton {...args} tone="neutral" size="sm">Archive</HoldButton>
    <HoldButton {...args} tone="accent" size="lg" variant="primary">Publish</HoldButton>
  </Row>,
}

// Holding the primary pointer for the whole duration confirms once, marks the
// button confirmed until it is let go, and says so through the root's polite
// announcer. Letting go resets the fill.
export const PointerHold: Story = {
  name: 'Pointer hold',
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement)
    await expect(button).not.toHaveAttribute('data-holding')
    await pressPointer(user, button)
    await expect(button).toHaveAttribute('data-holding')
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(button).toHaveAttribute('data-confirmed'))
    await expect(progress(button)).toBe('1')
    await expectAnnounced(canvasElement, 'Confirmed')
    await releasePointer(user, button)
    await expect(button).not.toHaveAttribute('data-holding')
    await expect(button).not.toHaveAttribute('data-confirmed')
    await expect(progress(button)).toBe('0')
    await expect(args.onConfirm).toHaveBeenCalledTimes(1)
  },
}

// Letting go early, or sliding off the button, confirms nothing: the fill
// drains back to empty.
export const EarlyRelease: Story = {
  name: 'Early release',
  args: { duration: 5000 },
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement)
    await pressPointer(user, button)
    await waitFor(() => expect(Number(progress(button))).toBeGreaterThan(0))
    await releasePointer(user, button)
    await expect(button).not.toHaveAttribute('data-holding')
    await waitFor(() => expect(progress(button)).toBe('0'))

    await pressPointer(user, button)
    await waitFor(() => expect(Number(progress(button))).toBeGreaterThan(0))
    await user.pointer({ target: canvasElement })
    await expect(button).not.toHaveAttribute('data-holding')
    await waitFor(() => expect(progress(button)).toBe('0'))
    await releasePointer(user, canvasElement)

    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

// Space or Enter holds as the pointer does; releasing the key ends the hold
// and keeps focus on the button.
export const KeyboardHold: Story = {
  name: 'Keyboard hold',
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement)
    button.focus()
    await user.keyboard('{Enter>}')
    await expect(button).toHaveAttribute('data-holding')
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(button).toHaveAttribute('data-confirmed'))
    await expectAnnounced(canvasElement, 'Confirmed')
    await user.keyboard('{/Enter}')
    await expect(button).not.toHaveAttribute('data-confirmed')
    await expect(progress(button)).toBe('0')

    await user.keyboard('[Space>]')
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(2))
    await user.keyboard('[/Space]')
    await expect(button).not.toHaveAttribute('data-holding')
    await expect(button).toHaveFocus()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

// Moving focus away lets go of a keyboard hold before it confirms.
export const BlurReleases: Story = {
  name: 'Blur releases',
  args: { duration: 5000 },
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement)
    button.focus()
    await user.keyboard('{Enter>}')
    await waitFor(() => expect(Number(progress(button))).toBeGreaterThan(0))
    button.blur()
    await waitFor(() => expect(button).not.toHaveAttribute('data-holding'))
    await waitFor(() => expect(progress(button)).toBe('0'))
    await user.keyboard('{/Enter}')
    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

// A plain click, or a tap of Enter or Space, confirms nothing. onClick still
// hears the click, but its default action is prevented, so not even a submit
// button submits its form.
const submitted = fn()
export const PlainClick: Story = {
  name: 'Plain click does nothing',
  render: args => <form onSubmit={event => { event.preventDefault(); submitted() }}>
    <HoldButton {...args} type="submit" />
  </form>,
  play: async ({ canvasElement, args }) => {
    submitted.mockClear()
    const user = userEvent.setup()
    const button = holdButton(canvasElement)
    await user.click(button)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    await waitFor(() => expect(progress(button)).toBe('0'))
    await expect(button).not.toHaveAttribute('data-holding')
    await expect(args.onConfirm).not.toHaveBeenCalled()
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await expect(submitted).not.toHaveBeenCalled()
  },
}

// The label is the name; the hint is the description, joined after any
// description the caller gives. An empty hint gives none.
export const Hint: Story = {
  render: args => <Stack gap={8}>
    <HoldButton {...args} />
    <Text id="revoke-note" variant="hint">Running agents lose access at once.</Text>
    <HoldButton {...args} aria-describedby="revoke-note" hint="Hold for a moment to revoke">Revoke key</HoldButton>
    <HoldButton {...args} hint="">Archive</HoldButton>
  </Stack>,
  play: async ({ canvasElement }) => {
    const button = holdButton(canvasElement)
    await expect(button).toHaveAccessibleName('Delete project')
    await expect(button).toHaveAccessibleDescription('Press and hold to confirm')
    const revoke = holdButton(canvasElement, 'Revoke key')
    await expect(revoke).toHaveAccessibleDescription('Running agents lose access at once. Hold for a moment to revoke')
    const archive = holdButton(canvasElement, 'Archive')
    await expect(archive).not.toHaveAttribute('aria-describedby')
  },
}

// The root's messages translate the hint and the announcement.
export const Messages: Story = {
  render: args => <Slant messages={{ holdToConfirm: 'Maintenir pour confirmer', confirmed: 'Confirmé' }}>
    <HoldButton {...args}>Supprimer</HoldButton>
  </Slant>,
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement, 'Supprimer')
    await expect(button).toHaveAccessibleDescription('Maintenir pour confirmer')
    await pressPointer(user, button)
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1))
    await expectAnnounced(canvasElement, 'Confirmé')
    await releasePointer(user, button)
  },
}

// Disabled is native: no hold starts and nothing confirms. Chrome still
// delivers pointer events to a disabled button, so one is sent straight at it,
// and two frames later the fill has not moved.
const frames = (count: number) => new Promise<void>(resolve => {
  const next = (left: number) => left ? requestAnimationFrame(() => next(left - 1)) : resolve()
  next(count)
})
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const button = holdButton(canvasElement)
    await expect(button).toBeDisabled()
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true, pointerId: 1, pointerType: 'mouse' }))
    await frames(2)
    await expect(button).not.toHaveAttribute('data-holding')
    await expect(Number(progress(button))).toBe(0)
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, isPrimary: true, pointerId: 1, pointerType: 'mouse' }))
    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

// Under RTL the fill grows from the inline start, the right: the clip comes
// off the left side and the cells run from the right edge.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><HoldButton {...args}>حذف المشروع</HoldButton></Slant>,
  play: async ({ canvasElement, args }) => {
    const user = userEvent.setup()
    const button = holdButton(canvasElement, 'حذف المشروع')
    const fill = button.querySelector('.sl-hold-fill') as HTMLElement
    await expect(getComputedStyle(button).getPropertyValue('--sl-hold-to').trim()).toBe('270deg')
    await expect(getComputedStyle(fill).clipPath).toMatch(/^inset\(0px 0px 0px /)
    await pressPointer(user, button)
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1))
    await releasePointer(user, button)
  },
}

// The ref reaches the button, which also takes className, style and other attributes.
const holdRef = createRef<HTMLButtonElement>()
export const Ref: Story = {
  render: args => <HoldButton {...args} ref={holdRef} className="danger-zone" style={{ minWidth: 180 }} data-testid="delete" />,
  play: async ({ canvasElement }) => {
    const button = holdButton(canvasElement)
    await expect(holdRef.current).toBe(button)
    await expect(button).toHaveClass('sl-btn', 'sl-hold', 'danger-zone')
    await expect(button).toHaveAttribute('data-testid', 'delete')
    await expect(button).toHaveAttribute('data-tone', 'danger')
    await expect(button).toHaveAttribute('data-variant', 'secondary')
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button.style.minWidth).toBe('180px')
    await expect(button.querySelector('.sl-hold-fill')).toHaveAttribute('aria-hidden', 'true')
    await expect(button.querySelector('.sl-hold-label')).toHaveTextContent('Delete project')
  },
}

// The label over the fill keeps 4.5:1 in every theme, tone and variant. axe
// can't judge text over a gradient, so this resolves the cell colour and the
// label colour and measures them.
// A computed colour (rgb(), color(srgb …), oklab() …) as sRGB bytes, read back off a one-pixel canvas.
let pixel: CanvasRenderingContext2D | null = null
function srgb(color: string) {
  pixel ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!pixel) throw new Error('No canvas')
  pixel.clearRect(0, 0, 1, 1)
  pixel.fillStyle = '#010203'
  pixel.fillStyle = color
  if (pixel.fillStyle === '#010203') throw new Error(`The canvas can't read the colour ${color}`)
  pixel.fillRect(0, 0, 1, 1)
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}
const channel = (value: number) => { const c = value / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const luminance = ([r, g, b]: number[]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(srgb(a)), luminance(srgb(b))].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

export const FillContrast: Story = {
  name: 'Fill contrast',
  render: args => <Stack gap={12}>
    {themes.map(theme => <Slant key={theme.id} theme={theme.id} style={{ background: 'var(--sl-bg)', padding: 12, borderRadius: 8 }}>
      <Stack gap={8}>
        <Text variant="label">{theme.name}</Text>
        {variants.map(variant => <Row key={variant}>
          {tones.map(tone => <HoldButton key={tone} {...args} variant={variant} tone={tone}>{`${theme.name} ${variant} ${tone}`}</HoldButton>)}
        </Row>)}
      </Stack>
    </Slant>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const buttons = Array.from(canvasElement.querySelectorAll<HTMLButtonElement>('.sl-hold'))
    await expect(buttons).toHaveLength(themes.length * variants.length * tones.length)
    const failures: string[] = []
    for (const button of buttons) {
      const fill = button.querySelector('.sl-hold-fill') as HTMLElement
      const probe = document.createElement('span')
      probe.style.color = 'var(--sl-hold-cell)'
      fill.append(probe)
      const cell = getComputedStyle(probe).color
      probe.remove()
      const label = button.querySelector('.sl-hold-label') as HTMLElement
      const ratio = contrast(getComputedStyle(label).color, cell)
      if (ratio < 4.5) failures.push(`${label.textContent}: ${ratio.toFixed(2)}`)
    }
    await expect(failures).toEqual([])
  },
}

export const DocsDemo = docsDemo('hold-button')
