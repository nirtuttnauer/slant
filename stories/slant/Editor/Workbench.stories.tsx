import { createRef, useId } from 'react'
import { renderToString } from 'react-dom/server'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ArrowUpRightIcon, Flow, Inspector, Input, LinkIcon, SettingsIcon, Slant, Toolbar, Tracks, Workbench,
  type FlowEdge, type FlowNode, type InspectorPage, type TracksTrack,
} from '@tutn/slant'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import Editor from '../../../recipes/kit/more/Editor'
import { docsDemo, slantStory } from '../../support/slant'

const nodes: FlowNode[] = [
  { id: 'build', label: 'Build', position: { x: 0, y: 0 } },
  { id: 'test', label: 'Test', tone: 'success', position: { x: 220, y: 0 } },
]
const edges: FlowEdge[] = [{ id: 'build-test', from: 'build', to: 'test' }]
const tools = [
  { value: 'select', label: 'Select', icon: <ArrowUpRightIcon /> },
  { value: 'connect', label: 'Connect', icon: <LinkIcon /> },
]
const tracks: TracksTrack[] = [
  { id: 'build', label: 'Build', clips: [{ id: 'compile', start: 0, end: 20, label: 'Compile' }] },
  { id: 'test', label: 'Test', tone: 'success', clips: [{ id: 'unit', start: 20, end: 45, label: 'Unit tests' }] },
]
// Each page builds its own ids, so two frames in one story never share one.
function NodePage() {
  const id = useId()
  return <Inspector.Section title="Identity">
    <Inspector.Row title="Name" htmlFor={`${id}-name`}><Input id={`${id}-name`} defaultValue="Build" /></Inspector.Row>
  </Inspector.Section>
}
const pages: InspectorPage<'node'>[] = [{ value: 'node', label: 'Node', icon: <SettingsIcon />, content: <NodePage /> }]

// The four parts, as a caller composes them: toolbar first, so Tab reaches it
// before the canvas. Labels left out fall back to the messages.
function Parts({ placement, labels = {} }: { placement?: 'top' | 'bottom'; labels?: { canvas?: string; inspector?: string; tracks?: string } }) {
  return <>
    <Workbench.Toolbar placement={placement}>
      <Toolbar label="Canvas tools" tools={tools} variant="floating" size="sm" />
    </Workbench.Toolbar>
    <Workbench.Canvas label={labels.canvas}>
      <Flow label="Pipeline" defaultNodes={nodes} edges={edges} variant="plain" />
    </Workbench.Canvas>
    <Workbench.Inspector label={labels.inspector}>
      <Inspector label="Node settings" pages={pages} variant="plain" />
    </Workbench.Inspector>
    <Workbench.Tracks label={labels.tracks}>
      <Tracks label="Build timeline" tracks={tracks} duration={60} variant="plain" />
    </Workbench.Tracks>
  </>
}

// Wide enough for the side-by-side layout (it stacks at 640px and under),
// whatever the test viewport.
const wide = { inlineSize: 880 }

const meta = {
  title: 'Slant/Editor/Workbench',
  component: Workbench,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Pipeline editor' },
  render: args => <div style={wide}><Workbench {...args}><Parts /></Workbench></div>,
} satisfies Meta<typeof Workbench>
export default meta
type Story = StoryObj<typeof meta>

// The three regions inside an element, by their default names.
function regions(element: HTMLElement) {
  const scope = within(element)
  return {
    canvas: scope.getByRole('group', { name: 'Canvas' }),
    inspector: scope.getByRole('group', { name: 'Inspector' }),
    tracks: scope.getByRole('group', { name: 'Tracks' }),
    toolbar: scope.getByRole('toolbar', { name: 'Canvas tools' }),
  }
}
const box = (element: Element) => element.getBoundingClientRect()
const near = (a: number, b: number) => Math.abs(a - b) <= 1
const middle = (rect: DOMRect) => (rect.left + rect.right) / 2

// The root is a group named by `label`; each region is a group named from the
// messages, holding what the caller put in it. The toolbar's slot has no role.
export const Playground: Story = {
  name: 'Named regions',
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const root = scope.getByRole('group', { name: 'Pipeline editor' })
    const { canvas, inspector, tracks, toolbar } = regions(canvasElement)
    await expect(root).toHaveClass('sl-workbench')
    await expect(root).toHaveAttribute('data-variant', 'framed')
    for (const region of [canvas, inspector, tracks]) await expect(root).toContainElement(region)
    await expect(canvas).toContainElement(scope.getByRole('group', { name: 'Pipeline' }))
    await expect(inspector).toContainElement(scope.getByRole('tablist', { name: 'Node settings' }))
    await expect(tracks).toContainElement(scope.getByRole('group', { name: 'Build timeline' }))
    const slot = toolbar.parentElement as HTMLElement
    await expect(slot).toHaveClass('sl-workbench-toolbar')
    await expect(slot).not.toHaveAttribute('role')
    await expect(slot).toHaveAttribute('data-placement', 'top')
  },
}

// Labels rename the regions; without a `label` the root is a plain box with
// no role, and only the regions are named.
export const CustomLabels: Story = {
  name: 'Region labels, no root name',
  args: { label: undefined },
  render: args => <div style={wide}>
    <Workbench {...args} data-testid="frame"><Parts labels={{ canvas: 'Graph', inspector: 'Properties', tracks: 'Timeline' }} /></Workbench>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const frame = scope.getByTestId('frame')
    await expect(frame).not.toHaveAttribute('role')
    await expect(frame).not.toHaveAttribute('aria-label')
    await expect(scope.getByRole('group', { name: 'Graph' })).toHaveClass('sl-workbench-canvas')
    await expect(scope.getByRole('group', { name: 'Properties' })).toHaveClass('sl-workbench-inspector')
    await expect(scope.getByRole('group', { name: 'Timeline' })).toHaveClass('sl-workbench-tracks')
    for (const name of ['Canvas', 'Inspector', 'Tracks']) await expect(scope.queryByRole('group', { name })).toBeNull()
  },
}

// Side by side: the inspector on the inline end, 280px wide, beside the
// canvas; the tracks under both, as wide as the frame.
export const Layout: Story = {
  name: 'Canvas, inspector, tracks',
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Pipeline editor' })
    const { canvas, inspector, tracks } = regions(canvasElement)
    const frame = box(root), area = box(canvas), side = box(inspector), under = box(tracks)
    await expect(near(side.width, 280)).toBe(true)
    await expect(side.left).toBeGreaterThanOrEqual(area.right - 1)
    await expect(near(side.top, area.top)).toBe(true)
    await expect(near(side.bottom, area.bottom)).toBe(true)
    await expect(area.height).toBeGreaterThanOrEqual(320)
    await expect(under.top).toBeGreaterThanOrEqual(area.bottom - 1)
    await expect(near(under.left, area.left) && near(under.right, side.right)).toBe(true)
    await expect(near(under.width, root.clientWidth)).toBe(true)
    await expect(near(frame.bottom - 1, under.bottom)).toBe(true)
    // The flow fills its region.
    const flow = within(canvas).getByRole('group', { name: 'Pipeline' })
    await expect(near(box(flow).width, area.width) && near(box(flow).height, area.height)).toBe(true)
    // Hairlines between the regions.
    await expect(getComputedStyle(inspector).borderInlineStartWidth).toBe('1px')
    await expect(getComputedStyle(tracks).borderBlockStartWidth).toBe('1px')
  },
}

// The toolbar is laid over the canvas: inside its box, centred on its top
// edge, above it in z, and first in the DOM. The rest of the canvas still
// takes the pointer. Narrow here, so the whole frame is in the viewport.
export const ToolbarOverCanvas: Story = {
  name: 'Toolbar over the canvas',
  render: args => <div style={{ inlineSize: 360 }}><Workbench {...args}><Parts /></Workbench></div>,
  play: async ({ canvasElement }) => {
    const { canvas, toolbar } = regions(canvasElement)
    const slot = toolbar.parentElement as HTMLElement
    const area = box(canvas), bar = box(slot)
    await expect(bar.left).toBeGreaterThanOrEqual(area.left)
    await expect(bar.right).toBeLessThanOrEqual(area.right)
    await expect(bar.top).toBeGreaterThan(area.top)
    await expect(bar.top - area.top).toBeLessThan(24)
    await expect(bar.bottom).toBeLessThan(area.top + area.height / 2)
    await expect(near(middle(bar), middle(area))).toBe(true)
    await expect(slot.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Above the canvas: the toolbar is what a press on it reaches.
    const tool = within(toolbar).getByRole('radio', { name: 'Select' })
    const hit = box(tool)
    await expect(document.elementFromPoint(middle(hit), (hit.top + hit.bottom) / 2)?.closest('[role="toolbar"]')).toBe(toolbar)
    // Beside it, the canvas.
    const beside = document.elementFromPoint(area.left + 6, bar.top + bar.height / 2)
    await expect(beside?.closest('.sl-workbench-toolbar')).toBeNull()
    await expect(within(canvas).getByRole('group', { name: 'Pipeline' })).toContainElement(beside as HTMLElement)
  },
}

// placement="bottom" lays the toolbar along the canvas's bottom edge instead.
export const ToolbarAtBottom: Story = {
  name: 'Toolbar at the bottom',
  render: args => <div style={wide}><Workbench {...args}><Parts placement="bottom" /></Workbench></div>,
  play: async ({ canvasElement }) => {
    const { canvas, toolbar } = regions(canvasElement)
    const slot = toolbar.parentElement as HTMLElement
    const area = box(canvas), bar = box(slot)
    await expect(slot).toHaveAttribute('data-placement', 'bottom')
    await expect(bar.bottom).toBeLessThan(area.bottom)
    await expect(area.bottom - bar.bottom).toBeLessThan(24)
    await expect(bar.top).toBeGreaterThan(area.top + area.height / 2)
    await expect(near(middle(bar), middle(area))).toBe(true)
  },
}

// Tab goes toolbar → canvas → inspector → tracks: the DOM order, with the
// toolbar's slot first, whatever the grid draws where. The toolbar is one
// stop, landing on its chosen tool.
export const TabOrder: Story = {
  name: 'Tab order',
  render: args => <div style={wide}>
    <button type="button">Before</button>
    <Workbench {...args}><Parts /></Workbench>
    <button type="button">After</button>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const { canvas, inspector, tracks, toolbar } = regions(canvasElement)
    const parts = [toolbar, canvas, inspector, tracks]
    const after = scope.getByRole('button', { name: 'After' })
    scope.getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(within(toolbar).getByRole('radio', { name: 'Select' })).toHaveFocus()
    const visited: number[] = [0]
    for (let step = 0; step < 40 && document.activeElement !== after; step++) {
      await userEvent.tab()
      const part = parts.findIndex(item => item.contains(document.activeElement))
      if (part >= 0 && visited[visited.length - 1] !== part) visited.push(part)
    }
    await expect(after).toHaveFocus()
    await expect(visited).toEqual([0, 1, 2, 3])
  },
}

// Inside a 420px box the frame stacks: canvas, then inspector, then tracks,
// each as wide as the frame, the canvas at least 280px tall.
export const NarrowStack: Story = {
  name: 'Narrow: one column',
  render: args => <div style={{ inlineSize: 420 }}><Workbench {...args}><Parts /></Workbench></div>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Pipeline editor' })
    const { canvas, inspector, tracks, toolbar } = regions(canvasElement)
    const area = box(canvas), side = box(inspector), under = box(tracks)
    await expect(near(box(root).width, 420)).toBe(true)
    for (const rect of [area, side, under]) {
      await expect(near(rect.left, area.left) && near(rect.width, root.clientWidth)).toBe(true)
    }
    await expect(area.height).toBeGreaterThanOrEqual(280)
    await expect(side.top).toBeGreaterThanOrEqual(area.bottom - 1)
    await expect(under.top).toBeGreaterThanOrEqual(side.bottom - 1)
    // The hairline moves from the inspector's side to its top.
    await expect(getComputedStyle(inspector).borderInlineStartWidth).toBe('0px')
    await expect(getComputedStyle(inspector).borderBlockStartWidth).toBe('1px')
    // The toolbar still sits over the canvas.
    const bar = box(toolbar.parentElement as HTMLElement)
    await expect(bar.top).toBeGreaterThan(area.top)
    await expect(bar.bottom).toBeLessThan(area.bottom)
  },
}

// resizable: a wide frame swaps the grid for two Splitters that start where
// the grid put the regions. The inspector's handle sits between the canvas
// and the inspector in the tab order, the tracks' handle before the tracks;
// the arrows move them. A narrow frame keeps the stack and has no handles.
// The parts are the frame's own children here (Parts() returns a fragment of
// them); inside a component of their own they keep the fixed layout.
export const Resizable: Story = {
  render: args => <>
    <div style={wide}><Workbench {...args} resizable>{Parts({})}</Workbench></div>
    <div style={{ inlineSize: 420 }}><Workbench label="Narrow editor" resizable>{Parts({})}</Workbench></div>
    <div style={wide}><Workbench label="Wrapped editor" resizable><Parts /></Workbench></div>
  </>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Pipeline editor' })
    await waitFor(() => expect(root).toHaveAttribute('data-layout', 'split'))
    const { canvas, inspector, tracks } = regions(root)
    const inspectorHandle = within(root).getByRole('separator', { name: 'Resize the inspector' })
    const tracksHandle = within(root).getByRole('separator', { name: 'Resize the tracks' })
    // The grid's 280px inspector, as a share of the frame.
    await expect(Math.abs(box(inspector).width - 280)).toBeLessThanOrEqual(6)
    await expect(near(box(inspector).top, box(canvas).top)).toBe(true)
    await expect(box(tracks).top).toBeGreaterThanOrEqual(box(canvas).bottom - 1)
    const order = [canvas, inspectorHandle, inspector, tracksHandle, tracks]
    for (let index = 1; index < order.length; index++) {
      await expect(order[index - 1].compareDocumentPosition(order[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    // Left shrinks the canvas, so the inspector grows; Up shrinks the top, so the tracks grow.
    const before = { inspector: box(inspector).width, tracks: box(tracks).height }
    inspectorHandle.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(box(inspector).width).toBeGreaterThan(before.inspector + 20)
    tracksHandle.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(box(tracks).height).toBeGreaterThan(before.tracks + 10)
    // The toolbar still sits over the canvas.
    const bar = box(regions(root).toolbar)
    await expect(bar.top).toBeGreaterThanOrEqual(box(canvas).top)
    await expect(bar.bottom).toBeLessThan(box(canvas).bottom)
    const narrow = within(canvasElement).getByRole('group', { name: 'Narrow editor' })
    await expect(narrow).not.toHaveAttribute('data-layout')
    await expect(within(narrow).queryAllByRole('separator', { name: /^Resize/ })).toEqual([])
    // Parts inside a component of their own: the frame keeps the grid rather than lose them.
    const wrapped = within(canvasElement).getByRole('group', { name: 'Wrapped editor' })
    await expect(wrapped).not.toHaveAttribute('data-layout')
    await expect(within(wrapped).getByRole('group', { name: 'Canvas' })).toBeVisible()
  },
}

// inspectorSide="start" puts the inspector on the inline start; under RTL
// the end is the left and the start the right. The tracks always span both,
// and the toolbar stays centred over the canvas.
export const Sides: Story = {
  name: 'Inspector side and RTL',
  render: args => <div style={wide}>
    <Workbench {...args} label="Start" inspectorSide="start"><Parts /></Workbench>
    <Slant dir="rtl">
      <Workbench {...args} label="Right to left"><Parts /></Workbench>
      <Workbench {...args} label="Right to left, start" inspectorSide="start"><Parts /></Workbench>
    </Slant>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const placed = (name: string) => {
      const root = scope.getByRole('group', { name })
      const { canvas, inspector, tracks, toolbar } = regions(root)
      return { root, inspector, area: box(canvas), side: box(inspector), under: box(tracks), bar: box(toolbar.parentElement as HTMLElement) }
    }
    const left = [placed('Start'), placed('Right to left')]
    const right = placed('Right to left, start')
    for (const { area, side } of left) await expect(side.right).toBeLessThanOrEqual(area.left + 1)
    await expect(right.side.left).toBeGreaterThanOrEqual(right.area.right - 1)
    for (const { area, side, under, bar } of [...left, right]) {
      await expect(near(side.width, 280)).toBe(true)
      await expect(near(under.left, Math.min(area.left, side.left)) && near(under.right, Math.max(area.right, side.right))).toBe(true)
      await expect(near(middle(bar), middle(area))).toBe(true)
    }
    // The hairline is on the side that faces the canvas.
    await expect(getComputedStyle(left[0].inspector).borderRightWidth).toBe('1px')
    await expect(getComputedStyle(left[0].inspector).borderLeftWidth).toBe('0px')
    await expect(getComputedStyle(left[1].inspector).borderRightWidth).toBe('1px')
    await expect(getComputedStyle(right.inspector).borderLeftWidth).toBe('1px')
  },
}

// inspectorWidth sets the inspector's column: pixels for a number, any CSS
// length for a string.
export const InspectorWidth: Story = {
  name: 'Inspector width',
  render: args => <div style={wide}>
    <Workbench {...args} label="Pixels" inspectorWidth={320}><Parts /></Workbench>
    <Workbench {...args} label="Rems" inspectorWidth="18rem"><Parts /></Workbench>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    await expect(near(box(regions(scope.getByRole('group', { name: 'Pixels' })).inspector).width, 320)).toBe(true)
    await expect(near(box(regions(scope.getByRole('group', { name: 'Rems' })).inspector).width, 18 * rem)).toBe(true)
  },
}

// framed draws the hairline and the large radius; plain has neither.
export const Variants: Story = {
  render: args => <div style={wide}>
    <Workbench {...args} label="Framed"><Parts /></Workbench>
    <Workbench {...args} label="Plain" variant="plain"><Parts /></Workbench>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const framed = getComputedStyle(scope.getByRole('group', { name: 'Framed' }))
    const plain = scope.getByRole('group', { name: 'Plain' })
    await expect(framed.borderTopWidth).toBe('1px')
    await expect(framed.borderTopLeftRadius).not.toBe('0px')
    await expect(plain).toHaveAttribute('data-variant', 'plain')
    await expect(getComputedStyle(plain).borderTopWidth).toBe('0px')
  },
}

const refs = {
  root: createRef<HTMLDivElement>(),
  toolbar: createRef<HTMLDivElement>(),
  canvas: createRef<HTMLDivElement>(),
  inspector: createRef<HTMLDivElement>(),
  tracks: createRef<HTMLDivElement>(),
}

// Each part forwards its ref, className, style and other attributes to its
// own element; the root's style keeps the inspector's width beside yours.
export const Ref: Story = {
  render: () => <div style={wide}>
    <Workbench ref={refs.root} label="Pipeline editor" className="editor-frame" data-testid="frame" style={{ minBlockSize: 520 }}>
      <Workbench.Toolbar ref={refs.toolbar} className="tools-slot" data-testid="tools">
        <Toolbar label="Canvas tools" tools={tools} variant="floating" size="sm" />
      </Workbench.Toolbar>
      <Workbench.Canvas ref={refs.canvas} className="graph" data-testid="graph">
        <Flow label="Pipeline" defaultNodes={nodes} edges={edges} variant="plain" />
      </Workbench.Canvas>
      <Workbench.Inspector ref={refs.inspector} className="properties" style={{ background: 'var(--sl-bg)' }}>
        <Inspector label="Node settings" pages={pages} variant="plain" />
      </Workbench.Inspector>
      <Workbench.Tracks ref={refs.tracks} className="timeline" aria-describedby="tracks-note">
        <Tracks label="Build timeline" tracks={tracks} duration={60} variant="plain" />
      </Workbench.Tracks>
    </Workbench>
    <p id="tracks-note">One clip per step.</p>
  </div>,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    await expect(refs.root.current).toBe(scope.getByTestId('frame'))
    await expect(refs.root.current).toHaveClass('sl-workbench', 'editor-frame')
    await expect(refs.root.current?.style.minBlockSize).toBe('520px')
    await expect(refs.root.current?.style.getPropertyValue('--sl-workbench-inspector')).toBe('280px')
    await expect(refs.toolbar.current).toBe(scope.getByTestId('tools'))
    await expect(refs.toolbar.current).toHaveClass('sl-workbench-toolbar', 'tools-slot')
    await expect(refs.canvas.current).toBe(scope.getByRole('group', { name: 'Canvas' }))
    await expect(refs.canvas.current).toHaveClass('sl-workbench-canvas', 'graph')
    await expect(refs.canvas.current).toHaveAttribute('data-testid', 'graph')
    await expect(refs.inspector.current).toBe(scope.getByRole('group', { name: 'Inspector' }))
    await expect(refs.inspector.current).toHaveClass('sl-workbench-inspector', 'properties')
    await expect(refs.inspector.current?.style.background).toBe('var(--sl-bg)')
    await expect(refs.tracks.current).toBe(scope.getByRole('group', { name: 'Tracks', description: 'One clip per step.' }))
    await expect(refs.tracks.current).toHaveClass('sl-workbench-tracks', 'timeline')
    await expect(box(refs.root.current as HTMLElement).height).toBeGreaterThanOrEqual(519)
  },
}

// The server's HTML is already the frame: the regions named, the toolbar's
// slot first. A part outside a Workbench says so.
export const ServerRender: Story = {
  name: 'Server render',
  play: async () => {
    // Bare regions: the frame's own HTML, without the children's layout effects.
    const html = renderToString(<Workbench label="Pipeline editor">
      <Workbench.Toolbar><span>Tools</span></Workbench.Toolbar>
      <Workbench.Canvas /><Workbench.Inspector /><Workbench.Tracks />
    </Workbench>)
    await expect(html).toContain('role="group" aria-label="Pipeline editor"')
    for (const name of ['Canvas', 'Inspector', 'Tracks']) await expect(html).toContain(`role="group" aria-label="${name}"`)
    await expect(html.indexOf('sl-workbench-toolbar')).toBeLessThan(html.indexOf('sl-workbench-canvas'))
    await expect(html).toContain('--sl-workbench-inspector:280px')
    await expect(() => renderToString(<Workbench.Canvas />)).toThrow('<Workbench.Canvas> must be rendered inside <Workbench>.')
    await expect(() => renderToString(<Workbench.Toolbar />)).toThrow('<Workbench.Toolbar> must be rendered inside <Workbench>.')
  },
}

const clipNamed = (element: HTMLElement, name: string) => within(element).getByRole('button', { name: new RegExp(`^${name},`) })

// The Editor recipe (the docs demo) wires the four parts to one selection:
// a node selects its clip and a clip its node, the inspector edits and moves
// the node (the XY pad is its position), Undo takes a move back, Add node
// adds a stage, Connect links the selection to the node clicked, and the
// tools' shortcut keys work from anywhere but a text field.
export const Recipe: Story = {
  name: 'Editor recipe',
  render: () => <Editor />,
  play: async ({ canvasElement }) => {
    const scope = within(canvasElement)
    const node = (name: string) => within(scope.getByRole('group', { name: 'Agent run' })).getByRole('button', { name })
    const status = scope.getByRole('status')
    await expect(node('Edit')).toHaveAttribute('aria-pressed', 'true')
    await expect(clipNamed(canvasElement, 'Fix')).toHaveAttribute('aria-pressed', 'true')
    await expect(status).toHaveTextContent('Edit selected · Fix 0:29–0:41')

    // Node → clip, clip → node.
    await userEvent.click(node('Plan'))
    await expect(node('Plan')).toHaveAttribute('aria-pressed', 'true')
    await expect(clipNamed(canvasElement, 'Draft')).toHaveAttribute('aria-pressed', 'true')
    await expect(status).toHaveTextContent('Plan selected · Draft 0:03–0:09')
    await userEvent.click(clipNamed(canvasElement, 'Code'))
    await expect(node('Search')).toHaveAttribute('aria-pressed', 'true')
    await expect(node('Plan')).toHaveAttribute('aria-pressed', 'false')
    await expect(status).toHaveTextContent('Search selected · Code 0:09–0:17')

    // The Node page renames it, on the canvas and in the tracks.
    const name = scope.getByRole('textbox', { name: 'Name' })
    await expect(name).toHaveValue('Search')
    await userEvent.clear(name)
    await userEvent.type(name, 'Grep')
    await expect(node('Grep')).toHaveAttribute('aria-pressed', 'true')
    await expect(scope.getByRole('group', { name: 'Grep' })).toContainElement(clipNamed(canvasElement, 'Code'))
    // A shortcut letter typed into the name is just a letter.
    await userEvent.type(name, 'c')
    await expect(scope.getByRole('radio', { name: 'Select' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.type(name, '{Backspace}')

    // The XY pad is the node's position; Undo takes the move back.
    await userEvent.click(scope.getByRole('tab', { name: 'Position' }))
    const pad = scope.getByRole('group', { name: 'Position of Grep' })
    const x = within(pad).getByRole('slider', { name: 'X' })
    await expect(within(pad).getByRole('slider', { name: 'Y' })).toHaveAttribute('aria-valuetext', '200')
    x.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowUp}')
    await expect(node('Grep').style.left).toBe('20px')
    await expect(node('Grep').style.top).toBe('190px')
    await userEvent.click(scope.getByRole('button', { name: 'Undo move' }))
    await expect(node('Grep').style.left).toBe('0px')
    await expect(node('Grep').style.top).toBe('200px')
    await expect(status).toHaveTextContent('Moved Grep back.')
    // A drag on the pad is one move, from the press to the release.
    const field = pad.querySelector('.sl-xy-pad-field') as HTMLElement
    const at = (x: number, y: number) => ({ pointerId: 2, button: 0, buttons: 1, clientX: box(field).left + box(field).width * x, clientY: box(field).top + box(field).height * y })
    await fireEvent.pointerDown(field, at(0.75, 0.25))
    await fireEvent.pointerMove(field, at(0.9, 0.1))
    await fireEvent.pointerUp(field, at(0.9, 0.1))
    await expect(node('Grep').style.left).toBe('440px')
    await expect(node('Grep').style.top).toBe('-40px')
    await userEvent.click(scope.getByRole('button', { name: 'Undo move' }))
    await expect(node('Grep').style.left).toBe('0px')
    await expect(node('Grep').style.top).toBe('200px')
    await userEvent.click(scope.getByRole('button', { name: 'Undo move' }))
    await expect(status).toHaveTextContent('No moves to undo.')

    // The Run page resizes the clip and reads the playhead.
    await userEvent.click(scope.getByRole('tab', { name: 'Run' }))
    const length = scope.getByRole('slider', { name: 'Length' }) as HTMLInputElement
    await expect(length).toHaveValue('8')
    // A native range doesn't move for Storybook's (untrusted) keys, so this
    // does the browser's part of two ArrowRights.
    length.stepUp(2)
    await fireEvent.input(length)
    await expect(clipNamed(canvasElement, 'Code')).toHaveAccessibleName(/0:09 to 0:19$/)
    const run = scope.getByRole('tabpanel', { name: 'Run' })
    await expect(within(run).getByText('At 0:34')).toBeInTheDocument()
    await expect(within(run).getByText('Done')).toBeInTheDocument()
    scope.getByRole('slider', { name: 'Playhead' }).focus()
    await userEvent.keyboard('{Home}')
    await expect(within(run).getByText('At 0:00')).toBeInTheDocument()
    await expect(within(run).getByText('Queued')).toBeInTheDocument()

    // Add node: a new stage under the lowest, linked from the selection.
    await userEvent.click(scope.getByRole('button', { name: 'Add node' }))
    await expect(node('Step 1')).toHaveAttribute('aria-pressed', 'true')
    await expect(scope.getByRole('group', { name: 'Step 1' })).toContainElement(clipNamed(canvasElement, 'Run'))
    await expect(status).toHaveTextContent('Added Step 1 after Grep.')
    await expect(scope.getByRole('tab', { name: 'Node' })).toHaveAttribute('aria-selected', 'true')

    // Connect, by its shortcut: the selection links to the node clicked.
    node('Step 1').focus()
    await userEvent.keyboard('c')
    await expect(scope.getByRole('radio', { name: 'Connect' })).toHaveAttribute('aria-checked', 'true')
    await expect(status).toHaveTextContent('Connecting from Step 1: pick the node it leads to.')
    await userEvent.click(node('Ship'))
    await expect(status).toHaveTextContent('Linked Step 1 to Ship.')
    await waitFor(() => expect(scope.getByRole('list', { name: /^Agent run,/ })).toHaveTextContent('Step 1: links to Ship'))
    await userEvent.keyboard('v')
    await expect(scope.getByRole('radio', { name: 'Select' })).toHaveAttribute('aria-checked', 'true')
    await expect(status).toHaveTextContent('Ship selected · Open PR 0:52–1:00')
  },
}

export const DocsDemo = docsDemo('workbench')
