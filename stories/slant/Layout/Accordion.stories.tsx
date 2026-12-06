import type { Meta, StoryObj } from '@storybook/react-vite'
import { Accordion, Input, Slant, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const items = [
  { id: 'offline', title: 'Does it work offline?', content: <Text>Yes, and it syncs when you reconnect.</Text> },
  { id: 'context', title: 'Can agents share context?', content: <Text>Every handoff carries the goal and the next step.</Text> },
  { id: 'data', title: 'Where is my data stored?', content: <Text>On your machine, in plain files.</Text> },
]

// The panel a toggle controls, and whether it shows.
const panelOf = (button: HTMLElement) => button.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '')
const isOpen = async (button: HTMLElement, open: boolean) => {
  await expect(button).toHaveAttribute('aria-expanded', String(open))
  if (open) await expect(panelOf(button)).not.toHaveAttribute('hidden')
  else await expect(panelOf(button)).toHaveAttribute('hidden')
}

const meta = {
  title: 'Slant/Layout/Accordion',
  component: Accordion,
  subcomponents: { 'Accordion.Item': Accordion.Item },
  tags: ['slant'],
  ...slantStory,
  args: { items, onValueChange: fn() },
} satisfies Meta<typeof Accordion>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// Single: opening one closes the other, so at most one id is open. Pressing
// the open one closes it, since it's collapsible by default.
export const Single: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    for (const item of items) await isOpen(toggle(item.title), false)
    await expect(toggle('Does it work offline?').parentElement?.tagName).toBe('H3')

    await userEvent.click(toggle('Does it work offline?'))
    await isOpen(toggle('Does it work offline?'), true)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['offline'])
    await expect(panelOf(toggle('Does it work offline?'))).toHaveTextContent('Yes, and it syncs when you reconnect.')

    await userEvent.click(toggle('Where is my data stored?'))
    await isOpen(toggle('Where is my data stored?'), true)
    await isOpen(toggle('Does it work offline?'), false)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['data'])

    await userEvent.click(toggle('Where is my data stored?'))
    await isOpen(toggle('Where is my data stored?'), false)
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    for (const item of items) await expect(toggle(item.title)).not.toHaveAttribute('aria-disabled')
  },
}

// Multiple: each item opens and closes on its own; the value lists them in
// the order they opened.
export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    await expect(canvasElement.querySelector('.sl-accordion')).toHaveAttribute('data-multiple')
    await userEvent.click(toggle('Where is my data stored?'))
    await userEvent.click(toggle('Does it work offline?'))
    await isOpen(toggle('Where is my data stored?'), true)
    await isOpen(toggle('Does it work offline?'), true)
    await isOpen(toggle('Can agents share context?'), false)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['data', 'offline'])
    await userEvent.click(toggle('Where is my data stored?'))
    await isOpen(toggle('Where is my data stored?'), false)
    await isOpen(toggle('Does it work offline?'), true)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['offline'])
  },
}

// collapsible={false}: one item always stays open. Its toggle says so with
// aria-disabled, stays focusable and in the arrows' path, and a press does
// nothing; opening another moves the lock to it.
export const NotCollapsible: Story = {
  name: 'Not collapsible',
  args: { collapsible: false, defaultValue: ['offline'] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    const offline = toggle('Does it work offline?'), context = toggle('Can agents share context?')
    await isOpen(offline, true)
    await expect(offline).toHaveAttribute('aria-disabled', 'true')
    await expect(context).not.toHaveAttribute('aria-disabled')
    await expect(offline).toBeEnabled()

    await userEvent.click(offline)
    await isOpen(offline, true)
    await expect(offline).toHaveFocus()
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard(' ')
    await isOpen(offline, true)
    await expect(args.onValueChange).not.toHaveBeenCalled()

    await userEvent.keyboard('{ArrowDown}')
    await expect(context).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(offline).toHaveFocus()

    await userEvent.click(context)
    await isOpen(context, true)
    await isOpen(offline, false)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['context'])
    await expect(context).toHaveAttribute('aria-disabled', 'true')
    await expect(offline).not.toHaveAttribute('aria-disabled')
  },
}

// A disabled item can't be opened, and the arrows, Home and End step over it.
export const DisabledItems: Story = {
  name: 'Disabled items',
  args: { items: items.map(item => item.id === 'offline' || item.id === 'context' ? { ...item, disabled: true } : item) },
  render: args => <>
    <Accordion {...args} />
    <Accordion items={[...items, { id: 'last', title: 'Is the last one locked?', content: 'Yes.', disabled: true }]} />
  </>,
  play: async ({ canvasElement, args }) => {
    const [first, second] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-accordion'))
    const toggle = (root: HTMLElement, name: string) => within(root).getByRole('button', { name })
    const offline = toggle(first, 'Does it work offline?'), data = toggle(first, 'Where is my data stored?')
    await expect(offline).toBeDisabled()
    await expect(offline.closest('.sl-accordion-item')).toHaveAttribute('data-disabled')
    await userEvent.click(offline)
    await isOpen(offline, false)
    await expect(args.onValueChange).not.toHaveBeenCalled()

    // The only enabled toggle: every key lands back on it.
    data.focus()
    for (const key of ['{ArrowDown}', '{ArrowUp}', '{Home}', '{End}']) {
      await userEvent.keyboard(key)
      await expect(data).toHaveFocus()
    }

    // End skips a disabled last item; Down from the end wraps past nothing disabled.
    toggle(second, 'Does it work offline?').focus()
    await userEvent.keyboard('{End}')
    await expect(toggle(second, 'Where is my data stored?')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(toggle(second, 'Does it work offline?')).toHaveFocus()
  },
}

// Up and Down move between the toggles and wrap; Home and End jump. Every
// toggle stays in the tab order. A nested accordion keeps its own keys, the
// outer one's arrows never enter it, and arrows typed in a panel's own
// content stay there.
export const Keyboard: Story = {
  render: args => <Accordion {...args} items={undefined} defaultValue={['nested']}>
    <Accordion.Item value="offline" title="Does it work offline?"><Text>Yes.</Text></Accordion.Item>
    <Accordion.Item value="nested" title="Settings">
      <Accordion defaultValue={['sync']} heading="h4">
        <Accordion.Item value="sync" title="Sync"><Input aria-label="Sync folder" defaultValue="~/Projects" /></Accordion.Item>
        <Accordion.Item value="backup" title="Backup"><Text>Nightly.</Text></Accordion.Item>
      </Accordion>
    </Accordion.Item>
    <Accordion.Item value="data" title="Where is my data stored?"><Text>On your machine.</Text></Accordion.Item>
  </Accordion>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    const offline = toggle('Does it work offline?'), settings = toggle('Settings'), data = toggle('Where is my data stored?')
    const sync = toggle('Sync'), backup = toggle('Backup')
    for (const button of [offline, settings, data, sync, backup]) await expect(button.tabIndex).toBe(0)
    await expect(sync.parentElement?.tagName).toBe('H4')

    offline.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(settings).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(data).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(offline).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(data).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(offline).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(data).toHaveFocus()

    // Inside the nested accordion: its own two toggles, wrapping.
    sync.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(backup).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(sync).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(backup).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(sync).toHaveFocus()

    // An input in a panel keeps its arrows.
    const input = canvas.getByRole('textbox', { name: 'Sync folder' })
    input.focus()
    await userEvent.keyboard('{ArrowUp}')
    await userEvent.keyboard('{Home}')
    await expect(input).toHaveFocus()

    // Tab walks every toggle in document order, the nested ones included.
    offline.focus()
    await userEvent.tab()
    await expect(settings).toHaveFocus()
    await userEvent.tab()
    await expect(sync).toHaveFocus()
  },
}

// Controlled: `value` alone decides. A press asks through onValueChange and
// nothing moves until the parent passes the new value.
export const Controlled: Story = {
  args: { value: ['offline'] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    await isOpen(toggle('Does it work offline?'), true)
    await userEvent.click(toggle('Can agents share context?'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['context'])
    await isOpen(toggle('Can agents share context?'), false)
    await isOpen(toggle('Does it work offline?'), true)
    await userEvent.click(toggle('Does it work offline?'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith([])
    await isOpen(toggle('Does it work offline?'), true)
  },
}

// A parent holding the value: it follows every change.
function Held() {
  const [value, setValue] = useState<string[]>(['data'])
  return <>
    <Accordion items={items} value={value} onValueChange={setValue} multiple />
    <Text variant="mono" data-testid="held">{value.join(',') || 'none'}</Text>
  </>
}

export const ControlledByParent: Story = {
  name: 'Controlled by a parent',
  render: () => <Held />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    await isOpen(toggle('Where is my data stored?'), true)
    await userEvent.click(toggle('Does it work offline?'))
    await isOpen(toggle('Does it work offline?'), true)
    await expect(canvas.getByTestId('held')).toHaveTextContent('data,offline')
    await userEvent.click(toggle('Where is my data stored?'))
    await isOpen(toggle('Where is my data stored?'), false)
    await expect(canvas.getByTestId('held')).toHaveTextContent('offline')
  },
}

// Uncontrolled: it keeps its own value, starting from defaultValue.
export const Uncontrolled: Story = {
  args: { defaultValue: ['context'] },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    await isOpen(toggle('Can agents share context?'), true)
    await userEvent.click(toggle('Does it work offline?'))
    await isOpen(toggle('Does it work offline?'), true)
    await isOpen(toggle('Can agents share context?'), false)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['offline'])
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

const refs = { root: createRef<HTMLDivElement>(), item: createRef<HTMLDivElement>() }

// The compound form: Accordion.Item children with rich titles, the root's
// heading level for every item unless an item picks its own, and refs on
// the root and each item.
export const Compound: Story = {
  name: 'Compound parts',
  render: ({ onValueChange }) => <Accordion ref={refs.root} heading="h2" onValueChange={onValueChange} className="faq" data-testid="faq">
    <Accordion.Item value="offline" title="Does it work offline?"><Text>Yes.</Text></Accordion.Item>
    <Accordion.Item ref={refs.item} value="data" title={<span>Where is <em>my</em> data?</span>} className="data-item"><Text>On your machine.</Text></Accordion.Item>
    <Accordion.Item value="more" heading="h3" title="Anything else?"><Text>Ask us.</Text></Accordion.Item>
  </Accordion>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const data = canvas.getByRole('button', { name: 'Where is my data?' })
    await expect(canvas.getByRole('heading', { level: 2, name: 'Does it work offline?' })).toBeInTheDocument()
    await expect(canvas.getByRole('heading', { level: 3, name: 'Anything else?' })).toBeInTheDocument()
    await userEvent.click(data)
    await isOpen(data, true)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(['data'])
    await expect(refs.root.current).toBe(canvas.getByTestId('faq'))
    await expect(refs.root.current).toHaveClass('sl-accordion', 'faq')
    await expect(refs.item.current).toHaveClass('sl-accordion-item', 'sl-disclosure', 'data-item')
    await expect(refs.item.current).toHaveAttribute('data-open')
    await expect(refs.item.current?.contains(data)).toBe(true)
  },
}

// Right to left: the layout mirrors (the icon sits at the inline end, on the
// left), Up and Down still move, and Left and Right don't.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Accordion {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const toggle = (name: string) => canvas.getByRole('button', { name })
    const offline = toggle('Does it work offline?')
    const icon = offline.querySelector('.sl-disclosure-icon') as Element
    const text = document.createRange()
    text.selectNodeContents(offline.firstChild as Node)
    await expect(icon.getBoundingClientRect().right).toBeLessThan(text.getBoundingClientRect().left)
    offline.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowRight}')
    await expect(offline).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(toggle('Can agents share context?')).toHaveFocus()
  },
}

export const DocsDemo = docsDemo('accordion')
