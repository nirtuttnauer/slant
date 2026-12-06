import { useState, type KeyboardEvent } from 'react'
import { ArrowUpRightIcon, GridIcon, LinkIcon, PencilIcon, PlusIcon, Stack, Text, Toolbar, TrashIcon, UndoIcon } from '@tutn/slant'
import type { DocPage } from '../types'

const tools = [
  { value: 'select', label: 'Select', icon: <ArrowUpRightIcon />, shortcut: 'V' },
  { value: 'pan', label: 'Pan', icon: <PlusIcon />, shortcut: 'H' },
  { value: 'draw', label: 'Draw', icon: <PencilIcon />, shortcut: 'P' },
  { value: 'connect', label: 'Connect', icon: <LinkIcon />, shortcut: 'C' },
]

// A canvas editor's floating toolbar: four tools with single-key shortcuts,
// then Undo, a Snap to grid toggle and a destructive Delete.
function Demo() {
  const [tool, setTool] = useState('select')
  const [snap, setSnap] = useState(true)
  const [shapes, setShapes] = useState(4)
  const [deleted, setDeleted] = useState(0)
  const name = tools.find(item => item.value === tool)?.label

  // The shortcuts are the app's: the toolbar only shows and announces them.
  // A real editor binds them to its whole canvas; here they work while the
  // toolbar has focus.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const match = tools.find(item => item.shortcut.toLowerCase() === event.key.toLowerCase())
    if (match) setTool(match.value)
  }

  return <Stack gap={14}>
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, minHeight: 220, padding: 12,
      border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)', background: 'var(--sl-bg)',
      backgroundImage: snap ? 'radial-gradient(var(--sl-line-strong) 1px, transparent 1.5px)' : undefined, backgroundSize: '16px 16px',
    }}>
      <Toolbar label="Canvas tools" tools={tools} value={tool} onValueChange={setTool} variant="floating" onKeyDown={onKeyDown}>
        <Toolbar.Separator />
        <Toolbar.Button label="Undo" icon={<UndoIcon />} onClick={() => {
          if (!deleted) return
          setDeleted(deleted - 1)
          setShapes(shapes + 1)
        }} />
        <Toolbar.Button label="Snap to grid" icon={<GridIcon />} pressed={snap} onClick={() => setSnap(!snap)} />
        <Toolbar.Button label="Delete" icon={<TrashIcon />} tone="danger" onClick={() => {
          if (!shapes) return
          setShapes(shapes - 1)
          setDeleted(deleted + 1)
        }} />
      </Toolbar>
      <Text variant="mono" muted style={{ marginBlockStart: 'auto' }}>
        {name} · {shapes} {shapes === 1 ? 'shape' : 'shapes'} · snap {snap ? 'on' : 'off'}
      </Text>
    </div>
    <Text variant="hint">Tab reaches the toolbar once. The arrows move between tools and actions, Enter or Space chooses a tool, and V, H, P or C jump straight to one.</Text>
  </Stack>
}

// Toolbar: tools, actions and separators in one tab stop, one tool chosen at a time.
const page: DocPage = {
  Demo,
  usage: `import { ArrowUpRightIcon, GridIcon, PencilIcon, SettingsIcon, Toolbar, TrashIcon, UndoIcon } from '@tutn/slant'

const tools = [
  { value: 'select', label: 'Select', icon: <ArrowUpRightIcon />, shortcut: 'V' },
  { value: 'draw', label: 'Draw', icon: <PencilIcon />, shortcut: 'P' },
]

// Uncontrolled: starts at defaultValue (the first enabled tool when omitted).
<Toolbar label="Canvas tools" tools={tools} defaultValue="draw" />

// Controlled, with actions after the tools, floating over a canvas.
<Toolbar label="Canvas tools" tools={tools} value={tool} onValueChange={setTool} variant="floating">
  <Toolbar.Separator />
  <Toolbar.Button label="Undo" icon={<UndoIcon />} onClick={undo} />
  <Toolbar.Button label="Snap to grid" icon={<GridIcon />} pressed={snap} onClick={toggleSnap} />
  <Toolbar.Button label="Delete" icon={<TrashIcon />} tone="danger" onClick={remove} />
</Toolbar>

// The compound form, here as a column of tools with visible text.
<Toolbar label="Transform" orientation="vertical" defaultValue="move">
  <Toolbar.Tools>
    <Toolbar.Tool value="move" label="Move" shortcut="M">Move</Toolbar.Tool>
    <Toolbar.Tool value="scale" label="Scale" shortcut="S">Scale</Toolbar.Tool>
  </Toolbar.Tools>
  <Toolbar.Separator />
  <Toolbar.Button label="Settings" icon={<SettingsIcon />} />
</Toolbar>`,
  components: ['Toolbar'],
  props: [
    { name: 'Toolbar.Tools label', type: 'string', default: 'messages.tools', description: 'The radiogroup\'s accessible name.' },
    { name: 'Toolbar.Tool value', type: 'string', required: true, description: 'What choosing the tool sets the toolbar\'s value to.' },
    { name: 'Toolbar.Tool label', type: 'string', required: true, description: 'The tool\'s name: its aria-label when it has no visible text, and its tooltip.' },
    { name: 'Toolbar.Tool icon', type: 'ReactNode', description: 'The tool\'s icon.' },
    { name: 'Toolbar.Tool shortcut', type: 'string', description: 'The key that picks the tool, shown in the tooltip and given as aria-keyshortcuts. The app listens for it.' },
    { name: 'Toolbar.Tool disabled', type: 'boolean', description: 'Greys the tool out; clicks and the arrow keys pass over it.' },
    { name: 'Toolbar.Button label', type: 'string', description: 'The action\'s name: its aria-label when it has no visible text, and its tooltip. Icon-only buttons need it.' },
    { name: 'Toolbar.Button icon', type: 'ReactNode', description: 'The action\'s icon.' },
    { name: 'Toolbar.Button tone', type: 'Tone', description: 'Colours the icon: danger for a destructive action, say.' },
    { name: 'Toolbar.Button pressed', type: 'boolean', description: 'Makes the button a toggle: aria-pressed, and the pressed look while true.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on each part\'s own element: the toolbar div, the radiogroup div, the tool and action buttons, and the separator div.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>The whole toolbar is one tab stop: the item focused last, or before that the chosen tool (the first enabled item when no tool is chosen). The arrows move focus across tools and actions alike, Left and Right in a row (swapped under right-to-left text), Up and Down in a column; Home and End jump to the ends, the ends wrap, and disabled items are skipped. Moving doesn't choose: Enter, Space or a click chooses a tool, as in the APG toolbar pattern. A tool's <code>shortcut</code> is shown and announced only; the app binds the key.</p>
    <h3>Pointer</h3>
    <p>A click chooses a tool or runs an action. The selection pill slides to the chosen tool and follows it whenever a tool changes size.</p>
    <h3>Screen readers</h3>
    <p>The root is a <code>toolbar</code> named by <code>label</code>, with its orientation. The tools are a <code>radiogroup</code> (named "Tools" unless given a <code>label</code>) of radios, each named by its <code>label</code> and described by its tooltip with the shortcut. Actions are buttons, toggles carry <code>aria-pressed</code>, and separators run across the toolbar.</p>
    <h3>Reduced motion</h3>
    <p>The pill jumps instead of sliding. Before its first measurement, on the server and in the first frame, the chosen tool draws its own pill, so the choice shows either way.</p>
  </>,
}

export default page
