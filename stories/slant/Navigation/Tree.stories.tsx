import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Button, ContextMenu, FolderIcon, PencilIcon, Row, Slant, Stack, Text, Tree, type TreeNode, type TreeProps } from '@tutn/slant'
import { createRef, useRef, useState, type ReactNode } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const files: TreeNode[] = [
  { id: 'src', label: 'src', children: [
    { id: 'components', label: 'components', children: [
      { id: 'button', label: 'Button.tsx' },
      { id: 'tree', label: 'Tree.tsx' },
    ] },
    { id: 'styles', label: 'styles', children: [] },
    { id: 'index', label: 'index.ts' },
  ] },
  { id: 'docs', label: 'docs', children: [{ id: 'guide', label: 'guide.md' }] },
  { id: 'readme', label: 'README.md' },
  { id: 'lockfile', label: 'package-lock.json', disabled: true },
  { id: 'package', label: 'package.json' },
]

const meta = {
  title: 'Slant/Navigation/Tree',
  component: Tree,
  subcomponents: { 'Tree.Item': Tree.Item },
  tags: ['slant'],
  ...slantStory,
  args: {
    label: 'Project files',
    items: files,
    onValueChange: fn(),
    onExpandedChange: fn(),
    onAction: fn(),
  },
} satisfies Meta<typeof Tree>
export default meta
type Story = StoryObj<typeof meta>

// The items labelled `name`. Browsers name a treeitem from its own row and
// leave its nested group out, but Testing Library's name for an open parent
// takes in its children's text too, so items are found by their label.
const labelled = (scope: HTMLElement, name: string) => within(scope).queryAllByRole('treeitem')
  .filter(item => item.querySelector(':scope > .sl-tree-row > .sl-tree-label')?.textContent === name)
const itemIn = (scope: HTMLElement, name: string) => {
  const found = labelled(scope, name)
  if (found.length !== 1) throw new Error(`Expected one tree item labelled "${name}", found ${found.length}.`)
  return found[0]
}

// The tree's items by label (or null when not rendered), the ids of the ones
// rendered (the visible ones), the items in the tab order, and an item's row
// and chevron.
const parts = (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement)
  const node = (name: string) => itemIn(canvasElement, name)
  return {
    canvas,
    node,
    query: (name: string) => labelled(canvasElement, name)[0] ?? null,
    shown: () => canvas.getAllByRole('treeitem').map(item => item.dataset.value),
    stops: () => canvas.getAllByRole('treeitem').filter(item => item.tabIndex === 0),
    row: (name: string) => node(name).querySelector('.sl-tree-row') as HTMLElement,
    twisty: (name: string) => node(name).querySelector('.sl-tree-twisty') as HTMLElement,
  }
}
// Longer than useRovingFocus's half-second typeahead window, so the next letters start a new search.
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// Collapsed parents hide their children: Up and Down walk the visible items
// only, skipping the disabled one, without wrapping; Home and End jump.
// Focus moves without selecting, and carries the one tab stop with it.
export const ArrowKeys: Story = {
  name: 'Up, Down, Home and End',
  args: { defaultExpanded: ['src'] },
  play: async ({ canvasElement, args }) => {
    const { node, shown, stops } = parts(canvasElement)
    await expect(shown()).toEqual(['src', 'components', 'styles', 'index', 'docs', 'readme', 'lockfile', 'package'])
    await expect(stops()).toEqual([node('src')])
    node('src').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('components')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('styles')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(node('docs')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(node('index.ts')).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(node('package.json')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('package.json')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(node('README.md')).toHaveFocus()
    await expect(stops()).toEqual([node('README.md')])
    await userEvent.keyboard('{Home}')
    await expect(node('src')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(node('src')).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(canvasElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
  },
}

// Right opens a closed parent, then enters it; on a leaf it does nothing.
// Left closes an open parent, then climbs to the parent. An empty parent
// opens with nothing inside.
export const RightAndLeft: Story = {
  name: 'Right and Left',
  play: async ({ canvasElement, args }) => {
    const { node, query } = parts(canvasElement)
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(node('README.md')).not.toHaveAttribute('aria-expanded')
    node('src').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await expect(node('src')).toHaveFocus()
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src'])
    await expect(within(node('src')).getByRole('group')).toBeInTheDocument()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('components')).toHaveFocus()
    await expect(node('components')).toHaveAttribute('aria-level', '2')
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(node('Button.tsx')).toHaveFocus()
    await expect(node('Button.tsx')).toHaveAttribute('aria-level', '3')
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('Button.tsx')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('components')).toHaveFocus()
    await expect(node('components')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('components')).toHaveAttribute('aria-expanded', 'false')
    await expect(query('Button.tsx')).toBeNull()
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src'])
    // The empty folder: open, but with no group and nowhere to go.
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('styles')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('styles')).toHaveAttribute('aria-expanded', 'true')
    await expect(within(node('styles')).queryByRole('group')).toBeNull()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('styles')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(node('src')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith([])
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('src')).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Right to left: the tree mirrors, so Left opens and enters, Right closes and
// climbs; children indent towards the left, and the chevron points left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Tree {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    const chevron = (name: string) => node(name).querySelector('.sl-tree-chevron') as SVGElement
    await expect(new DOMMatrix(getComputedStyle(chevron('docs')).transform).a).toBe(-1)
    node('src').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('components')).toHaveFocus()
    const label = (name: string) => (node(name).querySelector('.sl-tree-label') as HTMLElement).getBoundingClientRect()
    await expect(label('components').right).toBeLessThan(label('src').right)
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('src')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith([])
    // Up and Down don't depend on direction.
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('docs')).toHaveFocus()
  },
}

// Typing jumps to the next visible item whose text starts with the letters:
// children of a closed parent and disabled items are passed over. Typing
// only moves focus.
export const Typeahead: Story = {
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    node('src').focus()
    await userEvent.keyboard('r')
    await expect(node('README.md')).toHaveFocus()
    await pause(600)
    await userEvent.keyboard('pac')
    await expect(node('package.json')).toHaveFocus()
    await pause(600)
    // guide.md is inside the closed docs folder.
    await userEvent.keyboard('g')
    await expect(node('package.json')).toHaveFocus()
    await pause(600)
    await userEvent.keyboard('d')
    await expect(node('docs')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await pause(600)
    await userEvent.keyboard('g')
    await expect(node('guide.md')).toHaveFocus()
    await pause(600)
    // Tree.tsx is two closed levels down.
    await userEvent.keyboard('t')
    await expect(node('guide.md')).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Space selects; Enter selects and calls onAction. Focus moving on doesn't
// change the selection, and a disabled item can't be selected.
export const EnterAndSpace: Story = {
  name: 'Enter, Space and onAction',
  play: async ({ canvasElement, args }) => {
    const { node, row } = parts(canvasElement)
    node('README.md').focus()
    await userEvent.keyboard(' ')
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
    await expect(args.onAction).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowDown}')
    await expect(node('package.json')).toHaveFocus()
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(node('package.json')).toHaveAttribute('aria-selected', 'false')
    await userEvent.keyboard('{Enter}')
    await expect(node('package.json')).toHaveAttribute('aria-selected', 'true')
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('package')
    await expect(args.onAction).toHaveBeenLastCalledWith('package')
    await expect(node('package-lock.json')).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(row('package-lock.json'))
    await expect(node('package-lock.json')).toHaveAttribute('aria-selected', 'false')
    await expect(node('package.json')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    await expect(args.onAction).toHaveBeenCalledTimes(1)
  },
}

// `*` opens every parent among the focused item's siblings, and only those:
// neither their children nor the parents at other levels.
export const ExpandSiblings: Story = {
  name: 'Star opens the siblings',
  args: { defaultExpanded: ['src'] },
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    node('index.ts').focus()
    await userEvent.keyboard('*')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src', 'components', 'styles'])
    await expect(node('components')).toHaveAttribute('aria-expanded', 'true')
    await expect(node('styles')).toHaveAttribute('aria-expanded', 'true')
    await expect(node('docs')).toHaveAttribute('aria-expanded', 'false')
    await expect(node('index.ts')).toHaveFocus()
    await userEvent.keyboard('{Home}*')
    await expect(node('docs')).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src', 'components', 'styles', 'docs'])
    await expect(args.onExpandedChange).toHaveBeenCalledTimes(2)
  },
}

// A click on a row selects and focuses it; a click on the chevron opens or
// closes the parent without selecting it; a double click acts. A disabled
// row ignores the pointer and leaves focus where it was.
export const Clicks: Story = {
  name: 'Row and chevron clicks',
  play: async ({ canvasElement, args }) => {
    const { node, row, twisty } = parts(canvasElement)
    await userEvent.click(row('README.md'))
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(node('README.md')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
    await userEvent.click(twisty('src'))
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await expect(node('src')).toHaveAttribute('aria-selected', 'false')
    await expect(node('src')).toHaveFocus()
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src'])
    // A click inside an open parent belongs to the child alone.
    await userEvent.click(row('index.ts'))
    await expect(node('index.ts')).toHaveAttribute('aria-selected', 'true')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(twisty('src'))
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
    await userEvent.dblClick(row('package.json'))
    await expect(args.onAction).toHaveBeenLastCalledWith('package')
    await expect(node('package.json')).toHaveAttribute('aria-selected', 'true')
    await userEvent.dblClick(twisty('docs'))
    await expect(args.onAction).toHaveBeenCalledTimes(1)
    await userEvent.click(row('package-lock.json'))
    await expect(node('package-lock.json')).toHaveAttribute('aria-selected', 'false')
    await expect(node('docs')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('package')
  },
}

// One item is in the tab order: the focused one, else the selected one while
// it's shown, else the first. Closing a parent over the focused item hands
// focus and the tab stop to that parent.
export const TabStop: Story = {
  name: 'One tab stop',
  args: { defaultValue: 'tree', defaultExpanded: ['src', 'components'] },
  render: args => <Stack gap={12}><Tree {...args} /><Row><Button>After</Button></Row></Stack>,
  play: async ({ canvasElement }) => {
    const { canvas, node, stops, twisty } = parts(canvasElement)
    await expect(stops()).toEqual([node('Tree.tsx')])
    node('Tree.tsx').focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(node('Button.tsx')).toHaveFocus()
    await expect(stops()).toEqual([node('Button.tsx')])
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await expect(stops()).toEqual([node('Tree.tsx')])
    await userEvent.tab({ shift: true })
    await expect(node('Tree.tsx')).toHaveFocus()
    await userEvent.click(twisty('components'))
    await expect(node('components')).toHaveFocus()
    await expect(stops()).toEqual([node('components')])
    // Away from the tree, the selected item is hidden: the first item takes the stop.
    await userEvent.tab()
    await expect(stops()).toEqual([node('src')])
    await userEvent.tab({ shift: true })
    await expect(node('src')).toHaveFocus()
  },
}

// A tree whose parents a key outside the tree's own closes: Escape folds everything.
function Foldable(args: TreeProps) {
  const [expanded, setExpanded] = useState(['src', 'components'])
  return <Tree {...args} expanded={expanded} onExpandedChange={setExpanded}
    onKeyDown={event => { if (event.key === 'Escape') setExpanded([]) }} />
}

// The focused item disappears under a parent closed from outside the tree:
// focus and the tab stop move to the nearest ancestor still shown.
export const FocusClimbs: Story = {
  name: 'Focus climbs out of a closed parent',
  render: args => <Foldable {...args} />,
  play: async ({ canvasElement }) => {
    const { node, query, stops } = parts(canvasElement)
    node('Button.tsx').focus()
    await waitFor(() => expect(stops()).toEqual([node('Button.tsx')]))
    await userEvent.keyboard('{Escape}')
    await expect(query('Button.tsx')).toBeNull()
    await waitFor(() => expect(node('src')).toHaveFocus())
    await expect(stops()).toEqual([node('src')])
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
  },
}

// Controlled: the tree shows the value and open parents it's given, follows
// them when they change from outside, and only asks for changes.
function ControlledTree(args: TreeProps) {
  const [value, setValue] = useState<string | null>('readme')
  const [expanded, setExpanded] = useState<string[]>([])
  return <Stack gap={12}>
    <Tree {...args} value={value} expanded={expanded}
      onValueChange={id => { setValue(id); args.onValueChange?.(id) }}
      onExpandedChange={ids => { setExpanded(ids); args.onExpandedChange?.(ids) }} />
    <Row>
      <Button onClick={() => setExpanded(['src', 'components'])}>Open src</Button>
      <Button onClick={() => setValue('tree')}>Select Tree.tsx</Button>
      <Button onClick={() => setValue(null)}>Clear</Button>
    </Row>
  </Stack>
}

export const Controlled: Story = {
  render: args => <ControlledTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { canvas, node, query, row, stops } = parts(canvasElement)
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(stops()).toEqual([node('README.md')])
    await userEvent.click(canvas.getByRole('button', { name: 'Open src' }))
    await expect(node('Tree.tsx')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Select Tree.tsx' }))
    await expect(node('Tree.tsx')).toHaveAttribute('aria-selected', 'true')
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'false')
    await expect(stops()).toEqual([node('Tree.tsx')])
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }))
    await expect(canvasElement.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    await expect(stops()).toEqual([node('src')])
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.click(row('index.ts'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('index')
    await expect(node('index.ts')).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['components'])
    await expect(node('src')).toHaveFocus()
    await expect(query('index.ts')).toBeNull()
  },
}

// Controlled by a parent that never updates: the tree asks, and stays as it's told.
export const ControlledRefusing: Story = {
  name: 'Controlled, changes refused',
  args: { value: 'readme', expanded: [] },
  play: async ({ canvasElement, args }) => {
    const { node, row } = parts(canvasElement)
    await userEvent.click(row('docs'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('docs')
    await expect(node('docs')).toHaveAttribute('aria-selected', 'false')
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['docs'])
    await expect(node('docs')).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('*')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['src', 'docs'])
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
  },
}

// Uncontrolled: the tree starts from its defaults, keeps its own state, and
// reports every change.
export const Uncontrolled: Story = {
  args: { defaultValue: 'guide', defaultExpanded: ['docs'] },
  play: async ({ canvasElement, args }) => {
    const { node, row, stops } = parts(canvasElement)
    await expect(node('guide.md')).toHaveAttribute('aria-selected', 'true')
    await expect(stops()).toEqual([node('guide.md')])
    await userEvent.click(row('README.md'))
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(node('guide.md')).toHaveAttribute('aria-selected', 'false')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
    await userEvent.keyboard('{Home}{ArrowRight}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['docs', 'src'])
  },
}

// With selectionFollowsFocus, every move selects: the arrows, Home and End,
// Right into a parent, Left out of it, and typeahead. Opening alone doesn't.
export const SelectionFollowsFocus: Story = {
  name: 'Selection follows focus',
  args: { selectionFollowsFocus: true },
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    const selected = (name: string) => expect(node(name)).toHaveAttribute('aria-selected', 'true')
    node('src').focus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowDown}')
    await selected('docs')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('docs')
    await userEvent.keyboard('{End}')
    await selected('package.json')
    await userEvent.keyboard('{ArrowUp}')
    await selected('README.md')
    await userEvent.keyboard('{Home}')
    await selected('src')
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('src')
    await userEvent.keyboard('{ArrowRight}')
    await selected('components')
    await userEvent.keyboard('{ArrowLeft}')
    await selected('src')
    await userEvent.keyboard('r')
    await selected('README.md')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
    await expect(args.onValueChange).not.toHaveBeenCalledWith('lockfile')
  },
}

const refs = { tree: createRef<HTMLUListElement>(), item: createRef<HTMLLIElement>() }

// The compound form, for rich rows: nested Tree.Items make a parent, `parent`
// marks an empty one, and typeahead reads `textValue` or the rendered text.
// The tree and each item forward their refs.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ onValueChange, onAction }) => <Tree ref={refs.tree} label="Project files" defaultExpanded={['src']}
    onValueChange={onValueChange} onAction={onAction}>
    <Tree.Item id="src" label="src" icon={<FolderIcon size={14} />}>
      <Tree.Item ref={refs.item} id="button" label={<>Button.tsx <Badge mono>M</Badge></>} textValue="Button.tsx" />
      <Tree.Item id="empty" label="empty" parent />
      <Tree.Item id="tree" label={<><span>Tree</span>.tsx</>} />
    </Tree.Item>
    <Tree.Item id="readme" label="README.md" />
  </Tree>,
  play: async ({ canvasElement, args }) => {
    const { canvas, node, query, stops } = parts(canvasElement)
    const tree = canvas.getByRole('tree', { name: 'Project files' })
    await expect(refs.tree.current).toBe(tree)
    await expect(refs.item.current).toBe(node('Button.tsx M'))
    await expect(stops()).toEqual([node('src')])
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await expect(node('Button.tsx M')).toHaveAttribute('aria-level', '2')
    await expect(node('Button.tsx M')).not.toHaveAttribute('aria-expanded')
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'false')
    node('src').focus()
    await userEvent.keyboard('t')
    await expect(node('Tree.tsx')).toHaveFocus()
    await pause(600)
    await userEvent.keyboard('b')
    await expect(node('Button.tsx M')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('button')
    await expect(args.onAction).toHaveBeenLastCalledWith('button')
    await userEvent.keyboard('{ArrowDown}{ArrowRight}')
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(node('src')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(query('empty')).toBeNull()
  },
}

// Rows sit on the control scale (sm by default, md on request), each level
// indents by the same step, and the selected row takes the accent tint.
export const Sizes: Story = {
  args: { defaultExpanded: ['src'], defaultValue: 'index' },
  render: args => <Stack gap={16}><Tree {...args} label="Small files" /><Tree {...args} label="Medium files" size="md" /></Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const small = canvas.getByRole('tree', { name: 'Small files' }), medium = canvas.getByRole('tree', { name: 'Medium files' })
    const rowOf = (tree: HTMLElement, name: string) => itemIn(tree, name).querySelector('.sl-tree-row') as HTMLElement
    const token = (name: string) => Number.parseFloat(getComputedStyle(small).getPropertyValue(name))
    await expect(rowOf(small, 'src').offsetHeight).toBe(token('--sl-control-sm'))
    await expect(rowOf(medium, 'src').offsetHeight).toBe(token('--sl-control-md'))
    const start = (tree: HTMLElement, name: string) => Number.parseFloat(getComputedStyle(rowOf(tree, name)).paddingInlineStart)
    await expect(start(small, 'index.ts') - start(small, 'src')).toBe(16)
    const background = (name: string) => getComputedStyle(rowOf(small, name)).backgroundColor
    await expect(background('index.ts')).not.toBe(background('styles'))
  },
}

// Children loaded on demand. src and docs are parents whose children aren't
// loaded (hasChildren, no children); empty is a loaded, empty parent.
const lazyFiles: TreeNode[] = [
  { id: 'src', label: 'src', hasChildren: true },
  { id: 'docs', label: 'docs', hasChildren: true },
  { id: 'empty', label: 'empty', children: [] },
  { id: 'readme', label: 'README.md' },
]
const fetched: Record<string, TreeNode[]> = {
  src: [{ id: 'index', label: 'index.ts' }, { id: 'lib', label: 'lib', hasChildren: true }],
  lib: [{ id: 'util', label: 'util.ts' }],
  docs: [{ id: 'guide', label: 'guide.md' }],
}
// The nodes with `id`'s fetched children filled in.
const supply = (nodes: TreeNode[], id: string): TreeNode[] => nodes.map(node => node.id === id
  ? { ...node, children: fetched[id] ?? [] }
  : node.children ? { ...node, children: supply(node.children, id) } : node)

// The loads in flight, by id: a play function settles each one.
const inFlight = new Map<string, { resolve: () => void; reject: () => void }>()
const wait = (id: string) => new Promise<void>((resolve, reject) => {
  inFlight.set(id, { resolve, reject: () => reject(new Error(`${id} didn't load`)) })
})
async function settle(id: string, outcome: 'resolve' | 'reject' = 'resolve') {
  await waitFor(() => expect(inFlight.has(id)).toBe(true))
  const load = inFlight.get(id)
  inFlight.delete(id)
  load?.[outcome]()
}
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const retryRow = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLElement>('[role="treeitem"][data-status="error"]')

// The app's side: loadChildren tells the story's spy, waits for the play
// function, and, once settled, supplies the children by updating `items`.
function LazyTree(args: TreeProps) {
  useState(() => { inFlight.clear(); return null })
  const [nodes, setNodes] = useState(lazyFiles)
  const loadChildren = (id: string) => {
    args.loadChildren?.(id)
    return wait(id).then(() => setNodes(current => supply(current, id)))
  }
  return <Tree {...args} items={nodes} loadChildren={loadChildren} />
}

// A click on the chevron of an unloaded parent opens it and asks for its
// children. Until they come, the parent is busy and shows a spinner where they
// will go, with no group; then they render one level down. A loaded, empty
// parent never asks.
export const LazyClick: Story = {
  name: 'Lazy children: a click loads',
  args: { loadChildren: fn() },
  render: args => <LazyTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node, twisty } = parts(canvasElement)
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(node('src')).not.toHaveAttribute('aria-busy')
    await expect(twisty('src').querySelector('.sl-tree-chevron')).not.toBeNull()
    await expect(args.loadChildren).not.toHaveBeenCalled()
    await userEvent.click(twisty('src'))
    await waitFor(() => expect(args.loadChildren).toHaveBeenCalledWith('src'))
    await expect(node('src')).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(node('src')).toHaveAttribute('aria-busy', 'true'))
    const busy = node('src').querySelector(':scope > .sl-tree-loading') as HTMLElement
    await expect(busy).toHaveAttribute('aria-hidden', 'true')
    await expect(busy.querySelector('.sl-spinner')).not.toBeNull()
    await expect(within(node('src')).queryByRole('group')).toBeNull()
    await expect(node('src')).toHaveFocus()
    await settle('src')
    await waitFor(() => expect(node('index.ts')).toHaveAttribute('aria-level', '2'))
    await expect(node('src')).not.toHaveAttribute('aria-busy')
    await expect(node('src').querySelector('.sl-tree-loading')).toBeNull()
    await expect(within(node('src')).getByRole('group')).toBeInTheDocument()
    await userEvent.click(twisty('empty'))
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'true')
    await expect(args.loadChildren).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// Right opens an unloaded parent and loads it, and has nowhere to go until the
// children arrive. `*` loads every unloaded sibling it opens, and only those.
export const LazyKeys: Story = {
  name: 'Lazy children: Right and star load',
  args: { loadChildren: fn() },
  render: args => <LazyTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    node('src').focus()
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('src'))
    await waitFor(() => expect(node('src')).toHaveAttribute('aria-busy', 'true'))
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('src')).toHaveFocus()
    await settle('src')
    await waitFor(() => expect(node('index.ts')).toBeInTheDocument())
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('index.ts')).toHaveFocus()
    // Star among src's children opens lib, which loads.
    await userEvent.keyboard('*')
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('lib'))
    await expect(node('lib')).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(node('lib')).toHaveAttribute('aria-busy', 'true'))
    await settle('lib')
    await waitFor(() => expect(node('util.ts')).toHaveAttribute('aria-level', '3'))
    // Star at the top opens docs and empty: docs loads, empty is loaded already, src isn't asked again.
    await userEvent.keyboard('{Home}*')
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('docs'))
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'true')
    await settle('docs')
    await waitFor(() => expect(node('guide.md')).toBeInTheDocument())
    await expect(args.loadChildren).toHaveBeenCalledTimes(3)
  },
}

// A load that rejects leaves one child row: a treeitem one level down reading
// the failure and Retry, announced politely. Right and Down reach it, Left
// climbs back, and Enter, Space or a click on it loads again, with focus
// moving to the parent as the row gives way. The row is never selected.
export const LazyFailure: Story = {
  name: 'Lazy children: failure and retry',
  args: { loadChildren: fn() },
  render: args => <LazyTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node, twisty } = parts(canvasElement)
    node('src').focus()
    await userEvent.keyboard('{ArrowRight}')
    await settle('src', 'reject')
    await waitFor(() => expect(retryRow(canvasElement)).not.toBeNull())
    const failed = retryRow(canvasElement) as HTMLElement
    await expect(failed).toHaveClass('sl-tree-item')
    await expect(failed).toHaveAttribute('aria-level', '2')
    await expect(failed).toHaveAccessibleName(/^Couldn’t load\s*Retry$/)
    await expect(failed).not.toHaveAttribute('aria-selected')
    await expect(failed.parentElement).toHaveAttribute('role', 'group')
    await expect(node('src')).not.toHaveAttribute('aria-busy')
    await expect(node('src')).toHaveFocus()
    await waitFor(() => expect(announced(canvasElement)).toBe('Couldn’t load'))
    await userEvent.keyboard('{ArrowRight}')
    await expect(failed).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(node('src')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(failed).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(args.loadChildren).toHaveBeenCalledTimes(2))
    await expect(retryRow(canvasElement)).toBeNull()
    await expect(node('src')).toHaveAttribute('aria-busy', 'true')
    await waitFor(() => expect(node('src')).toHaveFocus())
    // Fails again; Space retries, and this time the children come.
    await settle('src', 'reject')
    await waitFor(() => expect(retryRow(canvasElement)).not.toBeNull())
    await userEvent.keyboard('{ArrowDown}')
    await expect(retryRow(canvasElement)).toHaveFocus()
    await userEvent.keyboard(' ')
    await waitFor(() => expect(args.loadChildren).toHaveBeenCalledTimes(3))
    await settle('src')
    await waitFor(() => expect(node('index.ts')).toBeInTheDocument())
    await expect(retryRow(canvasElement)).toBeNull()
    // A click on the row retries too.
    await userEvent.click(twisty('docs'))
    await settle('docs', 'reject')
    await waitFor(() => expect(retryRow(canvasElement)).not.toBeNull())
    await realClick(retryRow(canvasElement) as HTMLElement)
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('docs'))
    await expect(args.loadChildren).toHaveBeenCalledTimes(5)
    await waitFor(() => expect(node('docs')).toHaveFocus())
    await settle('docs')
    await waitFor(() => expect(node('guide.md')).toBeInTheDocument())
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(args.onAction).not.toHaveBeenCalled()
  },
}

// The tree asks once per id: closing a parent while it loads leaves it busy,
// and neither reopening it then nor after the children came asks again.
export const LazyOnce: Story = {
  name: 'Lazy children: asked once',
  args: { loadChildren: fn() },
  render: args => <LazyTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node, query, twisty } = parts(canvasElement)
    await userEvent.click(twisty('docs'))
    await waitFor(() => expect(args.loadChildren).toHaveBeenCalledTimes(1))
    await userEvent.click(twisty('docs'))
    await expect(node('docs')).toHaveAttribute('aria-expanded', 'false')
    await expect(node('docs')).toHaveAttribute('aria-busy', 'true')
    await expect(node('docs').querySelector('.sl-tree-loading')).toBeNull()
    await userEvent.click(twisty('docs'))
    await settle('docs')
    await waitFor(() => expect(node('guide.md')).toBeInTheDocument())
    await userEvent.click(twisty('docs'))
    await expect(query('guide.md')).toBeNull()
    await userEvent.click(twisty('docs'))
    await expect(node('guide.md')).toBeInTheDocument()
    await expect(args.loadChildren).toHaveBeenCalledTimes(1)
    await expect(args.loadChildren).toHaveBeenCalledWith('docs')
  },
}

// A controlled `expanded` that lists unloaded parents at mount loads them
// then, without asking to change anything.
export const LazyAtMount: Story = {
  name: 'Lazy children: open at mount',
  args: { loadChildren: fn(), expanded: ['src', 'docs'] },
  render: args => <LazyTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node } = parts(canvasElement)
    await waitFor(() => expect(args.loadChildren).toHaveBeenCalledTimes(2))
    await expect(args.loadChildren).toHaveBeenCalledWith('src')
    await expect(args.loadChildren).toHaveBeenCalledWith('docs')
    await waitFor(() => expect(node('src')).toHaveAttribute('aria-busy', 'true'))
    await expect(node('docs')).toHaveAttribute('aria-busy', 'true')
    await settle('docs')
    await waitFor(() => expect(node('guide.md')).toBeInTheDocument())
    await expect(node('src')).toHaveAttribute('aria-busy', 'true')
    await settle('src')
    await waitFor(() => expect(node('index.ts')).toBeInTheDocument())
    await expect(node('src')).not.toHaveAttribute('aria-busy')
    await expect(args.onExpandedChange).not.toHaveBeenCalled()
  },
}

// The compound form: with loadChildren, an item marked `parent` with no
// nested items is unloaded. The app renders the nested items once they come;
// a parent that turns out empty opens with nothing inside and isn't asked again.
function LazyCompoundTree(args: TreeProps) {
  useState(() => { inFlight.clear(); return null })
  const [loaded, setLoaded] = useState<Record<string, string[]>>({})
  const loadChildren = (id: string) => {
    args.loadChildren?.(id)
    return wait(id).then(() => setLoaded(previous => ({ ...previous, [id]: id === 'assets' ? ['logo.svg', 'icon.png'] : [] })))
  }
  return <Tree label="Project files" loadChildren={loadChildren} onExpandedChange={args.onExpandedChange}>
    <Tree.Item id="assets" label="assets" icon={<FolderIcon size={14} />} parent>
      {loaded.assets?.map(name => <Tree.Item key={name} id={name} label={name} />)}
    </Tree.Item>
    <Tree.Item id="empty" label="empty" icon={<FolderIcon size={14} />} parent />
    <Tree.Item id="readme" label="README.md" />
  </Tree>
}

export const LazyCompound: Story = {
  name: 'Lazy children: compound parts',
  args: { loadChildren: fn() },
  render: args => <LazyCompoundTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const { node, twisty } = parts(canvasElement)
    node('assets').focus()
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('assets'))
    await waitFor(() => expect(node('assets')).toHaveAttribute('aria-busy', 'true'))
    await expect(within(node('assets')).queryByRole('group')).toBeNull()
    await settle('assets')
    await waitFor(() => expect(node('logo.svg')).toHaveAttribute('aria-level', '2'))
    await expect(node('assets')).not.toHaveAttribute('aria-busy')
    await userEvent.keyboard('{ArrowRight}')
    await expect(node('logo.svg')).toHaveFocus()
    await userEvent.click(twisty('empty'))
    await waitFor(() => expect(args.loadChildren).toHaveBeenLastCalledWith('empty'))
    await settle('empty')
    await waitFor(() => expect(node('empty')).not.toHaveAttribute('aria-busy'))
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'true')
    await expect(within(node('empty')).queryByRole('group')).toBeNull()
    await userEvent.click(twisty('empty'))
    await userEvent.click(twisty('empty'))
    await expect(node('empty')).toHaveAttribute('aria-expanded', 'true')
    await expect(args.loadChildren).toHaveBeenCalledTimes(2)
  },
}

// A status after the label: text, a count or a badge. It is part of the
// item's name, takes the text colour on the selected row, and leaves
// typeahead to the label.
const statusFiles: TreeNode[] = [
  { id: 'src', label: 'src', status: '2 changed', children: [
    { id: 'button', label: 'Button.tsx', status: <Badge mono tone="warning">M</Badge> },
    { id: 'tree', label: 'Tree.tsx', status: <Badge mono tone="success">A</Badge> },
  ] },
  { id: 'build', label: 'build', status: 'Running' },
  { id: 'readme', label: 'README.md' },
]

export const Status: Story = {
  name: 'Status in the name',
  args: { items: statusFiles },
  play: async ({ canvasElement, args }) => {
    const { node, row } = parts(canvasElement)
    const status = (name: string) => row(name).querySelector('.sl-tree-status') as HTMLElement
    await expect(node('src')).toHaveAccessibleName('src 2 changed')
    await expect(node('build')).toHaveAccessibleName('build Running')
    await expect(node('README.md')).toHaveAccessibleName('README.md')
    await expect(row('README.md').querySelector('.sl-tree-status')).toBeNull()
    await expect(status('build').previousElementSibling).toHaveClass('sl-tree-label')
    await userEvent.click(row('build'))
    await expect(getComputedStyle(status('build')).color).toBe(getComputedStyle(row('build')).color)
    await userEvent.keyboard('{ArrowUp}{ArrowRight}')
    await waitFor(() => expect(node('Button.tsx')).toBeInTheDocument())
    await expect(node('Button.tsx')).toHaveAccessibleName('Button.tsx M')
    await expect(node('Tree.tsx')).toHaveAccessibleName('Tree.tsx A')
    await userEvent.keyboard('r')
    await expect(node('README.md')).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// A real pointer over an element, so CSS :hover applies; Storybook's own
// hover in its UI, where only the events fire.
async function realHover(element: Element) {
  if (!inVitest()) return userEvent.hover(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element)
}

// Each row's actions, as data: a rename button calling `rename` with the node's id.
const renameButton = (id: string, name: string, rename: (id: string) => void): ReactNode =>
  <Button size="sm" variant="ghost" icon aria-label={`Rename ${name}`} onClick={() => rename(id)}><PencilIcon size={14} /></Button>
const actionFiles = (rename: (id: string) => void): TreeNode[] => [
  { id: 'src', label: 'src', actions: renameButton('src', 'src', rename), children: [
    { id: 'index', label: 'index.ts', actions: renameButton('index', 'index.ts', rename) },
  ] },
  { id: 'readme', label: 'README.md', status: 'Draft', actions: renameButton('readme', 'README.md', rename) },
  { id: 'package', label: 'package.json' },
]
const renamed = fn()

// Actions sit at the row's inline end, hidden until the row is hovered or the
// item has focus. They stay out of the tab order and out of the item's name,
// and a click on one runs it without selecting, focusing, opening or acting
// on the row.
export const Actions: Story = {
  name: 'Actions on hover and focus',
  args: { items: actionFiles(renamed) },
  render: args => <Stack gap={12}><Tree {...args} /><Row><Button>After</Button></Row></Stack>,
  play: async ({ canvasElement, args }) => {
    renamed.mockClear()
    const { canvas, node, row } = parts(canvasElement)
    const actions = (name: string) => row(name).querySelector(':scope > .sl-tree-actions') as HTMLElement
    const control = (name: string) => actions(name).querySelector('button') as HTMLButtonElement
    const shown = (name: string) => getComputedStyle(actions(name)).visibility === 'visible'
    await expect(actions('README.md')).toHaveAttribute('aria-hidden', 'true')
    await expect(control('README.md').tabIndex).toBe(-1)
    await expect(node('README.md')).toHaveAccessibleName('README.md Draft')
    await expect(row('package.json').querySelector('.sl-tree-actions')).toBeNull()
    await expect(shown('src')).toBe(false)
    await expect(shown('README.md')).toBe(false)
    // Focus reveals the focused item's actions, and only its own.
    node('README.md').focus()
    await waitFor(() => expect(shown('README.md')).toBe(true))
    await userEvent.keyboard('{ArrowUp}')
    await expect(node('src')).toHaveFocus()
    await waitFor(() => expect(shown('src')).toBe(true))
    await expect(shown('README.md')).toBe(false)
    // Tab leaves the tree, passing over them.
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await expect(shown('src')).toBe(false)
    // Hovering the row reveals them (CSS hover needs the real pointer).
    await realHover(row('README.md'))
    if (inVitest()) await waitFor(() => expect(shown('README.md')).toBe(true))
    await realClick(control('README.md'))
    await expect(renamed).toHaveBeenLastCalledWith('readme')
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'false')
    await realHover(row('src'))
    await realClick(control('src'))
    await expect(renamed).toHaveBeenLastCalledWith('src')
    await expect(node('src')).toHaveAttribute('aria-expanded', 'false')
    await expect(node('src')).not.toHaveFocus()
    await userEvent.dblClick(control('README.md'))
    await expect(renamed).toHaveBeenCalledTimes(4)
    await expect(args.onAction).not.toHaveBeenCalled()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(args.onExpandedChange).not.toHaveBeenCalled()
    // The row around them still answers.
    await userEvent.click(row('README.md'))
    await expect(node('README.md')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
  },
}

// Right to left, the status and the actions sit at the inline end: the left.
export const ActionsRightToLeft: Story = {
  name: 'Actions, right to left',
  args: { items: actionFiles(renamed) },
  render: args => <Slant dir="rtl"><Tree {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const { node, row } = parts(canvasElement)
    const box = (name: string, part: string) => (row(name).querySelector(part) as HTMLElement).getBoundingClientRect()
    node('README.md').focus()
    await expect(box('README.md', '.sl-tree-status').right).toBeLessThanOrEqual(box('README.md', '.sl-tree-label').left)
    await expect(box('README.md', '.sl-tree-actions').right).toBeLessThanOrEqual(box('README.md', '.sl-tree-status').left)
    await expect(box('README.md', '.sl-tree-twisty').left).toBeGreaterThan(box('README.md', '.sl-tree-label').left)
  },
}

// The keyboard path to the same actions: a ContextMenu around the tree. Shift+F10
// (or the menu key) on the focused item, or a right-click on a row, opens it; each
// treeitem carries its node's id as data-value, which tells the app the row.
function TreeWithMenu(args: TreeProps) {
  const [done, setDone] = useState('Nothing yet')
  const target = useRef<string | undefined>(undefined)
  const aim = (event: { target: EventTarget }) => {
    target.current = (event.target as Element).closest<HTMLElement>('[role="treeitem"]')?.dataset.value
  }
  return <Stack gap={12}>
    <ContextMenu label="File actions" items={[{ id: 'rename', label: 'Rename' }, { id: 'delete', label: 'Delete' }]}
      onSelect={id => setDone(`${id} ${target.current}`)} onContextMenu={aim} onKeyDown={aim}>
      <Tree {...args} />
    </ContextMenu>
    <Text variant="hint" data-testid="done">{done}</Text>
  </Stack>
}

export const ActionsByKeyboard: Story = {
  name: 'Actions by keyboard, with a context menu',
  args: { items: actionFiles(renamed) },
  render: args => <TreeWithMenu {...args} />,
  play: async ({ canvasElement }) => {
    const { canvas, node } = parts(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    node('README.md').focus()
    await press('{Shift>}{F10}{/Shift}')
    const menu = await body.findByRole('menu', { name: 'File actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Rename' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(canvas.getByTestId('done')).toHaveTextContent('rename readme'))
    await waitFor(() => expect(node('README.md')).toHaveFocus())
    await expect(body.queryByRole('menu')).toBeNull()
  },
}

export const DocsDemo = docsDemo('tree')
