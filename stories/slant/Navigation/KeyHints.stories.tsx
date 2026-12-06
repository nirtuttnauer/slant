import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Dialog, Input, KeyHints, Slant, type KeyHintsProps, type Shortcut } from '@tutn/slant'
import { createRef, useRef } from 'react'
import { expect, fn, spyOn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// A fresh list per story, so each story's spies start clean. Move has no
// onPress (a hint, not a button), Archive is disabled, Search and Shortcuts
// are the secondary tier, and Rename is kept to the sheet.
const list = (): Shortcut[] => [
  { id: 'open', keys: 'Enter', label: 'Open', group: 'List', onPress: fn() },
  { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move', group: 'List' },
  { id: 'new', keys: 'Mod+N', label: 'New task', group: 'General', onPress: fn() },
  { id: 'archive', keys: 'E', label: 'Archive', group: 'List', onPress: fn(), disabled: true },
  { id: 'link', keys: 'Mod+Shift+K', label: 'Link', group: 'Editor', onPress: fn() },
  { id: 'search', keys: 'Mod+K', label: 'Search', group: 'General', hint: 'secondary', onPress: fn() },
  { id: 'help', keys: '?', label: 'Shortcuts', group: 'General', hint: 'secondary', onPress: fn() },
  { id: 'rename', keys: 'F2', label: 'Rename', description: 'Rename the selected task', group: 'List', hint: false, onPress: fn() },
]

// keys.ts reads the platform from navigator.userAgentData first: a story
// stubs it before rendering and puts it back after, so the caps (and Mod)
// are the same on any machine. Windows makes Mod the Control key.
const onPlatform = (platform: string) => () => {
  Object.defineProperty(navigator, 'userAgentData', { value: { platform, brands: [], mobile: false }, configurable: true })
  return () => { Reflect.deleteProperty(navigator, 'userAgentData') }
}

const meta = {
  title: 'Slant/Navigation/KeyHints',
  component: KeyHints,
  tags: ['slant'],
  ...slantStory,
  args: { shortcuts: list() },
  beforeEach: onPlatform('Windows'),
} satisfies Meta<typeof KeyHints>
export default meta
type Story = StoryObj<typeof meta>

// The spy behind a shortcut's onPress.
const spy = (args: KeyHintsProps, id: string) => args.shortcuts.find(shortcut => shortcut.id === id)?.onPress
const toolbar = (canvasElement: HTMLElement, name = 'Keyboard shortcuts') => within(canvasElement).getByRole('toolbar', { name })
// A hint by its label (a button's name is its keys, then its label).
const hint = (canvasElement: HTMLElement, label: string) =>
  Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-key-hint')).find(element => element.querySelector('.sl-key-hint-label')?.textContent === label) as HTMLElement
// What a hint draws on its caps, and what it reads instead.
const caps = (element: HTMLElement) => Array.from(element.querySelectorAll('.sl-kbd')).map(cap => cap.textContent)
const spoken = (element: HTMLElement) => Array.from(element.querySelectorAll('.sl-key-combo .sl-sr')).map(text => text.textContent)
const tier = (canvasElement: HTMLElement, name: 'primary' | 'secondary') => canvasElement.querySelector(`.sl-key-hints-tier[data-tier="${name}"]`) as HTMLElement
const stops = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-key-hint')).filter(element => element.tabIndex === 0)

export const Playground: Story = {}

// A toolbar named "Keyboard shortcuts": the primary tier in order, then the
// secondary one, which shows while the bar is wide. A hint with onPress is a
// button with aria-keyshortcuts; one without is text. hint: false stays out.
// The caps are Kbds in one <kbd> per combo, hidden from screen readers, which
// read the keys' names; an array is alternatives split by a slash.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const bar = toolbar(canvasElement)
    await expect(bar).toHaveClass('sl-key-hints')
    await expect(bar).toHaveAttribute('data-size', 'sm')
    const labels = (name: 'primary' | 'secondary') => Array.from(tier(canvasElement, name).querySelectorAll('.sl-key-hint-label')).map(label => label.textContent)
    await expect(labels('primary')).toEqual(['Open', 'Move', 'New task', 'Archive', 'Link'])
    await expect(labels('secondary')).toEqual(['Search', 'Shortcuts'])
    await expect(getComputedStyle(tier(canvasElement, 'secondary')).display).not.toBe('none')
    await expect(within(bar).queryByText('Rename')).toBeNull()

    const create = within(bar).getByRole('button', { name: 'Control+N New task' })
    await expect(create).toHaveAttribute('aria-keyshortcuts', 'Control+N')
    await expect(create.querySelector(':scope > .sl-key-combos > kbd.sl-key-combo > kbd.sl-kbd')).not.toBeNull()
    for (const cap of Array.from(create.querySelectorAll('.sl-kbd'))) await expect(cap).toHaveAttribute('aria-hidden', 'true')
    await expect(caps(create)).toEqual(['Ctrl', 'N'])
    await expect(spoken(create)).toEqual(['Control+N'])

    const move = hint(canvasElement, 'Move')
    await expect(move.tagName).toBe('SPAN')
    await expect(move).not.toHaveAttribute('aria-keyshortcuts')
    await expect(caps(move)).toEqual(['↑', '↓'])
    await expect(spoken(move)).toEqual(['ArrowUp', 'ArrowDown'])
    await expect(move.querySelector('.sl-key-combo-or')).toHaveTextContent('/')

    await expect(within(bar).getByRole('button', { name: 'E Archive' })).toBeDisabled()
    await expect(within(bar).getByRole('button', { name: 'Control+Shift+K Link' })).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+K')
    await expect(within(bar).getByRole('button', { name: '? Shortcuts' })).toHaveAttribute('aria-keyshortcuts', '?')
  },
}

// On a Mac, Mod is ⌘ and the caps are glyphs in the system's order (⌃ ⌥ ⇧ ⌘),
// while the names read are the keys' own: Meta, Shift, Enter.
export const CapsOnApple: Story = {
  name: 'Caps on Apple platforms',
  beforeEach: onPlatform('macOS'),
  play: async ({ canvasElement }) => {
    const bar = toolbar(canvasElement)
    const create = within(bar).getByRole('button', { name: 'Meta+N New task' })
    await expect(caps(create)).toEqual(['⌘', 'N'])
    await expect(create).toHaveAttribute('aria-keyshortcuts', 'Meta+N')
    const link = hint(canvasElement, 'Link')
    await expect(caps(link)).toEqual(['⇧', '⌘', 'K'])
    await expect(spoken(link)).toEqual(['Shift+Meta+K'])
    await expect(caps(hint(canvasElement, 'Open'))).toEqual(['↩'])
    await expect(spoken(hint(canvasElement, 'Open'))).toEqual(['Enter'])
  },
}

// Elsewhere, Mod is Ctrl and the caps are words, in the same order.
export const CapsElsewhere: Story = {
  name: 'Caps on other platforms',
  play: async ({ canvasElement }) => {
    const link = hint(canvasElement, 'Link')
    await expect(caps(link)).toEqual(['Ctrl', 'Shift', 'K'])
    await expect(spoken(link)).toEqual(['Control+Shift+K'])
    await expect(caps(hint(canvasElement, 'Open'))).toEqual(['Enter'])
    await expect(caps(hint(canvasElement, 'Search'))).toEqual(['Ctrl', 'K'])
  },
}

// A click on a hint runs it, and so do Enter and Space on a focused one. The
// disabled hint is a disabled button.
export const Press: Story = {
  name: 'Click, Enter and Space',
  play: async ({ canvasElement, args }) => {
    await realClick(hint(canvasElement, 'New task'))
    await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(1))
    await expect(hint(canvasElement, 'New task')).toHaveFocus()
    await press('{Enter}')
    await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(2))
    await press(' ')
    await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(3))
    await realClick(hint(canvasElement, 'Shortcuts'))
    await waitFor(() => expect(spy(args, 'help')).toHaveBeenCalledTimes(1))
    await expect(hint(canvasElement, 'Archive')).toBeDisabled()
    await expect(spy(args, 'open')).not.toHaveBeenCalled()
    await expect(spy(args, 'archive')).not.toHaveBeenCalled()
  },
}

// One tab stop: the first enabled hint, then the last one focused. Right and
// Left move between the buttons, skipping text hints and disabled ones and
// wrapping at the ends; Home and End jump. Focus moves without pressing.
export const ArrowKeys: Story = {
  name: 'Tab, arrows, Home and End',
  render: args => <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <Button>Before</Button>
    <KeyHints {...args} style={{ justifySelf: 'stretch' }} />
    <Button>After</Button>
  </div>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const named = (label: string) => hint(canvasElement, label)
    await expect(stops(canvasElement)).toEqual([named('Open')])
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(named('Open')).toHaveFocus()
    await press('{ArrowRight}')
    await waitFor(() => expect(named('New task')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Link')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Search')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Shortcuts')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Open')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(named('Shortcuts')).toHaveFocus())
    await press('{Home}')
    await waitFor(() => expect(named('Open')).toHaveFocus())
    await press('{End}')
    await waitFor(() => expect(named('Shortcuts')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(named('Search')).toHaveFocus())
    await expect(stops(canvasElement)).toEqual([named('Search')])
    await press('{Tab}')
    await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus()
    await press('{Shift>}{Tab}{/Shift}')
    await expect(named('Search')).toHaveFocus()
    for (const id of ['open', 'new', 'link', 'search', 'help']) await expect(spy(args, id)).not.toHaveBeenCalled()
  },
}

// Right to left: the bar mirrors, and Left moves to the next hint, Right to the previous.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><KeyHints {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const named = (label: string) => hint(canvasElement, label)
    await expect(named('New task').getBoundingClientRect().right).toBeLessThan(named('Open').getBoundingClientRect().left)
    named('Open').focus()
    await press('{ArrowLeft}')
    await waitFor(() => expect(named('New task')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Open')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Shortcuts')).toHaveFocus())
    await press('{Home}')
    await waitFor(() => expect(named('Open')).toHaveFocus())
  },
}

// The keys on the whole page: a match runs the first enabled shortcut with
// onPress and prevents the default, hint: false ones included. Typing into a
// field runs only Mod combos; Enter on a focused button presses that button;
// repeats, keys already handled, and disabled shortcuts don't run.
export const BindKeys: Story = {
  name: 'bindKeys: the document',
  args: { bindKeys: true },
  render: args => <div style={{ display: 'grid', gap: 12 }}>
    <Input aria-label="Notes" />
    <KeyHints {...args} />
  </div>,
  play: async ({ canvasElement, args }) => {
    const doc = canvasElement.ownerDocument
    const prevented: boolean[] = []
    const record = (event: KeyboardEvent) => { prevented.push(event.defaultPrevented) }
    doc.defaultView?.addEventListener('keydown', record)
    try {
      ;(doc.activeElement as HTMLElement | null)?.blur()
      await press('{Control>}n{/Control}')
      await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(1))
      await expect(prevented.at(-1)).toBe(true)
      await press('?')
      await waitFor(() => expect(spy(args, 'help')).toHaveBeenCalledTimes(1))
      await press('{F2}')
      await waitFor(() => expect(spy(args, 'rename')).toHaveBeenCalledTimes(1))
      await press('{Control>}{Shift>}k{/Shift}{/Control}')
      await waitFor(() => expect(spy(args, 'link')).toHaveBeenCalledTimes(1))
      await expect(spy(args, 'search')).not.toHaveBeenCalled()
      await press('e')
      await expect(spy(args, 'archive')).not.toHaveBeenCalled()
      await press('x')
      await expect(prevented.at(-1)).toBe(false)

      // In a field: a plain key is typed, a Mod combo runs.
      const notes = within(canvasElement).getByRole<HTMLInputElement>('textbox', { name: 'Notes' })
      await realClick(notes)
      await press('?')
      await waitFor(() => expect(notes).toHaveValue('?'))
      await expect(spy(args, 'help')).toHaveBeenCalledTimes(1)
      await press('{Enter}')
      await expect(spy(args, 'open')).not.toHaveBeenCalled()
      await press('{Control>}n{/Control}')
      await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(2))

      // Enter on a focused hint presses that hint, not the Enter shortcut.
      hint(canvasElement, 'Link').focus()
      await press('{Enter}')
      await waitFor(() => expect(spy(args, 'link')).toHaveBeenCalledTimes(2))
      await expect(spy(args, 'open')).not.toHaveBeenCalled()
      hint(canvasElement, 'Link').blur()
      await press('{Enter}')
      await waitFor(() => expect(spy(args, 'open')).toHaveBeenCalledTimes(1))

      // A held-down key's repeats, and a key another handler took.
      doc.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, repeat: true, bubbles: true, cancelable: true }))
      const take = (event: KeyboardEvent) => event.preventDefault()
      doc.addEventListener('keydown', take, true)
      doc.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, bubbles: true, cancelable: true }))
      doc.removeEventListener('keydown', take, true)
      await expect(spy(args, 'new')).toHaveBeenCalledTimes(2)
      doc.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', ctrlKey: true, bubbles: true, cancelable: true }))
      await expect(spy(args, 'new')).toHaveBeenCalledTimes(3)
    } finally {
      doc.defaultView?.removeEventListener('keydown', record)
    }
  },
}

const inner: Shortcut[] = [{ id: 'inner', keys: ['?', 'F9'], label: 'Help in the dialog', onPress: fn() }]

// A modal dialog's keys are its own: a bar bound to the document behind it
// doesn't hear them, while a bar inside it does. Closed, the page's bar hears
// them again, and the bar inside the closed dialog stops listening.
export const BindKeysModal: Story = {
  name: 'bindKeys: a modal dialog',
  args: { bindKeys: true },
  render: args => <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <KeyHints {...args} style={{ justifySelf: 'stretch' }} />
    <Dialog trigger={<Button>Open dialog</Button>}>
      <Dialog.Title>Details</Dialog.Title>
      <Dialog.Body><KeyHints shortcuts={inner} bindKeys label="Dialog keys" /></Dialog.Body>
      <Dialog.Footer><Dialog.Close>Done</Dialog.Close></Dialog.Footer>
    </Dialog>
  </div>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await realClick(canvas.getByRole('button', { name: 'Open dialog' }))
    const dialog = await canvas.findByRole('dialog', { name: 'Details' })
    await waitFor(() => expect(dialog.contains(dialog.ownerDocument.activeElement)).toBe(true))
    await press('?')
    await waitFor(() => expect(inner[0].onPress).toHaveBeenCalledTimes(1))
    await press('{F9}')
    await waitFor(() => expect(inner[0].onPress).toHaveBeenCalledTimes(2))
    await press('{Control>}n{/Control}')
    await expect(spy(args, 'help')).not.toHaveBeenCalled()
    await expect(spy(args, 'new')).not.toHaveBeenCalled()
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await press('?')
    await waitFor(() => expect(spy(args, 'help')).toHaveBeenCalledTimes(1))
    await press('{F9}')
    await expect(inner[0].onPress).toHaveBeenCalledTimes(2)
  },
}

// Bound to a ref: only keys pressed inside that element run the shortcuts,
// and not the ones a handler in there has already taken.
function Panel(props: KeyHintsProps) {
  const panel = useRef<HTMLDivElement>(null)
  return <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
    <div ref={panel} role="group" aria-label="Task list" tabIndex={-1} style={{ justifySelf: 'stretch', padding: 12, border: '1px solid var(--sl-line)' }}>
      <Button>Inside</Button>
      <Button onKeyDown={event => { if (event.key === '?') event.preventDefault() }}>Takes ?</Button>
      <KeyHints {...props} bindKeys={panel} />
    </div>
    <Button>Outside</Button>
  </div>
}
export const BindKeysToRef: Story = {
  name: 'bindKeys: a ref',
  render: args => <Panel {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Outside' }).focus()
    await press('?')
    await press('{Control>}n{/Control}')
    await expect(spy(args, 'help')).not.toHaveBeenCalled()
    await expect(spy(args, 'new')).not.toHaveBeenCalled()
    canvas.getByRole('button', { name: 'Inside' }).focus()
    await press('?')
    await waitFor(() => expect(spy(args, 'help')).toHaveBeenCalledTimes(1))
    // A key a React handler inside the element already took isn't a shortcut.
    canvas.getByRole('button', { name: 'Takes ?' }).focus()
    await press('?')
    await new Promise(resolve => setTimeout(resolve, 50))
    await expect(spy(args, 'help')).toHaveBeenCalledTimes(1)
    canvas.getByRole('group', { name: 'Task list' }).focus()
    await press('{Control>}n{/Control}')
    await waitFor(() => expect(spy(args, 'new')).toHaveBeenCalledTimes(1))
  },
}

// A bar narrower than 32rem hides its secondary tier: out of sight, out of
// the tab order and skipped by the arrows. Widen it and the tier comes back.
export const Narrow: Story = {
  name: 'Narrow: the secondary tier hides',
  render: args => <div data-testid="frame" style={{ inlineSize: 360 }}><KeyHints {...args} /></div>,
  play: async ({ canvasElement }) => {
    const named = (label: string) => hint(canvasElement, label)
    await waitFor(() => expect(getComputedStyle(tier(canvasElement, 'secondary')).display).toBe('none'))
    await expect(getComputedStyle(tier(canvasElement, 'primary')).display).not.toBe('none')
    await waitFor(() => expect(named('Search')).not.toHaveAttribute('data-roving-item'))
    named('Link').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Open')).toHaveFocus())
    await press('{End}')
    await waitFor(() => expect(named('Link')).toHaveFocus())
    await expect(stops(canvasElement)).toEqual([named('Link')])
    ;(within(canvasElement).getByTestId('frame') as HTMLElement).style.inlineSize = '800px'
    await waitFor(() => expect(getComputedStyle(tier(canvasElement, 'secondary')).display).not.toBe('none'))
    await waitFor(() => expect(named('Search')).toHaveAttribute('data-roving-item'))
    await press('{ArrowRight}')
    await waitFor(() => expect(named('Search')).toHaveFocus())
  },
}

// With nothing pressable, the bar is a group of text hints, not a toolbar.
export const NothingPressable: Story = {
  name: 'Nothing pressable',
  args: { shortcuts: [{ id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move' }, { id: 'open', keys: 'Enter', label: 'Open' }], label: 'List keys' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'List keys' })
    await expect(group).toHaveClass('sl-key-hints')
    await expect(canvas.queryByRole('toolbar')).toBeNull()
    await expect(canvas.queryAllByRole('button')).toHaveLength(0)
    await expect(group).toHaveTextContent('Move')
  },
}

// A combo that doesn't parse shows its text on one cap, reads as written, and
// is reported once in development, however often it renders.
let warning: ReturnType<typeof spyOn> | undefined
export const Unreadable: Story = {
  name: 'An unreadable combo',
  args: { shortcuts: [
    { id: 'odd', keys: 'Mod+Banana+K', label: 'Odd', onPress: fn() },
    { id: 'again', keys: 'Mod+Banana+K', label: 'Again', onPress: fn() },
  ] },
  beforeEach: () => {
    warning = spyOn(console, 'warn').mockImplementation(() => {})
    return () => { warning?.mockRestore() }
  },
  play: async ({ canvasElement }) => {
    const odd = hint(canvasElement, 'Odd')
    await expect(caps(odd)).toEqual(['Mod+Banana+K'])
    await expect(spoken(odd)).toEqual(['Mod+Banana+K'])
    await expect(odd).not.toHaveAttribute('aria-keyshortcuts')
    await expect(warning).toHaveBeenCalledTimes(1)
    await expect(String(warning?.mock.calls[0]?.[0])).toContain('Mod+Banana+K')
  },
}

const ref = createRef<HTMLDivElement>()

// The ref, className, style and other attributes reach the root; size md sets data-size.
export const Ref: Story = {
  name: 'Ref and attributes',
  render: args => <KeyHints {...args} ref={ref} size="md" className="app-keys" data-testid="keys" label="Board keys" />,
  play: async ({ canvasElement }) => {
    const bar = toolbar(canvasElement, 'Board keys')
    await expect(ref.current).toBe(bar)
    await expect(bar).toHaveClass('sl-key-hints', 'app-keys')
    await expect(bar).toHaveAttribute('data-testid', 'keys')
    await expect(bar).toHaveAttribute('data-size', 'md')
    await expect(hint(canvasElement, 'Open').getBoundingClientRect().height).toBeGreaterThanOrEqual(32)
  },
}

export const DocsDemo = docsDemo('key-hints')
