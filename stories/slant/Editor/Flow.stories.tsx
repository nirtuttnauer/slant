import { createRef, useState } from 'react'
import { renderToString } from 'react-dom/server'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Flow, Slant, Text, type FlowEdge, type FlowNode, type FlowViewport } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const nodes: FlowNode[] = [
  { id: 'commit', label: 'Commit', position: { x: 0, y: 60 } },
  { id: 'build', label: 'Build', tone: 'success', position: { x: 220, y: 0 } },
  { id: 'lint', label: 'Lint', position: { x: 220, y: 120 } },
  { id: 'test', label: 'Test', description: '1 flaky', tone: 'warning', position: { x: 440, y: 60 } },
  { id: 'deploy', label: <span>Deploy</span>, text: 'Deploy', tone: 'accent', position: { x: 660, y: 60 } },
]
const edges: FlowEdge[] = [
  { id: 'commit-build', from: 'commit', to: 'build', animated: true },
  { id: 'commit-lint', from: 'commit', to: 'lint', dashed: true },
  { id: 'build-test', from: 'build', to: 'test', label: 'on success', tone: 'success' },
  { id: 'lint-test', from: 'lint', to: 'test', directed: false },
  { id: 'test-deploy', from: 'test', to: 'deploy' },
  // Names a node that doesn't exist: left out of the drawing and the outline.
  { id: 'ghost', from: 'test', to: 'nowhere' },
]
// A view with the origin a little in from the corner, at 100%.
const start: FlowViewport = { x: 24, y: 40, zoom: 1 }

// Called with whatever Flow reports; each play clears them first.
const onNodesChange = fn()
const onSelectedChange = fn()
const onViewportChange = fn()
const clearSpies = () => { onNodesChange.mockClear(); onSelectedChange.mockClear(); onViewportChange.mockClear() }

const meta = {
  title: 'Slant/Editor/Flow',
  component: Flow,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Release pipeline', defaultNodes: nodes, edges, onNodesChange, onSelectedChange, onViewportChange },
} satisfies Meta<typeof Flow>
export default meta
type Story = StoryObj<typeof meta>

const canvasOf = (element: HTMLElement) => within(element).getByRole('group', { name: 'Release pipeline' })
const node = (element: HTMLElement, name: string) => within(element).getByRole('button', { name })
const lastView = () => onViewportChange.mock.lastCall?.[0] as FlowViewport
// The view as last reported, or the start: focusing a node may have panned
// it into view first, depending on how wide the canvas is.
const viewNow = () => lastView() ?? start
const positionOf = (id: string) => (onNodesChange.mock.lastCall?.[0] as FlowNode[] | undefined)?.find(item => item.id === id)?.position
const zoomText = (canvas: HTMLElement) => canvas.querySelector('.sl-flow-zoom')
// The uncontrolled view, as the world's transform shows it.
function viewOf(canvas: HTMLElement): FlowViewport {
  const transform = (canvas.querySelector('.sl-flow-world') as HTMLElement).style.transform
  const [x, y, zoom] = (/translate\((\S+)px, (\S+)px\) scale\((\S+)\)/.exec(transform) ?? []).slice(1).map(Number)
  return { x, y, zoom }
}
// Whether an element's box lies inside the canvas's box.
function inView(canvas: HTMLElement, element: Element) {
  const outer = canvas.getBoundingClientRect(), inner = element.getBoundingClientRect()
  return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5 && inner.top >= outer.top - 0.5 && inner.bottom <= outer.bottom + 0.5
}
// The root's polite live region: Slant writes into it a beat after clearing it.
const politeRegion = (element: HTMLElement) => element.querySelector('[data-sl-announcer="polite"]')
const press = (target: Element, x: number, y: number) => fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: x, clientY: y })
const drag = (target: Element, x: number, y: number) => fireEvent.pointerMove(target, { pointerId: 1, clientX: x, clientY: y })
const release = (target: Element, x: number, y: number) => fireEvent.pointerUp(target, { pointerId: 1, button: 0, clientX: x, clientY: y })

// With neither viewport nor defaultViewport the flow fits every node into
// view once it has measured them.
export const Playground: Story = {
  name: 'Fits on mount',
  play: async ({ canvasElement }) => {
    const canvas = canvasOf(canvasElement)
    await waitFor(() => {
      for (const item of canvas.querySelectorAll('.sl-flow-node')) expect(inView(canvas, item)).toBe(true)
    })
    await expect(onViewportChange).toHaveBeenCalled()
    await expect(viewOf(canvas).zoom).toBeLessThanOrEqual(1)
  },
}

// The canvas is a focusable group with a role description and a hint; nodes
// are toggle buttons; edges, arrowheads, ports and edge labels are drawing.
export const Anatomy: Story = {
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    const canvas = canvasOf(canvasElement)
    await expect(canvas).toHaveAttribute('aria-roledescription', 'canvas')
    await expect(canvas).toHaveAttribute('tabindex', '0')
    await expect(canvas).toHaveAccessibleDescription('Arrow keys move the focused node, or pan the canvas. Plus and minus zoom.')
    const items = Array.from(canvas.querySelectorAll<HTMLElement>('.sl-flow-node'))
    await expect(items).toHaveLength(5)
    for (const item of items) {
      await expect(item).toHaveAttribute('aria-roledescription', 'node')
      await expect(item).toHaveAttribute('aria-pressed', 'false')
      await expect(item).toHaveAttribute('type', 'button')
      await expect(item).toHaveAttribute('data-movable')
      await expect(item.querySelectorAll('.sl-flow-port[aria-hidden="true"]')).toHaveLength(2)
    }
    // Named by the label, or by `text` when the label is markup; described by
    // the description and the node's links.
    await expect(node(canvasElement, 'Deploy')).toHaveAccessibleDescription('linked from Test')
    await expect(node(canvasElement, 'Test')).toHaveAccessibleDescription('1 flaky links to Lint, Deploy; linked from Build (on success)')
    await expect(node(canvasElement, 'Build')).toHaveAttribute('data-tone', 'success')
    await expect(node(canvasElement, 'Build').querySelector('.sl-flow-node-pixel')).not.toBeNull()
    await expect(node(canvasElement, 'Commit').querySelector('.sl-flow-node-pixel')).toBeNull()
    // Placed at their positions, in canvas units, inside the world.
    await expect(node(canvasElement, 'Build').style.left).toBe('220px')
    await expect(node(canvasElement, 'Build').style.top).toBe('0px')
    await expect(viewOf(canvas)).toEqual(start)

    const svg = canvas.querySelector('.sl-flow-edges') as SVGSVGElement
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
    const edge = (id: number) => svg.querySelectorAll('.sl-flow-edge')[id]
    await expect(svg.querySelectorAll('.sl-flow-edge')).toHaveLength(5)
    await expect(svg.querySelectorAll('.sl-flow-edge-arrow')).toHaveLength(4)
    await expect(edge(0)).toHaveAttribute('data-animated')
    await expect(edge(1)).toHaveAttribute('data-dashed')
    await expect(edge(2)).toHaveAttribute('data-tone', 'success')
    await expect(edge(3).querySelector('.sl-flow-edge-arrow')).toBeNull()
    // Side by side: the edge leaves the middle of Commit's right side.
    const commit = node(canvasElement, 'Commit')
    await waitFor(() => expect(edge(0).querySelector('.sl-flow-edge-path')?.getAttribute('d'))
      .toMatch(new RegExp(`^M${commit.offsetWidth} ${60 + commit.offsetHeight / 2}C`)))
    const labels = canvas.querySelectorAll('.sl-flow-edge-label')
    await expect(labels).toHaveLength(1)
    await expect(labels[0]).toHaveTextContent('on success')
    await expect(labels[0].closest('[aria-hidden="true"]')).not.toBeNull()
    // The zoom cluster, labelled from the messages.
    await expect(within(canvas).getByRole('button', { name: 'Zoom out' })).toBeInTheDocument()
    await expect(within(canvas).getByRole('button', { name: 'Zoom in' })).toBeInTheDocument()
    await expect(within(canvas).getByRole('button', { name: 'Fit to view' })).toHaveAttribute('aria-keyshortcuts', 'Shift+1')
    await expect(zoomText(canvas)).toHaveTextContent('100%')
  },
}

// The text outline: a visually hidden list after the drawing, named by the
// label and a count, one item per node with its links and edge labels.
export const TextOutline: Story = {
  name: 'Text outline',
  args: { defaultViewport: start, defaultNodes: [...nodes, { id: 'notes', label: 'Notes', position: { x: 0, y: 220 } }] },
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Release pipeline, 6 nodes, 5 links' })
    await expect(list).toHaveClass('sl-sr')
    const items = within(list).getAllByRole('listitem').map(item => item.textContent)
    await expect(items).toEqual([
      'Commit: links to Build, Lint',
      'Build: links to Test (on success); linked from Commit',
      'Lint: links to Test; linked from Commit',
      'Test: links to Lint, Deploy; linked from Build (on success)',
      'Deploy: linked from Test',
      'Notes: no links',
    ])
    await expect(node(canvasElement, 'Notes')).toHaveAccessibleDescription('no links')
  },
}

// Tab reaches the canvas, then each node in order, then the controls; a node
// focused from outside the view pans into it.
export const TabToNodes: Story = {
  name: 'Tab to nodes',
  args: { defaultViewport: { x: -2000, y: 40, zoom: 1 } },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    canvas.focus()
    for (const name of ['Commit', 'Build', 'Lint', 'Test', 'Deploy']) {
      await userEvent.tab()
      await expect(node(canvasElement, name)).toHaveFocus()
      await waitFor(() => expect(inView(canvas, node(canvasElement, name))).toBe(true))
    }
    await expect(onViewportChange).toHaveBeenCalled()
    await userEvent.tab()
    await expect(within(canvas).getByRole('button', { name: 'Zoom out' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(node(canvasElement, 'Deploy')).toHaveFocus()
  },
}

// Arrow keys move the focused node by step (Shift: five steps), physically;
// once the keys stop, the move is announced once, politely.
export const ArrowsMoveNode: Story = {
  name: 'Arrows move a node',
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const build = node(canvasElement, 'Build')
    build.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(positionOf('build')).toEqual({ x: 230, y: 0 })
    await expect(build.style.left).toBe('230px')
    await userEvent.keyboard('{ArrowDown}')
    await expect(positionOf('build')).toEqual({ x: 230, y: 10 })
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    await expect(positionOf('build')).toEqual({ x: 180, y: 10 })
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(positionOf('build')).toEqual({ x: 180, y: -40 })
    await expect(build.style.top).toBe('-40px')
    // Every move reports the whole list; nothing else moved.
    await expect(onNodesChange).toHaveBeenCalledTimes(4)
    await expect(positionOf('commit')).toEqual({ x: 0, y: 60 })
    await expect(build).toHaveFocus()
    // Not mid-burst, then once at the end.
    await expect(politeRegion(canvasElement)).toHaveTextContent('')
    await waitFor(() => expect(politeRegion(canvasElement)).toHaveTextContent('Build moved to 180, -40'))
  },
}

// A step of your own: `step` sets how far one key moves.
export const CustomStep: Story = {
  name: 'Custom step',
  args: { defaultViewport: start, step: 4 },
  play: async ({ canvasElement }) => {
    clearSpies()
    node(canvasElement, 'Lint').focus()
    await userEvent.keyboard('{ArrowLeft}{Shift>}{ArrowDown}{/Shift}')
    await expect(positionOf('lint')).toEqual({ x: 216, y: 140 })
  },
}

// Enter and Space select the focused node (a selected node stays selected);
// Escape clears the selection, and does nothing more when there is none.
export const SelectWithKeys: Story = {
  name: 'Select with keys',
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const commit = node(canvasElement, 'Commit'), build = node(canvasElement, 'Build')
    commit.focus()
    await userEvent.keyboard('{Enter}')
    await expect(commit).toHaveAttribute('aria-pressed', 'true')
    await expect(onSelectedChange).toHaveBeenLastCalledWith('commit')
    build.focus()
    await userEvent.keyboard(' ')
    await expect(build).toHaveAttribute('aria-pressed', 'true')
    await expect(commit).toHaveAttribute('aria-pressed', 'false')
    await expect(onSelectedChange).toHaveBeenLastCalledWith('build')
    await userEvent.keyboard('{Enter}')
    await expect(build).toHaveAttribute('aria-pressed', 'true')
    await expect(onSelectedChange).toHaveBeenCalledTimes(2)
    await userEvent.keyboard('{Escape}')
    await expect(build).toHaveAttribute('aria-pressed', 'false')
    await expect(onSelectedChange).toHaveBeenLastCalledWith(null)
    await userEvent.keyboard('{Escape}')
    await expect(onSelectedChange).toHaveBeenCalledTimes(3)
  },
}

// On the canvas itself the arrows pan by 40px (Shift: 160px): ArrowRight
// brings in what lies to the right.
export const CanvasArrowsPan: Story = {
  name: 'Canvas arrows pan',
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    canvas.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(lastView()).toEqual({ x: -16, y: 40, zoom: 1 })
    await userEvent.keyboard('{ArrowDown}')
    await expect(lastView()).toEqual({ x: -16, y: 0, zoom: 1 })
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    await expect(lastView()).toEqual({ x: 144, y: 0, zoom: 1 })
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(lastView()).toEqual({ x: 144, y: 160, zoom: 1 })
    await expect(viewOf(canvas)).toEqual({ x: 144, y: 160, zoom: 1 })
    await expect(onNodesChange).not.toHaveBeenCalled()
  },
}

// + and = zoom in, - zooms out (1.2× around the centre), 0 goes back to
// 100%, Shift+1 fits; they work from a node too.
export const ZoomKeys: Story = {
  name: 'Zoom keys',
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    const cx = canvas.clientWidth / 2, cy = canvas.clientHeight / 2
    canvas.focus()
    await userEvent.keyboard('+')
    await expect(zoomText(canvas)).toHaveTextContent('120%')
    // The canvas point under the centre stays there.
    await expect(lastView().zoom).toBeCloseTo(1.2)
    await expect(lastView().x).toBeCloseTo(cx - (cx - 24) * 1.2)
    await expect(lastView().y).toBeCloseTo(cy - (cy - 40) * 1.2)
    await userEvent.keyboard('=')
    await expect(zoomText(canvas)).toHaveTextContent('144%')
    await userEvent.keyboard('-')
    await expect(zoomText(canvas)).toHaveTextContent('120%')
    await userEvent.keyboard('0')
    await expect(zoomText(canvas)).toHaveTextContent('100%')
    await expect(lastView().x).toBeCloseTo(24)
    await expect(lastView().y).toBeCloseTo(40)
    node(canvasElement, 'Build').focus()
    await userEvent.keyboard('-')
    await expect(zoomText(canvas)).toHaveTextContent('83%')
    fireEvent.keyDown(canvas, { key: '!', code: 'Digit1', shiftKey: true })
    await waitFor(() => {
      for (const item of canvas.querySelectorAll('.sl-flow-node')) expect(inView(canvas, item)).toBe(true)
    })
    await expect(lastView().zoom).toBeLessThanOrEqual(1)
    await expect(onNodesChange).not.toHaveBeenCalled()
  },
}

// The zoom buttons step 1.2× and turn aria-disabled at the limits, keeping
// focus; the fit button brings every node back into view.
export const ZoomControls: Story = {
  name: 'Zoom controls',
  args: { defaultViewport: start, minZoom: 0.5, maxZoom: 1.5 },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    const zoomIn = within(canvas).getByRole('button', { name: 'Zoom in' })
    const zoomOut = within(canvas).getByRole('button', { name: 'Zoom out' })
    await userEvent.click(zoomIn)
    await expect(zoomText(canvas)).toHaveTextContent('120%')
    await userEvent.click(zoomIn)
    await userEvent.click(zoomIn)
    await expect(zoomText(canvas)).toHaveTextContent('150%')
    await expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    await expect(zoomIn).toHaveFocus()
    const calls = onViewportChange.mock.calls.length
    await userEvent.click(zoomIn)
    await userEvent.keyboard('+')
    await expect(onViewportChange).toHaveBeenCalledTimes(calls)
    await expect(zoomOut).not.toHaveAttribute('aria-disabled')
    for (let index = 0; index < 10 && zoomOut.getAttribute('aria-disabled') !== 'true'; index++) await userEvent.click(zoomOut)
    await expect(zoomText(canvas)).toHaveTextContent('50%')
    await expect(zoomOut).toHaveAttribute('aria-disabled', 'true')
    await expect(zoomIn).not.toHaveAttribute('aria-disabled')
    // Pan everything away, then fit.
    canvas.focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{/Shift}')
    await userEvent.click(within(canvas).getByRole('button', { name: 'Fit to view' }))
    await waitFor(() => {
      for (const item of canvas.querySelectorAll('.sl-flow-node')) expect(inView(canvas, item)).toBe(true)
    })
  },
}

// Dragging a node moves it by the pointer's travel divided by the zoom; a
// press that travels under 3px moves nothing, and a drag doesn't select.
export const DragNode: Story = {
  name: 'Drag a node',
  args: { defaultViewport: { x: 24, y: 40, zoom: 2 } },
  play: async ({ canvasElement }) => {
    clearSpies()
    const build = node(canvasElement, 'Build')
    press(build, 100, 100)
    drag(build, 102, 100)
    await expect(onNodesChange).not.toHaveBeenCalled()
    await expect(build).not.toHaveAttribute('data-dragging')
    drag(build, 140, 120)
    await waitFor(() => expect(build).toHaveAttribute('data-dragging'))
    await expect(positionOf('build')).toEqual({ x: 240, y: 10 })
    drag(build, 160, 80)
    await waitFor(() => expect(positionOf('build')).toEqual({ x: 250, y: -10 }))
    release(build, 160, 80)
    await waitFor(() => expect(build).not.toHaveAttribute('data-dragging'))
    await expect(build.style.left).toBe('250px')
    await expect(onViewportChange).not.toHaveBeenCalled()
    // A real drag ends in a click on the node, which doesn't select it.
    const commit = node(canvasElement, 'Commit')
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: commit, coords: { clientX: 50, clientY: 50 } },
      { target: commit, coords: { clientX: 90, clientY: 70 } },
      { keys: '[/MouseLeft]', target: commit, coords: { clientX: 90, clientY: 70 } },
    ])
    await waitFor(() => expect(positionOf('commit')).toEqual({ x: 20, y: 70 }))
    await expect(onSelectedChange).not.toHaveBeenCalled()
    await expect(commit).toHaveAttribute('aria-pressed', 'false')
  },
}

// Dragging the background pans (grabbing cursor while it does) and keeps the
// selection; a press without travel there clears it.
export const DragBackground: Story = {
  name: 'Drag the background',
  args: { defaultViewport: start, defaultSelected: 'build' },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    const background = canvas.querySelector('.sl-flow-background') as Element
    press(background, 10, 10)
    drag(background, 60, 40)
    await waitFor(() => expect(canvas).toHaveAttribute('data-panning'))
    await expect(lastView()).toEqual({ x: 74, y: 70, zoom: 1 })
    drag(canvas, 20, 0)
    await waitFor(() => expect(lastView()).toEqual({ x: 34, y: 30, zoom: 1 }))
    release(canvas, 20, 0)
    await waitFor(() => expect(canvas).not.toHaveAttribute('data-panning'))
    await expect(viewOf(canvas)).toEqual({ x: 34, y: 30, zoom: 1 })
    await expect(node(canvasElement, 'Build')).toHaveAttribute('aria-pressed', 'true')
    await expect(onNodesChange).not.toHaveBeenCalled()
    // A click on the background: under 3px of travel.
    press(canvas, 10, 10)
    release(canvas, 11, 11)
    await waitFor(() => expect(node(canvasElement, 'Build')).toHaveAttribute('aria-pressed', 'false'))
    await expect(onSelectedChange).toHaveBeenLastCalledWith(null)
  },
}

// A click on a node selects it; a click on another moves the selection.
export const ClickToSelect: Story = {
  name: 'Click to select',
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    await userEvent.click(node(canvasElement, 'Lint'))
    await expect(node(canvasElement, 'Lint')).toHaveAttribute('aria-pressed', 'true')
    await expect(onSelectedChange).toHaveBeenLastCalledWith('lint')
    await userEvent.click(node(canvasElement, 'Commit'))
    await expect(node(canvasElement, 'Commit')).toHaveAttribute('aria-pressed', 'true')
    await expect(node(canvasElement, 'Lint')).toHaveAttribute('aria-pressed', 'false')
    await expect(onNodesChange).not.toHaveBeenCalled()
  },
}

// The wheel pans (and is prevented, so the page stays put); Shift turns it
// sideways; with Ctrl or Cmd it zooms around the pointer.
export const Wheel: Story = {
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    await expect(fireEvent.wheel(canvas, { deltaY: 30 })).toBe(false)
    await waitFor(() => expect(lastView()).toEqual({ x: 24, y: 10, zoom: 1 }))
    fireEvent.wheel(canvas, { deltaX: 20 })
    await waitFor(() => expect(lastView()).toEqual({ x: 4, y: 10, zoom: 1 }))
    fireEvent.wheel(canvas, { deltaY: 10, shiftKey: true })
    await waitFor(() => expect(lastView()).toEqual({ x: -6, y: 10, zoom: 1 }))
    const rect = canvas.getBoundingClientRect()
    const at = { x: 100, y: 80 }
    await expect(fireEvent.wheel(canvas, { deltaY: -100, ctrlKey: true, clientX: rect.left + canvas.clientLeft + at.x, clientY: rect.top + canvas.clientTop + at.y })).toBe(false)
    const zoom = 2 ** 0.2
    await waitFor(() => expect(lastView().zoom).toBeCloseTo(zoom))
    await expect(lastView().x).toBeCloseTo(at.x - (at.x + 6) * zoom)
    await expect(lastView().y).toBeCloseTo(at.y - (at.y - 10) * zoom)
    await expect(zoomText(canvas)).toHaveTextContent('115%')
    fireEvent.wheel(canvas, { deltaY: 100, metaKey: true, clientX: rect.left + at.x, clientY: rect.top + at.y })
    await waitFor(() => expect(zoomText(canvas)).toHaveTextContent('100%'))
  },
}

// readOnly: nothing moves. Arrows on a node pan instead, a drag on a node
// pans, and selection still works.
export const ReadOnly: Story = {
  name: 'Read only',
  args: { defaultViewport: start, readOnly: true },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    const build = node(canvasElement, 'Build')
    await expect(canvas).toHaveAttribute('data-readonly')
    await expect(canvas.querySelectorAll('.sl-flow-node[data-movable]')).toHaveLength(0)
    build.focus()
    const before = viewNow()
    await userEvent.keyboard('{ArrowRight}')
    await expect(lastView()).toEqual({ ...before, x: before.x - 40 })
    press(build, 100, 100)
    drag(build, 130, 100)
    release(build, 130, 100)
    await waitFor(() => expect(lastView()).toEqual({ ...before, x: before.x - 10 }))
    await expect(onNodesChange).not.toHaveBeenCalled()
    await expect(build.style.left).toBe('220px')
    await userEvent.keyboard('{Enter}')
    await expect(build).toHaveAttribute('aria-pressed', 'true')
  },
}

// draggable: false pins one node; the rest still move.
export const PinnedNode: Story = {
  name: 'Pinned node',
  args: { defaultViewport: start, defaultNodes: nodes.map(item => item.id === 'build' ? { ...item, draggable: false } : item) },
  play: async ({ canvasElement }) => {
    clearSpies()
    const build = node(canvasElement, 'Build')
    await expect(build).not.toHaveAttribute('data-movable')
    build.focus()
    const before = viewNow()
    await userEvent.keyboard('{ArrowDown}')
    await expect(onNodesChange).not.toHaveBeenCalled()
    await expect(lastView()).toEqual({ ...before, y: before.y - 40 })
    node(canvasElement, 'Commit').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(positionOf('commit')).toEqual({ x: 0, y: 70 })
  },
}

// Uncontrolled: the flow keeps its own nodes, selection and view, starting
// from the defaults, and still reports every change.
export const Uncontrolled: Story = {
  args: { defaultSelected: 'test', defaultViewport: { x: 10, y: 20, zoom: 0.5 } },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    await expect(node(canvasElement, 'Test')).toHaveAttribute('aria-pressed', 'true')
    await expect(zoomText(canvas)).toHaveTextContent('50%')
    await expect(viewOf(canvas)).toEqual({ x: 10, y: 20, zoom: 0.5 })
    node(canvasElement, 'Test').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node(canvasElement, 'Test').style.left).toBe('450px')
    await expect(positionOf('test')).toEqual({ x: 450, y: 60 })
    await userEvent.click(node(canvasElement, 'Lint'))
    await expect(node(canvasElement, 'Lint')).toHaveAttribute('aria-pressed', 'true')
    canvas.focus()
    const before = lastView() ?? { x: 10, y: 20, zoom: 0.5 }
    await userEvent.keyboard('{ArrowUp}')
    await expect(viewOf(canvas)).toEqual({ ...before, y: before.y + 40 })
  },
}

// Controlled: a parent holding nodes, selection and view moves with every
// report; a parent that keeps its values keeps the flow where it is.
function Controlled() {
  const [items, setItems] = useState(nodes)
  const [selected, setSelected] = useState<string | null>('commit')
  const [view, setView] = useState<FlowViewport>(start)
  const build = items.find(item => item.id === 'build')
  return <>
    <Flow label="Release pipeline" edges={edges} nodes={items} onNodesChange={setItems} selected={selected} onSelectedChange={setSelected}
      viewport={view} onViewportChange={setView} />
    <Text variant="mono">{`selected ${selected ?? 'none'} · build ${build?.position.x}, ${build?.position.y} · zoom ${Math.round(view.zoom * 100)}`}</Text>
  </>
}
export const ControlledState: Story = {
  name: 'Controlled',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const canvas = canvasOf(canvasElement)
    await expect(node(canvasElement, 'Commit')).toHaveAttribute('aria-pressed', 'true')
    node(canvasElement, 'Build').focus()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}')
    await expect(node(canvasElement, 'Build').style.left).toBe('230px')
    await expect(within(canvasElement).getByText(/build 230, 10/)).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect(within(canvasElement).getByText(/selected build/)).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect(within(canvasElement).getByText(/selected none/)).toBeInTheDocument()
    await userEvent.keyboard('+')
    await expect(within(canvasElement).getByText(/zoom 120/)).toBeInTheDocument()
    await expect(zoomText(canvas)).toHaveTextContent('120%')
  },
}

const pinned = { nodes: fn(), selected: fn(), view: fn() }
export const ControlledPinned: Story = {
  name: 'Controlled, values kept',
  render: () => <Flow label="Release pipeline" edges={edges} nodes={nodes} onNodesChange={pinned.nodes} selected="commit"
    onSelectedChange={pinned.selected} viewport={start} onViewportChange={pinned.view} />,
  play: async ({ canvasElement }) => {
    const canvas = canvasOf(canvasElement)
    node(canvasElement, 'Build').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(pinned.nodes).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ id: 'build', position: { x: 230, y: 0 } })]))
    await expect(node(canvasElement, 'Build').style.left).toBe('220px')
    await userEvent.keyboard('{ArrowRight}')
    await expect(pinned.nodes).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ id: 'build', position: { x: 230, y: 0 } })]))
    await userEvent.click(node(canvasElement, 'Lint'))
    await expect(pinned.selected).toHaveBeenLastCalledWith('lint')
    await expect(node(canvasElement, 'Commit')).toHaveAttribute('aria-pressed', 'true')
    await expect(node(canvasElement, 'Lint')).toHaveAttribute('aria-pressed', 'false')
    await userEvent.keyboard('+')
    await expect(pinned.view).toHaveBeenLastCalledWith(expect.objectContaining({ zoom: 1.2 }))
    await expect(zoomText(canvas)).toHaveTextContent('100%')
    await expect(viewOf(canvas)).toEqual(start)
  },
}

// Right to left: the canvas is physical, so ArrowRight still moves a node to
// the right and pans the same way; the zoom cluster moves to the inline end.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Flow {...args} /></Slant>,
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    clearSpies()
    const canvas = canvasOf(canvasElement)
    const build = node(canvasElement, 'Build')
    build.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(positionOf('build')).toEqual({ x: 230, y: 0 })
    await expect(node(canvasElement, 'Lint').getBoundingClientRect().left).toBeGreaterThan(node(canvasElement, 'Commit').getBoundingClientRect().left)
    const [left, right] = Array.from(build.querySelectorAll('.sl-flow-port')).map(port => port.getBoundingClientRect().left)
    await expect(left).toBeLessThan(right)
    canvas.focus()
    const before = viewNow()
    await userEvent.keyboard('{ArrowRight}')
    await expect(lastView()).toEqual({ ...before, x: before.x - 40 })
    const controls = canvas.querySelector('.sl-flow-controls') as HTMLElement
    const box = canvas.getBoundingClientRect()
    await expect(controls.getBoundingClientRect().left - box.left).toBeLessThan(box.width / 2)
  },
}

// The ref reaches the canvas, and className, style and other attributes land
// on it; plain drops the frame and fills its container, and controls={false}
// leaves out the zoom cluster.
const flowRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <div style={{ blockSize: 300 }}>
    <Flow {...args} ref={flowRef} className="pipeline" data-testid="pipeline" style={{ inlineSize: 320 }} variant="plain" controls={false} />
  </div>,
  args: { defaultViewport: start },
  play: async ({ canvasElement }) => {
    const canvas = canvasOf(canvasElement)
    await expect(flowRef.current).toBe(canvas)
    await expect(canvas).toHaveClass('sl-flow', 'pipeline')
    await expect(canvas).toHaveAttribute('data-testid', 'pipeline')
    await expect(canvas).toHaveAttribute('data-variant', 'plain')
    await expect(canvas.offsetWidth).toBe(320)
    await expect(canvas.offsetHeight).toBe(300)
    await expect(canvas.querySelector('.sl-flow-controls')).toBeNull()
  },
}

// On the server nothing measures: the HTML lays the nodes out at an estimated
// size, already fitted to an estimated canvas.
export const ServerRender: Story = {
  name: 'Server render',
  args: { defaultViewport: start },
  play: async () => {
    const html = renderToString(<Slant><Flow label="Release pipeline" defaultNodes={nodes} edges={edges} /></Slant>)
    await expect(html.match(/class="sl-flow-node"/g)).toHaveLength(5)
    await expect(html).toMatch(/class="sl-flow-world" style="transform:translate\(-?\d+px, -?\d+px\) scale\([\d.]+\)"/)
    await expect(html.match(/class="sl-flow-edge"/g)).toHaveLength(5)
    await expect(html).toContain('Release pipeline, 5 nodes, 5 links')
  },
}

export const DocsDemo = docsDemo('flow')
