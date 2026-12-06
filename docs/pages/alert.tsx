import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Stack } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const [progress, setProgress] = useState<number | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const timer = useRef<number>()
  useEffect(() => () => clearInterval(timer.current), [])
  const install = () => {
    setProgress(0)
    timer.current = window.setInterval(() => setProgress(value => {
      const next = Math.min(100, (value ?? 0) + 8)
      if (next === 100) clearInterval(timer.current)
      return next
    }), 90)
  }
  const done = progress === 100
  return <Stack>
    <Alert announce={progress !== null} title={done ? 'You’re up to date' : progress === null ? 'Update available' : 'Installing the update'}
      progress={progress !== null && !done ? progress : undefined}
      action={progress === null ? <Button variant="primary" size="sm" onClick={install}>Update</Button> : undefined}>
      {done ? 'Version 2.4 is installed.' : progress === null ? 'A newer version is ready to install.' : `${progress}% done`}
    </Alert>
    {dismissed
      ? <div><Button variant="ghost" onClick={() => setDismissed(false)}>Show the warning again</Button></div>
      : <Alert tone="warning" title="Checkpoint is 3 days old" onDismiss={() => setDismissed(true)} dismissLabel="Dismiss warning">Save progress before handing off.</Alert>}
    <Alert tone="danger" title="Upload failed" action={<Button size="sm">Retry</Button>}>model-weights.safetensors could not be sent.</Alert>
    <Alert tone="success" title="Merged into main">42 tests passed, lint clean.</Alert>
  </Stack>
}

// Alert: inline notices with tones, actions, progress and dismissal.
const page: DocPage = {
  Demo,
  piece: pieceById('alerts'),
  usage: `import { Alert, Button } from '@tutn/slant'

<Alert title="Update available" action={<Button variant="primary" size="sm" onClick={install}>Update</Button>}>
  A newer version is ready to install.
</Alert>

<Alert title="Installing…" progress={progress}>{progress}% done</Alert>

<Alert tone="warning" title="Checkpoint is 3 days old" onDismiss={dismiss}>
  Save progress before handing off.
</Alert>

// Speaks the title (and a string body) through the root's announcer when it
// appears and whenever the title changes; assertive for warning and danger.
<Alert announce tone="danger" title="Sync failed">Check your connection.</Alert>`,
  components: ['Alert'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style and other attributes go on the alert element, which also takes the ref.' },
  ],
  notes: <>
    <p>An alert that is on the page from the start is a <code>status</code> (or an <code>alert</code> for warning and danger) region, which screen readers announce when its content changes. One that appears in response to something, like an upload finishing, should pass <code>announce</code>: live regions added to the page are often not read, so the alert speaks through the persistent regions of the nearest <code>&lt;Slant&gt;</code> root instead, and drops its own role so it is not read twice.</p>
    <p>Size an <code>action</code> with the Button’s own props; <code>size="sm"</code> matches the dismiss button.</p>
  </>,
}

export default page
