import { useEffect, useState } from 'react'
import { Button, FileItem, FileList, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Upload = { id: number; name: string; type: string; size: string; progress: number; failed?: boolean }
const initial: Upload[] = [
  { id: 1, name: 'agent-handoff.md', type: 'MD', size: '12 KB', progress: 100 },
  { id: 2, name: 'eval-results.csv', type: 'CSV', size: '2.4 MB', progress: 38 },
  { id: 3, name: 'model-weights.safetensors', type: 'BIN', size: '1.8 GB', progress: 61, failed: true },
]
// What "Attach a file" adds, in turn.
const queue = [
  { name: 'screens.zip', type: 'ZIP', size: '24 MB' },
  { name: 'brief.pdf', type: 'PDF', size: '1.2 MB' },
  { name: 'notes.md', type: 'MD', size: '4 KB' },
]
const finished = (file: Upload) => !file.failed && file.progress >= 100

// The list you keep: files join at zero and climb, a failed one restarts on Retry,
// and finished ones can be cleared.
function Demo() {
  const [files, setFiles] = useState(initial)
  const [next, setNext] = useState(4)
  const uploading = files.some(file => !file.failed && file.progress < 100)
  useEffect(() => {
    if (!uploading) return
    const timer = setInterval(() => setFiles(list => list.map(file => file.failed || file.progress >= 100 ? file : { ...file, progress: Math.min(100, file.progress + 4) })), 140)
    return () => clearInterval(timer)
  }, [uploading])
  const attach = () => {
    setFiles(list => [...list, { id: next, ...queue[next % queue.length], progress: 0 }])
    setNext(id => id + 1)
  }
  const retry = (id: number) => setFiles(list => list.map(file => file.id === id ? { ...file, failed: false, progress: 0 } : file))
  return <Stack gap={12}>
    <Row>
      <Button size="sm" onClick={attach}>Attach a file</Button>
      <Button size="sm" variant="ghost" onClick={() => setFiles(list => list.filter(file => !finished(file)))}>Clear finished</Button>
    </Row>
    {files.length ? <FileList aria-label="Attachments">
      {files.map(file => <FileItem key={file.id} name={file.name} type={file.type} size={file.size} progress={file.progress}
        status={file.failed ? 'failed' : file.progress >= 100 ? 'done' : 'uploading'} onRetry={() => retry(file.id)} />)}
    </FileList> : <Text variant="hint">No attachments.</Text>}
  </Stack>
}

// File list: a list of attachments with upload progress, retries and failures.
const page: DocPage = {
  Demo,
  piece: pieceById('file-list'),
  usage: `import { FileItem, FileList } from '@tutn/slant'

<FileList aria-label="Attachments">
  <FileItem name="agent-handoff.md" type="MD" size="12 KB" progress={100} />
  <FileItem name="eval-results.csv" type="CSV" size="2.4 MB" progress={38} />
  <FileItem name="model-weights.safetensors" type="BIN" size="1.8 GB" progress={61} status="failed" onRetry={retry} />
</FileList>

// From your upload state: key each item by something stabler than its name.
<FileList aria-label="Attachments">
  {uploads.map(upload => <FileItem key={upload.id} name={upload.name} type={upload.type}
    size={upload.size} progress={upload.progress} status={upload.status} onRetry={() => retry(upload.id)} />)}
</FileList>`,
  components: ['FileList'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLUListElement>', description: 'children (the FileItems), className, style, other attributes and the ref go on the ul.' },
  ],
  a11y: [
    'FileList is a `ul` and each FileItem an `li`. Name the list with `aria-label` when the page has more than one.',
    'Safari can drop the list role from a list without bullets, so VoiceOver may not say how many files there are. Add `role="list"` if that count matters.',
    'Each item\'s status line is a polite live region, so changes are announced: the percent as it climbs, then "Uploaded" or "Upload failed".',
    'An empty FileList is an empty list. Show a line of text instead, as the demo does.',
  ],
  notes: <p>FileList holds no state and has no props of its own: it lays out its FileItems with a small gap. Adding, ordering and removing files is up to you. Each item's props are on the File item page.</p>,
  related: ['file-item', 'progress', 'list'],
}

export default page
