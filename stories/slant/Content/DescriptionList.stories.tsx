import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Button, DescriptionList, Slant, type DescriptionItem } from '@tutn/slant'
import { createRef } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const writeText = fn(async (_text: string) => {})
function clipboard(write: ((text: string) => Promise<void>) | undefined) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined })
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
}

const items: DescriptionItem[] = [
  { term: 'Run', value: 'run_8f2c91', copyable: true, mono: true },
  { term: 'Model', value: 'opus' },
  { term: 'Owner' },
  { term: 'Limits', items: [{ term: 'CPU', value: '4 cores' }, { term: 'Memory', value: '16 GB' }] },
]

const meta = {
  title: 'Slant/Content/DescriptionList',
  component: DescriptionList,
  subcomponents: { 'DescriptionList.Item': DescriptionList.Item },
  tags: ['slant'],
  ...slantStory,
  beforeEach: () => {
    writeText.mockClear()
    return clipboard(writeText)
  },
  args: { items },
} satisfies Meta<typeof DescriptionList>
export default meta
type Story = StoryObj<typeof meta>

const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
// The item whose term reads `term`: its div, dt and dd.
const itemOf = (scope: HTMLElement, term: string) => {
  const dt = within(scope).getAllByRole('term').find(element => element.textContent === term)
  if (!dt?.parentElement) throw new Error(`No term "${term}".`)
  return { item: dt.parentElement, dt, dd: dt.nextElementSibling as HTMLElement }
}

// Each item is a div holding a dt and a dd; a group's dd holds a nested list.
// A missing value reads "Not set", and mono sets the value in the mono font.
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector('dl.sl-description-list') as HTMLElement
    await expect(list).toHaveAttribute('data-columns', '1')
    await expect(list).toHaveAttribute('data-layout', 'inline')
    await expect([...list.children].map(child => child.className)).toEqual(['sl-description-item', 'sl-description-item', 'sl-description-item', 'sl-description-group'])
    for (const child of list.children) await expect([...child.children].map(part => part.tagName)).toEqual(['DT', 'DD'])
    await expect(within(canvasElement).getAllByRole('term').map(term => term.textContent)).toEqual(['Run', 'Model', 'Owner', 'Limits', 'CPU', 'Memory'])

    const owner = itemOf(canvasElement, 'Owner')
    await expect(owner.item).toHaveAttribute('data-empty')
    await expect(owner.dd).toHaveTextContent('Not set')
    await expect(getComputedStyle(owner.dd.querySelector('.sl-description-text') as Element).color).toBe(getComputedStyle(owner.dt).color)

    const run = itemOf(canvasElement, 'Run')
    await expect(run.item).toHaveAttribute('data-mono')
    await expect(getComputedStyle(run.dd.querySelector('.sl-description-text') as Element).fontFamily).toMatch(/mono/i)
    await expect(within(run.dd).getByRole('button', { name: 'Copy Run' })).toBeInTheDocument()
    await expect(within(itemOf(canvasElement, 'Model').dd).queryByRole('button')).toBeNull()

    const group = itemOf(canvasElement, 'Limits')
    await expect(group.item).toHaveClass('sl-description-group')
    const nested = group.dd.querySelector(':scope > dl') as HTMLElement
    await expect(nested).toHaveClass('sl-description-list')
    await expect(nested).toHaveAttribute('data-nested')
    await expect(itemOf(nested, 'CPU').dd).toHaveTextContent('4 cores')
  },
}

// A click copies the value; the button shows a check, is named "Copied", and
// the root's announcer says so.
export const CopyByPointer: Story = {
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Copy Run' })
    await realClick(button)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('run_8f2c91'))
    await waitFor(() => expect(button).toHaveAccessibleName('Copied'))
    await expect(button).toHaveAttribute('data-copied')
    await waitFor(() => expect(announced(canvasElement)).toBe('Copied'))
  },
}

// Tab moves through the copy buttons; Enter and Space copy.
export const CopyByKeyboard: Story = {
  args: {
    items: [
      { term: 'Run', value: 'run_8f2c91', copyable: true, mono: true },
      { term: 'Model', value: 'opus' },
      { term: 'Branch', value: 'claude/slant-p10', copyable: true, mono: true, description: 'Cut from main' },
    ],
  },
  render: args => <>
    <Button>Before the list</Button>
    <DescriptionList {...args} style={{ marginBlock: 16 }} />
    <Button>After the list</Button>
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Before the list' }).focus()
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Copy Run' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('run_8f2c91'))
    await press('{Tab}')
    const branch = canvas.getByRole('button', { name: 'Copy Branch' })
    await waitFor(() => expect(branch).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('claude/slant-p10'))
    await waitFor(() => expect(branch).toHaveAccessibleName('Copied'))
    await expect(branch).toHaveFocus()
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'After the list' })).toHaveFocus())
  },
}

// What gets copied: a string copyable instead of what shows, a number as
// text, an element's shown text. The name follows copyLabel, else the term, else
// "Copy"; an item with no value has no button.
export const WhatCopies: Story = {
  args: {
    items: [
      { term: 'Token', value: 'sk-…3f9a', copyable: 'sk-live-0123456789abcdef3f9a', copyLabel: 'Copy the full token', mono: true },
      { term: 'Port', value: 8080, copyable: true },
      { term: 'Log', value: <a href="#run-log">logs/run_8f2c91.txt</a>, copyable: true },
      { term: <strong>Region</strong>, value: 'eu-west-1', copyable: true },
      { term: 'Parent', copyable: true },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Copy the full token' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('sk-live-0123456789abcdef3f9a'))
    await realClick(canvas.getByRole('button', { name: 'Copy Port' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('8080'))
    await realClick(canvas.getByRole('button', { name: 'Copy Log' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('logs/run_8f2c91.txt'))
    await realClick(canvas.getByRole('button', { name: 'Copy' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('eu-west-1'))
    await expect(writeText).toHaveBeenCalledTimes(4)
    const parent = itemOf(canvasElement, 'Parent')
    await expect(parent.item).toHaveAttribute('data-empty')
    await expect(within(parent.dd).queryByRole('button')).toBeNull()
  },
}

// A refused clipboard selects the value's text so it can be copied by hand,
// and says so; the button keeps its name.
export const CopyRefused: Story = {
  beforeEach: () => clipboard(fn(async () => { throw new Error('Permission denied') })),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Copy Run' })
    await realClick(button)
    await waitFor(() => expect(announced(canvasElement)).toBe('Couldn’t copy to the clipboard. The text is selected, so you can copy it yourself.'))
    await expect(document.getSelection()?.toString()).toBe('run_8f2c91')
    await expect(button).toHaveAccessibleName('Copy Run')
    await expect(button).not.toHaveAttribute('data-copied')
  },
}

// undefined, null and '' are missing; 0 is a value. emptyText replaces the
// words, nested groups too.
export const MissingValues: Story = {
  args: {
    emptyText: 'None',
    items: [
      { term: 'Undefined' },
      { term: 'Null', value: null },
      { term: 'Empty', value: '' },
      { term: 'Zero', value: 0 },
      { term: 'Group', items: [{ term: 'Nested' }] },
    ],
  },
  render: args => <>
    <DescriptionList {...args} />
    <DescriptionList items={[{ term: 'Default words' }]} style={{ marginBlockStart: 16 }} />
  </>,
  play: async ({ canvasElement }) => {
    for (const term of ['Undefined', 'Null', 'Empty', 'Nested']) {
      const { item, dd } = itemOf(canvasElement, term)
      await expect(item).toHaveAttribute('data-empty')
      await expect(dd).toHaveTextContent('None')
    }
    const zero = itemOf(canvasElement, 'Zero')
    await expect(zero.item).not.toHaveAttribute('data-empty')
    await expect(zero.dd).toHaveTextContent('0')
    await expect(itemOf(canvasElement, 'Default words').dd).toHaveTextContent('Not set')
  },
}

// Two columns side by side while there's room, one in a narrow container.
export const Columns: Story = {
  args: {
    columns: 2,
    items: [
      { term: 'Run', value: 'run_8f2c91' }, { term: 'Model', value: 'opus' },
      { term: 'Started', value: 'Today at 14:02' }, { term: 'Owner', value: 'Ada' },
    ],
  },
  render: args => <>
    <div style={{ width: 720, maxWidth: '100%' }}><DescriptionList {...args} data-testid="wide" /></div>
    <div style={{ width: 320, maxWidth: '100%', marginBlockStart: 24 }}><DescriptionList {...args} data-testid="narrow" /></div>
  </>,
  play: async ({ canvasElement }) => {
    const lefts = (id: string) => new Set([...within(canvasElement).getByTestId(id).children].map(item => Math.round(item.getBoundingClientRect().left)))
    await expect(lefts('wide').size).toBe(2)
    await expect(lefts('narrow').size).toBe(1)
    await expect(within(canvasElement).getByTestId('wide')).toHaveAttribute('data-columns', '2')
  },
}

// Inline puts the term beside its value; stacked puts it above. A nested
// group takes the list's layout.
export const Layouts: Story = {
  render: args => <>
    <DescriptionList {...args} data-testid="inline" />
    <DescriptionList {...args} layout="stacked" data-testid="stacked" style={{ marginBlockStart: 24 }} />
  </>,
  play: async ({ canvasElement }) => {
    const rects = (id: string, term: string) => {
      const { dt, dd } = itemOf(within(canvasElement).getByTestId(id), term)
      return { dt: dt.getBoundingClientRect(), dd: dd.getBoundingClientRect() }
    }
    const inline = rects('inline', 'Model')
    await expect(inline.dd.left).toBeGreaterThan(inline.dt.right)
    await expect(Math.abs(inline.dd.top - inline.dt.top)).toBeLessThan(4)
    const stacked = rects('stacked', 'Model')
    await expect(stacked.dd.top).toBeGreaterThanOrEqual(stacked.dt.bottom)
    await expect(Math.abs(stacked.dd.left - stacked.dt.left)).toBeLessThan(1)
    const nested = within(canvasElement).getByTestId('stacked').querySelector('dl[data-nested]')
    await expect(nested).toHaveAttribute('data-layout', 'stacked')
  },
}

// The type scale: sm is a step smaller than md, nested lists too.
export const Sizes: Story = {
  render: args => <>
    <DescriptionList {...args} data-testid="md" />
    <DescriptionList {...args} size="sm" data-testid="sm" style={{ marginBlockStart: 24 }} />
  </>,
  play: async ({ canvasElement }) => {
    const fontSize = (id: string, term: string) => Number.parseFloat(getComputedStyle(itemOf(within(canvasElement).getByTestId(id), term).dt).fontSize)
    await expect(fontSize('sm', 'Model')).toBeLessThan(fontSize('md', 'Model'))
    await expect(fontSize('sm', 'CPU')).toBe(fontSize('sm', 'Model'))
    await expect(within(canvasElement).getByTestId('sm').querySelector('dl[data-nested]')).toHaveAttribute('data-size', 'sm')
  },
}

const itemRef = createRef<HTMLDivElement>()
// The compound form: DescriptionList.Item parts with their own refs and
// attributes, a rich value, and a group through `items`.
export const Parts: Story = {
  render: () => <DescriptionList data-testid="list">
    <DescriptionList.Item ref={itemRef} term="Model" value="opus" copyable className="model-fact" data-testid="model" />
    <DescriptionList.Item term="Status" value={<Badge>Running</Badge>} description="Since 14:02" />
    <DescriptionList.Item term="Limits" items={[{ term: 'CPU', value: '4 cores' }]} />
  </DescriptionList>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const model = canvas.getByTestId('model')
    await expect(itemRef.current).toBe(model)
    await expect(model).toHaveClass('sl-description-item', 'model-fact')
    await realClick(canvas.getByRole('button', { name: 'Copy Model' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('opus'))
    const status = itemOf(canvasElement, 'Status')
    await expect(status.dd.querySelector('.sl-badge')).toHaveTextContent('Running')
    await expect(status.dd.querySelector('.sl-description-hint')).toHaveTextContent('Since 14:02')
    await expect(itemOf(canvasElement, 'Limits').item).toHaveClass('sl-description-group')
  },
}

// Under right-to-left the term starts on the right, its value to its left.
export const RightToLeft: Story = {
  render: args => <Slant dir="rtl"><DescriptionList {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const { dt, dd } = itemOf(canvasElement, 'Model')
    await expect(dd.getBoundingClientRect().right).toBeLessThan(dt.getBoundingClientRect().left)
  },
}

const listRef = createRef<HTMLDListElement>()
export const RefAndAttributes: Story = {
  render: args => <DescriptionList {...args} ref={listRef} className="run-facts" data-testid="facts" style={{ maxWidth: 420 }} />,
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByTestId('facts')
    await expect(listRef.current).toBe(list)
    await expect(list.tagName).toBe('DL')
    await expect(list).toHaveClass('sl-description-list', 'run-facts')
    await expect(list.style.maxWidth).toBe('420px')
  },
}

export const DocsDemo = docsDemo('description-list')
