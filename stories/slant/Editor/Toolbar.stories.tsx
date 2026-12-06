import type { Meta, StoryObj } from '@storybook/react-vite'
import { GridIcon, LinkIcon, PencilIcon, PlusIcon, Slant, Toolbar, TrashIcon, UndoIcon, ArrowUpRightIcon } from '@tutn/slant'
import { createRef, useState, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const tools = [
  { value: 'select', label: 'Select', icon: <ArrowUpRightIcon />, shortcut: 'V' },
  { value: 'pan', label: 'Pan', icon: <PlusIcon />, shortcut: 'H' },
  { value: 'draw', label: 'Draw', icon: <PencilIcon />, shortcut: 'P' },
  { value: 'connect', label: 'Connect', icon: <LinkIcon />, shortcut: 'C' },
]

// The actions' handlers, cleared by each play function that reads them.
const undo = fn()
const remove = fn()

// The actions after the tools: Undo, a Snap to grid toggle, a danger Delete.
function Actions({ undoDisabled }: { undoDisabled?: boolean }) {
  return <>
    <Toolbar.Separator />
    <Toolbar.Button label="Undo" icon={<UndoIcon />} onClick={undo} disabled={undoDisabled} />
    <Toolbar.Button label="Snap to grid" icon={<GridIcon />} pressed={false} />
    <Toolbar.Button label="Delete" icon={<TrashIcon />} tone="danger" onClick={remove} />
  </>
}

const meta = {
  title: 'Slant/Editor/Toolbar',
  component: Toolbar,
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Canvas tools',
    tools,
    onValueChange: fn(),
  },
  render: args => <Toolbar {...args}><Actions /></Toolbar>,
} satisfies Meta<typeof Toolbar>
export default meta
type Story = StoryObj<typeof meta>

// The items holding the tab stop (tabIndex 0), in a rendered toolbar or in HTML.
const tabStops = (element: ParentNode) => Array.from(element.querySelectorAll<HTMLElement>('[data-roving-item]')).filter(item => item.tabIndex === 0)
// In the browser useIsomorphicLayoutEffect is useLayoutEffect, which React's
// server renderer warns about once per component; on a real server it's
// useEffect. The warning is noise here, so it's left out of the log.
const serverRender = (element: ReactElement) => {
  const host = document.createElement('div')
  const error = console.error
  console.error = (...args: unknown[]) => { if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) error(...args) }
  try {
    host.innerHTML = renderToString(<Slant>{element}</Slant>)
  } finally {
    console.error = error
  }
  return host
}
// The "Canvas tools" toolbar and its items.
const parts = (canvasElement: HTMLElement) => {
  const toolbar = within(canvasElement).getByRole('toolbar', { name: 'Canvas tools' })
  return {
    toolbar,
    tool: (name: string) => within(toolbar).getByRole('radio', { name }),
    button: (name: string) => within(toolbar).getByRole('button', { name }),
  }
}
// The pill's measured box, as the group wrote it, and the tool it should sit on.
const pillBox = (canvasElement: HTMLElement) => {
  const pill = canvasElement.querySelector('.sl-toolbar-pill') as HTMLElement
  return ['--x', '--y', '--w', '--h'].map(name => pill.style.getPropertyValue(name))
}
const toolBox = (tool: HTMLElement) => [tool.offsetLeft, tool.offsetTop, tool.offsetWidth, tool.offsetHeight].map(value => `${value}px`)

export const Playground: Story = {}

// The server's HTML (what the docs prerender) already has exactly one tab
// stop: the chosen tool, else the first enabled item; and the chosen tool
// already shows as checked, before any effect has run.
export const ServerRender: Story = {
  name: 'Server render: one tab stop',
  play: async () => {
    const shorthand = serverRender(<Toolbar label="Canvas tools" tools={tools}><Actions /></Toolbar>)
    await expect(tabStops(shorthand)).toHaveLength(1)
    await expect(tabStops(shorthand)[0]).toHaveAttribute('aria-label', 'Select')
    await expect(tabStops(shorthand)[0]).toHaveAttribute('aria-checked', 'true')

    const chosen = serverRender(<Toolbar label="Canvas tools" tools={tools} defaultValue="draw"><Actions /></Toolbar>)
    await expect(tabStops(chosen).map(item => item.getAttribute('aria-label'))).toEqual(['Draw'])

    // A value naming a disabled tool hands the stop to the first enabled item.
    const locked = serverRender(<Toolbar label="Canvas tools" value="select"
      tools={tools.map(tool => ({ ...tool, disabled: tool.value === 'select' }))}><Actions /></Toolbar>)
    await expect(tabStops(locked).map(item => item.getAttribute('aria-label'))).toEqual(['Pan'])

    // The compound form, with an action before the tools and no defaultValue:
    // the first enabled tool is checked, and one item holds the stop.
    const compound = serverRender(<Toolbar label="Canvas tools">
      <Toolbar.Button label="Undo" icon={<UndoIcon />} />
      <Toolbar.Separator />
      <Toolbar.Tools>
        <Toolbar.Tool value="select" label="Select" icon={<ArrowUpRightIcon />} disabled />
        <Toolbar.Tool value="pan" label="Pan" icon={<PlusIcon />} />
      </Toolbar.Tools>
    </Toolbar>)
    await expect(tabStops(compound)).toHaveLength(1)
    await expect(compound.querySelector('[aria-checked="true"]')).toHaveAttribute('aria-label', 'Pan')

    // Actions only: the first enabled one.
    const actions = serverRender(<Toolbar label="Canvas tools"><Actions undoDisabled /></Toolbar>)
    await expect(tabStops(actions).map(item => item.getAttribute('aria-label'))).toEqual(['Snap to grid'])
  },
}

// The arrows move focus across tools and actions alike; they don't choose.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    undo.mockClear()
    const { toolbar, tool, button } = parts(canvasElement)
    await expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(tabStops(toolbar)).toEqual([tool('Select')])
    tool('Select').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tool('Pan')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    await expect(button('Undo')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(button('Snap to grid')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(tool('Connect')).toHaveFocus()
    await expect(tool('Select')).toHaveAttribute('aria-checked', 'true')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(undo).not.toHaveBeenCalled()
    await expect(tabStops(toolbar)).toEqual([tool('Connect')])
  },
}

// Past either end the arrows go round; Home and End jump to the ends.
export const WrapHomeEnd: Story = {
  name: 'Wrap, Home and End',
  play: async ({ canvasElement }) => {
    const { tool, button } = parts(canvasElement)
    tool('Select').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tool('Select')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(tool('Select')).toHaveFocus()
  },
}

// Disabled tools and actions are skipped by the arrows, Home and End, and
// can't hold the tab stop.
export const DisabledItems: Story = {
  name: 'Disabled items',
  args: { tools: tools.map(tool => ({ ...tool, disabled: tool.value === 'select' || tool.value === 'draw' })) },
  render: args => <Toolbar {...args}>
    <Actions />
    <Toolbar.Button label="Export" disabled>Export</Toolbar.Button>
  </Toolbar>,
  play: async ({ canvasElement, args }) => {
    const { toolbar, tool, button } = parts(canvasElement)
    await expect(tool('Select')).toBeDisabled()
    // The default is the first enabled tool.
    await expect(tool('Pan')).toHaveAttribute('aria-checked', 'true')
    await expect(tabStops(toolbar)).toEqual([tool('Pan')])
    tool('Pan').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tool('Connect')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(tool('Pan')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.click(tool('Draw'))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(tool('Draw')).toHaveAttribute('aria-checked', 'false')
  },
}

// Right to left: the items run from the right, so ArrowLeft moves on and
// ArrowRight back; the pill still sits under the chosen tool.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Toolbar {...args}><Actions /></Toolbar></Slant>,
  play: async ({ canvasElement, args }) => {
    const { tool, button } = parts(canvasElement)
    await expect(tool('Pan').getBoundingClientRect().left).toBeLessThan(tool('Select').getBoundingClientRect().left)
    tool('Select').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tool('Pan')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.click(tool('Draw'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('draw')
    await waitFor(() => expect(pillBox(canvasElement)).toEqual(toolBox(tool('Draw'))))
  },
}

// A column: Up and Down move (and wrap), Left and Right do nothing, and the
// separators lie flat across it.
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  play: async ({ canvasElement }) => {
    const { toolbar, tool, button } = parts(canvasElement)
    await expect(toolbar).toHaveAttribute('aria-orientation', 'vertical')
    await expect(tool('Pan').offsetTop).toBeGreaterThan(tool('Select').offsetTop)
    tool('Select').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tool('Pan')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    await expect(tool('Pan')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    await expect(button('Delete')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(tool('Select')).toHaveFocus()
    const separator = within(toolbar).getByRole('separator')
    await expect(separator).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(separator.offsetWidth).toBeGreaterThan(separator.offsetHeight)
  },
}

// Enter, Space and a click choose a tool; the arrows don't. The pill slides
// to the chosen tool.
export const ChooseATool: Story = {
  name: 'Enter, Space and click choose',
  play: async ({ canvasElement, args }) => {
    const { tool } = parts(canvasElement)
    await waitFor(() => expect(pillBox(canvasElement)).toEqual(toolBox(tool('Select'))))
    tool('Select').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tool('Pan')).toHaveAttribute('aria-checked', 'false')
    await userEvent.keyboard('{Enter}')
    await expect(tool('Pan')).toHaveAttribute('aria-checked', 'true')
    await expect(tool('Select')).toHaveAttribute('aria-checked', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('pan')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard(' ')
    await expect(tool('Draw')).toHaveAttribute('aria-checked', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('draw')
    await userEvent.click(tool('Connect'))
    await expect(tool('Connect')).toHaveAttribute('aria-checked', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('connect')
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    // Choosing the chosen tool again isn't a change.
    await userEvent.click(tool('Connect'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await waitFor(() => expect(pillBox(canvasElement)).toEqual(toolBox(tool('Connect'))))
    await expect(canvasElement.querySelector('.sl-toolbar-pill')).toHaveAttribute('data-ready')
  },
}

// One tab stop for the whole toolbar, and it remembers the item focused last;
// an action's Enter runs it.
export const TabStopMemory: Story = {
  name: 'The tab stop remembers',
  render: args => <>
    <button type="button">Before</button>
    <Toolbar {...args}><Actions /></Toolbar>
    <button type="button">After</button>
  </>,
  play: async ({ canvasElement }) => {
    undo.mockClear()
    const { toolbar, tool, button } = parts(canvasElement)
    within(canvasElement).getByRole('button', { name: 'Before' }).focus()
    await userEvent.tab()
    await expect(tool('Select')).toHaveFocus()
    await userEvent.keyboard('{End}{ArrowLeft}{ArrowLeft}')
    await expect(button('Undo')).toHaveFocus()
    await expect(tabStops(toolbar)).toEqual([button('Undo')])
    await userEvent.tab()
    await expect(within(canvasElement).getByRole('button', { name: 'After' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(button('Undo')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(undo).toHaveBeenCalledTimes(1)
    await expect(tool('Select')).toHaveAttribute('aria-checked', 'true')
    // A click remembers too.
    await userEvent.click(tool('Connect'))
    await expect(tabStops(toolbar)).toEqual([tool('Connect')])
  },
}

// An Undo that disables itself once history runs out: the tab stop it held
// falls back to the chosen tool, so the toolbar stays reachable.
function History({ onValueChange }: { onValueChange?: (value: string) => void }) {
  const [steps, setSteps] = useState(1)
  return <Toolbar label="Canvas tools" tools={tools} onValueChange={onValueChange}>
    <Toolbar.Separator />
    <Toolbar.Button label="Undo" icon={<UndoIcon />} disabled={!steps} onClick={() => setSteps(steps - 1)} />
  </Toolbar>
}
export const DisabledStop: Story = {
  name: 'The tab stop leaves a disabled item',
  render: ({ onValueChange }) => <History onValueChange={onValueChange} />,
  play: async ({ canvasElement }) => {
    const { toolbar, tool, button } = parts(canvasElement)
    tool('Select').focus()
    await userEvent.keyboard('{End}')
    await expect(tabStops(toolbar)).toEqual([button('Undo')])
    await userEvent.keyboard('{Enter}')
    await expect(button('Undo')).toBeDisabled()
    await expect(tabStops(toolbar)).toEqual([tool('Select')])
  },
}

// `tools` is shorthand for a Toolbar.Tools of icon tools, rendered first: a
// radiogroup named "Tools", each tool named by its label, with its shortcut
// in the tooltip and in aria-keyshortcuts.
export const ToolsShorthand: Story = {
  name: 'Tools shorthand',
  play: async ({ canvasElement }) => {
    const { toolbar, tool } = parts(canvasElement)
    const group = within(toolbar).getByRole('radiogroup', { name: 'Tools' })
    await expect(within(group).getAllByRole('radio')).toHaveLength(4)
    await expect(toolbar.firstElementChild).toBe(group)
    await expect(tool('Draw')).toHaveAttribute('title', 'Draw (P)')
    await expect(tool('Draw')).toHaveAttribute('aria-keyshortcuts', 'P')
    await expect(tool('Draw')).toHaveAttribute('type', 'button')
  },
}

const refs = {
  root: createRef<HTMLDivElement>(),
  tools: createRef<HTMLDivElement>(),
  tool: createRef<HTMLButtonElement>(),
  button: createRef<HTMLButtonElement>(),
  separator: createRef<HTMLDivElement>(),
}

// The compound form, for rich tools: Toolbar.Tools with its own name, tools
// with visible text, an action first. Without a defaultValue the first
// enabled tool is chosen, and once mounted it holds the tab stop. Every part
// forwards its ref.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ onValueChange }) => <Toolbar ref={refs.root} label="Canvas tools" onValueChange={onValueChange}>
    <Toolbar.Button ref={refs.button} label="Undo" icon={<UndoIcon />} />
    <Toolbar.Separator ref={refs.separator} />
    <Toolbar.Tools ref={refs.tools} label="Transform">
      <Toolbar.Tool value="move" label="Move" shortcut="M" icon={<PlusIcon />}>Move</Toolbar.Tool>
      <Toolbar.Tool ref={refs.tool} value="scale" label="Scale" shortcut="S">Scale</Toolbar.Tool>
      <Toolbar.Tool value="rotate" label="Rotate" disabled>Rotate</Toolbar.Tool>
    </Toolbar.Tools>
  </Toolbar>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toolbar = canvas.getByRole('toolbar', { name: 'Canvas tools' })
    const group = canvas.getByRole('radiogroup', { name: 'Transform' })
    const move = canvas.getByRole('radio', { name: 'Move' })
    const scale = canvas.getByRole('radio', { name: 'Scale' })
    await expect(move).not.toHaveAttribute('aria-label')
    await expect(move).toHaveAttribute('title', 'Move (M)')
    await expect(move).toHaveAttribute('aria-checked', 'true')
    await expect(tabStops(toolbar)).toEqual([move])
    await expect(scale.offsetWidth).toBeGreaterThan(scale.offsetHeight)
    await expect(args.onValueChange).not.toHaveBeenCalled()
    // Choosing the implicit default isn't a change.
    await userEvent.click(move)
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await expect(scale).toHaveAttribute('aria-checked', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('scale')
    await userEvent.keyboard('{ArrowRight}')
    await expect(canvas.getByRole('button', { name: 'Undo' })).toHaveFocus()

    await expect(refs.root.current).toBe(toolbar)
    await expect(refs.tools.current).toBe(group)
    await expect(refs.tool.current).toBe(scale)
    await expect(refs.button.current).toBe(canvas.getByRole('button', { name: 'Undo' }))
    await expect(refs.separator.current).toBe(canvas.getByRole('separator'))
  },
}

// Uncontrolled: no `value`, so the toolbar keeps its own, from `defaultValue`
// or the first enabled tool.
export const Uncontrolled: Story = {
  render: ({ onValueChange }) => <>
    <Toolbar label="Canvas tools" tools={tools} defaultValue="draw" onValueChange={onValueChange} />
    <Toolbar label="Spare tools" tools={tools} />
  </>,
  play: async ({ canvasElement, args }) => {
    const { tool } = parts(canvasElement)
    await expect(tool('Draw')).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(tool('Pan'))
    await expect(tool('Pan')).toHaveAttribute('aria-checked', 'true')
    await expect(tool('Draw')).toHaveAttribute('aria-checked', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('pan')
    const spare = within(canvasElement).getByRole('toolbar', { name: 'Spare tools' })
    await expect(within(spare).getByRole('radio', { name: 'Select' })).toHaveAttribute('aria-checked', 'true')
  },
}

// Controlled: the caller holds the value. One that follows the change, one
// that turns it down, and a value set from outside (a shortcut, say) moves the
// pill without moving focus.
function Controlled({ onValueChange }: { onValueChange?: (value: string) => void }) {
  const [tool, setTool] = useState('select')
  return <>
    <Toolbar label="Canvas tools" tools={tools} value={tool} onValueChange={next => { setTool(next); onValueChange?.(next) }} />
    <Toolbar label="Locked tools" tools={tools} value="pan" onValueChange={onValueChange} />
    <button type="button" onClick={() => setTool('connect')}>Press C</button>
  </>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: ({ onValueChange }) => <Controlled onValueChange={onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const { tool } = parts(canvasElement)
    await userEvent.click(tool('Draw'))
    await expect(tool('Draw')).toHaveAttribute('aria-checked', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('draw')
    const locked = canvas.getByRole('toolbar', { name: 'Locked tools' })
    await userEvent.click(within(locked).getByRole('radio', { name: 'Draw' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('draw')
    await expect(within(locked).getByRole('radio', { name: 'Pan' })).toHaveAttribute('aria-checked', 'true')
    await expect(within(locked).getByRole('radio', { name: 'Draw' })).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(canvas.getByRole('button', { name: 'Press C' }))
    await expect(tool('Connect')).toHaveAttribute('aria-checked', 'true')
    await waitFor(() => expect(pillBox(canvasElement)).toEqual(toolBox(tool('Connect'))))
  },
}

// A toggle action: `pressed` renders aria-pressed (false included) and the
// pressed look; the toggle keeps the tab stop across its own re-render.
function Snap() {
  const [snap, setSnap] = useState(false)
  return <Toolbar.Button label="Snap to grid" icon={<GridIcon />} pressed={snap} onClick={() => setSnap(!snap)} />
}
export const Pressed: Story = {
  render: args => <Toolbar {...args}><Toolbar.Separator /><Snap /></Toolbar>,
  play: async ({ canvasElement }) => {
    const { toolbar, button } = parts(canvasElement)
    const snap = button('Snap to grid')
    await expect(snap).toHaveAttribute('aria-pressed', 'false')
    await expect(snap).toHaveAttribute('title', 'Snap to grid')
    const resting = getComputedStyle(snap).backgroundColor
    await userEvent.click(snap)
    await expect(snap).toHaveAttribute('aria-pressed', 'true')
    // Pressed, it keeps a fill without the hover.
    await userEvent.unhover(snap)
    await waitFor(() => expect(getComputedStyle(snap).backgroundColor).not.toBe(resting))
    await userEvent.keyboard('{Enter}')
    await expect(snap).toHaveAttribute('aria-pressed', 'false')
    await expect(snap).toHaveFocus()
    await expect(tabStops(toolbar)).toEqual([snap])
  },
}

// Separators run across the toolbar: upright hairlines in a row.
export const Separators: Story = {
  render: args => <Toolbar {...args}>
    <Toolbar.Separator />
    <Toolbar.Button label="Undo" icon={<UndoIcon />} />
    <Toolbar.Separator />
    <Toolbar.Button label="Delete" icon={<TrashIcon />} tone="danger" />
  </Toolbar>,
  play: async ({ canvasElement }) => {
    const { toolbar, button } = parts(canvasElement)
    const separators = within(toolbar).getAllByRole('separator')
    await expect(separators).toHaveLength(2)
    for (const separator of separators) {
      await expect(separator).toHaveAttribute('aria-orientation', 'vertical')
      await expect(separator).toHaveClass('sl-toolbar-separator')
      await expect(separator.offsetHeight).toBeGreaterThan(separator.offsetWidth)
      await expect(separator).not.toHaveAttribute('tabindex')
    }
    // A plain action isn't a toggle. The arrows pass straight over separators.
    await expect(button('Undo')).not.toHaveAttribute('aria-pressed')
    button('Undo').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(button('Delete')).toHaveFocus()
    await expect(button('Delete')).toHaveAttribute('data-tone', 'danger')
  },
}

// `sm` items sit on the smaller control height; icon-only items are square.
export const Sizes: Story = {
  render: args => <>
    <Toolbar {...args} label="Canvas tools" size="sm" />
    <Toolbar {...args} label="Medium tools" />
  </>,
  play: async ({ canvasElement }) => {
    const { tool } = parts(canvasElement)
    const medium = within(within(canvasElement).getByRole('toolbar', { name: 'Medium tools' })).getByRole('radio', { name: 'Select' })
    await expect(tool('Select').offsetHeight).toBeLessThan(medium.offsetHeight)
    await expect(tool('Select').offsetWidth).toBe(tool('Select').offsetHeight)
    await expect(medium.offsetWidth).toBe(medium.offsetHeight)
  },
}

// The ref reaches the toolbar, and className and other attributes land on it.
const toolbarRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Toolbar {...args} ref={toolbarRef} className="canvas-tools" data-testid="tools" variant="floating" />,
  play: async ({ canvasElement }) => {
    const { toolbar } = parts(canvasElement)
    await expect(toolbarRef.current).toBe(toolbar)
    await expect(toolbar).toHaveClass('sl-toolbar', 'canvas-tools')
    await expect(toolbar).toHaveAttribute('data-testid', 'tools')
    await expect(toolbar).toHaveAttribute('data-variant', 'floating')
  },
}

export const DocsDemo = docsDemo('toolbar')
