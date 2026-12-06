import { useState } from 'react'
import { Button, List, ListItem, Splitter, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const folders = {
  docs: ['handoff.md', 'release-notes.md'],
  schemas: ['schema.json', 'events.json', 'tokens.json'],
  scripts: ['build.mjs'],
} as const
type Folder = keyof typeof folders

// A folder list beside its files: the shape of a file browser.
function Demo() {
  const [split, setSplit] = useState(35)
  const [folder, setFolder] = useState<Folder>('schemas')
  return <Stack gap={14}>
    <Splitter value={split} onValueChange={setSplit} min={20} max={80} label="Resize folders"
      format={value => `Folders ${Math.round(value)}%`}
      style={{ height: 180, border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)' }}>
      <Splitter.Pane>
        <Stack gap={2} style={{ padding: 8 }}>
          {(Object.keys(folders) as Folder[]).map(name => <Button key={name} variant={name === folder ? 'secondary' : 'ghost'} size="sm" fullWidth
            aria-pressed={name === folder} onClick={() => setFolder(name)}>{name}</Button>)}
        </Stack>
      </Splitter.Pane>
      <Splitter.Pane>
        <List divided={false} style={{ padding: 8 }}>
          {folders[folder].map(file => <ListItem key={file} size="sm"><Text variant="mono">{file}</Text></ListItem>)}
        </List>
      </Splitter.Pane>
    </Splitter>
    <Text variant="hint">Drag the handle, or focus it and use Left and Right, Home and End; Enter folds the folders away and back. Folders take {Math.round(split)}%.</Text>
  </Stack>
}

// Splitter: two panes and a handle you drag or move with the keyboard.
const page: DocPage = {
  Demo,
  usage: `import { Splitter } from '@tutn/slant'

// Uncontrolled: the first pane starts at defaultValue percent (50 when omitted).
<Splitter defaultValue={30} style={{ height: 320 }}>
  <Splitter.Pane><FolderTree /></Splitter.Pane>
  <Splitter.Pane><FileTable /></Splitter.Pane>
</Splitter>

// Controlled and stacked, with bounds, a bigger step and a spoken value.
<Splitter orientation="vertical" value={split} onValueChange={setSplit}
  min={20} max={80} step={10} label="Resize editor and console"
  format={value => \`Editor \${Math.round(value)}%\`} style={{ height: 480 }}>
  <Splitter.Pane><Editor /></Splitter.Pane>
  <Splitter.Pane><Console /></Splitter.Pane>
</Splitter>`,
  components: ['Splitter'],
  props: [
    { name: 'Splitter.Pane …rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the pane\'s div. The first pane\'s id (generated when you leave it out) is the one the handle\'s aria-controls names.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the root div. The root sets --sl-split, the first pane\'s share, in its style.' },
  ],
  notes: <>
    <p>The handle is the APG window splitter: a focusable <code>role="separator"</code> whose value (<code>aria-valuenow</code>, between <code>min</code> and <code>max</code>) is the first pane's share in percent, and whose <code>aria-controls</code> names the first pane. Side by side, Left and Right move it by <code>step</code>; under right-to-left text the first pane sits on the right, so Right shrinks it. Stacked, Up and Down move it. Home goes to <code>min</code>, End to <code>max</code>, and Enter collapses the first pane to <code>min</code> and, pressed again, restores where it was.</p>
    <p>A drag with a mouse, pen or finger captures the pointer and sets the share from where it sits in the root, clamped to <code>min</code> and <code>max</code>; a double click goes back to <code>defaultValue</code>.</p>
    <p>Pass exactly two <code>Splitter.Pane</code>s. Each can shrink to nothing and scrolls its own overflow; stacked panes need a root with a height. A pane that scrolls but holds nothing focusable should be reachable from the keyboard: give it <code>tabIndex=&#123;0&#125;</code>, <code>role="region"</code> and an <code>aria-label</code>, or put a ScrollArea in it.</p>
  </>,
}

export default page
