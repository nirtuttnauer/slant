import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Field, FileDrop, FileItem, FileList, type FileDropProps } from '@tutn/slant'
import { expect, fireEvent, fn, waitFor, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A file of `size` bytes.
const file = (name: string, type: string, size = 1000) => new File([new Uint8Array(size)], name, { type })

function transfer(files: File[]) {
  const data = new DataTransfer()
  for (const item of files) data.items.add(item)
  return data
}

// Storybook's userEvent can't drop files: dispatch the drag events the browser
// would, carrying a DataTransfer that holds them.
const drag = (zone: HTMLElement, type: 'dragenter' | 'dragover' | 'dragleave' | 'drop', files: File[]) =>
  fireEvent(zone, new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer(files) }))

async function drop(zone: HTMLElement, ...files: File[]) {
  await drag(zone, 'dragenter', files)
  await drag(zone, 'dragover', files)
  await drag(zone, 'drop', files)
}

// What the file picker does: set the input's files, then fire `change`.
async function pick(input: HTMLInputElement, ...files: File[]) {
  input.files = transfer(files).files
  await fireEvent.change(input)
}

const zoneOf = (input: HTMLElement) => input.closest('.sl-file-drop') as HTMLElement
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const names = (files: File[]) => files.map(item => item.name)
const PROMPT = 'Choose files or drop them here'

const meta = {
  title: 'Slant/Forms/FileDrop',
  component: FileDrop,
  tags: ['slant'],
  ...slantStory,
  args: { onFiles: fn(), onReject: fn(), multiple: true, hint: 'Images or PDFs, up to 2 MB' },
} satisfies Meta<typeof FileDrop>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Small: Story = { args: { size: 'sm' } }

// A pick: the prompt names the input and the hint describes it. The files
// reach onFiles and are announced; without a name the input empties again.
export const Pick: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    await expect(input).toHaveAttribute('type', 'file')
    await expect(input).toHaveAccessibleName(PROMPT)
    await expect(input).toHaveAccessibleDescription('Images or PDFs, up to 2 MB')
    await pick(input, file('brief.pdf', 'application/pdf'), file('logo.png', 'image/png'))
    await expect(args.onFiles).toHaveBeenCalledTimes(1)
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['brief.pdf', 'logo.png'])
    await expect(args.onReject).not.toHaveBeenCalled()
    await expect(input.files).toHaveLength(0)
    await waitFor(() => expect(announced(canvasElement)).toBe('2 files added'))
  },
}

// A drop: dragging over marks the zone and changes the prompt; leaving
// clears it; a drop reports the files and puts them in the input.
export const Drop: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    const zone = zoneOf(input)
    const notes = file('notes.png', 'image/png')
    await drag(zone, 'dragenter', [notes])
    await waitFor(() => expect(zone).toHaveAttribute('data-dragging'))
    await expect(zone).toHaveTextContent('Drop to add')
    await drag(zone, 'dragleave', [notes])
    await waitFor(() => expect(zone).not.toHaveAttribute('data-dragging'))
    await expect(zone).toHaveTextContent(PROMPT)
    await drop(zone, notes)
    await waitFor(() => expect(zone).not.toHaveAttribute('data-dragging'))
    await expect(args.onFiles).toHaveBeenCalledTimes(1)
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['notes.png'])
    await expect(names(Array.from(input.files ?? []))).toEqual(['notes.png'])
    await waitFor(() => expect(announced(canvasElement)).toBe('1 file added'))
  },
}

// accept, maxSize and maxFiles filter a drop in that order; the rest reach
// onReject with their reasons, and the announcement counts both.
export const Rejections: Story = {
  args: { accept: 'image/*,.pdf', maxSize: 2000, maxFiles: 2 },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    await drop(zoneOf(input),
      file('a.png', 'image/png'), file('b.txt', 'text/plain'), file('c.jpg', 'image/jpeg', 5000), file('d.pdf', ''), file('e.webp', 'image/webp'))
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['a.png', 'd.pdf'])
    const rejections = (args.onReject as ReturnType<typeof fn>).mock.lastCall?.[0] as { file: File; reason: string }[]
    await expect(rejections.map(({ file: item, reason }) => `${item.name} ${reason}`)).toEqual(['b.txt type', 'c.jpg size', 'e.webp count'])
    await expect(names(Array.from(input.files ?? []))).toEqual(['a.png', 'd.pdf'])
    await waitFor(() => expect(announced(canvasElement)).toBe('2 files added. 3 files not added'))
  },
}

// Without `multiple`, one file at a time: the second is rejected for count.
export const Single: Story = {
  args: { multiple: false },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    await drop(zoneOf(input), file('one.png', 'image/png'), file('two.png', 'image/png'))
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['one.png'])
    await expect((args.onReject as ReturnType<typeof fn>).mock.lastCall?.[0]).toEqual([{ file: expect.objectContaining({ name: 'two.png' }), reason: 'count' }])
  },
}

// Disabled: the input is disabled, and a drop takes nothing.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    const zone = zoneOf(input)
    await expect(input).toBeDisabled()
    await expect(zone).toHaveAttribute('data-disabled')
    await drop(zone, file('late.png', 'image/png'))
    await expect(zone).not.toHaveAttribute('data-dragging')
    await expect(args.onFiles).not.toHaveBeenCalled()
  },
}

// With a name, the input keeps the files it let in, dropped or picked, so the
// form submits them; a pick with a rejected file keeps only the accepted ones.
export const FormValue: Story = {
  name: 'Form value',
  args: { name: 'attachments', accept: '.png' },
  render: args => <form><FileDrop {...args} /></form>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    const submitted = () => (new FormData(canvasElement.querySelector('form') as HTMLFormElement).getAll('attachments') as File[]).map(item => item.name)
    await drop(zoneOf(input), file('dropped.png', 'image/png'), file('skip.gif', 'image/gif'))
    await expect(submitted()).toEqual(['dropped.png'])
    await pick(input, file('picked.png', 'image/png'), file('skip.txt', 'text/plain'))
    await expect(submitted()).toEqual(['picked.png'])
  },
}

// In a Field: the field's label names the input before the prompt; the
// description, the error (while invalid) and the hint describe it; invalid,
// required and disabled reach the input.
export const InAField: Story = {
  name: 'In a Field',
  render: args => <Field invalid required>
    <Field.Label>Attachments</Field.Label>
    <FileDrop {...args} />
    <Field.Description>Shared with the reviewers.</Field.Description>
    <Field.Error>Add at least one file.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('input[type="file"]') as HTMLInputElement
    await expect(input).toHaveAccessibleName(`Attachments ${PROMPT}`)
    await expect(input).toHaveAccessibleDescription('Shared with the reviewers. Add at least one file. Images or PDFs, up to 2 MB')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toBeRequired()
    await expect(zoneOf(input)).toHaveAttribute('data-invalid')
    await expect(canvasElement.querySelector('label.sl-field-label')).toHaveAttribute('for', input.id)
  },
}

// The ref and other attributes reach the input; className and style the zone.
const dropRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <FileDrop {...args} ref={dropRef} className="uploads" style={{ maxWidth: 360 }} data-testid="uploads" />,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    await expect(dropRef.current).toBe(input)
    await expect(input).toHaveAttribute('data-testid', 'uploads')
    await expect(input).toHaveClass('sl-file-drop-input')
    const zone = zoneOf(input)
    await expect(zone).toHaveClass('sl-file-drop', 'uploads')
    await expect(zone.style.maxWidth).toBe('360px')
    // The input is the zone's one tab stop.
    input.focus()
    await expect(input).toHaveFocus()
  },
}

// Children replace the prompt, and name the input instead.
export const CustomPrompt: Story = {
  name: 'Custom prompt',
  args: { children: 'Attach a screenshot', multiple: false, accept: 'image/*' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByLabelText('Attach a screenshot')).toHaveAttribute('accept', 'image/*')
  },
}

type Upload = { name: string; progress: number }

// FileDrop keeps no list: a caller feeds the files to a FileList.
function WithList() {
  const [uploads, setUploads] = useState<Upload[]>([])
  return <div style={{ display: 'grid', gap: 12 }}>
    <FileDrop multiple onFiles={files => setUploads(list => [...list, ...files.map(item => ({ name: item.name, progress: 40 }))])} />
    <FileList>{uploads.map(upload => <FileItem key={upload.name} name={upload.name} type="PNG" progress={upload.progress} />)}</FileList>
  </div>
}

export const FeedingAFileList: Story = {
  name: 'Feeding a FileList',
  render: () => <WithList />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await drop(zoneOf(canvas.getByLabelText(PROMPT)), file('first.png', 'image/png'), file('second.png', 'image/png'))
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(2))
    await expect(canvas.getByRole('progressbar', { name: 'first.png upload' })).toBeInTheDocument()
  },
}

// scope="window". The page's drags are dispatched on document.body (and on the
// overlay, once it shows), as the browser would send them.
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const overlayOf = (canvasElement: HTMLElement) => canvasElement.ownerDocument.querySelector<HTMLElement>('.sl-file-drop-overlay')
// A drag event on the page; true when a listener claimed it (prevented its default).
function sent(target: Element, type: 'dragenter' | 'dragover' | 'dragleave' | 'drop' | 'dragend', data: DataTransfer) {
  const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data })
  target.dispatchEvent(event)
  return event.defaultPrevented
}
function text(value: string) {
  const data = new DataTransfer()
  data.setData('text/plain', value)
  return data
}

// Files dragged anywhere over the page show the overlay, portaled into a
// themed Slant root, fixed across the viewport and hidden from assistive
// technology, with the prompt and the hint; the zone shows the drag too. The
// overlay alone takes the pointer, and the page's dragover is claimed so the
// files can drop. Leaving the page hides it.
export const WindowOverlay: Story = {
  name: 'Window: the overlay',
  args: { scope: 'window' },
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument
    const zone = zoneOf(within(canvasElement).getByLabelText(PROMPT))
    const files = transfer([file('notes.png', 'image/png')])
    await expect(overlayOf(canvasElement)).toBeNull()
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    const overlay = overlayOf(canvasElement) as HTMLElement
    await expect(overlay).toHaveAttribute('aria-hidden', 'true')
    await expect(overlay).toHaveTextContent('Drop to add')
    await expect(overlay).toHaveTextContent('Images or PDFs, up to 2 MB')
    const host = overlay.closest('.sl-portal') as HTMLElement
    await expect(host).toHaveClass('slant', 'sl-file-drop-layer')
    await expect(host.getAttribute('data-theme')).toBe(canvasElement.querySelector('.slant')?.getAttribute('data-theme') ?? null)
    await expect(getComputedStyle(host).zIndex).toBe(getComputedStyle(host).getPropertyValue('--sl-z-overlay').trim())
    const rect = overlay.getBoundingClientRect(), root = page.documentElement
    await expect([rect.left, rect.top]).toEqual([0, 0])
    await expect(Math.abs(rect.width - root.clientWidth)).toBeLessThanOrEqual(1)
    await expect(Math.abs(rect.height - root.clientHeight)).toBeLessThanOrEqual(1)
    // The panel in the middle lets the pointer through to the overlay.
    await expect(page.elementFromPoint(rect.width / 2, rect.height / 2)).toBe(overlay)
    await expect(zone).toHaveAttribute('data-dragging')
    await expect(zone).toHaveTextContent('Drop to add')
    await expect(sent(page.body, 'dragover', files)).toBe(true)
    sent(page.body, 'dragleave', files)
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
    await expect(zone).not.toHaveAttribute('data-dragging')
    await expect(zone).toHaveTextContent(PROMPT)
  },
}

// Left showing, once its fade is over, so the story's axe check reads the
// overlay's colours in each theme.
export const WindowOverlayShown: Story = {
  name: 'Window: the overlay, showing',
  args: { scope: 'window' },
  play: async ({ canvasElement }) => {
    sent(canvasElement.ownerDocument.body, 'dragenter', transfer([file('notes.png', 'image/png')]))
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    await pause(300)
    await expect(getComputedStyle(overlayOf(canvasElement) as HTMLElement).opacity).toBe('1')
  },
}

// The browser's own order: the overlay appears under the pointer and takes
// the drag from the page. A drag that leaves the overlay has left the window,
// even when an element under the pointer was removed and never sent its
// dragleave (here, the page's).
export const WindowLeaves: Story = {
  name: 'Window: leaving the overlay',
  args: { scope: 'window' },
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument
    const files = transfer([file('notes.png', 'image/png')])
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    const overlay = overlayOf(canvasElement) as HTMLElement
    sent(overlay, 'dragenter', files)
    sent(overlay, 'dragover', files)
    await pause(50)
    await expect(overlayOf(canvasElement)).toBe(overlay)
    sent(overlay, 'dragleave', files)
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
  },
}

// A drop on the overlay goes through the zone's filter once: the accepted
// files reach onFiles and the input (so the form submits them), the rest
// onReject, and the outcome is announced. The drop's default (opening the
// file) is prevented, and the overlay goes.
export const WindowDrop: Story = {
  name: 'Window: a drop anywhere',
  args: { scope: 'window', name: 'attachments', accept: 'image/*', maxFiles: 2 },
  render: args => <form><FileDrop {...args} /></form>,
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(PROMPT)
    const files = transfer([file('a.png', 'image/png'), file('b.txt', 'text/plain'), file('c.png', 'image/png'), file('d.png', 'image/png')])
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    const overlay = overlayOf(canvasElement) as HTMLElement
    sent(overlay, 'dragenter', files)
    await expect(sent(overlay, 'dragover', files)).toBe(true)
    await expect(sent(overlay, 'drop', files)).toBe(true)
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
    await expect(args.onFiles).toHaveBeenCalledTimes(1)
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['a.png', 'c.png'])
    const rejections = (args.onReject as ReturnType<typeof fn>).mock.lastCall?.[0] as { file: File; reason: string }[]
    await expect(rejections.map(({ file: item, reason }) => `${item.name} ${reason}`)).toEqual(['b.txt type', 'd.png count'])
    await expect(names(Array.from(input.files ?? []))).toEqual(['a.png', 'c.png'])
    const submitted = (new FormData(canvasElement.querySelector('form') as HTMLFormElement).getAll('attachments') as File[]).map(item => item.name)
    await expect(submitted).toEqual(['a.png', 'c.png'])
    await waitFor(() => expect(announced(canvasElement)).toBe('2 files added. 2 files not added'))
  },
}

// A drop on the zone itself, with the page listening too, is taken once.
export const WindowZoneDrop: Story = {
  name: 'Window: a drop on the zone',
  args: { scope: 'window' },
  play: async ({ canvasElement, args }) => {
    const zone = zoneOf(within(canvasElement).getByLabelText(PROMPT))
    await drop(zone, file('one.png', 'image/png'))
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
    await expect(args.onFiles).toHaveBeenCalledTimes(1)
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['one.png'])
    await expect(zone).not.toHaveAttribute('data-dragging')
  },
}

// A drag that carries no files (text, a link) shows nothing, and the page
// leaves it to the browser.
export const WindowNoFiles: Story = {
  name: 'Window: a drag without files',
  args: { scope: 'window' },
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument
    const zone = zoneOf(within(canvasElement).getByLabelText(PROMPT))
    const words = text('Quarterly report')
    sent(page.body, 'dragenter', words)
    await expect(sent(page.body, 'dragover', words)).toBe(false)
    await pause(50)
    await expect(overlayOf(canvasElement)).toBeNull()
    await expect(zone).not.toHaveAttribute('data-dragging')
    await expect(sent(page.body, 'drop', words)).toBe(false)
    await expect(args.onFiles).not.toHaveBeenCalled()
  },
}

// Disabled, it doesn't listen to the page at all: no overlay, the page's drags
// are left to the browser, and a drop takes nothing.
export const WindowDisabled: Story = {
  name: 'Window: disabled',
  args: { scope: 'window', disabled: true },
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument
    const files = transfer([file('late.png', 'image/png')])
    sent(page.body, 'dragenter', files)
    await expect(sent(page.body, 'dragover', files)).toBe(false)
    await pause(50)
    await expect(overlayOf(canvasElement)).toBeNull()
    await expect(zoneOf(within(canvasElement).getByLabelText(PROMPT))).not.toHaveAttribute('data-dragging')
    await expect(sent(page.body, 'drop', files)).toBe(false)
    await expect(args.onFiles).not.toHaveBeenCalled()
  },
}

// Escape and dragend each end the page's drag, and the overlay goes.
export const WindowEnds: Story = {
  name: 'Window: Escape and dragend',
  args: { scope: 'window' },
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument
    const files = transfer([file('notes.png', 'image/png')])
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    await press('{Escape}')
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    sent(page.body, 'dragend', files)
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
  },
}

// Unmounted mid-drag, it takes its overlay and its listeners with it: the
// page's drags show nothing, aren't claimed, and drop nothing.
function Removable(props: FileDropProps) {
  const [shown, setShown] = useState(true)
  return <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <Button onClick={() => setShown(false)}>Remove the drop zone</Button>
    {shown && <FileDrop {...props} />}
  </div>
}
export const WindowUnmount: Story = {
  name: 'Window: unmounting',
  args: { scope: 'window' },
  render: args => <Removable {...args} />,
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument
    const files = transfer([file('notes.png', 'image/png')])
    const remove = within(canvasElement).getByRole('button', { name: 'Remove the drop zone' })
    await expect(sent(page.body, 'dragover', files)).toBe(true)
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    // The overlay has the pointer, so this click is the element's own.
    remove.click()
    await waitFor(() => expect(within(canvasElement).queryByLabelText(PROMPT)).toBeNull())
    await expect(overlayOf(canvasElement)).toBeNull()
    sent(page.body, 'dragenter', files)
    await expect(sent(page.body, 'dragover', files)).toBe(false)
    await pause(50)
    await expect(overlayOf(canvasElement)).toBeNull()
    await expect(sent(page.body, 'drop', files)).toBe(false)
    await expect(args.onFiles).not.toHaveBeenCalled()
  },
}

// Inside a modal Dialog, the overlay renders inside the <dialog>, so it sits
// in the top layer over the panel and the backdrop and takes the drop. The
// children replace its prompt.
export const WindowInADialog: Story = {
  name: 'Window: inside a Dialog',
  args: { scope: 'window', children: 'Attach screenshots' },
  render: args => <Dialog defaultOpen label="Report a bug" trigger={<Button>Report a bug…</Button>}>
    <Dialog.Body><FileDrop {...args} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Report a bug' }) as HTMLDialogElement
    const files = transfer([file('crash.png', 'image/png')])
    sent(page.body, 'dragenter', files)
    await waitFor(() => expect(overlayOf(canvasElement)).not.toBeNull())
    const overlay = overlayOf(canvasElement) as HTMLElement
    await expect(dialog).toContainElement(overlay)
    await expect(overlay).toHaveTextContent('Attach screenshots')
    const root = page.documentElement
    await expect(page.elementFromPoint(root.clientWidth / 2, root.clientHeight / 2)).toBe(overlay)
    await expect(page.elementFromPoint(4, 4)).toBe(overlay)
    sent(overlay, 'drop', files)
    await waitFor(() => expect(overlayOf(canvasElement)).toBeNull())
    await expect(names((args.onFiles as ReturnType<typeof fn>).mock.lastCall?.[0])).toEqual(['crash.png'])
    await expect(dialog.open).toBe(true)
  },
}

export const DocsDemo = docsDemo('file-drop')
