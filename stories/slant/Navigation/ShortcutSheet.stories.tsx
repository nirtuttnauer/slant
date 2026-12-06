import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ShortcutSheet, Text, type Shortcut, type ShortcutSheetProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// Save has no group, so it joins General; Editor isn't in `groups`, so it
// comes last. Every hint tier shows here, hint: false included.
const shortcuts: Shortcut[] = [
  { id: 'open', keys: 'Enter', label: 'Open', group: 'List' },
  { id: 'move', keys: ['ArrowUp', 'ArrowDown'], label: 'Move', group: 'List' },
  { id: 'new', keys: 'Mod+N', label: 'New task', group: 'General' },
  { id: 'bold', keys: 'Mod+B', label: 'Bold', group: 'Editor' },
  { id: 'save', keys: 'Mod+S', label: 'Save' },
  { id: 'search', keys: 'Mod+K', label: 'Search', group: 'General', hint: 'secondary' },
  { id: 'rename', keys: 'F2', label: 'Rename', description: 'Rename the selected task', group: 'List', hint: false },
  { id: 'archive', keys: 'E', label: 'Archive', group: 'List', disabled: true },
  { id: 'link', keys: 'Mod+Shift+K', label: 'Insert a link', group: 'Editor' },
]

// keys.ts reads the platform from navigator.userAgentData first: stubbed
// before each story renders and put back after, so the caps are the same on
// any machine.
const onPlatform = (platform: string) => () => {
  Object.defineProperty(navigator, 'userAgentData', { value: { platform, brands: [], mobile: false }, configurable: true })
  return () => { Reflect.deleteProperty(navigator, 'userAgentData') }
}

const meta = {
  title: 'Slant/Navigation/ShortcutSheet',
  component: ShortcutSheet,
  tags: ['slant'],
  ...slantStory,
  args: { shortcuts, groups: ['General', 'List'], onOpenChange: fn(), trigger: <Button>Shortcuts</Button> },
  beforeEach: onPlatform('Windows'),
} satisfies Meta<typeof ShortcutSheet>
export default meta
type Story = StoryObj<typeof meta>

const sheet = (canvasElement: HTMLElement) => within(canvasElement).getByRole('dialog', { name: 'Keyboard shortcuts' })
const searchbox = (dialog: HTMLElement) => within(dialog).getByRole<HTMLInputElement>('searchbox', { name: 'Search shortcuts' })
// The sections by their headings' text, and each one's row labels.
const sections = (dialog: HTMLElement) => within(dialog).queryAllByRole('region').map(region => region.querySelector('h3')?.textContent)
const rows = (dialog: HTMLElement, name: string) => Array.from(within(dialog).getByRole('region', { name }).querySelectorAll('.sl-shortcut-label')).map(label => label.textContent)
const row = (dialog: HTMLElement, label: string) =>
  Array.from(dialog.querySelectorAll<HTMLElement>('.sl-shortcut-row')).find(element => element.querySelector('.sl-shortcut-label')?.textContent === label) as HTMLElement
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// The trigger announces a dialog and opens it: modal, named "Keyboard
// shortcuts", with the search focused. Escape (the search empty) closes it and
// focus goes back to the trigger.
export const Opens: Story = {
  name: 'Opens from its trigger',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole('button', { name: 'Shortcuts' })
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(canvas.queryByRole('dialog')).toBeNull()
    await realClick(trigger)
    const dialog = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' })
    await expect(dialog).toHaveClass('sl-dialog', 'sl-shortcut-sheet')
    await expect(dialog.matches(':modal')).toBe(true)
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(true)
    await waitFor(() => expect(searchbox(dialog)).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(trigger).toHaveFocus()
  },
}

// Sections in `groups` order, then the rest by first appearance; shortcuts
// without a group under General. Each is a section named by its h3, holding a
// dl of rows: the label and a muted description in the dt, the keys in the dd.
// Disabled shortcuts are marked.
export const Groups: Story = {
  name: 'Groups in order',
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    const dialog = sheet(canvasElement)
    await expect(sections(dialog)).toEqual(['General', 'List', 'Editor'])
    await expect(rows(dialog, 'General')).toEqual(['New task', 'Save', 'Search'])
    await expect(rows(dialog, 'List')).toEqual(['Open', 'Move', 'Rename', 'Archive'])
    await expect(rows(dialog, 'Editor')).toEqual(['Bold', 'Insert a link'])
    const general = within(dialog).getByRole('region', { name: 'General' })
    await expect(general.tagName).toBe('SECTION')
    await expect(general.querySelector(':scope > dl.sl-shortcut-list > div.sl-shortcut-row > dt.sl-shortcut-term + dd.sl-shortcut-keys')).not.toBeNull()
    await expect(row(dialog, 'Rename').querySelector('dt .sl-shortcut-description')).toHaveTextContent('Rename the selected task')
    await expect(row(dialog, 'Archive')).toHaveAttribute('data-disabled')
    await expect(row(dialog, 'Open')).not.toHaveAttribute('data-disabled')
    const keys = row(dialog, 'New task').querySelector('dd') as HTMLElement
    await expect(Array.from(keys.querySelectorAll('.sl-kbd')).map(cap => [cap.textContent, cap.getAttribute('aria-hidden')])).toEqual([['Ctrl', 'true'], ['N', 'true']])
    await expect(keys.querySelector('.sl-sr')).toHaveTextContent('Control+N')
    await expect(row(dialog, 'Move').querySelector('dd')).toHaveTextContent('↑ArrowUp/↓ArrowDown')
  },
}

// Without `groups`, sections come in the order their first shortcut appears.
export const FirstAppearance: Story = {
  name: 'Groups by first appearance',
  args: { defaultOpen: true, groups: undefined },
  play: async ({ canvasElement }) => {
    await expect(sections(sheet(canvasElement))).toEqual(['List', 'General', 'Editor'])
  },
}

// The search filters, ignoring case, by label, description, group and keys
// (as written, as drawn, and by name). The count is announced in the sheet's
// own live region once the query settles; no match shows the empty line.
export const Search: Story = {
  args: { defaultOpen: true },
  play: async ({ canvasElement }) => {
    const dialog = sheet(canvasElement)
    const box = searchbox(dialog)
    const status = within(dialog).getByRole('status')
    await waitFor(() => expect(box).toHaveFocus())
    // Typed as text: the test keyboard reads "+" as a chord ("mod+s" would press M, O, D and S together).
    const query = async (text: string) => {
      await userEvent.clear(box)
      await userEvent.type(box, text)
      await waitFor(() => expect(box).toHaveValue(text))
    }

    await query('EDITOR')
    await expect(status.textContent).toBe('')
    await waitFor(() => expect(sections(dialog)).toEqual(['Editor']))
    await expect(rows(dialog, 'Editor')).toEqual(['Bold', 'Insert a link'])
    await waitFor(() => expect(status).toHaveTextContent('2 results'))

    await query('rename the')
    await waitFor(() => expect(sections(dialog)).toEqual(['List']))
    await expect(rows(dialog, 'List')).toEqual(['Rename'])
    await waitFor(() => expect(status).toHaveTextContent('1 result'))

    await query('mod+s')
    await waitFor(() => expect(rows(dialog, 'General')).toEqual(['Save']))
    await query('ctrl+b')
    await waitFor(() => expect(sections(dialog)).toEqual(['Editor']))
    await expect(rows(dialog, 'Editor')).toEqual(['Bold'])
    await query('control+shift')
    await waitFor(() => expect(rows(dialog, 'Editor')).toEqual(['Insert a link']))
    await query('F2')
    await waitFor(() => expect(rows(dialog, 'List')).toEqual(['Rename']))
    await query('general')
    await waitFor(() => expect(sections(dialog)).toEqual(['General']))
    await expect(rows(dialog, 'General')).toEqual(['New task', 'Save', 'Search'])

    await query('zzz')
    await waitFor(() => expect(sections(dialog)).toEqual([]))
    await expect(within(dialog).getByText('No shortcuts for “zzz”')).toHaveClass('sl-shortcut-sheet-empty')
    await waitFor(() => expect(status).toHaveTextContent('0 results'))
  },
}

// On a Mac the caps are glyphs, and the search finds them too.
export const SearchOnApple: Story = {
  name: 'Search on Apple platforms',
  args: { defaultOpen: true },
  beforeEach: onPlatform('macOS'),
  play: async ({ canvasElement }) => {
    const dialog = sheet(canvasElement)
    await expect(Array.from(row(dialog, 'Insert a link').querySelectorAll('.sl-kbd')).map(cap => cap.textContent)).toEqual(['⇧', '⌘', 'K'])
    await waitFor(() => expect(searchbox(dialog)).toHaveFocus())
    // ⌘ isn't a key on the test keyboard, so it's typed as text.
    await userEvent.type(searchbox(dialog), '⌘b')
    await waitFor(() => expect(sections(dialog)).toEqual(['Editor']))
    await expect(rows(dialog, 'Editor')).toEqual(['Bold'])
  },
}

// Escape in a non-empty search clears it, and the sheet stays open with every
// shortcut back; Escape again closes it.
export const EscapeClearsThenCloses: Story = {
  name: 'Escape clears, then closes',
  args: { defaultOpen: true },
  play: async ({ canvasElement, args }) => {
    const dialog = sheet(canvasElement) as HTMLDialogElement
    const box = searchbox(dialog)
    await waitFor(() => expect(box).toHaveFocus())
    await press('bold')
    await waitFor(() => expect(sections(dialog)).toEqual(['Editor']))
    await press('{Escape}')
    await waitFor(() => expect(box).toHaveValue(''))
    await pause(100)
    await expect(dialog.open).toBe(true)
    await expect(sections(dialog)).toEqual(['General', 'List', 'Editor'])
    await expect(args.onOpenChange).not.toHaveBeenCalled()
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
  },
}

// Controlled by a parent that opens it from its own button: the close button
// closes it, focus goes back, and the next opening starts with an empty search.
function Controlled(props: ShortcutSheetProps) {
  const [open, setOpen] = useState(false)
  return <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
    <Button onClick={() => setOpen(true)}>Show shortcuts</Button>
    <Text variant="hint">Sheet: {open ? 'open' : 'closed'}</Text>
    <ShortcutSheet {...props} trigger={undefined} open={open} onOpenChange={next => { setOpen(next); props.onOpenChange?.(next) }} />
  </div>
}
export const ControlledOpen: Story = {
  name: 'Controlled',
  render: args => <Controlled {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const show = canvas.getByRole('button', { name: 'Show shortcuts' })
    await realClick(show)
    const dialog = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' })
    await expect(canvas.getByText('Sheet: open')).toBeInTheDocument()
    await waitFor(() => expect(searchbox(dialog)).toHaveFocus())
    await press('bold')
    await waitFor(() => expect(sections(dialog)).toEqual(['Editor']))
    await realClick(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
    await expect(canvas.getByText('Sheet: closed')).toBeInTheDocument()
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false)
    await expect(show).toHaveFocus()
    await realClick(show)
    const again = await canvas.findByRole('dialog', { name: 'Keyboard shortcuts' })
    await waitFor(() => expect(searchbox(again)).toHaveFocus())
    await expect(searchbox(again)).toHaveValue('')
    await expect(sections(again)).toEqual(['General', 'List', 'Editor'])
  },
}

// No search: the close button takes focus, and there is no live region.
export const NotSearchable: Story = {
  name: 'Not searchable',
  args: { defaultOpen: true, searchable: false, title: 'Board keys' },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Board keys' })
    await expect(within(dialog).queryByRole('searchbox')).toBeNull()
    await expect(within(dialog).queryByRole('status')).toBeNull()
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus())
    await expect(sections(dialog)).toEqual(['General', 'List', 'Editor'])
  },
}

const ref = createRef<HTMLDialogElement>()

// The ref reaches the <dialog>; className and style go on it too, and
// --sl-dialog-width sets its width.
export const Ref: Story = {
  name: 'Ref, className and style',
  args: { defaultOpen: true, className: 'app-sheet', style: { '--sl-dialog-width': '400px' } as ShortcutSheetProps['style'] },
  render: args => <ShortcutSheet {...args} ref={ref} />,
  play: async ({ canvasElement }) => {
    const dialog = sheet(canvasElement)
    await expect(ref.current).toBe(dialog)
    await expect(dialog).toHaveClass('sl-dialog', 'sl-shortcut-sheet', 'app-sheet')
    await expect(dialog.getBoundingClientRect().width).toBeLessThanOrEqual(400)
  },
}

export const DocsDemo = docsDemo('shortcut-sheet')
