import { useState } from 'react'
import { Markdown } from '../Markdown'
import changelog from '../../react/CHANGELOG.md?raw'
import { slantRepo } from '../../registry/shared/slant-paths.mjs'
import type { DocPage } from '../types'

// The releases in slant/react/CHANGELOG.md, newest first: each `## `
// heading with what follows it, without the file's own top heading (the page
// already has one).
const releases = changelog.replace(/^# [^\n]*\n+/, '').split(/^(?=## )/m).filter(release => release.trim())
// How many of the latest releases the page shows in full.
const latest = 3
const file = `${slantRepo.replace('/tree/', '/blob/')}/CHANGELOG.md`

// An older release: its heading, and its notes once opened. Until then they
// stay out of the page's HTML, which every release would otherwise grow.
function Release({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const [heading, ...notes] = text.split('\n')
  return <details className="docs-release" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{heading.replace(/^##\s+/, '')}</summary>
    {open && <Markdown text={notes.join('\n')} />}
  </details>
}

// Changelog: the latest releases in full, then each earlier one folded, and
// the whole file on GitHub.
const page: DocPage = {
  notes: <>
    <Markdown text={releases.slice(0, latest).join('\n')} />
    {releases.length > latest && <>
      <h2>Earlier releases</h2>
      {releases.slice(latest).map(text => <Release key={text.slice(0, 32)} text={text} />)}
      <p><a href={file}>The whole changelog on GitHub</a></p>
    </>}
  </>,
}

export default page
