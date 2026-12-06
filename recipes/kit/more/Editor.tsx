import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  ArrowUpRightIcon, Badge, CheckIcon, ClockIcon, EyeIcon, Flow, GitPullRequestIcon, GridIcon, HashIcon, Inspector, Input, LinkIcon,
  ListIcon, MessageIcon, PencilIcon, Pixel, PlusIcon, SearchIcon, Segmented, SettingsIcon, Slider, Switch, TerminalIcon, Text, Toolbar,
  Tracks, UndoIcon, VisuallyHidden, Workbench, XYPad,
  type FlowEdge, type FlowNode, type FlowPosition, type FlowViewport, type Tone, type TracksClip,
} from '@tutn/slant'

// One stage of the run: a node on the canvas and a track of clips.
type Stage = {
  id: string
  name: string
  note: string
  icon: ReactNode
  tone: Tone
  locked: boolean
  position: FlowPosition
  clips: TracksClip[]
}
type Tool = 'select' | 'pan' | 'connect'
type Page = 'node' | 'position' | 'run'

const duration = 60
const run: Stage[] = [
  { id: 'prompt', name: 'Prompt', note: 'Fix the flaky test', icon: <MessageIcon size={14} />, tone: 'neutral', locked: true,
    position: { x: 110, y: 0 }, clips: [{ id: 'prompt-read', start: 0, end: 3, label: 'Read' }] },
  { id: 'plan', name: 'Plan', note: '4 steps', icon: <ListIcon size={14} />, tone: 'success', locked: false,
    position: { x: 110, y: 100 }, clips: [{ id: 'plan-draft', start: 3, end: 9, label: 'Draft' }] },
  { id: 'search', name: 'Search', note: '12 files read', icon: <SearchIcon size={14} />, tone: 'success', locked: false,
    position: { x: 0, y: 200 }, clips: [{ id: 'search-code', start: 9, end: 17, label: 'Code' }, { id: 'search-docs', start: 25, end: 29, label: 'Docs' }] },
  { id: 'edit', name: 'Edit', note: '3 files changed', icon: <PencilIcon size={14} />, tone: 'accent', locked: false,
    position: { x: 220, y: 200 }, clips: [{ id: 'edit-patch', start: 17, end: 25, label: 'Patch' }, { id: 'edit-fix', start: 29, end: 41, label: 'Fix' }] },
  { id: 'review', name: 'Review', note: 'Tests running', icon: <CheckIcon size={14} />, tone: 'warning', locked: false,
    position: { x: 110, y: 300 }, clips: [{ id: 'review-tests', start: 41, end: 52, label: 'Tests' }] },
  { id: 'ship', name: 'Ship', note: 'Draft PR', icon: <GitPullRequestIcon size={14} />, tone: 'neutral', locked: false,
    position: { x: 110, y: 400 }, clips: [{ id: 'ship-pr', start: 52, end: 60, label: 'Open PR' }] },
]
const links: FlowEdge[] = [
  { id: 'prompt-plan', from: 'prompt', to: 'plan' },
  { id: 'plan-search', from: 'plan', to: 'search', tone: 'success' },
  { id: 'plan-edit', from: 'plan', to: 'edit' },
  { id: 'search-edit', from: 'search', to: 'edit', dashed: true },
  { id: 'search-review', from: 'search', to: 'review' },
  { id: 'edit-review', from: 'edit', to: 'review', tone: 'accent', animated: true },
  { id: 'review-ship', from: 'review', to: 'ship', label: 'on pass' },
]

const tools = [
  { value: 'select', label: 'Select', icon: <ArrowUpRightIcon />, shortcut: 'V' },
  { value: 'pan', label: 'Pan', icon: <EyeIcon />, shortcut: 'H' },
  { value: 'connect', label: 'Connect', icon: <LinkIcon />, shortcut: 'C' },
]
const toneNames: Record<Tone, string> = { neutral: 'Neutral', accent: 'Accent', success: 'Success', warning: 'Warning', danger: 'Danger' }
const toneOptions = (Object.keys(toneNames) as Tone[]).map(tone => ({
  value: tone, label: <><Pixel tone={tone} /><VisuallyHidden>{toneNames[tone]}</VisuallyHidden></>,
}))

// The XY pad's field, in canvas units on both axes. The pad counts y up from
// its bottom edge and the canvas counts it down from the top, so y is flipped
// on the way in and out: Up on the pad moves the node up.
const area = { min: -100, max: 500 }
const flip = (y: number) => area.min + area.max - y

const clock = (time: number) => {
  const whole = Math.max(0, Math.floor(time))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
const nameOf = (stage: Stage) => stage.name.trim() || 'Untitled'

// The view that shows every stage: Flow's own fit, except that it keeps clear
// of the toolbar laid over the canvas's top edge and of the zoom controls in
// its bottom corner. Node sizes are estimated; that's close enough to frame them.
const useCanvasEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const nodeSize = { width: 160, height: 56 }
const room = { top: 56, bottom: 44, side: 24 }
function fitView(stages: Stage[], width: number, height: number): FlowViewport {
  const xs = stages.map(item => item.position.x), ys = stages.map(item => item.position.y)
  const left = Math.min(...xs), top = Math.min(...ys)
  const across = Math.max(...xs) + nodeSize.width - left, down = Math.max(...ys) + nodeSize.height - top
  const free = height - room.top - room.bottom
  const zoom = Math.max(0.25, Math.min(1, (width - 2 * room.side) / across, free / down))
  return { zoom, x: Math.round((width - across * zoom) / 2 - left * zoom), y: Math.round(room.top + (free - down * zoom) / 2 - top * zoom) }
}

// Where a clip stands at the playhead.
const phaseAt = (clip: TracksClip, time: number) =>
  time < clip.start ? { label: 'Queued', tone: 'neutral' as const }
    : time < clip.end ? { label: 'Running', tone: 'accent' as const }
      : { label: 'Done', tone: 'success' as const }

// An agent run in an editor: the stages on a canvas with a toolbar over it,
// an inspector beside it and a timeline under both, all showing one
// selection. Select a node or a clip and the other follows; the inspector
// renames, recolours, locks and moves the node (the XY pad is its position)
// and resizes its clip. Narrow, the frame stacks into one column.
export default function Editor() {
  const field = useId()
  const [stages, setStages] = useState(run)
  const [edges, setEdges] = useState(links)
  const [selected, setSelected] = useState<string | null>('edit')
  const [clip, setClip] = useState<string | null>('edit-fix')
  const [page, setPage] = useState<Page>('node')
  const [tool, setTool] = useState<Tool>('select')
  const [time, setTime] = useState(34)
  const [note, setNote] = useState<string | null>(null)
  const [history, setHistory] = useState<{ id: string; position: FlowPosition }[]>([])
  // The view is held here so Fit can frame the stages below the toolbar. It
  // fits when the canvas first lays out and whenever it changes size (the
  // frame stacking, say); the server draws a guess.
  const [view, setView] = useState(() => fitView(run, 360, 420))
  const canvas = useRef<HTMLDivElement>(null)
  const frameAll = (list = stages) => {
    const element = canvas.current
    if (element?.clientWidth) setView(fitView(list, element.clientWidth, element.clientHeight))
  }
  const refit = useRef(frameAll)
  refit.current = frameAll
  useCanvasEffect(() => {
    const element = canvas.current
    if (!element) return
    const measure = () => refit.current()
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // The move under way, so one Undo takes back a whole drag (until the pointer
  // lifts) or a burst of arrow keys (until they pause).
  const burst = useRef<{ id: string | null; held: boolean; timer?: number }>({ id: null, held: false })

  const stage = stages.find(item => item.id === selected)
  const current = stage?.clips.find(item => item.id === clip) ?? stage?.clips[0]
  const update = (id: string, change: (stage: Stage) => Partial<Stage>) =>
    setStages(list => list.map(item => item.id === id ? { ...item, ...change(item) } : item))

  const moveStage = (id: string, position: FlowPosition) => {
    const before = stages.find(item => item.id === id)
    if (!before || (before.position.x === position.x && before.position.y === position.y)) return
    const move = burst.current
    if (move.id !== id) setHistory(list => [...list.slice(-19), { id, position: before.position }])
    move.id = id
    window.clearTimeout(move.timer)
    if (!move.held) move.timer = window.setTimeout(() => { move.id = null }, 600)
    update(id, () => ({ position }))
  }
  // Taken in the capture phase, before the pad's own press moves the node.
  const hold = () => { window.clearTimeout(burst.current.timer); burst.current = { id: null, held: true } }
  const release = () => { burst.current = { id: null, held: false } }

  // Selecting a node selects its clip (the one already chosen, else its
  // first); selecting a clip selects its node. The first selection opens the
  // inspector page about what was picked.
  const selectNode = (next: string | null) => {
    setNote(null)
    setSelected(next)
    const owner = stages.find(item => item.id === next)
    setClip(previous => owner?.clips.some(item => item.id === previous) ? previous : owner?.clips[0]?.id ?? null)
    if (selected === null && owner) setPage('node')
  }
  const selectClip = (next: string | null) => {
    const owner = stages.find(item => item.clips.some(entry => entry.id === next))
    setNote(null)
    setClip(next)
    setSelected(owner?.id ?? null)
    if (selected === null && owner) setPage('run')
  }
  // With Connect, a click links the selected node to the one clicked, which
  // then becomes the selection (and the start of the next link).
  const onCanvasSelect = (next: string | null) => {
    const from = stages.find(item => item.id === selected), to = stages.find(item => item.id === next)
    selectNode(next)
    if (tool !== 'connect' || !from || !to) return
    const exists = edges.some(edge => edge.from === from.id && edge.to === to.id)
    if (!exists) setEdges(list => [...list, { id: `${from.id}-${to.id}`, from: from.id, to: to.id }])
    setNote(exists ? `${nameOf(from)} already leads to ${nameOf(to)}.` : `Linked ${nameOf(from)} to ${nameOf(to)}.`)
  }

  const chooseTool = (next: string) => {
    setTool(next as Tool)
    setNote(null)
  }
  // The tools' single-key shortcuts, anywhere in the editor but a text field.
  const onShortcut = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if ((event.target as HTMLElement).closest('input:not([type="range"]), textarea, [contenteditable="true"]')) return
    const match = tools.find(item => item.shortcut.toLowerCase() === event.key.toLowerCase())
    if (match) chooseTool(match.value)
  }

  // A new step under the lowest one, linked from the selection (else the last
  // stage), with a six-second clip at the playhead; the view refits to show it.
  const addStage = () => {
    const anchor = stage ?? stages[stages.length - 1]
    const count = stages.length - run.length + 1
    const id = `step-${count}`
    const start = Math.min(Math.round(time), duration - 6)
    const bottom = Math.max(...stages.map(item => item.position.y))
    const next = [...stages, {
      id, name: `Step ${count}`, note: 'New step', icon: <TerminalIcon size={14} />, tone: 'neutral' as const, locked: false,
      position: { x: anchor.position.x, y: bottom + 100 }, clips: [{ id: `${id}-run`, start, end: start + 6, label: 'Run' }],
    }]
    setStages(next)
    setEdges(list => [...list, { id: `${anchor.id}-${id}`, from: anchor.id, to: id }])
    setSelected(id)
    setClip(`${id}-run`)
    setPage('node')
    frameAll(next)
    setNote(`Added Step ${count} after ${nameOf(anchor)}.`)
  }
  const undo = () => {
    const last = history[history.length - 1]
    const moved = stages.find(item => item.id === last?.id)
    if (!last || !moved) {
      setNote('No moves to undo.')
      return
    }
    setHistory(list => list.slice(0, -1))
    burst.current.id = null
    update(last.id, () => ({ position: last.position }))
    setNote(`Moved ${nameOf(moved)} back.`)
  }

  const nodes: FlowNode[] = stages.map(item => ({
    id: item.id, label: nameOf(item), description: item.note, icon: item.icon, tone: item.tone, draggable: !item.locked, position: item.position,
  }))
  const onNodesChange = (next: FlowNode[]) => {
    for (const node of next) moveStage(node.id, node.position)
  }

  const empty = <Inspector.Section title="Nothing selected">
    <Text muted>Pick a node on the canvas or a clip in the tracks.</Text>
  </Inspector.Section>
  const pages = [
    { value: 'node' as const, label: 'Node', icon: <SettingsIcon />, content: stage ? <>
      <Inspector.Section title="Identity">
        <Inspector.Row title="Name" htmlFor={`${field}-name`}>
          <Input id={`${field}-name`} value={stage.name} onChange={event => update(stage.id, () => ({ name: event.target.value }))} autoComplete="off" />
        </Inspector.Row>
        <Inspector.Row title="Locked" htmlFor={`${field}-locked`} hint="Keeps it in place.">
          <Switch id={`${field}-locked`} size="sm" checked={stage.locked} onCheckedChange={locked => update(stage.id, () => ({ locked }))} />
        </Inspector.Row>
      </Inspector.Section>
      <Inspector.Section title="Tone">
        <Segmented size="sm" label="Tone" options={toneOptions} value={stage.tone} onValueChange={tone => update(stage.id, () => ({ tone }))} />
      </Inspector.Section>
    </> : empty },
    { value: 'position' as const, label: 'Position', icon: <HashIcon />, content: stage ? <Inspector.Section title="Top-left corner">
      <XYPad size="sm" label={`Position of ${nameOf(stage)}`} disabled={stage.locked}
        x={{ ...area, step: 10 }} y={{ ...area, step: 10, format: value => String(flip(value)) }}
        value={{ x: stage.position.x, y: flip(stage.position.y) }}
        onValueChange={value => moveStage(stage.id, { x: value.x, y: flip(value.y) })}
        onPointerDownCapture={hold} onPointerUp={release} onPointerCancel={release} />
      <Text variant="hint">{stage.locked ? 'Locked: unlock it on the Node page to move it.' : 'Drag the pad or use the arrow keys; the node follows.'}</Text>
    </Inspector.Section> : empty },
    { value: 'run' as const, label: 'Run', icon: <ClockIcon />, content: stage && current ? <Inspector.Section title={current.label}>
      <Slider label="Length" min={1} max={Math.max(1, Math.min(30, duration - current.start))} value={current.end - current.start}
        format={value => `${value}s`}
        onValueChange={length => update(stage.id, item => ({
          clips: item.clips.map(entry => entry.id === current.id ? { ...entry, end: Math.min(duration, entry.start + length) } : entry),
        }))} />
      <dl className="rc-facts">
        <div><dt>Runs</dt><dd><Text variant="mono">{clock(current.start)}–{clock(current.end)}</Text></dd></div>
        <div><dt>Links</dt><dd>{edges.filter(edge => edge.to === stage.id).length} in · {edges.filter(edge => edge.from === stage.id).length} out</dd></div>
        <div><dt>At {clock(time)}</dt><dd><Badge tone={phaseAt(current, time).tone} pixel>{phaseAt(current, time).label}</Badge></dd></div>
      </dl>
    </Inspector.Section> : empty },
  ]

  const status = note
    ?? (tool === 'connect'
      ? stage ? `Connecting from ${nameOf(stage)}: pick the node it leads to.` : 'Connect: pick the node a link starts from.'
      : stage && current ? `${nameOf(stage)} selected · ${current.label} ${clock(current.start)}–${clock(current.end)}`
        : `Nothing selected · ${stages.length} stages, ${edges.length} links`)

  return <div className="rc-editor">
    <Workbench label="Agent run editor" resizable onKeyDown={onShortcut}>
      <Workbench.Toolbar>
        <Toolbar label="Canvas tools" size="sm" variant="floating" tools={tools} value={tool} onValueChange={chooseTool}>
          <Toolbar.Separator />
          <Toolbar.Button label="Add node" icon={<PlusIcon />} onClick={addStage} />
          <Toolbar.Button label="Undo move" icon={<UndoIcon />} onClick={undo} />
          <Toolbar.Button label="Fit to view" icon={<GridIcon />} onClick={() => frameAll()} />
        </Toolbar>
      </Workbench.Toolbar>
      <Workbench.Canvas>
        <Flow ref={canvas} label="Agent run" variant="plain" className="rc-editor-flow" nodes={nodes} onNodesChange={onNodesChange}
          edges={edges} selected={selected} onSelectedChange={onCanvasSelect} readOnly={tool !== 'select'}
          viewport={view} onViewportChange={setView}
          onPointerDownCapture={hold} onPointerUp={release} onPointerCancel={release} />
      </Workbench.Canvas>
      <Workbench.Inspector>
        <Inspector label="Stage settings" variant="plain" pages={pages} value={page} onValueChange={setPage} />
      </Workbench.Inspector>
      <Workbench.Tracks>
        <Tracks label="Run timeline" variant="plain" duration={duration} value={time} onValueChange={setTime}
          tracks={stages.map(item => ({ id: item.id, label: nameOf(item), tone: item.tone, clips: item.clips }))}
          selectedClip={current?.id ?? null} onSelectedClipChange={selectClip} />
      </Workbench.Tracks>
    </Workbench>
    <Text variant="mono" muted as="p" role="status" className="rc-editor-status"><Pixel tone={stage?.tone ?? 'neutral'} />{status}</Text>
  </div>
}
