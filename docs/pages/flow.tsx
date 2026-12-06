import { useState } from 'react'
import {
  Badge, CheckIcon, CodeIcon, Flow, GitBranchIcon, GitPullRequestIcon, Row, Stack, TerminalIcon, Text, UploadIcon,
  type FlowEdge, type FlowNode,
} from '@tutn/slant'
import type { DocPage } from '../types'

// A release pipeline: two checks run from the commit, the tests wait on the
// build, a reviewer signs off, and the deploy is a manual step.
const pipeline: FlowNode[] = [
  { id: 'commit', label: 'Commit', description: 'a41f9c2', icon: <GitBranchIcon size={14} />, position: { x: 0, y: 90 } },
  { id: 'build', label: 'Build', description: '2m 14s', icon: <CodeIcon size={14} />, tone: 'success', position: { x: 230, y: 10 } },
  { id: 'lint', label: 'Lint', description: 'Biome, 0 errors', icon: <CheckIcon size={14} />, tone: 'success', position: { x: 230, y: 170 } },
  { id: 'test', label: 'Test', description: '412 passed, 1 flaky', icon: <TerminalIcon size={14} />, tone: 'warning', position: { x: 470, y: 90 } },
  { id: 'review', label: 'Review', description: 'Waiting on 1 of 2', icon: <GitPullRequestIcon size={14} />, tone: 'accent', position: { x: 720, y: 90 } },
  { id: 'deploy', label: 'Deploy', description: 'Staging', icon: <UploadIcon size={14} />, draggable: false, position: { x: 960, y: 90 } },
]

const links: FlowEdge[] = [
  { id: 'commit-build', from: 'commit', to: 'build', tone: 'success' },
  { id: 'commit-lint', from: 'commit', to: 'lint', tone: 'success' },
  { id: 'build-test', from: 'build', to: 'test', label: 'on success', animated: true },
  { id: 'lint-test', from: 'lint', to: 'test', dashed: true },
  { id: 'test-review', from: 'test', to: 'review', tone: 'accent', animated: true },
  { id: 'review-deploy', from: 'review', to: 'deploy', label: 'manual', dashed: true },
]

function Demo() {
  const [nodes, setNodes] = useState(pipeline)
  const [selected, setSelected] = useState<string | null>('test')
  const node = nodes.find(item => item.id === selected)
  return <Stack gap={14}>
    <Flow label="Release pipeline" nodes={nodes} onNodesChange={setNodes} edges={links}
      selected={selected} onSelectedChange={setSelected} style={{ blockSize: 340 }} />
    <Row>
      {node
        ? <Text muted>Selected <Badge tone={node.tone ?? 'neutral'} pixel>{node.label}</Badge> at <Text as="span" variant="mono">{node.position.x}, {node.position.y}</Text></Text>
        : <Text muted>Nothing selected.</Text>}
    </Row>
    <Text variant="hint">Drag the background to pan and a node to move it; Ctrl or Cmd with the wheel zooms. Tab reaches the canvas and each node: arrows move the node (Shift for five steps) or pan, + and − zoom, 0 resets, Shift+1 fits. Deploy is pinned in place.</Text>
  </Stack>
}

// Flow: a canvas of nodes joined by edges, with pan, zoom, drag and keys.
const page: DocPage = {
  Demo,
  usage: `import { Flow, type FlowEdge, type FlowNode, type FlowViewport } from '@tutn/slant'

const nodes: FlowNode[] = [
  { id: 'build', label: 'Build', tone: 'success', position: { x: 0, y: 0 } },
  { id: 'test', label: 'Test', description: '1 flaky', tone: 'warning', position: { x: 240, y: 0 } },
  { id: 'deploy', label: 'Deploy', draggable: false, position: { x: 480, y: 0 } },
]
const edges: FlowEdge[] = [
  { id: 'build-test', from: 'build', to: 'test', label: 'on success', animated: true },
  { id: 'test-deploy', from: 'test', to: 'deploy', dashed: true },
]

// Uncontrolled: the flow keeps its own nodes, selection and view, and fits
// every node into view once it has measured them.
<Flow label="Release pipeline" defaultNodes={nodes} edges={edges} />

// Controlled: you hold the nodes (every drag or arrow key reports the whole
// list), the selection and, if you like, the view.
const [items, setItems] = useState(nodes)
const [selected, setSelected] = useState<string | null>(null)
const [view, setView] = useState<FlowViewport>({ x: 40, y: 80, zoom: 1 })
<Flow label="Release pipeline" nodes={items} onNodesChange={setItems} edges={edges}
  selected={selected} onSelectedChange={setSelected} viewport={view} onViewportChange={setView} />

// Read-only, filling a Workbench region, without the zoom cluster.
<Flow label="Release pipeline" defaultNodes={nodes} edges={edges} readOnly variant="plain" controls={false} />`,
  components: ['Flow'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the canvas element (role="group"). Give it a height with style or a class; framed defaults to 360px, plain fills its container.' },
  ],
  notes: <>
    <h3>Data</h3>
    <p>A node is <code>{'{ id, position, label, text?, description?, icon?, tone?, draggable? }'}</code>, its position in canvas units (px at 100%) from its top-left corner; <code>text</code> names it when the label is markup, and <code>draggable: false</code> pins it. An edge is <code>{'{ id, from, to, label?, directed?, dashed?, animated?, tone? }'}</code>: <code>directed</code> (the default) draws an arrowhead at <code>to</code>, <code>animated</code> dashes travel from <code>from</code> to <code>to</code>, and an edge naming a missing node is left out. A viewport is <code>{'{ x, y, zoom }'}</code>: where the canvas origin sits in the element, in px, and the scale.</p>
    <h3>Keyboard</h3>
    <p>The canvas and every node are tab stops, in that order, then the zoom controls. On a node, the arrow keys move it by <code>step</code> canvas units (Shift: five times as far), and the view follows it; Enter or Space selects it, and Escape clears the selection. On the canvas, the arrows pan by 40px (Shift: 160px). Anywhere inside, <kbd>+</kbd> or <kbd>=</kbd> zooms in and <kbd>−</kbd> out by 1.2× around the centre, <kbd>0</kbd> goes back to 100% and <kbd>Shift</kbd>+<kbd>1</kbd> fits every node into view. A node that can't move (<code>readOnly</code>, or <code>draggable: false</code>) pans with the arrows instead. Tabbing to a node outside the view pans it in.</p>
    <h3>Pointer</h3>
    <p>Dragging the background pans; dragging a node moves it, by the pointer's travel divided by the zoom. A press that moves less than 3px is a click: on a node it selects, on the background it clears. The wheel pans (Shift turns it sideways), and with Ctrl or Cmd, which a trackpad pinch sends, it zooms around the pointer. The wheel listener is native and not passive, so the page doesn't scroll under the canvas.</p>
    <h3>Screen readers</h3>
    <p>The canvas is a group named by <code>label</code> with the role description "canvas" and a hint about the keys. Each node is a toggle button with the role description "node", pressed while selected, named by its label (or <code>text</code>) and described by its description and its links. After the drawing comes a visually hidden list, named by the label and a count of nodes and links, with one item per node: what it links to and what links to it, with edge labels in brackets; an undirected edge links both ways. A move made with the keys is announced politely once the keys stop: "Test moved to 480, 90".</p>
    <h3>Drawing</h3>
    <p>The canvas is physical, like an SVG: canvas x grows to the right, nothing mirrors under <code>dir="rtl"</code>, and the arrow keys stay physical. Edges are Bézier curves from the side of one node that faces the other; ports and the dot grid are slanted pixels. Nodes are measured as they render (the server lays them out at about 160 × 48), and the flow fits them into view once measured unless you give it a <code>viewport</code> or <code>defaultViewport</code>. Under reduced motion animated edges stand still, dashed, which is how they rest.</p>
  </>,
}

export default page
