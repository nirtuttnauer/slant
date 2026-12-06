import { useEffect, useRef, useState } from 'react'
import { FileDrop, FileItem, FileList, Stack, type FileRejection } from '@tutn/slant'
import type { DocPage } from '../types'

type Upload = { id: number; name: string; type: string; size: string; progress: number }

const sizeOf = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
const typeOf = (name: string) => name.includes('.') ? name.split('.').pop()?.slice(0, 4).toUpperCase() ?? 'FILE' : 'FILE'
const reasons = { type: 'not an image or PDF', size: 'over 2 MB', count: 'more than four at once' }

// FileDrop keeps no list itself: this demo adds each accepted file to a
// FileList and fakes its upload.
function Demo() {
  const [uploads, setUploads] = useState<Upload[]>([])
  const [rejected, setRejected] = useState<string>()
  const next = useRef(0)
  const uploading = uploads.some(upload => upload.progress < 100)
  useEffect(() => {
    if (!uploading) return
    const timer = setInterval(() => setUploads(list => list.map(upload => ({ ...upload, progress: Math.min(100, upload.progress + 7) }))), 120)
    return () => clearInterval(timer)
  }, [uploading])
  const add = (files: File[]) => {
    setRejected(undefined)
    setUploads(list => [...files.map(file => ({ id: next.current++, name: file.name, type: typeOf(file.name), size: sizeOf(file.size), progress: 0 })), ...list].slice(0, 6))
  }
  const reject = (rejections: FileRejection[]) =>
    setRejected(rejections.map(({ file, reason }) => `${file.name}: ${reasons[reason]}`).join('; '))
  return <Stack gap={12}>
    <FileDrop multiple accept="image/*,.pdf" maxSize={2 * 1024 * 1024} maxFiles={4} onFiles={add} onReject={reject}
      hint={rejected ?? 'Images or PDFs, up to 2 MB each, four at a time'} />
    {uploads.length > 0 && <FileList>
      {uploads.map(upload => <FileItem key={upload.id} name={upload.name} type={upload.type} size={upload.size} progress={upload.progress} />)}
    </FileList>}
  </Stack>
}

// File drop: a zone that takes files picked or dropped, and filters them.
const page: DocPage = {
  Demo,
  usage: `import { Field, FileDrop, FileItem, FileList } from '@tutn/slant'

// It reports files and keeps no list: show them yourself, in a FileList.
const [files, setFiles] = useState<File[]>([])
<FileDrop multiple accept="image/*,.pdf" maxSize={2_000_000} maxFiles={4}
  onFiles={added => setFiles(list => [...list, ...added])}
  onReject={rejections => warn(rejections)}  // [{ file, reason: 'type' | 'size' | 'count' }]
  hint="Images or PDFs, up to 2 MB each" />
<FileList>{files.map(file => <FileItem key={file.name} name={file.name} type="PDF" progress={100} />)}</FileList>

// In a form: with a name, the input keeps the files it let in, dropped or
// picked, and the form submits them.
<form method="post" encType="multipart/form-data">
  <FileDrop name="attachments" multiple />
</form>

// In a Field: the label names it (before the prompt), and the description and
// error describe it.
<Field invalid={missing} required>
  <Field.Label>Attachments</Field.Label>
  <FileDrop name="attachments" multiple size="sm" />
  <Field.Error>Add at least one file.</Field.Error>
</Field>

// The whole window: while files are dragged anywhere over the page, an overlay
// shows where to drop them, and a drop anywhere goes through the same filter.
// The zone stays the way in for the keyboard and the picker.
<FileDrop scope="window" multiple accept="image/*" onFiles={add} hint="PNG or JPG, up to 5 MB" />`,
  components: ['FileDrop'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (accept, multiple, name, form, required, aria-*) reach the <input type="file">; className and style go on the zone, a <label>.' },
  ],
  a11y: [
    'The zone is a `<label>` around a native `<input type="file">`, which is its one tab stop: Enter or Space opens the picker, and the focus ring shows on the zone.',
    'The prompt names the input (after the Field’s label, inside a Field) and the `hint` describes it, so a long hint isn’t read as part of the name.',
    'What a drop or a pick did is announced in the root’s polite live region: “2 files added. 1 file not added”.',
    'The window overlay is `aria-hidden`: dragging files is pointer-only, so it is there only to show where they go. Keyboard and screen reader users pick files through the zone, which takes the same files the same way.',
  ],
  notes: <>
    <p>The zone is a <code>&lt;label&gt;</code> around a visually hidden file input, so a click anywhere on it opens the file picker, and the input is the one tab stop: Enter or Space opens the picker, and the focus ring shows on the zone. Dragging files over it marks it <code>data-dragging</code> and the prompt reads “Drop to add”.</p>
    <p>Dropped and picked files go through the same filter: <code>accept</code> (extensions such as <code>.pdf</code>, MIME types, and wildcards such as <code>image/*</code>), then <code>maxSize</code> in bytes, then <code>maxFiles</code> (one without <code>multiple</code>). The ones that pass reach <code>onFiles</code>, the rest <code>onReject</code> with a reason, and the root’s live region announces the outcome (“2 files added. 1 file not added”, from <code>messages.filesAdded</code> and <code>filesRejected</code>).</p>
    <p>The prompt names the input and the <code>hint</code> describes it. Given a <code>name</code>, the input holds the files it let in, so a plain form submits them; without one, it empties after each pick, so the same file can be picked again. Show the files with <a href="/lab/slant/docs/file-list">FileList</a>.</p>

    <h3>Dropping anywhere on the page</h3>
    <p>With <code>scope="window"</code> the zone renders as before, and the page takes drops too. While a drag that carries files is over the page, an overlay covers the window: a tint, an inset dashed frame, and the prompt (your <code>children</code>, else “Drop to add”) with the hint. A drop anywhere goes through the same filter as a drop on the zone, once, fills the input and is announced, and the browser doesn’t open the file. Text and links dragged over the page are left alone. The overlay goes when the drag leaves the window, ends, or is called off with Escape.</p>
    <p>The overlay renders in a portal that carries the root’s theme, so it works inside a <a href="/lab/slant/docs/dialog">Dialog</a> too, above the panel. It fades in, except under reduced motion. A disabled FileDrop doesn’t listen to the page at all. Use one window FileDrop per page: two would both take the same drop.</p>
  </>,
  related: ['file-list', 'file-item', 'field', 'dialog'],
}

export default page
