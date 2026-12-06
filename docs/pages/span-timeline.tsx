import { SpanTimeline, Stack, Text, type TimelineSpan } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

// Milliseconds as a trace reads them: 600 ms, then 1.2 s.
const time = (ms: number) => ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`

const trace: TimelineSpan[] = [
  { id: 'run', label: 'Run', start: 0, end: 4200, detail: 'Fix the retry test', children: [
    { id: 'plan', label: 'Plan', start: 0, end: 600, color: 2 },
    { id: 'read', label: 'Read · retry.ts', start: 620, end: 700, color: 3 },
    { id: 'test', label: 'Bash · npm test', start: 720, end: 3900, tone: 'danger', detail: 'exit 1', children: [
      { id: 'build', label: 'Build', start: 760, end: 1840, color: 4 },
      { id: 'suite', label: 'Run 42 tests', start: 1860, end: 3880, tone: 'danger', detail: '1 failed' },
    ] },
    { id: 'reply', label: 'Reply', start: 3920, end: 4200, color: 2 },
  ] },
]

function Demo() {
  return <Stack gap={14}>
    <Text muted>The run took <strong style={{ color: 'var(--sl-text)' }}>4.2 s</strong>, most of it in the tests, which failed.</Text>
    <SpanTimeline label="Run trace" spans={trace} format={time} />
    <Text variant="hint">Tab to the timeline: Up and Down move between spans, Right and Left open and fold them, and + and − zoom around one. Drag across the bars to zoom into a range.</Text>
  </Stack>
}

// Span timeline: nested spans as offset bars on a time axis, on the chart core.
const page: DocPage = {
  Demo,
  piece: pieceById('run-detail'),
  usage: `import { SpanTimeline } from '@tutn/slant'

// A trace: times in milliseconds from its start. Children fold under their span.
const time = (ms: number) => ms >= 1000 ? \`\${(ms / 1000).toFixed(1)} s\` : \`\${ms} ms\`
<SpanTimeline label="Run trace" format={time} onSpanSelect={id => open(id)} spans={[
  { id: 'run', label: 'Run', start: 0, end: 4200, children: [
    { id: 'plan', label: 'Plan', start: 0, end: 600, color: 2 },
    { id: 'test', label: 'Bash · npm test', start: 650, end: 3900, tone: 'danger', detail: 'exit 1' },
  ] },
]} />

// A read-only Gantt view: timestamps on the axis, durations in days,
// a tick each Monday and a line at now.
<SpanTimeline label="Release plan" spans={tasks} format={day} formatDuration={days}
  ticks={mondays} markers={[{ value: now, label: 'Today' }]} table />

// Uncontrolled, every span with children starts open and the whole range
// shows. Pass expanded, range and active (with their handlers) to drive them.
<SpanTimeline label="Run trace" spans={spans} format={time}
  expanded={expanded} onExpandedChange={setExpanded}
  range={range} onRangeChange={setRange}
  active={active} onActiveChange={setActive} />`,
  components: ['SpanTimeline'],
  props: [
    { name: 'TimelineSpan', type: '{ id: string; label: string; start: number; end: number; detail?: string; color?: 1 | 2 | 3 | 4 | 5; tone?: Tone; children?: TimelineSpan[] }', description: 'One entry of spans: its name, its start and end on the time axis, an optional muted detail, its colour slot or tone, and the spans inside it.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root <div class="sl-chart sl-span-timeline">, which carries data-kind="span" and data-zoomed while a window is shown.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the plot, one tab stop; while zoomed, Show all is its own stop before it' },
    { keys: 'Down / Up', does: 'moves to the next or previous row shown' },
    { keys: 'Right', does: 'opens a folded span; on an open one, moves to its first child' },
    { keys: 'Left', does: 'folds an open span; otherwise moves to its parent' },
    { keys: 'Home / End', does: 'moves to the first or last row' },
    { keys: 'Enter', does: 'selects the span (onSpanSelect)' },
    { keys: '+ or =', does: 'zooms in around the cursor’s span, halving the window' },
    { keys: '−', does: 'zooms out, doubling the window, up to everything' },
    { keys: '0', does: 'shows everything' },
    { keys: 'Shift + Left / Right', does: 'pans a zoomed window by a tenth of its width' },
    { keys: 'Escape', does: 'hides the tooltip until the next move' },
  ],
  a11y: [
    'The plot is a group with the role description “chart”, named by `label` and described by a summary: how many spans, from when to when, and the longest (`messages.spanSummary`, `messages.spanLongest`).',
    'The drawing is hidden from assistive technology. Each move is announced through the root’s polite live region instead: the label, its range and duration, its level and whether it is open (`messages.spanRange`, `messages.spanTree`), then its detail: “Bash · npm test, 720 ms to 3.9 s, 3.2 s, level 2, 2 inside, expanded, exit 1”.',
    'Opening or folding a span announces its new state, and every zoom, by key, drag or Show all, announces the window (`messages.spanZoomed`).',
    'The data table lists every span, open or folded, with its start, end and duration and its name indented by level. It is always there for screen readers; `table` shows it under the chart.',
    'Colour is never the only cue: give a failed span a `detail` (“exit 1”) as well as `tone="danger"`, so the failure is read as well as seen.',
    'The chevrons, dragging and double-click are pointer-only shortcuts; each has a key (Right and Left, + and −, 0). Show all is a real button outside the plot’s tab stop, and focus moves to the plot after it.',
  ],
  notes: <>
    <h3>Times and formats</h3>
    <p>A span’s <code>start</code> and <code>end</code> are numbers on one axis: milliseconds from the start of a trace, or timestamps. <code>format</code> writes a time on the axis, in the tooltip, the table and announcements, and <code>unit</code> is read after it. Durations use <code>format</code> too, which suits a trace; for timestamps pass <code>formatDuration</code> as well, since a duration is not a date. The axis ticks fall on round values, or on the times in <code>ticks</code>, such as each Monday of a plan.</p>

    <h3>Zoom</h3>
    <p>Drag across the bars to zoom into that range (a press that moves less than 3px is a click), double-click to show everything, or use + and − from the keyboard. The window stays inside the spans and markers, and while it is narrowed a Show all button appears above the plot. Pass <code>range</code> and <code>onRangeChange</code> to hold the window yourself; <code>null</code> shows everything.</p>

    <h3>Rows</h3>
    <p>The label column sizes itself to the longest label at any depth, up to 40% of the width, so opening a span never moves the bars; longer labels end in an ellipsis, and the tooltip shows them whole. A muted duration follows each bar where it fits. Uncontrolled, every span with children starts open, unless <code>defaultExpanded</code> says.</p>

    <h3>Right to left</h3>
    <p>The drawing is physical, like every chart: under <code>dir="rtl"</code> the label column stays on the left, time runs from left to right, and Right still opens a span. The zoom row and the table around the plot follow the page’s direction.</p>
  </>,
  related: ['line-chart', 'bar-chart', 'heatmap', 'agent-task', 'timeline'],
}

export default page
