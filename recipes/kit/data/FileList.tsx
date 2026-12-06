import { useEffect, useState } from 'react'
import { FileItem, FileList } from '@tutn/slant'

type Upload = { name: string; type: string; size: string; progress: number; failed?: boolean }

const initial: Upload[] = [
  { name: 'agent-handoff.md', type: 'MD', size: '12 KB', progress: 100 },
  { name: 'eval-results.csv', type: 'CSV', size: '2.4 MB', progress: 38 },
  { name: 'model-weights.safetensors', type: 'BIN', size: '1.8 GB', progress: 61, failed: true },
]

// Attachments uploading in place. In-progress files advance until done;
// the failed one restarts from zero when retried.
export default function Attachments() {
  const [files, setFiles] = useState(initial)
  const uploading = files.some(file => !file.failed && file.progress < 100)

  useEffect(() => {
    if (!uploading) return
    const timer = setInterval(() => setFiles(list => list.map(file =>
      file.failed || file.progress >= 100 ? file : { ...file, progress: Math.min(100, file.progress + 4) })), 140)
    return () => clearInterval(timer)
  }, [uploading])

  const retry = (name: string) => setFiles(list => list.map(file => file.name === name ? { ...file, failed: false, progress: 0 } : file))

  return <FileList>
    {files.map(file => <FileItem key={file.name} name={file.name} type={file.type} size={file.size} progress={file.progress}
      status={file.failed ? 'failed' : file.progress >= 100 ? 'done' : 'uploading'} onRetry={() => retry(file.name)} />)}
  </FileList>
}
