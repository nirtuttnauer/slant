import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ImageViewer, Row, Slant, Stack, Text, type ImageViewerImage, type ImageViewerProps } from '@tutn/slant'
import { expect, fn, spyOn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A test picture: a flat ground with nine slanted pixels in a square at its
// centre, each leaning 9° like the TUTN mark. No network: an SVG data URI.
function swatch(ground: string, mark: string, width: number, height: number) {
  const size = Math.round(Math.min(width, height) / 8), lean = (size * Math.tan(Math.PI / 20)) / 2
  let marks = ''
  for (let row = -1; row <= 1; row++) {
    for (let column = -1; column <= 1; column++) {
      const x = width / 2 + column * size * 1.2 - size / 2, y = height / 2 + row * size * 1.2 - size / 2
      marks += `M${x - lean} ${y}h${size}l${2 * lean} ${size}h${-size}z`
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${ground}"/><path d="${marks}" fill="${mark}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const shots: ImageViewerImage[] = [
  { src: swatch('#1d4e5f', '#f1c27d', 1000, 1000), alt: 'Nine amber slanted pixels in a square on deep teal', caption: 'Amber on teal' },
  { src: swatch('#3b2a4d', '#9db4ff', 1200, 800), alt: 'Nine periwinkle slanted pixels in a square on plum', caption: 'Periwinkle on plum' },
  { src: swatch('#f4f4ef', '#4f6443', 800, 1000), alt: 'Nine moss-green slanted pixels in a square on off-white, in portrait', caption: 'Moss on paper' },
  { src: swatch('#2c211b', '#f0957a', 1200, 800), alt: 'Nine coral slanted pixels in a square on dark brown' },
]

const meta = {
  title: 'Slant/Overlays/ImageViewer',
  component: ImageViewer,
  tags: ['slant'],
  ...slantStory,
  args: { images: shots, label: 'Swatches', onOpenChange: fn(), onIndexChange: fn() },
} satisfies Meta<typeof ImageViewer>
export default meta
type Story = StoryObj<typeof meta>

const centre = (element: Element) => {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}
// Every animation on the element and inside it, run to its end (or cancelled).
const settled = (element: Element) => Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => undefined)))
// Records the Web Animations started from now on, so a test can still read
// one after it has finished: under load, a short fade can be over before the
// next line runs, and getAnimations() no longer lists it.
function recordAnimations() {
  const animate = spyOn(Element.prototype, 'animate')
  return {
    on: (element: Element) => animate.mock.contexts.flatMap((context, index) => context === element ? [animate.mock.results[index].value as Animation] : []),
    restore: () => animate.mockRestore(),
  }
}
// The zoom and pan the viewer gives its image, read from the img's transform.
function viewOf(img: HTMLElement) {
  const match = img.style.transform.match(/translate\((\S+)px, (\S+)px\) scale\((\S+)\)/)
  return match ? { x: Number(match[1]), y: Number(match[2]), zoom: Number(match[3]) } : { x: 0, y: 0, zoom: 1 }
}
// The thumbnails' pictures load before a test opens one, so the viewer's copy is ready too.
async function loaded(canvasElement: HTMLElement) {
  const pictures = Array.from(canvasElement.querySelectorAll('img'))
  await waitFor(() => expect(pictures.every(picture => picture.complete && picture.naturalWidth > 0)).toBe(true))
}
// Opens the viewer from a thumbnail with a real click and waits for it to land.
async function openFrom(canvasElement: HTMLElement, alt: string) {
  const canvas = within(canvasElement)
  await loaded(canvasElement)
  const thumb = canvas.getByRole('button', { name: alt })
  await realClick(thumb)
  const dialog = canvas.getByRole('dialog', { name: 'Swatches' }) as HTMLDialogElement
  await settled(dialog)
  return { thumb, dialog, viewer: within(dialog) }
}
const pointerAt = (target: Element, type: string, clientX: number, clientY: number) =>
  target.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX, clientY, bubbles: true, cancelable: true }))

export const Playground: Story = {}

// A thumbnail announces a dialog and opens the viewer at its image, focus on
// the figure. The picture grows out of the thumbnail (its first frame sits on
// it) while the thumbnail's own copy steps aside. Escape shrinks it back into
// the thumbnail, then closes the viewer and returns focus there.
export const OpensFromThumbnail: Story = {
  name: 'Opens from a thumbnail',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const gallery = canvas.getByRole('list', { name: 'Swatches' })
    await expect(within(gallery).getAllByRole('button')).toHaveLength(4)
    await loaded(canvasElement)
    const thumb = canvas.getByRole('button', { name: shots[1].alt })
    await expect(thumb).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(canvas.queryByRole('dialog')).toBeNull()

    const animations = recordAnimations()
    await realClick(thumb)
    const dialog = canvas.getByRole('dialog', { name: 'Swatches' })
    await expect(dialog).toHaveClass('sl-dialog', 'sl-image-viewer-dialog')
    await expect(dialog.matches(':modal')).toBe(true)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(args.onIndexChange).toHaveBeenLastCalledWith(1)
    const viewer = within(dialog)
    const img = viewer.getByRole('img', { name: shots[1].alt })
    await expect(img).toHaveAttribute('decoding', 'async')
    await expect(viewer.getByRole('figure', { name: 'Periwinkle on plum' })).toHaveFocus()
    await expect(viewer.getByText('2 of 4')).toHaveAttribute('aria-live', 'polite')
    await expect(thumb).toHaveAttribute('data-viewing')
    const [grow] = animations.on(img)
    animations.restore()
    await expect(grow).toBeDefined()
    grow.pause()
    grow.currentTime = 0
    const start = centre(img), slot = centre(thumb)
    await expect(Math.abs(start.x - slot.x)).toBeLessThanOrEqual(2)
    await expect(Math.abs(start.y - slot.y)).toBeLessThanOrEqual(2)
    await expect(String((grow.effect as KeyframeEffect).getKeyframes()[0].clipPath)).toMatch(/^inset\(/)
    grow.play()
    await settled(dialog)
    // Landed: the picture sits whole inside the stage.
    const stage = img.parentElement as HTMLElement
    const box = img.getBoundingClientRect(), frame = stage.getBoundingClientRect()
    await expect(box.left).toBeGreaterThanOrEqual(frame.left)
    await expect(box.right).toBeLessThanOrEqual(frame.right)

    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(dialog).toHaveAttribute('data-closing')
    const [shrink] = img.getAnimations()
    await expect(shrink).toBeDefined()
    shrink.finish()
    const end = centre(img)
    await expect(Math.abs(end.x - slot.x)).toBeLessThanOrEqual(2)
    await expect(Math.abs(end.y - slot.y)).toBeLessThanOrEqual(2)
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(thumb).toHaveFocus()
    await expect(thumb).not.toHaveAttribute('data-viewing')
  },
}

// The close button closes it too, and focus goes back to the thumbnail.
export const CloseButton: Story = {
  name: 'Close button',
  play: async ({ canvasElement, args }) => {
    const { thumb, viewer } = await openFrom(canvasElement, shots[0].alt)
    await realClick(viewer.getByRole('button', { name: 'Close' }))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(within(canvasElement).queryByRole('dialog')).toBeNull())
    await expect(thumb).toHaveFocus()
  },
}

// Stepping by keys and buttons: ←/→ at fit, PageUp/PageDown, Home/End, and the
// toolbar's buttons, which stay focusable (aria-disabled) at the ends. The
// position and the image's alt are read from a polite live region, and the
// neighbours load ahead. Focus returns to the thumbnail that opened it.
export const Stepping: Story = {
  play: async ({ canvasElement, args }) => {
    const sources = spyOn(HTMLImageElement.prototype, 'src', 'set')
    try {
      const { thumb, dialog, viewer } = await openFrom(canvasElement, shots[1].alt)
      const preloaded = sources.mock.calls.map(([value]) => value)
      await expect(preloaded).toContain(shots[0].src)
      await expect(preloaded).toContain(shots[2].src)

      const position = () => dialog.querySelector('[aria-live]') as HTMLElement
      const showing = async (index: number) => {
        await expect(viewer.getByRole('img', { name: shots[index].alt })).toBeInTheDocument()
        await expect(position()).toHaveTextContent(`${index + 1} of 4 ${shots[index].alt}`)
      }
      await expect(position()).toHaveAttribute('aria-atomic', 'true')
      await press('{ArrowRight}')
      await showing(2)
      await expect(args.onIndexChange).toHaveBeenLastCalledWith(2)
      await press('{ArrowLeft}')
      await press('{ArrowLeft}')
      await showing(0)
      const previous = viewer.getByRole('button', { name: 'Previous image' }), next = viewer.getByRole('button', { name: 'Next image' })
      await expect(previous).toHaveAttribute('aria-disabled', 'true')
      await press('{ArrowLeft}')
      await showing(0)
      await press('{End}')
      await showing(3)
      await expect(next).toHaveAttribute('aria-disabled', 'true')
      await expect(previous).not.toHaveAttribute('aria-disabled')
      await press('{ArrowRight}')
      await showing(3)
      await press('{Home}')
      await showing(0)
      await press('{PageDown}')
      await showing(1)
      await press('{PageUp}')
      await showing(0)

      await realClick(next)
      await showing(1)
      await realClick(next)
      await realClick(next)
      await showing(3)
      // At the end, the button keeps focus rather than dropping it out of the
      // dialog, and pressing it does nothing.
      await expect(next).toHaveFocus()
      await press('{Enter}')
      await showing(3)
      await expect(next).toHaveFocus()
      await realClick(previous)
      await showing(2)

      await press('{Escape}')
      await waitFor(() => expect(within(canvasElement).queryByRole('dialog')).toBeNull())
      await expect(thumb).toHaveFocus()
    } finally {
      sources.mockRestore()
    }
  },
}

// Right to left, ← goes to the next image and → to the previous one, and the
// toolbar mirrors: Previous sits right of Next with its chevron flipped.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><ImageViewer {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const { thumb, dialog, viewer } = await openFrom(canvasElement, shots[0].alt)
    await expect(getComputedStyle(dialog).direction).toBe('rtl')
    await press('{ArrowLeft}')
    await expect(viewer.getByRole('img', { name: shots[1].alt })).toBeInTheDocument()
    await press('{ArrowRight}')
    await expect(viewer.getByRole('img', { name: shots[0].alt })).toBeInTheDocument()
    const previous = viewer.getByRole('button', { name: 'Previous image' }), next = viewer.getByRole('button', { name: 'Next image' })
    await expect(previous.getBoundingClientRect().left).toBeGreaterThan(next.getBoundingClientRect().left)
    await expect(getComputedStyle(previous.querySelector('svg') as Element).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    await realClick(next)
    await expect(viewer.getByText('2 of 4')).toBeInTheDocument()
    await realClick(previous)
    await expect(viewer.getByText('1 of 4')).toBeInTheDocument()
    await press('{Escape}')
    await waitFor(() => expect(within(canvasElement).queryByRole('dialog')).toBeNull())
    await expect(thumb).toHaveFocus()
  },
}

// Zoom: the buttons and +, =, - and 0 move through fit, 1.5×, 2×, 3× and 4×;
// zoomed, the arrows, a drag and a plain wheel pan, bounded by the picture's
// edges; a double-click zooms to 2× at the pointer and back; Ctrl+wheel zooms
// at the pointer and keeps the page's own zoom away; stepping resets it.
export const Zoom: Story = {
  play: async ({ canvasElement }) => {
    const { thumb, dialog, viewer } = await openFrom(canvasElement, shots[0].alt)
    const img = viewer.getByRole('img', { name: shots[0].alt })
    const stage = img.parentElement as HTMLElement
    const zoomIn = viewer.getByRole('button', { name: 'Zoom in' }), zoomOut = viewer.getByRole('button', { name: 'Zoom out' })
    const fitButton = viewer.getByRole('button', { name: 'Fit to screen' })
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true')
    await expect(fitButton).toHaveAttribute('aria-disabled', 'true')
    await expect(zoomIn).not.toHaveAttribute('aria-disabled')
    await expect(stage).not.toHaveAttribute('data-zoomed')
    await expect(getComputedStyle(stage).cursor).toBe('zoom-in')

    await realClick(zoomIn)
    await expect(viewOf(img).zoom).toBe(1.5)
    await expect(stage).toHaveAttribute('data-zoomed')
    await expect(getComputedStyle(stage).cursor).toBe('grab')
    await expect(zoomOut).not.toHaveAttribute('aria-disabled')
    await press('+')
    await expect(viewOf(img).zoom).toBe(2)
    await press('=')
    await expect(viewOf(img).zoom).toBe(3)
    await press('+')
    await expect(viewOf(img).zoom).toBe(4)
    await expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    await press('+')
    await expect(viewOf(img).zoom).toBe(4)

    // Zoomed, the arrows pan the view that way and no longer step.
    await press('{ArrowLeft}')
    const step = viewOf(img).x
    await expect(step).toBeGreaterThanOrEqual(40)
    await press('{ArrowRight}')
    await expect(viewOf(img).x).toBe(0)
    await press('{ArrowUp}')
    await expect(viewOf(img).y).toBe(step)
    await press('{ArrowDown}')
    await expect(viewOf(img).y).toBe(0)
    await expect(viewer.getByText('1 of 4')).toBeInTheDocument()
    // A plain wheel pans too, and the pan stops at the picture's edge.
    const middle = centre(stage)
    const sideways = new WheelEvent('wheel', { deltaX: 40, clientX: middle.x, clientY: middle.y, bubbles: true, cancelable: true })
    stage.dispatchEvent(sideways)
    await expect(sideways.defaultPrevented).toBe(true)
    await waitFor(() => expect(viewOf(img).x).toBe(-40))
    const edge = (img.offsetWidth * 4 - stage.clientWidth) / 2
    for (let i = 0; i < 40; i++) await press('{ArrowLeft}')
    await expect(Math.abs(viewOf(img).x - edge)).toBeLessThanOrEqual(0.5)

    await press('-')
    await expect(viewOf(img).zoom).toBe(3)
    await press('0')
    await expect(viewOf(img)).toEqual({ x: 0, y: 0, zoom: 1 })
    await expect(stage).not.toHaveAttribute('data-zoomed')
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true')

    // A double-click zooms to 2× keeping the point under the pointer there, as far as the edges allow.
    const frame = stage.getBoundingClientRect()
    const at = { x: frame.left + frame.width * 0.75, y: middle.y }
    stage.dispatchEvent(new MouseEvent('dblclick', { clientX: at.x, clientY: at.y, bubbles: true }))
    await waitFor(() => expect(viewOf(img).zoom).toBe(2))
    const limit = Math.max(0, (img.offsetWidth * 2 - stage.clientWidth) / 2)
    const expected = Math.max(-limit, Math.min(limit, -(at.x - middle.x)))
    await expect(Math.abs(viewOf(img).x - expected)).toBeLessThanOrEqual(0.5)

    // Dragging pans, with the grabbing cursor while it lasts.
    const before = viewOf(img).x
    pointerAt(stage, 'pointerdown', middle.x, middle.y)
    await expect(stage).toHaveAttribute('data-panning')
    await expect(getComputedStyle(stage).cursor).toBe('grabbing')
    pointerAt(stage, 'pointermove', middle.x + 15, middle.y)
    pointerAt(stage, 'pointermove', middle.x + 30, middle.y)
    pointerAt(stage, 'pointerup', middle.x + 30, middle.y)
    await waitFor(() => expect(Math.abs(viewOf(img).x - (before + 30))).toBeLessThanOrEqual(0.5))
    await expect(stage).not.toHaveAttribute('data-panning')
    stage.dispatchEvent(new MouseEvent('dblclick', { clientX: middle.x, clientY: middle.y, bubbles: true }))
    await waitFor(() => expect(viewOf(img).zoom).toBe(1))

    // Ctrl+wheel (a trackpad pinch) zooms, and the browser's page zoom stays out of it.
    const pinch = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, clientX: middle.x, clientY: middle.y, bubbles: true, cancelable: true })
    stage.dispatchEvent(pinch)
    await expect(pinch.defaultPrevented).toBe(true)
    await waitFor(() => expect(viewOf(img).zoom).toBeCloseTo(Math.exp(0.25), 3))

    // Stepping starts the next image at fit.
    await press('{PageDown}')
    const second = viewer.getByRole('img', { name: shots[1].alt })
    await expect(viewOf(second)).toEqual({ x: 0, y: 0, zoom: 1 })
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true')

    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(thumb).toHaveFocus()
  },
}

// Zoomed, closing shrinks the picture from where it is back into its thumbnail.
export const ClosesZoomed: Story = {
  name: 'Closes while zoomed',
  play: async ({ canvasElement }) => {
    const { thumb, dialog, viewer } = await openFrom(canvasElement, shots[0].alt)
    const img = viewer.getByRole('img', { name: shots[0].alt })
    await press('+')
    await press('+')
    await expect(viewOf(img).zoom).toBe(2)
    const animations = recordAnimations()
    await press('{Escape}')
    const [shrink] = animations.on(img)
    animations.restore()
    await expect(shrink).toBeDefined()
    const frames = (shrink.effect as KeyframeEffect).getKeyframes()
    await expect(String(frames[0].transform)).toContain('scale(2)')
    shrink.finish()
    const end = centre(img), slot = centre(thumb)
    await expect(Math.abs(end.x - slot.x)).toBeLessThanOrEqual(2)
    await expect(Math.abs(end.y - slot.y)).toBeLessThanOrEqual(2)
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(thumb).toHaveFocus()
  },
}

// A single image: one thumbnail, a viewer with zoom and close but no stepping
// buttons and no position.
export const SingleImage: Story = {
  name: 'Single image',
  args: { images: [shots[2]] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(within(canvas.getByRole('list', { name: 'Swatches' })).getAllByRole('button')).toHaveLength(1)
    const { thumb, viewer } = await openFrom(canvasElement, shots[2].alt)
    await expect(viewer.queryByRole('button', { name: 'Previous image' })).toBeNull()
    await expect(viewer.queryByRole('button', { name: 'Next image' })).toBeNull()
    await expect(viewer.queryByText('1 of 1')).toBeNull()
    await press('{ArrowRight}')
    await press('{End}')
    await expect(viewer.getByRole('img', { name: shots[2].alt })).toBeInTheDocument()
    await expect(args.onIndexChange).not.toHaveBeenCalled()
    await realClick(viewer.getByRole('button', { name: 'Zoom in' }))
    await expect(viewOf(viewer.getByRole('img', { name: shots[2].alt })).zoom).toBe(1.5)
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(thumb).toHaveFocus()
  },
}

// Uncontrolled from defaults: open on mount at the third image.
export const DefaultOpen: Story = {
  name: 'Default open',
  args: { defaultOpen: true, defaultIndex: 2 },
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Swatches' }) as HTMLDialogElement
    const viewer = within(dialog)
    await expect(viewer.getByRole('img', { name: shots[2].alt })).toBeInTheDocument()
    await expect(viewer.getByText('3 of 4')).toBeInTheDocument()
    await expect(viewer.getByRole('figure', { name: 'Moss on paper' })).toHaveFocus()
    await settled(dialog)
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Left open once its entrance has settled, so the theme's axe run checks the
// viewer itself: the toolbar, the position and the caption.
export const ViewerOpen: Story = {
  name: 'Viewer open',
  args: { defaultOpen: true, defaultIndex: 1 },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Swatches' })
    await loaded(canvasElement)
    await settled(dialog)
    await expect(dialog).not.toHaveAttribute('data-entering')
    await expect(within(dialog).getByRole('figure', { name: 'Periwinkle on plum' })).toHaveFocus()
    await expect(within(dialog).getByText('Periwinkle on plum')).toBeVisible()
  },
}

// Controlled, with no gallery: the page's own button opens it at the
// parent's index, stepping reports to the parent, and closing returns focus to
// that button. With no thumbnail to grow from, the picture fades in.
function OwnTrigger(props: ImageViewerProps) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(2)
  return <Stack gap={12}>
    <Row>
      <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>View swatches</Button>
      <Text muted>Swatch {index + 1}, {open ? 'open' : 'closed'}</Text>
    </Row>
    <ImageViewer {...props} gallery={false} open={open} index={index}
      onOpenChange={next => { setOpen(next); props.onOpenChange?.(next) }}
      onIndexChange={next => { setIndex(next); props.onIndexChange?.(next) }} />
  </Stack>
}
export const Controlled: Story = {
  render: args => <OwnTrigger {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('list')).toBeNull()
    const opener = canvas.getByRole('button', { name: 'View swatches' })
    const animations = recordAnimations()
    await realClick(opener)
    const dialog = canvas.getByRole('dialog', { name: 'Swatches' })
    const viewer = within(dialog)
    const img = viewer.getByRole('img', { name: shots[2].alt })
    await expect(viewer.getByText('3 of 4')).toBeInTheDocument()
    await expect(canvas.getByText('Swatch 3, open')).toBeInTheDocument()
    const [fade] = animations.on(img)
    animations.restore()
    await expect(fade).toBeDefined()
    await expect(Number((fade.effect as KeyframeEffect).getKeyframes()[0].opacity)).toBe(0)
    await settled(dialog)
    await press('{ArrowRight}')
    await expect(args.onIndexChange).toHaveBeenLastCalledWith(3)
    await expect(viewer.getByRole('img', { name: shots[3].alt })).toBeInTheDocument()
    await expect(canvas.getByText('Swatch 4, open')).toBeInTheDocument()
    await press('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(opener).toHaveFocus()
    await expect(canvas.getByText('Swatch 4, closed')).toBeInTheDocument()
  },
}

// The ref, className, style and other attributes reach the root div, which
// holds the gallery and the viewer's dialog.
const rootRef = createRef<HTMLDivElement>()
export const RefAndAttributes: Story = {
  name: 'Ref and attributes',
  render: args => <ImageViewer {...args} ref={rootRef} className="shots" style={{ maxWidth: 480 }} data-testid="viewer" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('viewer')
    await expect(rootRef.current).toBe(root)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveClass('sl-image-viewer', 'shots')
    await expect(root.style.maxWidth).toBe('480px')
    await expect(root.querySelector('dialog')).not.toBeNull()
  },
}

export const DocsDemo = docsDemo('image-viewer')
