import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, Badge, Button, List, ListItem, Menu, Slant, Text } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/List',
  component: List,
  subcomponents: { ListItem },
  tags: ['slant'],
  ...slantStory,
  args: { divided: true },
  render: args => <List {...args}>
    <ListItem><Text>Persist checkpoints</Text><Badge tone="success">Done</Badge></ListItem>
    <ListItem><Text>Draft the handoff</Text><Badge tone="warning">Review</Badge></ListItem>
    <ListItem size="sm"><Text>Compact row</Text></ListItem>
  </List>,
} satisfies Meta<typeof List>
export default meta
type Story = StoryObj<typeof meta>

const items = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-list-item'))
const classesOf = (item: HTMLElement) => Array.from(item.children).map(child => child.className)
const box = (element: Element | null) => (element as HTMLElement).getBoundingClientRect()

// Without media or actions, an item renders its children straight inside,
// spread to both ends, as before the slots existed.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const [first, , compact] = items(canvasElement)
    await expect(classesOf(first)).toEqual(['sl-text', 'sl-badge'])
    await expect(classesOf(compact)).toEqual(['sl-text'])
    await expect(canvasElement.querySelector('.sl-list-item-content, .sl-list-item-media, .sl-list-item-actions, [data-slotted]')).toBeNull()
    await expect(getComputedStyle(first).justifyContent).toBe('space-between')
    // The badge sits at the far end of the row.
    await expect(Math.round(box(first.lastElementChild).right)).toBe(Math.round(box(first).right))
  },
}
export const Undivided: Story = { args: { divided: false } }

// `media` leads: the avatar, then the children in a content column that takes the rest.
export const Media: Story = {
  render: () => <List>
    <ListItem media={<Avatar initials="AL" name="Ada Lovelace" status="online" />}><Text>Ada Lovelace</Text></ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    await expect(classesOf(item)).toEqual(['sl-list-item-media', 'sl-list-item-content'])
    await expect(item).toHaveAttribute('data-slotted', '')
    const content = item.querySelector('.sl-list-item-content') as HTMLElement
    await expect(content).toHaveTextContent('Ada Lovelace')
    await expect(box(item.querySelector('.sl-list-item-media')).right).toBeLessThanOrEqual(box(content).left + 4)
    // The content runs to the item's end.
    await expect(Math.round(box(content).right)).toBeGreaterThanOrEqual(Math.round(box(item).right))
  },
}

// `actions` trail: the content, then the buttons, which stay usable.
const archive = fn()
export const Actions: Story = {
  render: () => <List>
    <ListItem actions={<Button size="sm" variant="ghost" onClick={archive}>Archive</Button>}><Text>Draft the handoff</Text></ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    await expect(classesOf(item)).toEqual(['sl-list-item-content', 'sl-list-item-actions'])
    const actions = item.querySelector('.sl-list-item-actions') as HTMLElement
    await expect(Math.round(box(actions).right)).toBe(Math.round(box(item).right))
    await userEvent.click(within(actions).getByRole('button', { name: 'Archive' }))
    await expect(archive).toHaveBeenCalledTimes(1)
  },
}

// Both slots, with a Menu as the actions: media, content, actions, in that order.
const chose = fn()
export const MediaAndActions: Story = {
  name: 'Media and actions',
  render: () => <List>
    <ListItem media={<Avatar initials="JU" name="Juno" />}
      actions={<Menu label="Actions for Juno" trigger="More" onSelect={chose}
        items={[{ id: 'message', label: 'Message' }, { id: 'remove', label: 'Remove' }]} />}>
      <Text>Juno</Text><Text variant="hint">Reviewer</Text>
    </ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    await expect(classesOf(item)).toEqual(['sl-list-item-media', 'sl-list-item-content', 'sl-list-item-actions'])
    const [media, content, actions] = Array.from(item.children)
    await expect(box(media).right).toBeLessThanOrEqual(box(content).left + 4)
    await expect(box(content).right).toBeLessThanOrEqual(box(actions).left + 4)
    await userEvent.click(within(actions as HTMLElement).getByRole('button', { name: 'More' }))
    const menu = await waitFor(() => within(document.body).getByRole('menu', { name: 'Actions for Juno' }))
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Remove' }))
    await expect(chose).toHaveBeenLastCalledWith('remove')
  },
}

// A long label truncates with an ellipsis; the actions keep their full width,
// and the row never overflows. `align="start"` lets the content wrap instead.
const long = 'Persist checkpoints between runs, so a crashed agent resumes where it stopped instead of starting over'
export const Truncates: Story = {
  render: () => <List style={{ maxInlineSize: 320 }}>
    <ListItem media={<Avatar initials="AL" name="Ada Lovelace" />} actions={<Button size="sm" variant="secondary">Open</Button>}>{long}</ListItem>
    <ListItem align="start" media={<Avatar initials="AL" name="Ada Lovelace" />} actions={<Button size="sm" variant="secondary">Edit</Button>}>{long}</ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const [truncated, wrapped] = items(canvasElement)
    const content = truncated.querySelector('.sl-list-item-content') as HTMLElement
    await expect(getComputedStyle(content).textOverflow).toBe('ellipsis')
    await expect(content.scrollWidth).toBeGreaterThan(content.clientWidth)
    const open = within(truncated).getByRole('button', { name: 'Open' })
    await expect(open.scrollWidth).toBeLessThanOrEqual(open.clientWidth)
    await expect(truncated.scrollWidth).toBeLessThanOrEqual(truncated.clientWidth)
    const wrapping = wrapped.querySelector('.sl-list-item-content') as HTMLElement
    await expect(wrapping.scrollWidth).toBeLessThanOrEqual(wrapping.clientWidth)
    await expect(box(wrapping).height).toBeGreaterThan(box(content).height)
  },
}

// Right to left, the media leads from the right and the actions sit on the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl">
    <List>
      <ListItem media={<Avatar initials="TL" name="Tal" />} actions={<Button size="sm" variant="ghost">Message</Button>}><Text>Tal</Text></ListItem>
    </List>
  </Slant>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    const [media, content, actions] = Array.from(item.children)
    await expect(Math.round(box(media).right)).toBe(Math.round(box(item).right))
    await expect(box(content).right).toBeLessThanOrEqual(box(media).left + 4)
    await expect(Math.round(box(actions).left)).toBe(Math.round(box(item).left))
  },
}

// The refs reach the list and the item, and className and other attributes land on them.
const listRef = createRef<HTMLElement>()
const itemRef = createRef<HTMLElement>()
export const Ref: Story = {
  render: () => <List ref={listRef} className="people" data-testid="people">
    <ListItem ref={itemRef} className="person" data-testid="person" media={<Avatar initials="AL" name="Ada Lovelace" />}>Ada</ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(listRef.current).toBe(canvas.getByTestId('people'))
    await expect(itemRef.current).toBe(canvas.getByTestId('person'))
    await expect(itemRef.current).toHaveClass('sl-list-item', 'person')
    await expect(itemRef.current?.tagName).toBe('LI')
  },
}

// stack: in a list narrower than 20rem, the second end moves under the
// first, start-aligned. The item is the query container and can't query
// itself, so without slots its children sit in a body; `stack` off keeps
// the plain markup. Wide, a stacking row looks like any other.
const costs = [{ label: 'Anthropic API', amount: '$1,284.10' }, { label: 'Vercel', amount: '$212.00' }]
function Costs({ width, stack = true }: { width: number; stack?: boolean }) {
  return <List aria-label={`Costs at ${width}px`} style={{ inlineSize: width }}>
    {costs.map(cost => <ListItem key={cost.label} stack={stack}><Text>{cost.label}</Text><Text variant="mono">{cost.amount}</Text></ListItem>)}
  </List>
}
export const Stacked: Story = {
  name: 'Stack when narrow',
  render: () => <div style={{ display: 'grid', gap: 24 }}>
    <Costs width={240} />
    <Costs width={480} />
    <Costs width={240} stack={false} />
  </div>,
  play: async ({ canvasElement }) => {
    const lists = canvasElement.querySelectorAll<HTMLElement>('.sl-list')
    const [narrow] = items(lists[0])
    await expect(narrow).toHaveAttribute('data-stack', '')
    await expect(classesOf(narrow)).toEqual(['sl-list-item-body'])
    const body = narrow.firstElementChild as HTMLElement
    await expect(classesOf(body)).toEqual(['sl-text', 'sl-text'])
    const [label, amount] = Array.from(body.children)
    await expect(box(amount).top).toBeGreaterThanOrEqual(box(label).bottom)
    await expect(Math.round(box(amount).left)).toBe(Math.round(box(label).left))
    await expect(Math.round(box(label).left)).toBe(Math.round(box(narrow).left))
    // Wide, the two ends sit apart on one line.
    const [wide] = items(lists[1])
    const [wideLabel, wideAmount] = Array.from((wide.firstElementChild as HTMLElement).children)
    await expect(Math.round(box(wideAmount).right)).toBe(Math.round(box(wide).right))
    await expect(box(wideAmount).top).toBeLessThan(box(wideLabel).bottom)
    // Without stack, the same narrow row keeps its plain markup and one line.
    const [plain] = items(lists[2])
    await expect(plain).not.toHaveAttribute('data-stack')
    await expect(classesOf(plain)).toEqual(['sl-text', 'sl-text'])
    await expect(box(plain.lastElementChild).top).toBeLessThan(box(plain.firstElementChild).bottom)
    await expect(canvasElement.querySelectorAll('.sl-list-item-body')).toHaveLength(4)
  },
}

// With media or actions, the content column's children stack instead, and
// its text wraps rather than truncating. The slots stay where they were.
export const StackedSlots: Story = {
  name: 'Stack with slots',
  render: () => <List style={{ inlineSize: 280 }}>
    <ListItem stack media={<Avatar initials="AL" name="Ada Lovelace" size={28} />}
      actions={<Button size="sm" variant="ghost">Open</Button>}>
      <Text>Ada Lovelace</Text><Text variant="mono" muted>$1,284.10</Text>
    </ListItem>
  </List>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    await expect(classesOf(item)).toEqual(['sl-list-item-media', 'sl-list-item-content', 'sl-list-item-actions'])
    await expect(item.querySelector('.sl-list-item-body')).toBeNull()
    const [media, content, actions] = Array.from(item.children)
    const [name, amount] = Array.from(content.children)
    await expect(box(amount).top).toBeGreaterThanOrEqual(box(name).bottom)
    await expect(Math.round(box(amount).left)).toBe(Math.round(box(name).left))
    await expect(box(media).right).toBeLessThanOrEqual(box(content).left + 4)
    await expect(box(content).right).toBeLessThanOrEqual(box(actions).left + 4)
    await expect(Math.round(box(actions).right)).toBe(Math.round(box(item).right))
    await expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth)
  },
}

// Right to left, the stacked ends line up at the right, the start edge.
export const StackedRightToLeft: Story = {
  name: 'Stack, right to left',
  render: () => <Slant dir="rtl"><Costs width={240} /></Slant>,
  play: async ({ canvasElement }) => {
    const [item] = items(canvasElement)
    const [label, amount] = Array.from((item.firstElementChild as HTMLElement).children)
    await expect(box(amount).top).toBeGreaterThanOrEqual(box(label).bottom)
    await expect(Math.round(box(amount).right)).toBe(Math.round(box(item).right))
    await expect(Math.round(box(label).right)).toBe(Math.round(box(item).right))
  },
}

// The ref and attributes still reach the item when stack adds the body.
const stackRef = createRef<HTMLElement>()
export const StackedRef: Story = {
  name: 'Stack keeps the ref',
  render: () => <List><ListItem ref={stackRef} stack className="cost" data-testid="cost"><Text>Vercel</Text><Text>$212.00</Text></ListItem></List>,
  play: async ({ canvasElement }) => {
    const item = within(canvasElement).getByTestId('cost')
    await expect(stackRef.current).toBe(item)
    await expect(item).toHaveClass('sl-list-item', 'cost')
    await expect(item.tagName).toBe('LI')
  },
}

export const ListItemDocsDemo = docsDemo('list-item')
