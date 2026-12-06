import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Stack } from '@tutn/slant'

// Alerts: an update flow (install → progress → done) and a dismissible warning.
// The update alert announces each new title once the install starts.
export default function Alerts() {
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
      ? <Button variant="ghost" className="rc-restore" onClick={() => setDismissed(false)}>Show the warning again</Button>
      : <Alert tone="warning" title="Checkpoint is 3 days old" onDismiss={() => setDismissed(true)} dismissLabel="Dismiss warning">
        Save progress before handing off.
      </Alert>}
  </Stack>
}
