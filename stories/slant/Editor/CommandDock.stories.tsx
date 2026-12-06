import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, CommandDock, Row, Slant, Stack, Text, type CommandDockProps, type CommandDockRow, type CommandDockSource } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const pause = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms) })

// Called by the actionable rows.
const onAlignLeft = fn()
const onAlignTop = fn()
const onDistribute = fn()

// An answer to "align": three actions with a plain note between the first two.
const answer: CommandDockRow[] = [
  { id: 'left', label: 'Align left edges', description: '3 nodes', onSelect: onAlignLeft, tone: 'accent' },
  { id: 'note', label: 'The selection spans 420 × 160' },
  { id: 'top', label: 'Align top edges', description: '3 nodes', onSelect: onAlignTop },
  { id: 'distribute', label: <><strong>Distribute</strong> horizontally</>, text: 'Distribute horizontally', onSelect: onDistribute, tone: 'success' },
]

type Runs = { query: string; signal: AbortSignal }[]

// A source that answers with `rows`, one every `delay` ms, and remembers each
// question with its signal.
function recorded(rows: readonly CommandDockRow[] = answer, delay = 20) {
  const runs: Runs = []
  const source: CommandDockSource = async function* (query, { signal }) {
    runs.push({ query, signal })
    for (const row of rows) {
      await pause(delay)
      if (signal.aborted) return
      yield row
    }
  }
  return { source, runs }
}

// A source that answers its first row, then holds until released.
function held(rows: readonly CommandDockRow[] = answer.slice(0, 2)) {
  const runs: Runs = []
  let open = () => {}
  const source: CommandDockSource = async function* (query, { signal }) {
    runs.push({ query, signal })
    const gate = new Promise<void>(resolve => { open = resolve })
    yield rows[0]
    await gate
    if (signal.aborted) return
    yield* rows.slice(1)
  }
  return { source, runs, release: () => open() }
}

// The dock's parts, found the way a user would where they can be.
function dockOf(canvasElement: HTMLElement) {
  const canvas = within(canvasElement)
  return {
    // The closed button: hidden while open, so found by its class.
    trigger: () => canvasElement.querySelector('.sl-command-dock-trigger') as HTMLButtonElement,
    panel: () => canvasElement.querySelector('.sl-command-dock-panel') as HTMLElement,
    field: (name = 'Ask') => canvas.getByRole('textbox', { name }),
    // The list hides while it has no rows, so it too is found by its class.
    list: () => canvasElement.querySelector('.sl-command-dock-rows') as HTMLElement,
    items: () => canvas.queryAllByRole('listitem'),
    button: (name: string) => canvas.getByRole('button', { name }),
    status: () => canvasElement.querySelector('.sl-command-dock-status'),
    polite: () => canvasElement.querySelector('[data-sl-announcer="polite"]'),
  }
}

// Opens the dock with a click and asks a question with Enter.
async function ask(canvasElement: HTMLElement, question: string) {
  const dock = dockOf(canvasElement)
  if (dock.trigger().getAttribute('aria-expanded') === 'false') await userEvent.click(dock.trigger())
  await userEvent.clear(dock.field())
  await userEvent.type(dock.field(), question)
  await userEvent.keyboard('{Enter}')
  return dock
}

const asking = recorded()

const meta = {
  title: 'Slant/Editor/CommandDock',
  component: CommandDock,
  tags: ['slant'],
  ...slantStory,
  args: { source: asking.source, onOpenChange: fn(), onValueChange: fn(), onSubmit: fn() },
  render: args => <CommandDock {...args} style={{ maxWidth: 440 }} />,
} satisfies Meta<typeof CommandDock>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Small: Story = {
  args: { size: 'sm' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.sl-command-dock')).toHaveAttribute('data-size', 'sm')
  },
}

// A click opens it: the button reports aria-expanded and controls the panel,
// which replaces it, and focus moves into the field.
export const OpenByClick: Story = {
  name: 'Open by click',
  play: async ({ canvasElement, args }) => {
    const dock = dockOf(canvasElement)
    await expect(dock.trigger()).toHaveAttribute('aria-expanded', 'false')
    await expect(dock.trigger()).toHaveAccessibleName('Ask')
    await expect(dock.trigger().getAttribute('aria-controls')).toBe(dock.panel().id)
    await expect(dock.panel()).toHaveAttribute('hidden')
    await userEvent.click(dock.trigger())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await expect(dock.trigger()).not.toBeVisible()
    await expect(dock.field()).toHaveFocus()
    await expect(dock.field()).toHaveAttribute('placeholder', 'Ask or run a command…')
    await expect(canvasElement.querySelector('.sl-command-dock')).toHaveAttribute('data-open')
  },
}

// Enter and Space on the button open it with focus in the field; Escape in an
// idle field closes it and puts focus back on the button.
export const OpenByKeyboard: Story = {
  name: 'Open by keyboard',
  play: async ({ canvasElement, args }) => {
    const dock = dockOf(canvasElement)
    dock.trigger().focus()
    await userEvent.keyboard('{Enter}')
    await expect(dock.field()).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(dock.trigger()).toBeVisible()
    await expect(dock.trigger()).toHaveAttribute('aria-expanded', 'false')
    await expect(dock.trigger()).toHaveFocus()
    await userEvent.keyboard('[Space]')
    await expect(dock.field()).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await expect(args.onOpenChange).toHaveBeenCalledTimes(3)
  },
}

// Enter asks: onSubmit hears the trimmed question, the source gets it with a
// signal, rows arrive one at a time in order while the list is busy, and the
// status line counts them at the end. An empty field asks nothing.
export const Asking: Story = {
  play: async ({ canvasElement, args }) => {
    asking.runs.length = 0
    const dock = dockOf(canvasElement)
    await userEvent.click(dock.trigger())
    await expect(dock.button('Ask')).toBeDisabled()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).not.toHaveBeenCalled()
    await expect(dock.status()).toBeNull()
    await userEvent.type(dock.field(), '  align selected nodes ')
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenCalledTimes(1)
    await expect(args.onSubmit).toHaveBeenLastCalledWith('align selected nodes')
    await expect(asking.runs.map(run => run.query)).toEqual(['align selected nodes'])
    await expect(dock.list()).toHaveAttribute('aria-busy', 'true')
    await expect(dock.status()).toHaveTextContent('Answering…')
    await expect(dock.button('Stop')).toBeInTheDocument()
    // Each row lands on its own, after the ones before it.
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await expect(dock.items()[0]).toHaveTextContent('Align left edges')
    await waitFor(() => expect(dock.items()).toHaveLength(2))
    await expect(dock.items()[1]).toHaveTextContent('The selection spans 420 × 160')
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await expect(dock.items().map(item => item.textContent)).toEqual([
      'Align left edges3 nodes', 'The selection spans 420 × 160', 'Align top edges3 nodes', 'Distribute horizontallyDistribute horizontally',
    ])
    await expect(dock.status()).toHaveTextContent('4 results')
    await expect(dock.field()).toHaveValue('  align selected nodes ')
    await expect(dock.button('Ask')).toBeEnabled()
  },
}

const announcing = held()

// The announcer says "Answering…" when the question goes out and the count
// when the answer ends; the list and the status line carry no live role.
export const Announcements: Story = {
  args: { source: announcing.source },
  play: async ({ canvasElement }) => {
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.polite()).toHaveTextContent('Answering…'))
    await expect(dock.status()).toHaveTextContent('Answering…')
    await expect(dock.field()).toHaveAccessibleDescription('Answering…')
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await expect(dock.list()).toHaveAttribute('aria-busy', 'true')
    announcing.release()
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await waitFor(() => expect(dock.polite()).toHaveTextContent('2 results'))
    await expect(dock.status()).toHaveTextContent('2 results')
    await expect(dock.field()).toHaveAccessibleDescription('2 results')
    await expect(dock.list()).not.toHaveAttribute('aria-live')
    await expect(dock.status()).not.toHaveAttribute('aria-live')
    await expect(dock.status()).not.toHaveAttribute('role')
  },
}

const stopping = held()

// Escape in the field stops a running answer (its signal aborts, the rows so
// far stay, the count is announced) and keeps the dock open; a second Escape
// closes it and focus returns to the button. Reopened, the rows are still there.
export const EscapeStopsThenCloses: Story = {
  name: 'Escape stops, then closes',
  args: { source: stopping.source },
  play: async ({ canvasElement, args }) => {
    stopping.runs.length = 0
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await expect(dock.field()).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(stopping.runs[0].signal.aborted).toBe(true)
    await expect(dock.list()).toHaveAttribute('aria-busy', 'false')
    await expect(dock.status()).toHaveTextContent('1 result')
    await waitFor(() => expect(dock.polite()).toHaveTextContent('1 result'))
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await expect(args.onOpenChange).not.toHaveBeenCalledWith(false)
    // The source going on after the stop changes nothing.
    stopping.release()
    await pause(30)
    await expect(dock.items()).toHaveLength(1)
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(dock.panel()).toHaveAttribute('hidden')
    await expect(dock.trigger()).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(dock.items()).toHaveLength(1)
    await expect(dock.field()).toHaveValue('align')
    await expect(dock.status()).toHaveTextContent('1 result')
  },
}

const stopButton = held()

// While answering, the ask button is Stop, and pressing it stops the answer.
// It is one button throughout, so focus stays on it, and Escape there works as
// in the field: stop, then close.
export const StopButton: Story = {
  name: 'Stop button',
  args: { source: stopButton.source },
  play: async ({ canvasElement, args }) => {
    stopButton.runs.length = 0
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await expect(within(canvasElement).queryByRole('button', { name: 'Ask' })).toBeNull()
    await userEvent.click(dock.button('Stop'))
    await expect(stopButton.runs[0].signal.aborted).toBe(true)
    await expect(dock.list()).toHaveAttribute('aria-busy', 'false')
    await expect(dock.status()).toHaveTextContent('1 result')
    await expect(dock.button('Ask')).toBeEnabled()
    await expect(dock.button('Ask')).toHaveFocus()
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await userEvent.click(dock.button('Ask'))
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await expect(dock.button('Stop')).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(stopButton.runs[1].signal.aborted).toBe(true)
    await expect(dock.list()).toHaveAttribute('aria-busy', 'false')
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(dock.panel()).toHaveAttribute('hidden')
    await expect(dock.trigger()).toHaveFocus()
  },
}

// ArrowDown from the field reaches the first row button; Up and Down move
// between row buttons, passing over plain rows; ArrowUp from the first row,
// or Escape from any row, returns to the field.
export const RowKeys: Story = {
  name: 'Row keys',
  play: async ({ canvasElement }) => {
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await userEvent.keyboard('{ArrowDown}')
    await expect(dock.button('Align left edges 3 nodes')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(dock.button('Align top edges 3 nodes')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(dock.button('Distribute horizontally')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(dock.button('Distribute horizontally')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(dock.button('Align top edges 3 nodes')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(dock.button('Align left edges 3 nodes')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(dock.field()).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(dock.button('Align top edges 3 nodes')).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    await expect(dock.field()).toHaveFocus()
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    // The plain row is text, not a button.
    await expect(within(dock.items()[1]).queryByRole('button')).toBeNull()
  },
}

// A row button runs its onSelect, by click or by Enter.
export const SelectRow: Story = {
  name: 'Select a row',
  play: async ({ canvasElement }) => {
    onAlignLeft.mockClear()
    onAlignTop.mockClear()
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await userEvent.click(dock.button('Align top edges 3 nodes'))
    await expect(onAlignTop).toHaveBeenCalledTimes(1)
    dock.field().focus()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(onAlignLeft).toHaveBeenCalledTimes(1)
    await expect(onAlignTop).toHaveBeenCalledTimes(1)
  },
}

const outside = recorded(answer, 40)

// A press outside closes the dock, aborting a running answer, and leaves
// focus where the press put it.
export const OutsidePress: Story = {
  name: 'Outside press',
  args: { source: outside.source },
  render: args => <Stack gap={12}>
    <CommandDock {...args} style={{ maxWidth: 440 }} />
    <Button size="sm">Elsewhere</Button>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    outside.runs.length = 0
    const dock = await ask(canvasElement, 'align')
    await expect(dock.list()).toHaveAttribute('aria-busy', 'true')
    const elsewhere = within(canvasElement).getByRole('button', { name: 'Elsewhere' })
    await userEvent.click(elsewhere)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(outside.runs[0].signal.aborted).toBe(true)
    await expect(dock.panel()).toHaveAttribute('hidden')
    await expect(dock.trigger()).toHaveAttribute('aria-expanded', 'false')
    await expect(elsewhere).toHaveFocus()
    // A press inside does not close it, nor does focus leaving it.
    await userEvent.click(dock.trigger())
    await userEvent.click(dock.status() ?? dock.field())
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    elsewhere.focus()
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    // Escape pressed elsewhere closes it as the top layer, leaving focus put.
    await userEvent.keyboard('{Escape}')
    await expect(dock.panel()).toHaveAttribute('hidden')
    await expect(elsewhere).toHaveFocus()
  },
}

// Answers any question with three rows that repeat it, and remembers each run.
const replacing: Runs = []
const words: CommandDockSource = async function* (query, { signal }) {
  replacing.push({ query, signal })
  for (const word of ['one', 'two', 'three']) {
    await pause(30)
    if (signal.aborted) return
    yield { id: word, label: `${query} ${word}` }
  }
}

// A new question while one is answering aborts the old run's signal, and only
// the new answer's rows are shown.
export const NewQuestion: Story = {
  name: 'New question aborts the last',
  args: { source: words },
  play: async ({ canvasElement, args }) => {
    replacing.length = 0
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.items()).toHaveLength(1))
    await ask(canvasElement, 'group')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('group')
    await expect(replacing.map(run => run.query)).toEqual(['align', 'group'])
    await expect(replacing[0].signal.aborted).toBe(true)
    await expect(replacing[1].signal.aborted).toBe(false)
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await expect(dock.items().map(item => item.textContent)).toEqual(['group one', 'group two', 'group three'])
    await expect(dock.status()).toHaveTextContent('3 results')
  },
}

const failing: CommandDockSource = async function* () {
  yield answer[0]
  await pause(10)
  throw new Error('The model went offline')
}

// A source that throws ends the answer quietly with the rows so far.
export const SourceThrows: Story = {
  name: 'Source throws',
  args: { source: failing },
  play: async ({ canvasElement }) => {
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await expect(dock.items()).toHaveLength(1)
    await expect(dock.status()).toHaveTextContent('1 result')
    await waitFor(() => expect(dock.polite()).toHaveTextContent('1 result'))
  },
}

// One that throws before answering anything ends with no rows: the empty list
// is hidden and the status line says so.
export const SourceFailsAtOnce: Story = {
  name: 'Source fails at once',
  args: { source: () => { throw new Error('No connection') } },
  play: async ({ canvasElement }) => {
    const dock = await ask(canvasElement, 'align')
    await waitFor(() => expect(dock.status()).toHaveTextContent('No results'))
    await expect(dock.items()).toHaveLength(0)
    await expect(dock.list()).not.toBeVisible()
    await expect(dock.list()).toHaveAttribute('aria-busy', 'false')
  },
}

// Uncontrolled: it keeps its own state from defaultOpen and defaultValue.
// Starting open doesn't take focus; Escape closes it all the same.
export const Uncontrolled: Story = {
  args: { defaultOpen: true, defaultValue: 'align' },
  play: async ({ canvasElement, args }) => {
    const dock = dockOf(canvasElement)
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await expect(dock.field()).toHaveValue('align')
    await expect(dock.field()).not.toHaveFocus()
    await userEvent.type(dock.field(), ' left')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('align left')
    await expect(dock.field()).toHaveValue('align left')
    await userEvent.keyboard('{Escape}')
    await expect(dock.panel()).toHaveAttribute('hidden')
    await expect(dock.trigger()).toHaveFocus()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// A parent that owns the open state and the question.
function ControlledDock(props: CommandDockProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  return <Stack gap={12}>
    <Row>
      <Button size="sm" onClick={() => setQuery('align selected nodes')}>Prefill</Button>
      <Button size="sm" onClick={() => setOpen(true)}>Open the dock</Button>
    </Row>
    <CommandDock {...props} style={{ maxWidth: 440 }}
      open={open} onOpenChange={next => { setOpen(next); props.onOpenChange?.(next) }}
      value={query} onValueChange={next => { setQuery(next); props.onValueChange?.(next) }} />
    <Text variant="hint">{open ? 'Open' : 'Closed'} · “{query}”</Text>
  </Stack>
}

// Controlled: the parent can prefill the question and open the dock itself,
// which still moves focus into the field; typing and Escape are requests the
// parent carries out.
export const Controlled: Story = {
  render: args => <ControlledDock {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const dock = dockOf(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Prefill' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Open the dock' }))
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await expect(dock.field()).toHaveFocus()
    await expect(dock.field()).toHaveValue('align selected nodes')
    await userEvent.type(dock.field(), '!')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('align selected nodes!')
    await expect(canvas.getByText('Open · “align selected nodes!”')).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect(args.onSubmit).toHaveBeenLastCalledWith('align selected nodes!')
    await waitFor(() => expect(dock.list()).toHaveAttribute('aria-busy', 'false'))
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(canvas.getByText('Closed · “align selected nodes!”')).toBeInTheDocument()
    await expect(dock.trigger()).toHaveFocus()
  },
}

// Held: `open` and `value` with no state behind them. Escape asks to close and
// typing reports the new question, but the dock keeps what the parent passed.
export const Held: Story = {
  args: { open: true, value: 'align' },
  play: async ({ canvasElement, args }) => {
    const dock = dockOf(canvasElement)
    await userEvent.type(dock.field(), 'x')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('alignx')
    await expect(dock.field()).toHaveValue('align')
    await userEvent.keyboard('{Escape}')
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(dock.panel()).not.toHaveAttribute('hidden')
    await expect(dock.field()).toHaveFocus()
  },
}

// The root's messages replace the built-in strings; the props still win.
export const Strings: Story = {
  render: args => <Slant messages={{ ask: 'Demander', askPlaceholder: 'Demander ou lancer…', answering: 'Réponse…', answerDone: count => `${count} résultats`, stop: 'Arrêter' }}>
    <Stack gap={12}>
      <CommandDock {...args} />
      <CommandDock {...args} title="Ask the canvas" label="Ask about the selection" placeholder="Align, group, export…" />
    </Stack>
  </Slant>,
  play: async ({ canvasElement }) => {
    const [french, custom] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-command-dock'))
    await expect(within(french).getByRole('button', { name: 'Demander', expanded: false })).toBeInTheDocument()
    await userEvent.click(within(french).getByRole('button', { name: 'Demander' }))
    await expect(within(french).getByRole('textbox', { name: 'Demander' })).toHaveAttribute('placeholder', 'Demander ou lancer…')
    await userEvent.type(within(french).getByRole('textbox'), 'aligner{Enter}')
    await expect(within(french).getByRole('button', { name: 'Arrêter' })).toBeInTheDocument()
    await waitFor(() => expect(french.querySelector('.sl-command-dock-status')).toHaveTextContent('4 résultats'))
    await userEvent.click(within(custom).getByRole('button', { name: 'Ask the canvas' }))
    await expect(within(custom).getByRole('textbox', { name: 'Ask about the selection' })).toHaveAttribute('placeholder', 'Align, group, export…')
  },
}

// The ref reaches the root, and className, style and other attributes land on it.
const rootRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <CommandDock {...args} ref={rootRef} className="canvas-dock" style={{ maxWidth: 320 }} data-testid="dock" />,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-testid="dock"]') as HTMLElement
    await expect(rootRef.current).toBe(root)
    await expect(root).toHaveClass('sl-command-dock', 'canvas-dock')
    await expect(root.style.maxWidth).toBe('320px')
    await expect(root).toContainElement(dockOf(canvasElement).trigger())
  },
}

export const DocsDemo = docsDemo('command-dock')
