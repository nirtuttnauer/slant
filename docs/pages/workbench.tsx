import { pieceById } from '../pieces'
import type { DocPage } from '../types'

// Workbench: the frame of an editor. Its demo is the Editor recipe, which
// wires a Toolbar, a Flow, an Inspector and Tracks to one selection.
const page: DocPage = {
  piece: pieceById('editor'),
  usage: `import { Flow, Inspector, Toolbar, Tracks, Workbench } from '@tutn/slant'

// The frame: a toolbar laid over the canvas, the inspector beside it and the
// tracks under both. Workbench only lays the regions out; their contents and
// the state between them are yours.
<Workbench label="Pipeline editor">
  <Workbench.Toolbar>
    <Toolbar label="Canvas tools" tools={tools} value={tool} onValueChange={setTool} variant="floating" size="sm" />
  </Workbench.Toolbar>
  <Workbench.Canvas>
    <Flow label="Pipeline" nodes={nodes} onNodesChange={setNodes} edges={edges}
      selected={selected} onSelectedChange={setSelected} variant="plain" />
  </Workbench.Canvas>
  <Workbench.Inspector>
    <Inspector pages={pages} value={page} onValueChange={setPage} variant="plain" />
  </Workbench.Inspector>
  <Workbench.Tracks>
    <Tracks tracks={tracks} duration={60} selectedClip={clip} onSelectedClipChange={setClip}
      label="Run timeline" variant="plain" />
  </Workbench.Tracks>
</Workbench>

// Resizable: when the frame is wide, Splitter handles size the inspector and
// the tracks, starting from the fixed layout. Keep the parts as its children.
<Workbench label="Pipeline editor" resizable>…</Workbench>

// The inspector on the inline start and wider, the toolbar along the canvas's
// bottom edge, and no border: the frame fills its container.
<Workbench inspectorSide="start" inspectorWidth="20rem" variant="plain">
  <Workbench.Toolbar placement="bottom">…</Workbench.Toolbar>
  <Workbench.Canvas label="Graph">…</Workbench.Canvas>
  <Workbench.Inspector label="Properties">…</Workbench.Inspector>
  <Workbench.Tracks label="Timeline">…</Workbench.Tracks>
</Workbench>`,
  components: ['Workbench'],
  props: [
    { name: 'Workbench.Toolbar placement', type: "'top' | 'bottom'", default: "'top'", description: 'Lays the toolbar over the top or the bottom edge of the canvas, centred and inset a little.' },
    { name: 'Workbench.Canvas label', type: 'string', default: '"Canvas"', description: 'The canvas region\'s accessible name (messages.canvasRegion).' },
    { name: 'Workbench.Inspector label', type: 'string', default: '"Inspector"', description: 'The inspector region\'s accessible name (messages.inspectorRegion).' },
    { name: 'Workbench.Tracks label', type: 'string', default: '"Tracks"', description: 'The tracks region\'s accessible name (messages.tracksRegion).' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on each part\'s own element: the root, the toolbar\'s slot, and each region (a group named by its label).' },
  ],
  notes: <>
    <h3>Layout</h3>
    <p>Workbench is a grid of three regions: the canvas and the inspector share the first row, the tracks run under both, and hairlines divide them. <code>Workbench.Toolbar</code> shares the canvas's cell, centred on its top edge (or its bottom, with <code>placement="bottom"</code>) and above it; only the toolbar takes the pointer, the rest of the canvas stays reachable around it. The canvas region is at least 320px tall and its child fills it; the inspector column is <code>inspectorWidth</code> wide (280px) and scrolls on its own when the frame is given a height; the tracks take the height they need. The parts are slots: put <code>&lt;Toolbar variant="floating"&gt;</code>, <code>&lt;Flow variant="plain"&gt;</code>, <code>&lt;Inspector variant="plain"&gt;</code> and <code>&lt;Tracks variant="plain"&gt;</code> in them, or anything else. Workbench holds no state of its own, so the selection that ties them together is yours, as the demo shows.</p>
    <h3>Keyboard</h3>
    <p>Workbench adds no keys; each child keeps its own. The grid places the parts by area, not by order, so write them in the order Tab should take: <code>Workbench.Toolbar</code> first, then the canvas, the inspector and the tracks. Tab then reaches the toolbar before the canvas it sits over, whatever side the inspector is drawn on.</p>
    <h3>Narrow</h3>
    <p>The root is a size container. At 640px of its own width or less, the grid becomes one column: the canvas (at least 280px tall), then the inspector, then the tracks. It follows the frame's width, not the window's, so a Workbench in a 280px wall column stacks while the same one across a page doesn't.</p>
    <h3>Right to left</h3>
    <p>The grid areas are logical: the inspector sits on the inline end, which is the left under <code>dir="rtl"</code>, and <code>inspectorSide="start"</code> moves it to the other side. What the regions hold decides for itself: Flow's canvas stays physical, while Inspector and Tracks mirror.</p>
    <h3>Screen readers</h3>
    <p>Each region is a group named by its <code>label</code>, "Canvas", "Inspector" and "Tracks" by default, and the root is a group too once it has a <code>label</code>. The toolbar's slot has no role: the Toolbar inside it is the toolbar. Name what goes inside differently from its region (the demo's Tracks is "Run timeline" inside the "Tracks" region) so the two don't read alike.</p>
    <h3>Resizing</h3>
    <p>By default the regions are fixed: the inspector's width is <code>inspectorWidth</code> and the rows follow their content. With <code>resizable</code>, a frame at least 640px wide lays them out in two <a href="/lab/slant/docs/splitter">Splitters</a> instead, starting where the fixed layout put them: a handle between the canvas and the inspector ("Resize the inspector") and one above the tracks ("Resize the tracks"). Each is a focusable separator in the tab order between the regions it divides; drag it, or move it with the arrow keys, Home and End, and Enter collapses the first pane. The server and a narrow frame keep the fixed layout. Give the parts as the frame's own children (fragments are fine): parts inside a component of their own keep the fixed layout.</p>
  </>,
}

export default page
