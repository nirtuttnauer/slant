import { useRef, useState } from 'react'
import { Button, FileItem, FileList, Row, Segmented, Slider, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

type Status = 'auto' | 'uploading' | 'done' | 'failed'
const statuses = [{ value: 'auto', label: 'Auto' }, { value: 'uploading', label: 'Uploading' }, { value: 'done', label: 'Done' }, { value: 'failed', label: 'Failed' }] as const

// One item driven by hand: the slider sets progress, the switch sets status
// ("Auto" leaves it out), and Retry starts the upload again. The second item
// has a remove button; Reset brings it back, and takes focus when it goes.
function Demo() {
  const [progress, setProgress] = useState(46)
  const [status, setStatus] = useState<Status>('auto')
  const [notes, setNotes] = useState(true)
  const reset = useRef<HTMLButtonElement>(null)
  const retry = () => { setStatus('auto'); setProgress(0) }
  const remove = () => { setNotes(false); reset.current?.focus() }
  return <Stack gap={16}>
    <FileList aria-label="Attachments">
      <FileItem name="screens.zip" type="ZIP" size="24 MB" progress={progress} status={status === 'auto' ? undefined : status} onRetry={retry} />
      {notes && <FileItem name="notes.md" type="MD" progress={0} statusText="Waiting for Wi-Fi" onRemove={remove} />}
    </FileList>
    <Segmented size="sm" label="Status" options={statuses} value={status} onValueChange={setStatus} />
    <Slider label="Progress" value={progress} onValueChange={setProgress} format={value => `${value}%`} />
    <Row gap={10}>
      <Button ref={reset} size="sm" onClick={() => { setNotes(true); setStatus('auto'); setProgress(46) }}>Reset</Button>
      <Text variant="hint">With status on Auto, progress decides: done at 100, uploading below.</Text>
    </Row>
  </Stack>
}

// File item: one attachment, with its name, size, progress and state, a retry, and a remove button.
const page: DocPage = {
  Demo,
  usage: `import { FileItem, FileList, Slant } from '@tutn/slant'

// Each item is an li: put it in a FileList.
<FileList>
  {/* Without a status, progress decides: done at 100, uploading below. */}
  <FileItem name="eval-results.csv" type="CSV" size="2.4 MB" progress={38} />
  <FileItem name="agent-handoff.md" type="MD" size="12 KB" progress={100} />

  {/* Failed turns the bar danger; onRetry adds the Retry button. */}
  <FileItem name="model-weights.safetensors" type="BIN" size="1.8 GB" progress={61}
    status="failed" onRetry={retry} retryLabel="Try again" />

  {/* onRemove adds a remove button (named "Remove notes.md") at the end of the head row. */}
  <FileItem name="notes.md" type="MD" progress={100} onRemove={() => remove('notes.md')} />

  {/* Your own status line. */}
  <FileItem name="notes.md" type="MD" progress={0} statusText="Waiting for Wi-Fi" />
</FileList>

// Or rename the built-in strings for every item under a root.
<Slant messages={{ uploaded: 'Sent', uploadFailed: 'Not sent', retry: 'Try again', upload: name => \`Sending \${name}\`, removeFile: name => \`Discard \${name}\` }}>…</Slant>`,
  components: ['FileItem'],
  props: [
    { name: '…rest', type: 'Omit<HTMLAttributes<HTMLLIElement>, \'children\'>', description: 'className, style, other attributes and the ref go on the li. It takes no children.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'reaches the Retry button, on a failed item with onRetry, then the remove button, with onRemove' },
    { keys: 'Enter / Space', does: 'runs onRetry or onRemove' },
  ],
  a11y: [
    'The type box is `aria-hidden`. The name is read in full even when it\'s cut short on screen, where its `title` shows the rest on hover.',
    'The bar is a `progressbar` named "<name> upload" (`messages.upload`), with the clamped percent as `aria-valuenow`.',
    'The status line is a polite live region, so a screen reader hears it change: the percent, then "Uploaded" or "Upload failed". Failure is in those words, not only in the danger colour.',
    'The remove button is an icon button named "Remove <name>" (`messages.removeFile`, or `removeLabel`), so each one says which file it removes.',
    'Retry unmounts as soon as the item stops being failed, and the remove button with its item, and focus falls back to the page. In `onRetry` and `onRemove`, move focus to something that stays, as the demo does with Reset.',
  ],
  notes: <p>Progress outside 0–100 is clamped, in the status text and on the bar, and the percent is rounded down: 99.6 reads 99%. <code>failed</code> only comes from you; without <code>status</code>, an item is done at 100 and uploading below. The default strings (<code>uploaded</code>, <code>uploadFailed</code>, <code>percent</code>, <code>upload</code>, <code>retry</code> and <code>removeFile</code>) come from the nearest <code>&lt;Slant messages&gt;</code>; <code>retryLabel</code>, <code>removeLabel</code> and <code>statusText</code> override them for one item.</p>,
  related: ['file-list', 'progress', 'button', 'prompt-input'],
}

export default page
