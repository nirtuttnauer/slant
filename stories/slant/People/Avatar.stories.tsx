import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, AvatarStack, Button, Row, Slant, Stack as Column, Text, themes, type AvatarPerson } from '@tutn/slant'
import { createRef, useState, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/People/Avatar',
  component: Avatar,
  subcomponents: { AvatarStack },
  tags: ['slant'],
  ...slantStory,
  args: { initials: 'AK', name: 'Ada K.', status: 'online', size: 34, tone: 'neutral' },
} satisfies Meta<typeof Avatar>
export default meta
type Story = StoryObj<typeof meta>

// A photo with an intrinsic size, inline so nothing is fetched.
const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#c9805f"/><circle cx="32" cy="26" r="12" fill="#5b3a2e"/></svg>')}`
// Not an image at all ("not an image" in base64): it fails to decode.
const broken = 'data:image/png;base64,bm90IGFuIGltYWdl'

const imageIn = (avatar: HTMLElement) => avatar.querySelector<HTMLImageElement>('.sl-avatar-image')
const initialsIn = (avatar: HTMLElement) => avatar.querySelector<HTMLElement>('.sl-avatar-initials')
// The initials' own visibility. toBeVisible would also read the avatar's pop
// entrance, which starts from opacity 0.
const initialsVisibility = (avatar: HTMLElement) => {
  const initials = initialsIn(avatar)
  return initials ? getComputedStyle(initials).visibility : 'missing'
}

export const Playground: Story = {}

export const Presence: Story = {
  render: () => <Row gap={12}>
    <Avatar initials="AK" name="Ada K." status="online" />
    <Avatar initials="JR" name="Juno R." status="away" tone="accent" />
    <Avatar initials="TS" name="Tal S." status="offline" />
  </Row>,
}

// A photo that loads covers the circle and hides the initials; it's alt="",
// so the name (with the status) is still what screen readers hear.
export const Photo: Story = {
  render: () => <Avatar name="Ada K." src={photo} status="online" data-testid="ada" />,
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByTestId('ada')
    await waitFor(() => expect(avatar).toHaveAttribute('data-loaded', ''))
    const image = imageIn(avatar)
    await expect(image).toHaveAttribute('alt', '')
    await expect(image?.naturalWidth).toBeGreaterThan(0)
    await expect(within(canvasElement).queryByRole('img')).toBeNull()
    await expect(initialsIn(avatar)).toHaveTextContent('AK')
    await expect(initialsVisibility(avatar)).toBe('hidden')
    await expect(avatar).toHaveTextContent('Ada K., online')
    // The photo fills the circle inside the border (layout sizes: the pop entrance scales the box).
    await expect(image?.offsetWidth).toBe(avatar.clientWidth)
    await expect(image?.offsetHeight).toBe(avatar.clientHeight)
  },
}

// A photo that fails to load is dropped, and the initials stay.
export const BrokenImage: Story = {
  name: 'Broken image',
  render: () => <Avatar name="Juno Rao" src={broken} data-testid="juno" />,
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByTestId('juno')
    await waitFor(() => expect(imageIn(avatar)).toBeNull())
    await expect(avatar).not.toHaveAttribute('data-loaded')
    await expect(initialsIn(avatar)).toHaveTextContent('JR')
    await expect(initialsVisibility(avatar)).toBe('visible')
    await expect(avatar).toHaveTextContent('Juno Rao')
  },
}

// A new src starts over: a broken photo falls back, a good one then loads,
// and a broken one again falls back again.
export const ChangingSource: Story = {
  name: 'Changing source',
  render: function ChangingSource() {
    const [src, setSrc] = useState(broken)
    return <Row gap={12}>
      <Avatar name="Tal Shapiro" src={src} data-testid="tal" />
      <Button size="sm" onClick={() => setSrc(photo)}>Good photo</Button>
      <Button size="sm" onClick={() => setSrc(broken)}>Broken photo</Button>
    </Row>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const avatar = canvas.getByTestId('tal')
    await waitFor(() => expect(imageIn(avatar)).toBeNull())
    await userEvent.click(canvas.getByRole('button', { name: 'Good photo' }))
    await waitFor(() => expect(avatar).toHaveAttribute('data-loaded', ''))
    await expect(imageIn(avatar)?.naturalWidth).toBeGreaterThan(0)
    await userEvent.click(canvas.getByRole('button', { name: 'Broken photo' }))
    await expect(avatar).not.toHaveAttribute('data-loaded')
    await waitFor(() => expect(imageIn(avatar)).toBeNull())
    await expect(initialsVisibility(avatar)).toBe('visible')
  },
}

// The markup React would render first, as a server would send it.
function markup(element: ReactElement) {
  const scratch = document.createElement('div')
  const root = createRoot(scratch)
  flushSync(() => root.render(element))
  const html = scratch.innerHTML
  root.unmount()
  return html
}

// An image that settles before hydration fires its load or error event while
// React isn't listening yet. The avatar reads where it stands on mount, so a
// failed photo still falls back and a loaded one still hides the initials.
export const BeforeHydration: Story = {
  name: 'Before hydration',
  render: () => <Row gap={12}><div data-testid="failed" /><div data-testid="loaded" /></Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const hydrate = async (host: HTMLElement, element: ReactElement) => {
      host.innerHTML = markup(element)
      const image = host.querySelector('img')
      await waitFor(() => expect(image?.complete).toBe(true))
      const mismatches: unknown[] = []
      const root = hydrateRoot(host, element, { onRecoverableError: error => mismatches.push(error) })
      return { image, root, mismatches }
    }

    const failed = canvas.getByTestId('failed')
    const first = await hydrate(failed, <Avatar name="Omer Ben" src={broken} />)
    await waitFor(() => expect(failed.querySelector('.sl-avatar-image')).toBeNull())
    await expect(failed.querySelector('.sl-avatar-initials')).toHaveTextContent('OB')
    await expect(first.mismatches).toEqual([])
    first.root.unmount()

    const loaded = canvas.getByTestId('loaded')
    const second = await hydrate(loaded, <Avatar name="Noa Peretz" src={photo} />)
    await waitFor(() => expect(loaded.querySelector('.sl-avatar')).toHaveAttribute('data-loaded', ''))
    // Hydration kept the server's image rather than rendering a new one.
    await expect(loaded.querySelector('.sl-avatar-image')).toBe(second.image)
    await expect(second.mismatches).toEqual([])
    second.root.unmount()
  },
}

// Without initials, the avatar takes the first letters of the first two words
// of the name, uppercased. Initials passed in still win.
export const DerivedInitials: Story = {
  name: 'Derived initials',
  render: () => <Row gap={12}>
    <Avatar name="ada lovelace" data-testid="two" />
    <Avatar name="  Juno   River Rao " data-testid="three" />
    <Avatar name="Cher" data-testid="one" />
    <Avatar name="Éva Ölund" data-testid="accents" />
    <Avatar name="Tal Shapiro" initials="T" data-testid="given" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const initials = (id: string) => initialsIn(canvas.getByTestId(id))
    await expect(initials('two')).toHaveTextContent(/^AL$/)
    await expect(initials('three')).toHaveTextContent(/^JR$/)
    await expect(initials('one')).toHaveTextContent(/^C$/)
    await expect(initials('accents')).toHaveTextContent(/^ÉÖ$/)
    await expect(initials('given')).toHaveTextContent(/^T$/)
    await expect(canvas.getByTestId('two')).toHaveTextContent('ada lovelace')
  },
}

// Past `max`, the rest collapse into one "+N" bubble that reads "N more".
export const Stack: Story = {
  render: () => <AvatarStack label="People on this project" max={3} people={[
    { id: 'a', initials: 'AK', name: 'Ada K.', status: 'online' }, { id: 'j', initials: 'JR', name: 'Juno R.' },
    { id: 't', initials: 'TS', name: 'Tal S.' }, { id: 'n', initials: 'NP', name: 'Noa P.' },
  ]} />,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'People on this project' })
    const items = within(list).getAllByRole('listitem')
    await expect(items).toHaveLength(4)
    await expect(items[0]).toHaveTextContent('Ada K., online')
    await expect(items[3]).toHaveTextContent('+1')
    await expect(items[3]).toHaveTextContent('1 more')
  },
}

// A <Slant messages> root renames what screen readers hear.
export const Messages: Story = {
  render: () => <Slant messages={{ presence: (name, status) => `${name} (${status === 'online' ? 'here' : 'not here'})`, more: count => `and ${count} others` }}>
    <AvatarStack label="People on this project" max={1} people={[
      { id: 'a', initials: 'AK', name: 'Ada K.', status: 'online' }, { id: 'j', initials: 'JR', name: 'Juno R.' },
      { id: 't', initials: 'TS', name: 'Tal S.' },
    ]} />
  </Slant>,
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent('Ada K. (here)')
    await expect(items[1]).toHaveTextContent('and 2 others')
  },
}

const team: AvatarPerson[] = [
  { id: 'ak', name: 'Ada K.', src: photo, status: 'online' },
  { id: 'jr', name: 'Juno R.', status: 'away' },
  { id: 'ts', name: 'Tal S.', status: 'offline' },
  { id: 'np', name: 'Noa P.', src: broken },
  { id: 'ob', name: 'Omer B.', status: 'online' },
]

const onOpenChange = fn()
const bubbleIn = (canvasElement: HTMLElement) => within(canvasElement).getByRole('button', { name: '3 more' })
const panelOf = (bubble: HTMLElement) => {
  const panel = document.getElementById(bubble.getAttribute('aria-controls') ?? '')
  if (!panel) throw new Error('The bubble controls no element.')
  return panel
}
// Open: not hidden, and visible once its rise-in entrance (from opacity 0) ends.
const expectOpen = async (panel: HTMLElement) => {
  await expect(panel).not.toHaveAttribute('hidden')
  await waitFor(() => expect(panel).toBeVisible())
}
const expectClosed = async (panel: HTMLElement) => {
  await expect(panel).toHaveAttribute('hidden')
  await expect(panel).not.toBeVisible()
}

// The "+N" bubble is a button that opens a list of everyone right after the
// stack: avatar, name and a muted status word, each row read once through
// messages.presence. A click opens and closes it, aria-expanded follows, and
// focus stays on the bubble.
export const OpensUp: Story = {
  name: 'Opens up',
  render: () => <Column gap={6}><AvatarStack label="People on this project" max={2} people={team} onOpenChange={onOpenChange} /></Column>,
  play: async ({ canvasElement }) => {
    onOpenChange.mockClear()
    const bubble = bubbleIn(canvasElement)
    const panel = panelOf(bubble)
    await expect(bubble).toHaveTextContent('+3')
    await expect(bubble).toHaveAttribute('aria-expanded', 'false')
    await expectClosed(panel)
    await expect(panel).toHaveClass('sl-avatars-panel')
    // Right after the stack.
    await expect(panel.previousElementSibling).toBe(within(canvasElement).getByRole('list', { name: 'People on this project' }))

    await userEvent.click(bubble)
    await expect(bubble).toHaveAttribute('aria-expanded', 'true')
    await expect(onOpenChange).toHaveBeenLastCalledWith(true)
    await expectOpen(panel)
    await expect(bubble).toHaveFocus()
    const rows = within(panel).getAllByRole('listitem')
    await expect(rows).toHaveLength(5)
    await expect(rows[0]).toHaveTextContent('Ada K., online')
    await expect(rows[1]).toHaveTextContent('Juno R., away')
    await expect(rows[3]).toHaveTextContent('Noa P.')
    await expect(rows[1].querySelector('.sl-avatars-panel-name')).toHaveTextContent('Juno R.')
    await expect(rows[1].querySelector('.sl-avatars-panel-status')).toHaveTextContent('away')
    await expect(rows[3].querySelector('.sl-avatars-panel-status')).toBeNull()
    // Photos and initials as in the stack: Ada's photo loads, Noa's fails back to NP.
    await waitFor(() => expect(rows[0].querySelector('.sl-avatar')).toHaveAttribute('data-loaded', ''))
    await waitFor(() => expect(rows[3].querySelector('.sl-avatar-image')).toBeNull())
    await expect(rows[3].querySelector('.sl-avatar-initials')).toHaveTextContent('NP')

    await userEvent.click(bubble)
    await expect(bubble).toHaveAttribute('aria-expanded', 'false')
    await expect(onOpenChange).toHaveBeenLastCalledWith(false)
    await expectClosed(panel)
  },
}

// Enter and Space press the bubble like any button.
export const OpensByKeyboard: Story = {
  name: 'Opens by keyboard',
  render: () => <Column gap={6}><AvatarStack label="People on this project" max={2} people={team} /></Column>,
  play: async ({ canvasElement }) => {
    const bubble = bubbleIn(canvasElement)
    const panel = panelOf(bubble)
    bubble.focus()
    await expect(bubble).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(bubble).toHaveAttribute('aria-expanded', 'true')
    await expectOpen(panel)
    await userEvent.keyboard('{Enter}')
    await expect(bubble).toHaveAttribute('aria-expanded', 'false')
    await expectClosed(panel)
    await userEvent.keyboard(' ')
    await expect(bubble).toHaveAttribute('aria-expanded', 'true')
    await expectOpen(panel)
    await userEvent.keyboard(' ')
    await expect(bubble).toHaveAttribute('aria-expanded', 'false')
    await expectClosed(panel)
  },
}

// Controlled: the stack shows what `open` says and asks through onOpenChange.
export const Controlled: Story = {
  render: function Controlled() {
    const [open, setOpen] = useState(true)
    return <Column gap={6}>
      <AvatarStack label="People on this project" max={2} people={team} open={open} onOpenChange={setOpen} />
      <div><Button size="sm" onClick={() => setOpen(false)}>Collapse</Button></div>
    </Column>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const bubble = bubbleIn(canvasElement)
    await expect(bubble).toHaveAttribute('aria-expanded', 'true')
    await expectOpen(panelOf(bubble))
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse' }))
    await expect(bubble).toHaveAttribute('aria-expanded', 'false')
    await expectClosed(panelOf(bubble))
    await userEvent.click(bubble)
    await expect(bubble).toHaveAttribute('aria-expanded', 'true')
    await expectOpen(panelOf(bubble))
  },
}

// expandable={false} keeps the static bubble: no button, no list.
export const Static: Story = {
  render: () => <AvatarStack label="People on this project" max={2} people={team} expandable={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('button')).toBeNull()
    const items = within(canvas.getByRole('list', { name: 'People on this project' })).getAllByRole('listitem')
    await expect(items).toHaveLength(3)
    await expect(items[2]).toHaveTextContent('3 more')
    await expect(canvasElement.querySelector('.sl-avatars-panel')).toBeNull()
  },
}

// Under RTL the stack runs from the right and the presence pixel sits at the
// bottom-left; the open list's rows run from the right too.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Column gap={6}><AvatarStack label="People on this project" max={2} people={team} defaultOpen /></Column></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const stack = canvas.getByRole('list', { name: 'People on this project' })
    const [first, second] = within(stack).getAllByRole('listitem')
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(second.getBoundingClientRect().left)
    const avatar = first.querySelector<HTMLElement>('.sl-avatar')
    const pixel = first.querySelector<HTMLElement>('.sl-avatar-status')
    await expect(pixel?.getBoundingClientRect().left).toBeLessThan((avatar?.getBoundingClientRect().left ?? 0) + 8)
    const row = within(panelOf(bubbleIn(canvasElement))).getAllByRole('listitem')[1]
    const rowAvatar = row.querySelector('.sl-avatar')?.getBoundingClientRect()
    const rowName = row.querySelector('.sl-avatars-panel-name')?.getBoundingClientRect()
    await expect(rowAvatar?.left).toBeGreaterThan(rowName?.left ?? Number.POSITIVE_INFINITY)
  },
}

// The ref, className and other attributes reach the root: Avatar's <span>, AvatarStack's <ul>.
const avatarRef = createRef<HTMLSpanElement>()
const stackRef = createRef<HTMLUListElement>()
export const Ref: Story = {
  render: () => <Row gap={12}>
    <Avatar name="Ada K." ref={avatarRef} className="owner" data-testid="owner" />
    <AvatarStack label="Reviewers" people={team} max={2} ref={stackRef} className="reviewers" data-testid="reviewers" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(avatarRef.current).toBe(canvas.getByTestId('owner'))
    await expect(avatarRef.current).toHaveClass('sl-avatar', 'owner')
    await expect(stackRef.current).toBe(canvas.getByTestId('reviewers'))
    await expect(stackRef.current).toHaveClass('sl-avatars', 'reviewers')
    await expect(stackRef.current?.tagName).toBe('UL')
  },
}

// Names with known tints: FNV-1a over the trimmed name's code points, mod 5, plus 1.
const tinted = [
  { name: 'Juno Rao', tint: '1' }, { name: 'Ada Lovelace', tint: '2' }, { name: 'Linus Pauling', tint: '3' },
  { name: 'Grace Hopper', tint: '4' }, { name: 'Noa Peretz', tint: '5' },
]
// A colour as the browser resolves it beside an element: a token's
// (`--sl-text`), or any colour value, such as a color-mix() of tokens.
function resolve(element: Element, value: string) {
  const probe = document.createElement('span')
  probe.style.color = value.startsWith('--') ? `var(${value})` : value
  ;(element.parentElement ?? element).append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}
const token = resolve

// tone="tint" picks one of five tints from the name, so the same name gets
// the same tint in every avatar, on every render and every page; different
// names spread over all five. Each is --sl-chart-<n> mixed into the surface,
// under initials in --sl-text. Surrounding space doesn't change the tint.
export const Tint: Story = {
  name: 'Tint from the name',
  render: function Tint() {
    const [size, setSize] = useState(34)
    return <Column gap={12}>
      <Row gap={12} data-testid="spread">{tinted.map(({ name }) => <Avatar key={name} name={name} tone="tint" size={size} />)}</Row>
      <Row gap={12}>
        <Avatar name="Ada Lovelace" tone="tint" status="online" data-testid="again" />
        <Avatar name="  Ada Lovelace " tone="tint" data-testid="spaced" />
      </Row>
      <div><Button size="sm" onClick={() => setSize(44)}>Grow</Button></div>
    </Column>
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const spread = () => Array.from(canvas.getByTestId('spread').querySelectorAll<HTMLElement>('.sl-avatar'))
    await expect(spread().map(avatar => avatar.dataset.tint)).toEqual(tinted.map(({ tint }) => tint))
    for (const avatar of spread()) {
      await expect(avatar).toHaveAttribute('data-tone', 'tint')
      await expect(getComputedStyle(avatar).backgroundColor).toBe(resolve(avatar, `color-mix(in srgb, var(--sl-chart-${avatar.dataset.tint}) 24%, var(--sl-surface))`))
      await expect(getComputedStyle(avatar).color).toBe(token(avatar, '--sl-text'))
    }
    // Five different backgrounds.
    await expect(new Set(spread().map(avatar => getComputedStyle(avatar).backgroundColor)).size).toBe(5)
    await expect(canvas.getByTestId('again')).toHaveAttribute('data-tint', '2')
    await expect(canvas.getByTestId('spaced')).toHaveAttribute('data-tint', '2')
    await expect(canvas.getByTestId('again')).toHaveTextContent('Ada Lovelace, online')
    await userEvent.click(canvas.getByRole('button', { name: 'Grow' }))
    await waitFor(() => expect(spread()[1].style.getPropertyValue('--sl-avatar-size')).toBe('44px'))
    await expect(spread().map(avatar => avatar.dataset.tint)).toEqual(tinted.map(({ tint }) => tint))
  },
}

// `tint` picks the tint instead of the name's, and alone it implies
// tone="tint". Another tone wins over it: no tint is drawn.
export const TintOverride: Story = {
  name: 'Tint override',
  render: () => <Row gap={12}>
    <Avatar name="Ada Lovelace" tint={5} data-testid="picked" />
    <Avatar name="Ada Lovelace" tone="tint" tint={4} data-testid="toned" />
    <Avatar name="Ada Lovelace" tone="accent" tint={4} data-testid="accent" />
    <Avatar name="Ada Lovelace" data-testid="neutral" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByTestId('picked')).toHaveAttribute('data-tone', 'tint')
    await expect(canvas.getByTestId('picked')).toHaveAttribute('data-tint', '5')
    await expect(canvas.getByTestId('toned')).toHaveAttribute('data-tint', '4')
    await expect(canvas.getByTestId('accent')).toHaveAttribute('data-tone', 'accent')
    await expect(canvas.getByTestId('accent')).not.toHaveAttribute('data-tint')
    await expect(canvas.getByTestId('neutral')).toHaveAttribute('data-tone', 'neutral')
    await expect(canvas.getByTestId('neutral')).not.toHaveAttribute('data-tint')
  },
}

// Without a name, or with an empty one, the avatar is the placeholder for
// nobody: a dashed hairline circle with no fill and a muted person glyph,
// named "Unassigned" (its tooltip and hidden text). A status still shows and
// reads; a tint doesn't apply.
export const Unassigned: Story = {
  render: () => <Row gap={12}>
    <Avatar data-testid="none" />
    <Avatar name="" size={44} data-testid="empty" />
    <Avatar name="   " status="away" tone="tint" data-testid="blank" />
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const id of ['none', 'empty', 'blank']) {
      const avatar = canvas.getByTestId(id)
      await expect(avatar).toHaveAttribute('data-unassigned', '')
      await expect(avatar).toHaveAttribute('title', 'Unassigned')
      await expect(avatar).not.toHaveAttribute('data-tint')
      await expect(initialsIn(avatar)).toBeNull()
      const glyph = avatar.querySelector('svg.sl-avatar-glyph')
      await expect(glyph).toHaveAttribute('aria-hidden', 'true')
      const style = getComputedStyle(avatar)
      await expect(style.borderTopStyle).toBe('dashed')
      await expect(style.borderTopWidth).toBe('1px')
      await expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)')
      await expect(style.color).toBe(token(avatar, '--sl-muted'))
    }
    await expect(canvas.getByTestId('none')).toHaveTextContent(/^Unassigned$/)
    await expect(canvas.getByTestId('empty').querySelector('svg')).toHaveAttribute('width', '22')
    await expect(canvas.getByTestId('blank')).toHaveTextContent('Unassigned, away')
    await expect(canvas.getByTestId('blank').querySelector('.sl-avatar-status')).toHaveAttribute('data-status', 'away')
  },
}

// The words come from the root's messages.
export const UnassignedMessages: Story = {
  name: 'Unassigned messages',
  render: () => <Slant messages={{ unassigned: 'Non attribué' }}><Avatar data-testid="nobody" /></Slant>,
  play: async ({ canvasElement }) => {
    const avatar = within(canvasElement).getByTestId('nobody')
    await expect(avatar).toHaveAttribute('title', 'Non attribué')
    await expect(avatar).toHaveTextContent('Non attribué')
  },
}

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

// In every theme, each tint keeps its initials at 4.5:1 or more, and the
// unassigned glyph and dashed edge keep 3:1 against the page.
export const TintContrast: Story = {
  name: 'Tint contrast',
  render: () => <Column gap={12}>
    {themes.map(theme => <Slant key={theme.id} theme={theme.id} data-testid={`theme-${theme.id}`} style={{ background: 'var(--sl-bg)', padding: 12, borderRadius: 8 }}>
      <Column gap={8}>
        <Text variant="label">{theme.name}</Text>
        <Row gap={10}>
          {tinted.map(({ name }) => <Avatar key={name} name={name} tone="tint" />)}
          <Avatar />
        </Row>
      </Column>
    </Slant>)}
  </Column>,
  play: async ({ canvasElement }) => {
    const failures: string[] = []
    for (const theme of themes) {
      const root = within(canvasElement).getByTestId(`theme-${theme.id}`)
      const page = getComputedStyle(root).backgroundColor
      for (const avatar of Array.from(root.querySelectorAll<HTMLElement>('.sl-avatar[data-tint]'))) {
        const style = getComputedStyle(avatar)
        const ratio = contrast(style.color, style.backgroundColor)
        if (ratio < 4.5) failures.push(`${theme.id} tint ${avatar.dataset.tint}: ${ratio.toFixed(2)}`)
      }
      const nobody = root.querySelector<HTMLElement>('.sl-avatar[data-unassigned]')
      if (!nobody) throw new Error('No unassigned avatar')
      const style = getComputedStyle(nobody)
      for (const [part, color] of [['glyph', style.color], ['edge', style.borderTopColor]]) {
        const ratio = contrast(color, page)
        if (ratio < 3) failures.push(`${theme.id} unassigned ${part}: ${ratio.toFixed(2)}`)
      }
    }
    await expect(failures).toEqual([])
  },
}

export const DocsDemo = docsDemo('avatar')
